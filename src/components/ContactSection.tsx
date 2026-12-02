import { Bot, CheckCircle2, Clock, Lock, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { COMPANY_INFO, COUNTRIES, SERVICE_CATEGORIES } from '../data/groviadsProfile';
import { trackAnalyticsEvent } from '../utils/analytics';
import { validateLeadForm } from '../utils/validation';
import { GlobalPresenceMap } from './GlobalPresenceMap';

interface SubmittedEnquiryReceipt {
  leadId: string;
  name: string;
  email: string;
  country: string;
  phone: string;
  serviceInterest: string;
  challenges: string;
  notifiedTo: string;
  submittedAt: string;
  emailDeliveryState: 'sent' | 'activation_sent' | 'manual_backup';
}

interface ContactSectionProps {
  clientId: string;
  preselectedService?: string | null;
  selectedScopeServices: string[];
  mapsApiKey?: string;
  onLeadSubmitted: (lead: { name: string; email: string; serviceInterest: string }) => void;
  onClearScope?: () => void;
  onOpenChat: () => void;
  onOpenAiHub?: () => void;
}

const RECENT_ENQUIRIES_KEY = 'groviads_recent_enquiries_v1';

/** Always extracts a safe display string so React never receives a raw object as a child (Error #31). */
function safeErrorText(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || fallback;
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message.trim();
      }
    }
  }
  return fallback;
}

function sanitizeFieldErrors(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const msg = safeErrorText(v, '');
    if (msg) result[k] = msg;
  }
  return result;
}

function loadRecentEnquiries(): SubmittedEnquiryReceipt[] {
  try {
    const raw = localStorage.getItem(RECENT_ENQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SubmittedEnquiryReceipt => Boolean(item && typeof item.leadId === 'string'))
      .slice(0, 5);
  } catch {
    return [];
  }
}

