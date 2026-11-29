import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { db } from './db';

export interface NotificationPayload {
  eventType:
    | 'new_lead'
    | 'appointment_booked'
    | 'appointment_updated'
    | 'payment_received'
    | 'e2ee_message'
    | 'returning_user_alert'
    | 'system_test';
  subject: string;
  bodyText: string;
  clientEmail?: string;
  clientName?: string;
  fields?: Array<{ label: string; value: string }>;
}

const KNOWN_SMTP_HOSTS: Record<string, { host: string; port: number; secure: boolean }> = {
  'gmail.com': { host: 'smtp.gmail.com', port: 465, secure: true },
  'googlemail.com': { host: 'smtp.gmail.com', port: 465, secure: true },
  'zoho.com': { host: 'smtp.zoho.com', port: 465, secure: true },
  'zohomail.in': { host: 'smtp.zoho.in', port: 465, secure: true },
  'outlook.com': { host: 'smtp-mail.outlook.com', port: 587, secure: false },
  'hotmail.com': { host: 'smtp-mail.outlook.com', port: 587, secure: false },
  'live.com': { host: 'smtp-mail.outlook.com', port: 587, secure: false },
  'yahoo.com': { host: 'smtp.mail.yahoo.com', port: 465, secure: true },
};

function isValidHostname(host: string): boolean {
  return Boolean(host) && !host.includes('@') && !/\s/.test(host) && host.includes('.');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildHtmlEmail(payload: NotificationPayload, companyEmail: string): string {
  const rows =
    payload.fields && payload.fields.length > 0
      ? payload.fields
          .map(
            (f) => `
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;width:180px;vertical-align:top;font-size:13px;">${escapeHtml(f.label)}</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#334155;font-size:13px;white-space:pre-wrap;">${escapeHtml(f.value)}</td>
          </tr>`
          )
          .join('')
      : `<tr><td style="padding:14px;color:#334155;font-size:13px;white-space:pre-wrap;">${escapeHtml(payload.bodyText)}</td></tr>`;

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:#0b1215;color:#ffffff;padding:20px 24px;">
          <div style="font-size:12px;letter-spacing:0.08em;color:#60a5fa;font-weight:700;text-transform:uppercase;">GROVIADS Notification</div>
          <div style="font-size:18px;font-weight:700;margin-top:6px;">${escapeHtml(payload.subject)}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 24px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">
            ${rows}
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
          GROVIADS — Business Growth &amp; Technology Solutions · ${escapeHtml(companyEmail)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

const PRIMARY_CONTACT_EMAIL = 'deepakss7321@gmail.com';

export function getNotificationConfig() {
  const ownerEmail = PRIMARY_CONTACT_EMAIL;
  const companyEmail = PRIMARY_CONTACT_EMAIL;

  const resendApiKey = process.env.RESEND_API_KEY?.trim() || '';
  const resendFrom =
    process.env.RESEND_FROM?.trim() || 'GROVIADS Notifications <onboarding@resend.dev>';

  const web3FormsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim() || '';

  const rawSmtpHost = process.env.SMTP_HOST?.trim() || '';
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const smtpPass = process.env.SMTP_PASS?.trim() || '';
  let smtpHost = isValidHostname(rawSmtpHost) ? rawSmtpHost : '';
  let smtpPort = Number(process.env.SMTP_PORT || '587');
  let smtpSecure = smtpPort === 465;

  // Smart fallback: if SMTP_USER is a known email provider and SMTP_HOST was omitted or misconfigured as an email
  if (!smtpHost && smtpUser.includes('@')) {
    const domain = smtpUser.split('@')[1]?.toLowerCase();
    const inferred = domain ? KNOWN_SMTP_HOSTS[domain] : undefined;
    if (inferred) {
      smtpHost = inferred.host;
      if (!process.env.SMTP_PORT) {
        smtpPort = inferred.port;
        smtpSecure = inferred.secure;
      }
    }
  }

  const smtpFrom =
    process.env.SMTP_FROM?.trim() ||
    (smtpUser.includes('@')
      ? `GROVIADS Notifications <${smtpUser}>`
      : `GROVIADS Notifications <${companyEmail}>`);

  const smtpConfigured = Boolean(isValidHostname(smtpHost) && smtpUser && smtpPass);
  const resendConfigured = Boolean(resendApiKey);
  const web3FormsConfigured = Boolean(web3FormsKey);
  const serverEmailConfigured = resendConfigured || web3FormsConfigured || smtpConfigured;

  return {
    ownerEmail,
    companyEmail,
    resendApiKey,
    resendFrom,
    resendConfigured,
    web3FormsKey,
    web3FormsConfigured,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    smtpFrom,
    smtpConfigured,
    serverEmailConfigured,
  };
}

async function postResendEmail(
  apiKey: string,
  body: {
    from: string;
    to: string[];
    reply_to: string;
    subject: string;
    text: string;
    html: string;
  }
): Promise<{ ok: boolean; status: number; errText: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (res.ok) {
      return { ok: true, status: res.status, errText: '' };
    }
    const errText = await res.text().catch(() => '');
    return { ok: false, status: res.status, errText: errText.slice(0, 240) };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaResend(
  cfg: ReturnType<typeof getNotificationConfig>,
  payload: NotificationPayload,
  html: string
): Promise<void> {
  const toList = [cfg.ownerEmail];
  if (cfg.companyEmail && cfg.companyEmail.toLowerCase() !== cfg.ownerEmail.toLowerCase()) {
    toList.push(cfg.companyEmail);
  }
  const replyTo = payload.clientEmail || cfg.companyEmail;
  const fallbackFrom = 'GROVIADS Notifications <onboarding@resend.dev>';

  // Attempt 1: configured sender + full recipient list
  const first = await postResendEmail(cfg.resendApiKey, {
    from: cfg.resendFrom,
    to: toList,
    reply_to: replyTo,
    subject: payload.subject,
    text: payload.bodyText,
    html,
  });
  if (first.ok) return;

  // Attempt 2: If custom domain isn't verified in Resend yet (403), retry with Resend's verified onboarding sender
  const alreadyUsingOnboarding =
    cfg.resendFrom.toLowerCase().includes('onboarding@resend.dev') && toList.length === 1;
  if (first.status === 403 && !alreadyUsingOnboarding) {
    const second = await postResendEmail(cfg.resendApiKey, {
      from: fallbackFrom,
      to: [cfg.ownerEmail],
      reply_to: replyTo,
      subject: payload.subject,
      text: payload.bodyText,
      html,
    });
    if (second.ok) return;

    if (cfg.companyEmail && cfg.companyEmail.toLowerCase() !== cfg.ownerEmail.toLowerCase()) {
      const third = await postResendEmail(cfg.resendApiKey, {
        from: fallbackFrom,
        to: [cfg.companyEmail],
        reply_to: replyTo,
        subject: payload.subject,
        text: payload.bodyText,
        html,
      });
      if (third.ok) return;
    }

    throw new Error(`Resend HTTP ${second.status}: ${second.errText}`);
  }

  throw new Error(`Resend HTTP ${first.status}: ${first.errText}`);
}

async function sendViaWeb3Forms(
  cfg: ReturnType<typeof getNotificationConfig>,
  payload: NotificationPayload
): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const bodyObj: Record<string, string> = {
      access_key: cfg.web3FormsKey,
      subject: payload.subject,
      from_name: payload.clientName || 'GROVIADS Website',
      replyto: payload.clientEmail || cfg.companyEmail,
      message: payload.bodyText,
    };
    if (payload.fields) {
      for (const f of payload.fields) {
        bodyObj[f.label] = f.value;
      }
    }
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(bodyObj),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string };
    if (!res.ok || !data.success) {
      throw new Error(data.message || `Web3Forms HTTP ${res.status}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaSmtp(
  cfg: ReturnType<typeof getNotificationConfig>,
  payload: NotificationPayload,
  html: string
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 8000,
    auth: {
      user: cfg.smtpUser,
      pass: cfg.smtpPass,
    },
  });

  const recipients = [cfg.ownerEmail];
  if (cfg.companyEmail && cfg.companyEmail.toLowerCase() !== cfg.ownerEmail.toLowerCase()) {
    recipients.push(cfg.companyEmail);
  }

  await transporter.sendMail({
    from: cfg.smtpFrom,
    to: recipients.join(', '),
    replyTo: payload.clientEmail || cfg.companyEmail,
    subject: payload.subject,
    text: payload.bodyText,
    html,
  });

  if (payload.clientEmail) {
    await transporter
      .sendMail({
        from: cfg.smtpFrom,
        to: payload.clientEmail,
        replyTo: cfg.companyEmail,
        subject: `GROVIADS Confirmation: ${payload.subject.replace(/^\[GROVIADS[^\]]*\]\s*/, '')}`,
        text: `${payload.bodyText}\n\n---\nGROVIADS — Business Growth & Technology Solutions\nWebsite: https://groviads.com | Email: ${cfg.companyEmail}\nWe aim to follow up within 24 hours.`,
      })
      .catch(() => {
        // Do not fail owner notification if client auto-reply bounces
      });
  }
}

