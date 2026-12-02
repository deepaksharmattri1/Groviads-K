import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { validateLeadForm } from './src/utils/validation';
import { db, ensureAdvisorKeyAndSeedData } from './server/db';
import {
  normalizeGeminiError,
  runMapsGroundedQuery,
  runMultiTurnChat,
  runSearchGroundedQuery,
  type ChatRolePreset,
  type FreeChatModel,
} from './server/gemini';
import { dispatchOwnerNotification, getNotificationConfig } from './server/mailer';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

// Lightweight in-memory rate limiter for public write/AI routes
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function clamp(raw: unknown, maxLen: number): string {
  return String(raw ?? '').trim().slice(0, maxLen);
}

async function startServer() {
  await ensureAdvisorKeyAndSeedData();

  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'groviads-platform' });
  });

  app.get('/api/bootstrap', (req, res) => {
    const clientId = clamp(req.query.clientId, 80);
    const advisorRow = db
      .prepare('SELECT public_key_jwk, fingerprint FROM advisor_keys WHERE id = ?')
      .get('groviads-desk-primary') as
      | { public_key_jwk: string; fingerprint: string }
      | undefined;

    let visitor: Record<string, unknown> | null = null;
    if (clientId && /^[a-zA-Z0-9_-]{4,80}$/.test(clientId)) {
      const existing = db
        .prepare(
          'SELECT client_id, name, visit_count, last_seen_at FROM visitor_profiles WHERE client_id = ?'
        )
        .get(clientId) as Record<string, unknown> | undefined;
      if (existing) {
        db.prepare(
          'UPDATE visitor_profiles SET visit_count = visit_count + 1, last_seen_at = ? WHERE client_id = ?'
        ).run(new Date().toISOString(), clientId);
        visitor = { ...existing, visit_count: Number(existing.visit_count || 1) + 1 };
      } else {
        const now = new Date().toISOString();
        db.prepare(
          'INSERT INTO visitor_profiles (client_id, visit_count, has_booked_free_consult, last_seen_at, created_at) VALUES (?, 1, 0, ?, ?)'
        ).run(clientId, now, now);
        visitor = {
          client_id: clientId,
          visit_count: 1,
        };
      }
    }

    const cfg = getNotificationConfig();
    const mapsApiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    const gaMeasurementId = (
      process.env.VITE_GA_MEASUREMENT_ID ||
      process.env.GA_MEASUREMENT_ID ||
      ''
    ).trim();
    res.json({
      advisorPublicKey: advisorRow ? JSON.parse(advisorRow.public_key_jwk) : null,
      advisorFingerprint: advisorRow?.fingerprint || null,
      visitor,
      notificationTarget: cfg.companyEmail,
      emailDeliveryConfigured: cfg.serverEmailConfigured,
      mapsApiKey,
      gaMeasurementId,
    });
  });

  // Project Enquiry Submission (Public Write Only — No Unauthenticated PII Read)
  app.post('/api/leads', async (req, res) => {
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`leads:${ip}`, 15, 10 * 60 * 1000)) {
        return res
          .status(429)
          .json({ error: 'Too many enquiries submitted recently. Please wait a few minutes.' });
      }

      const body = req.body || {};
      const name = clamp(body.name, 120);
      const email = clamp(body.email, 180).toLowerCase();
      const country = clamp(body.country, 100);
      const phone = clamp(body.phone, 40);
      const serviceInterest = clamp(body.serviceInterest, 160);
      const challenges = clamp(body.challenges, 2000);

      const validation = validateLeadForm({
        name,
        email,
        country,
        phone,
        serviceInterest,
        challenges,
      });

      if (!validation.valid) {
        return res.status(400).json({ error: 'Please check the highlighted fields.', errors: validation.errors });
      }

      const id = `ld_${crypto.randomBytes(5).toString('hex')}`;
      const now = new Date().toISOString();
      const rawClientId = clamp(body.clientId, 80);
      const clientId =
        rawClientId && /^[a-zA-Z0-9_-]{4,80}$/.test(rawClientId)
          ? rawClientId
          : `cli_${crypto.randomBytes(4).toString('hex')}`;

      db.prepare(
        `INSERT INTO leads (id, client_id, name, email, country, phone, service_interest, challenges, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`
      ).run(id, clientId, name, email, country, phone, serviceInterest, challenges, now);

      db.prepare(
        `INSERT INTO visitor_profiles (client_id, name, email, country, phone, visit_count, has_booked_free_consult, last_seen_at, created_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)
         ON CONFLICT(client_id) DO UPDATE SET name=excluded.name, email=excluded.email, country=excluded.country, phone=excluded.phone, last_seen_at=excluded.last_seen_at`
      ).run(clientId, name, email, country, phone, now, now);

      db.prepare(
        'INSERT INTO analytics_events (id, client_id, event_type, section, label, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
        `ev_${crypto.randomBytes(5).toString('hex')}`,
        clientId,
        'lead_submitted',
        'contact',
        serviceInterest,
        JSON.stringify({ leadId: id, country }),
        now
      );

      const notification = await dispatchOwnerNotification({
        eventType: 'new_lead',
        clientEmail: email,
        clientName: name,
        subject: `[GROVIADS New Enquiry] ${name} — ${serviceInterest}`,
        fields: [
          { label: 'Reference ID', value: id },
          { label: 'Full Name', value: name },
          { label: 'Email Address', value: email },
          { label: 'Country', value: country },
          { label: 'Phone / WhatsApp', value: phone },
          { label: 'Service of Interest', value: serviceInterest },
          { label: 'Business Challenges & Goals', value: challenges },
          { label: 'Submitted At (UTC)', value: now },
        ],
        bodyText: [
          `New client enquiry submitted via GROVIADS:`,
          `Reference ID: ${id}`,
          `Name: ${name}`,
          `Email: ${email}`,
          `Country: ${country}`,
          `Phone / WhatsApp: ${phone}`,
          `Service of Interest: ${serviceInterest}`,
          `Challenges & Goals: ${challenges}`,
          `SLA Reminder: Follow up within 24 hours.`,
        ].join('\n'),
      });

      return res.status(201).json({
        lead: {
          id,
          name,
          email,
          country,
          phone,
          service_interest: serviceInterest,
          challenges,
          status: 'new',
          created_at: now,
        },
        notification,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save project enquiry.';
      return res.status(500).json({ error: message });
    }
  });

  // E2EE Messaging (Scoped Strictly to Caller's Thread ID)
  app.get('/api/e2ee/messages', (req, res) => {
    const threadId = clamp(req.query.threadId, 80);
    if (!threadId || !/^[a-zA-Z0-9_-]{4,80}$/.test(threadId)) {
      return res.status(400).json({ error: 'A valid threadId query parameter is required.' });
    }
    const rows = db
      .prepare('SELECT * FROM encrypted_messages WHERE thread_id = ? ORDER BY created_at ASC LIMIT 100')
      .all(threadId);
    res.json({ messages: rows });
  });

  app.post('/api/e2ee/messages', async (req, res) => {
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`e2ee:${ip}`, 40, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Message rate limit reached. Please wait a moment.' });
      }

      const body = req.body || {};
      const threadId = clamp(body.threadId, 80);
      if (
        !threadId ||
        !/^[a-zA-Z0-9_-]{4,80}$/.test(threadId) ||
        !body.ciphertext ||
        !body.iv ||
        !body.senderPublicKey ||
        !body.recipientPublicKey
      ) {
        return res.status(400).json({ error: 'Encrypted payload fields are required.' });
      }

      const id = `msg_${crypto.randomBytes(5).toString('hex')}`;
      const now = new Date().toISOString();
      const clientName = clamp(body.clientName || 'Website Visitor', 120);
      const clientEmail = body.clientEmail ? clamp(body.clientEmail, 180).toLowerCase() : null;

      db.prepare(
        `INSERT INTO encrypted_messages (id, thread_id, client_id, client_name, client_email, sender_role, ciphertext, iv, sender_public_key, recipient_public_key, fingerprint, algorithm, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        threadId,
        clamp(body.clientId || threadId, 80),
        clientName,
        clientEmail,
        'client',
        clamp(body.ciphertext, 16000),
        clamp(body.iv, 128),
        JSON.stringify(body.senderPublicKey),
        JSON.stringify(body.recipientPublicKey),
        clamp(body.fingerprint, 80),
        clamp(body.algorithm || 'ECDH-P256-AES-GCM-256', 64),
        now
      );

      db.prepare(
        'INSERT INTO analytics_events (id, client_id, event_type, section, label, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
        `ev_${crypto.randomBytes(5).toString('hex')}`,
        clamp(body.clientId || threadId, 80),
        'e2ee_message_sent',
        'live_chat',
        'Encrypted Client Message',
        JSON.stringify({ threadId }),
        now
      );

      await dispatchOwnerNotification({
        eventType: 'e2ee_message',
        clientEmail: clientEmail || undefined,
        clientName,
        subject: `[GROVIADS E2EE Chat] New encrypted message from ${clientName}`,
        fields: [
          { label: 'Sender', value: clientEmail ? `${clientName} (${clientEmail})` : clientName },
          { label: 'Thread ID', value: threadId },
          { label: 'Key Fingerprint', value: clamp(body.fingerprint, 80) },
          {
            label: 'Security Note',
            value: 'Message content is end-to-end encrypted in the browser before transmission.',
          },
        ],
        bodyText: [
          `A new end-to-end encrypted message was sent via GROVIADS Live Chat.`,
          `Sender: ${clientName} ${clientEmail ? `(${clientEmail})` : ''}`,
          `Thread ID: ${threadId}`,
          `Key Fingerprint: ${clamp(body.fingerprint, 80)}`,
          `Security Notice: Server stores ciphertext only.`,
        ].join('\n'),
      });

      const saved = db.prepare('SELECT * FROM encrypted_messages WHERE id = ?').get(id);
      return res.status(201).json({ message: saved });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send encrypted message.';
      return res.status(500).json({ error: message });
    }
  });

  // Analytics tracking
  app.post('/api/analytics/track', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`track:${ip}`, 120, 5 * 60 * 1000)) {
      return res.status(429).json({ ok: false });
    }
    const body = req.body || {};
    const eventType = clamp(body.eventType, 64);
    const section = clamp(body.section, 64);
    if (!eventType || !section) {
      return res.status(400).json({ error: 'eventType and section are required.' });
    }
    const id = `ev_${crypto.randomBytes(5).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO analytics_events (id, client_id, event_type, section, label, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      body.clientId ? clamp(body.clientId, 80) : null,
      eventType,
      section,
      clamp(body.label || eventType, 160),
      JSON.stringify(body.metadata || {}).slice(0, 1000),
      now
    );
    res.status(201).json({ ok: true, id });
  });

  // Server-Side Gemini AI Advisory Endpoints
  app.post('/api/ai/chat', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`ai:${ip}`, 30, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many AI requests. Please wait a moment.' });
    }
    const body = req.body || {};
    const message = clamp(body.message, 4000);
    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }
    const allowedModels = new Set<FreeChatModel>(['gemini-4-hydrogen', 'gemini-3.1-flash-lite']);
    const model: FreeChatModel = allowedModels.has(body.model)
      ? body.model
      : 'gemini-3.1-flash-lite';
    const allowedRoles = new Set<ChatRolePreset>([
      'strategist',
      'architect',
      'analyst',
      'concierge',
    ]);
    const rolePreset: ChatRolePreset = allowedRoles.has(body.rolePreset)
      ? body.rolePreset
      : 'strategist';
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (h: unknown): h is { role: 'user' | 'model'; text: string } =>
              Boolean(h) &&
              typeof h === 'object' &&
              ((h as { role?: string }).role === 'user' ||
                (h as { role?: string }).role === 'model') &&
              typeof (h as { text?: unknown }).text === 'string'
          )
          .slice(-24)
          .map((h: { role: 'user' | 'model'; text: string }) => ({
            role: h.role,
            text: h.text.slice(0, 4000),
          }))
      : [];

    try {
      const result = await runMultiTurnChat({
        history,
        message,
        rolePreset,
        model,
        thinkingDepth: body.thinkingDepth === 'high' ? 'high' : 'low',
      });
      res.json(result);
    } catch (error) {
      const normalized = normalizeGeminiError(error);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  app.post('/api/ai/search-grounding', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`ai:${ip}`, 30, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many AI requests. Please wait a moment.' });
    }
    const prompt = clamp(req.body?.prompt, 2000);
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }
    try {
      const result = await runSearchGroundedQuery(prompt);
      res.json(result);
    } catch (error) {
      const normalized = normalizeGeminiError(error);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  app.post('/api/ai/maps-grounding', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`ai:${ip}`, 30, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many AI requests. Please wait a moment.' });
    }
    const prompt = clamp(req.body?.prompt, 2000);
    if (!prompt) {
      return res.status(400).json({ error: 'Location query is required.' });
    }
    const lat = req.body?.latitude !== undefined ? Number(req.body.latitude) : undefined;
    const lng = req.body?.longitude !== undefined ? Number(req.body.longitude) : undefined;
    try {
      const result = await runMapsGroundedQuery({
        prompt,
        latitude: Number.isFinite(lat) ? lat : undefined,
        longitude: Number.isFinite(lng) ? lng : undefined,
      });
      res.json(result);
    } catch (error) {
      const normalized = normalizeGeminiError(error);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GROVIADS platform running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GROVIADS server:', err);
  process.exit(1);
});