function saveRecentEnquiry(receipt: SubmittedEnquiryReceipt): SubmittedEnquiryReceipt[] {
  const next = [receipt, ...loadRecentEnquiries().filter((item) => item.leadId !== receipt.leadId)].slice(
    0,
    5
  );
  try {
    localStorage.setItem(RECENT_ENQUIRIES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

function buildWhatsAppHref(receipt: SubmittedEnquiryReceipt): string {
  const message = [
    `Hello GROVIADS, I just submitted a project enquiry (${receipt.leadId}).`,
    `Name: ${receipt.name}`,
    `Email: ${receipt.email}`,
    `Country: ${receipt.country}`,
    `Phone / WhatsApp: ${receipt.phone}`,
    `Service: ${receipt.serviceInterest}`,
    `Details: ${receipt.challenges}`,
  ].join('\n');
  return `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(message)}`;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function forwardEnquiryViaFormSubmit(payload: {
  leadId: string;
  name: string;
  email: string;
  country: string;
  phone: string;
  serviceInterest: string;
  challenges: string;
}): Promise<'sent' | 'activation_sent' | 'manual_backup'> {
  try {
    const res = await fetchWithTimeout(
      `https://formsubmit.co/ajax/${COMPANY_INFO.email}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          country: payload.country,
          service: payload.serviceInterest,
          message: payload.challenges,
          reference_id: payload.leadId,
          _subject: `[GROVIADS New Enquiry] ${payload.name} — ${payload.serviceInterest}`,
          _replyto: payload.email,
          _template: 'table',
          _captcha: 'false',
        }),
      },
      45000
    );

    const rawText = await res.text().catch(() => '');
    let data: { success?: boolean | string; message?: string } = {};
    try {
      data = JSON.parse(rawText) as { success?: boolean | string; message?: string };
    } catch {
      return res.ok ? 'sent' : 'manual_backup';
    }

    const msgLower = typeof data.message === 'string' ? data.message.toLowerCase() : '';
    if (msgLower.includes('activat')) {
      return 'activation_sent';
    }
    if (res.ok && (data.success === true || data.success === 'true')) {
      return 'sent';
    }
    return 'manual_backup';
  } catch {
    return 'manual_backup';
  }
}

export function ContactSection({
  clientId,
  preselectedService,
  selectedScopeServices,
  mapsApiKey,
  onLeadSubmitted,
  onClearScope,
  onOpenChat,
  onOpenAiHub,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('India');
  const [phone, setPhone] = useState('');
  const [serviceInterest, setServiceInterest] = useState(SERVICE_CATEGORIES[0].title);
  const [challenges, setChallenges] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [submittedConfirmation, setSubmittedConfirmation] =
    useState<SubmittedEnquiryReceipt | null>(null);
  const [recentEnquiries, setRecentEnquiries] = useState<SubmittedEnquiryReceipt[]>(() =>
    loadRecentEnquiries()
  );

  const formTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!preselectedService) return;
    const matched = SERVICE_CATEGORIES.find((s) => s.title === preselectedService);
    if (matched) {
      setServiceInterest(matched.title);
    } else {
      setChallenges((prev) =>
        prev.trim() ? prev : `Project focus: ${preselectedService}. `
      );
    }
  }, [preselectedService]);

  useEffect(() => {
    if (selectedScopeServices.length === 0) return;
    const matched = SERVICE_CATEGORIES.find((s) => s.title === selectedScopeServices[0]);
    if (matched) setServiceInterest(matched.title);
    if (selectedScopeServices.length > 1) {
      setChallenges((prev) =>
        prev.trim()
          ? prev
          : `Interested in combined scope: ${selectedScopeServices.join(', ')}. `
      );
    }
  }, [selectedScopeServices]);

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formBannerError) setFormBannerError(null);
  };

  const focusFirstErrorField = (fieldErrors: Record<string, string>) => {
    const fieldOrder: Array<[string, string]> = [
      ['name', 'lead-name'],
      ['email', 'lead-email'],
      ['country', 'lead-country'],
      ['phone', 'lead-phone'],
      ['serviceInterest', 'lead-service'],
      ['challenges', 'lead-challenges'],
    ];
    for (const [key, domId] of fieldOrder) {
      if (fieldErrors[key]) {
        const el = document.getElementById(domId);
        if (el) {
          el.focus();
          break;
        }
      }
    }
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const finalizeReceipt = (receipt: SubmittedEnquiryReceipt) => {
    setSubmittedConfirmation(receipt);
    setRecentEnquiries(saveRecentEnquiry(receipt));
    onLeadSubmitted({
      name: receipt.name,
      email: receipt.email,
      serviceInterest: receipt.serviceInterest,
    });
    setName('');
    setEmail('');
    setPhone('');
    setChallenges('');
    setErrors({});
    setFormBannerError(null);
    requestAnimationFrame(() => {
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleClearRecent = () => {
    setRecentEnquiries([]);
    try {
      localStorage.removeItem(RECENT_ENQUIRIES_KEY);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormBannerError(null);

    const payload = {
      name: name.trim(),
      email: email.trim(),
      country: country.trim(),
      phone: phone.trim(),
      serviceInterest: serviceInterest.trim(),
      challenges: challenges.trim(),
    };

    const check = validateLeadForm(payload);
    if (!check.valid) {
      setErrors(check.errors);
      setFormBannerError('Please fix the highlighted fields below before submitting your enquiry.');
      focusFirstErrorField(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    let leadId = `ld_${Date.now().toString(36)}`;
    let submittedAt = new Date().toISOString();
    let serverEmailHandled = false;
    let emailDeliveryState: 'sent' | 'activation_sent' | 'manual_backup' = 'sent';

    try {
      // Step 1: Attempt primary backend persistence & server-side email dispatch
      try {
        const res = await fetchWithTimeout(
          '/api/leads',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              clientId,
              ...payload,
            }),
          },
          10000
        );

        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');

        if (isJson) {
          const data = (await res.json()) as Record<string, unknown>;

          // Only treat HTTP 400 with field validation errors as a user input error
          if (res.status === 400) {
            const fieldErrs = sanitizeFieldErrors(data.errors);
            if (Object.keys(fieldErrs).length > 0) {
              setErrors(fieldErrs);
              focusFirstErrorField(fieldErrs);
            }
            setFormBannerError(
              safeErrorText(
                data.error ?? data,
                'Please verify your enquiry details and try again.'
              )
            );
            return;
          }

          if (res.status === 429) {
            setFormBannerError(
              safeErrorText(
                data.error ?? data,
                'Too many enquiries submitted recently. Please wait a few minutes and try again.'
              )
            );
            return;
          }

          if (res.ok && data.lead && typeof data.lead === 'object') {
            const leadObj = data.lead as Record<string, unknown>;
            if (typeof leadObj.id === 'string' && leadObj.id) leadId = leadObj.id;
            if (typeof leadObj.created_at === 'string' && leadObj.created_at) {
              submittedAt = leadObj.created_at;
            }
            const notif =
              data.notification && typeof data.notification === 'object'
                ? (data.notification as Record<string, unknown>)
                : null;
            const notifRecipient =
              typeof notif?.recipient === 'string' ? notif.recipient.trim().toLowerCase() : '';
            if (
              notifRecipient === COMPANY_INFO.email.toLowerCase() &&
              notif?.deliveryStatus === 'sent'
            ) {
              serverEmailHandled = true;
              emailDeliveryState = 'sent';
            }
          }
          // Note: For 404 / 405 / 5xx edge-router JSON errors (e.g. static site hosting returning { error: { code, message } }),
          // fall through cleanly to Step 2 so the client's enquiry is still emailed directly to deepakss7321@gmail.com!
        }
      } catch {
        // Network error or timeout contacting /api/leads — proceed to Step 2 email bridge
      }

      // Step 2: If server-side email wasn't dispatched (static host or server mail failure),
      // forward the client's full enquiry directly to deepakss7321@gmail.com via FormSubmit AJAX.
      if (!serverEmailHandled) {
        emailDeliveryState = await forwardEnquiryViaFormSubmit({
          leadId,
          ...payload,
        });
      }

      finalizeReceipt({
        leadId,
        ...payload,
        notifiedTo: COMPANY_INFO.email,
        submittedAt,
        emailDeliveryState,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAFBFD]">
      {/* Dedicated Multi-Color Modern Dark Header */}
      <section className="relative overflow-hidden bg-[#090B10] text-white border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-[#2B4EFF]/22 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-1/4 w-80 h-80 rounded-full bg-[#0D9488]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full bg-[#EA580C]/16 blur-3xl"
        />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <p className="text-xs font-mono text-[#5EEAD4] mb-3 tracking-wide">
            GROVIADS / Project Enquiry &amp; Business Assessment
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1
                className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Tell us your business goals and technical challenges
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-4 leading-relaxed">
                Submit your project details directly—no account or registration required. Every
                enquiry is sent directly to our advisory desk and receives a response within 24
                hours.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2B4EFF] hover:bg-[#1E3CE0] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto shadow-lg shadow-[#2B4EFF]/25 transition-colors"
            >
              <Lock className="w-4 h-4" />
              Open E2EE Live Chat
            </button>
          </div>
        </div>
      </section>

      <section id="contact" className="py-14 lg:py-20 border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            {/* Left Guidance Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2E7F0] p-6 space-y-5 shadow-sm">
                <div className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0D9488] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#090B10]">Direct Advisory Contact</p>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                      For more enquiries, send a WhatsApp message to{' '}
                      <a
                        href={COMPANY_INFO.whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackAnalyticsEvent('whatsapp_enquiry_click', { location: 'contact_card' })
                        }
                        className="text-[#0F766E] font-semibold hover:underline whitespace-nowrap"
                      >
                        {COMPANY_INFO.whatsappNumber}
                      </a>{' '}
                      · Advisory follow-up {COMPANY_INFO.followUpSla.toLowerCase()}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#E2E7F0]/70">
                  <p className="text-xs font-semibold text-[#090B10] mb-1">
                    Why we ask for these details
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Your country and service focus help us assign the right marketing, software, or
                    business intelligence specialist and prepare relevant ideas before replying.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#E2E7F0]/70">
                  <p className="text-xs font-semibold text-[#090B10] mb-1">Privacy Notice</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Information submitted here is used solely to evaluate your project and respond
                    to your enquiry. We never sell or share client data with third parties.
                  </p>
                </div>
              </div>

              {onOpenAiHub && (
                <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#C2410C] font-semibold">
                      Instant Scoping &amp; Live Grounding
                    </p>
                    <p className="text-sm font-semibold text-[#090B10] mt-1">
                      Need immediate architecture or market research ideas?
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAiHub}
                      className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] transition-colors cursor-pointer"
                    >
                      <Bot className="w-4 h-4" />
                      Open GROVIADS AI Hub →
                    </button>
                  </div>
                </div>
              )}

              {recentEnquiries.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#E2E7F0] p-5 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#090B10] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#2B4EFF]" />
                      Your Recent Enquiries
                    </p>
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {recentEnquiries.map((item) => (
                      <div
                        key={item.leadId}
                        className="rounded-xl bg-[#FAFBFD] border border-[#E2E7F0] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#090B10] truncate">
                            {item.serviceInterest}
                          </span>
                          <span className="font-mono text-[11px] text-[#2B4EFF] shrink-0">
                            {item.leadId}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5 truncate">
                          {item.name} · {item.email}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Enquiry Form Column */}
            <div className="lg:col-span-7" ref={formTopRef}>
              <div className="bg-white rounded-2xl border border-[#E2E7F0] overflow-hidden shadow-sm">
                <div className="prism-hairline" aria-hidden="true" />
                <div className="p-6 sm:p-8">
                  {selectedScopeServices.length > 0 && (
                    <div className="mb-6 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 flex items-start justify-between gap-3">
                      <div className="text-xs text-slate-700 leading-relaxed">
                        <span className="font-semibold text-[#090B10]">Shortlisted Scope:</span>{' '}
                        {selectedScopeServices.join(' · ')}
                      </div>
                      {onClearScope && (
                        <button
                          type="button"
                          onClick={onClearScope}
                          aria-label="Clear shortlisted services"
                          className="text-slate-500 hover:text-[#090B10] shrink-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {submittedConfirmation && (
                    <div
                      role="status"
                      className="mb-6 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 text-sm text-slate-800"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                          <div className="space-y-1.5">
                            <p className="font-semibold text-teal-950">
                              Thank you, {submittedConfirmation.name}. Your enquiry (
                              <span className="font-mono">{submittedConfirmation.leadId}</span>) has
                              been submitted.
                            </p>
                            <p className="text-xs text-teal-900 leading-relaxed">
                              Service requested:{' '}
                              <span className="font-semibold">
                                {submittedConfirmation.serviceInterest}
                              </span>
                              . The GROVIADS team will contact you at{' '}
                              <span className="font-semibold">{submittedConfirmation.email}</span>{' '}
                              within 24 hours.
                            </p>
                            {submittedConfirmation.emailDeliveryState !== 'manual_backup' && (
                              <p className="text-xs text-teal-800">
                                For more enquiries, send a WhatsApp message to{' '}
                                <a
                                  href={COMPANY_INFO.whatsappHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold underline underline-offset-2 hover:text-teal-950 whitespace-nowrap"
                                >
                                  {COMPANY_INFO.whatsappNumber}
                                </a>
                                .
                              </p>
                            )}
                            {submittedConfirmation.emailDeliveryState === 'manual_backup' && (
                              <div className="pt-1">
                                <a
                                  href={buildWhatsAppHref(submittedConfirmation)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B4EFF] underline underline-offset-4 hover:text-[#1E3CE0]"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  For more enquiries, send a WhatsApp message to{' '}
                                  {COMPANY_INFO.whatsappNumber} →
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Dismiss confirmation"
                          onClick={() => setSubmittedConfirmation(null)}
                          className="text-teal-700 hover:text-teal-950 shrink-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {formBannerError && (
                    <div
                      role="alert"
                      className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                      {formBannerError}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="lead-name"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="lead-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          maxLength={120}
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            clearFieldError('name');
                          }}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? 'lead-name-error' : undefined}
                          placeholder="e.g. Rohan Sharma"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] placeholder:text-slate-400 focus:outline-none transition-colors ${
                            errors.name
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                          }`}
                        />
                        {errors.name && (
                          <p id="lead-name-error" className="text-xs text-red-600 mt-1">
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="lead-email"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="lead-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          maxLength={180}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearFieldError('email');
                          }}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'lead-email-error' : undefined}
                          placeholder="you@company.com"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] placeholder:text-slate-400 focus:outline-none transition-colors ${
                            errors.email
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                          }`}
                        />
                        {errors.email && (
                          <p id="lead-email-error" className="text-xs text-red-600 mt-1">
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="lead-country"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Country *
                        </label>
                        <select
                          id="lead-country"
                          name="country"
                          value={country}
                          onChange={(e) => {
                            setCountry(e.target.value);
                            clearFieldError('country');
                          }}
                          aria-invalid={Boolean(errors.country)}
                          aria-describedby={errors.country ? 'lead-country-error' : undefined}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] bg-white focus:outline-none transition-colors ${
                            errors.country
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                          }`}
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        {errors.country && (
                          <p id="lead-country-error" className="text-xs text-red-600 mt-1">
                            {errors.country}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="lead-phone"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Phone or WhatsApp Number *
                        </label>
                        <input
                          id="lead-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          maxLength={40}
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            clearFieldError('phone');
                          }}
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? 'lead-phone-error' : undefined}
                          placeholder="+91 98765 43210"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] placeholder:text-slate-400 focus:outline-none transition-colors ${
                            errors.phone
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                          }`}
                        />
                        {errors.phone && (
                          <p id="lead-phone-error" className="text-xs text-red-600 mt-1">
                            {errors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="lead-service"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Service of Interest *
                      </label>
                      <select
                        id="lead-service"
                        name="serviceInterest"
                        value={serviceInterest}
                        onChange={(e) => {
                          setServiceInterest(e.target.value);
                          clearFieldError('serviceInterest');
                        }}
                        aria-invalid={Boolean(errors.serviceInterest)}
                        aria-describedby={errors.serviceInterest ? 'lead-service-error' : undefined}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] bg-white focus:outline-none transition-colors ${
                          errors.serviceInterest
                            ? 'border-red-400 focus:border-red-600'
                            : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                        }`}
                      >
                        {SERVICE_CATEGORIES.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.index}. {s.title}
                          </option>
                        ))}
                      </select>
                      {errors.serviceInterest && (
                        <p id="lead-service-error" className="text-xs text-red-600 mt-1">
                          {errors.serviceInterest}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="lead-challenges"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Business Challenges &amp; Goals *
                        </label>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {challenges.trim().length} / 2000
                        </span>
                      </div>
                      <textarea
                        id="lead-challenges"
                        name="challenges"
                        rows={4}
                        maxLength={2000}
                        value={challenges}
                        onChange={(e) => {
                          setChallenges(e.target.value);
                          clearFieldError('challenges');
                        }}
                        aria-invalid={Boolean(errors.challenges)}
                        aria-describedby={errors.challenges ? 'lead-challenges-error' : undefined}
                        placeholder="Briefly describe what you want to achieve, current bottlenecks, and ideal timeline..."
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#090B10] placeholder:text-slate-400 focus:outline-none transition-colors ${
                          errors.challenges
                            ? 'border-red-400 focus:border-red-600'
                            : 'border-[#CBD5E1] focus:border-[#2B4EFF]'
                        }`}
                      />
                      {errors.challenges && (
                        <p id="lead-challenges-error" className="text-xs text-red-600 mt-1">
                          {errors.challenges}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-xs text-slate-500">
                        Direct inbox delivery · 24-hour advisory response SLA
                      </p>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2B4EFF] hover:bg-[#1E3CE0] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                      >
                        <Send className="w-4 h-4" />
                        {submitting ? 'Submitting Enquiry...' : 'Submit Project Enquiry'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14">
            <GlobalPresenceMap apiKey={mapsApiKey} />
          </div>
        </div>
      </section>
    </div>
  );
}