export async function dispatchOwnerNotification(payload: NotificationPayload) {
  const cfg = getNotificationConfig();
  const id = `ntf_${crypto.randomBytes(6).toString('hex')}`;
  const createdAt = new Date().toISOString();

  let deliveryMode: 'resend' | 'web3forms' | 'smtp' | 'formsubmit' | 'outbox_log' = 'outbox_log';
  let deliveryStatus: 'sent' | 'activation_sent' | 'queued_outbox' | 'failed' = 'queued_outbox';
  let errorMessage: string | null = null;

  const html = buildHtmlEmail(payload, cfg.companyEmail);

  const channels: Array<{
    name: 'resend' | 'smtp' | 'web3forms';
    enabled: boolean;
    send: () => Promise<void>;
  }> = [
    {
      name: 'resend',
      enabled: cfg.resendConfigured,
      send: () => sendViaResend(cfg, payload, html),
    },
    {
      name: 'smtp',
      enabled: cfg.smtpConfigured,
      send: () => sendViaSmtp(cfg, payload, html),
    },
    {
      name: 'web3forms',
      enabled: cfg.web3FormsConfigured,
      send: () => sendViaWeb3Forms(cfg, payload),
    },
  ];

  const activeChannels = channels.filter((c) => c.enabled);
  const errors: string[] = [];

  for (const ch of activeChannels) {
    try {
      await ch.send();
      deliveryMode = ch.name;
      deliveryStatus = 'sent';
      errorMessage = null;
      break;
    } catch (err) {
      deliveryMode = ch.name;
      deliveryStatus = 'failed';
      errors.push(`${ch.name}: ${err instanceof Error ? err.message : 'delivery error'}`);
    }
  }

  if (deliveryStatus === 'failed' && errors.length > 0) {
    errorMessage = errors.join(' | ');
  }

  db.prepare(
    `INSERT INTO email_notifications (id, recipient, cc_recipient, event_type, subject, body_text, delivery_mode, delivery_status, error_message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    cfg.ownerEmail,
    cfg.companyEmail,
    payload.eventType,
    payload.subject,
    payload.bodyText,
    deliveryMode,
    deliveryStatus,
    errorMessage,
    createdAt
  );

  return {
    id,
    recipient: cfg.companyEmail,
    deliveryMode,
    deliveryStatus,
    requiresClientEmailBridge: deliveryStatus !== 'sent',
    createdAt,
  };
}
