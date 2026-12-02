declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA4_ID_PATTERN = /^G-[A-Z0-9]{6,20}$/i;

let configuredMeasurementId: string | null = null;
let lastTrackedPath: string | null = null;

function ensureGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  return window.gtag;
}

/**
 * Initializes direct Google Analytics 4 (gtag.js) when a valid GA4 Measurement ID
 * (G-XXXXXXXXXX) is provided via build-time VITE_GA_MEASUREMENT_ID or runtime /api/bootstrap.
 * Works seamlessly alongside the Google Tag Manager container (GTM-5HJZQQHX) in index.html.
 */
export function initGoogleAnalytics(runtimeMeasurementId?: string): string | null {
  if (typeof window === 'undefined') return null;

  const candidate = (
    runtimeMeasurementId ||
    import.meta.env.VITE_GA_MEASUREMENT_ID ||
    ''
  ).trim();

  if (!GA4_ID_PATTERN.test(candidate)) {
    return configuredMeasurementId;
  }

  if (configuredMeasurementId === candidate) {
    return configuredMeasurementId;
  }

  const gtag = ensureGtag();

  const scriptId = `ga4-gtag-${candidate}`;
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(candidate)}`;
    document.head.appendChild(script);
  }

  gtag('js', new Date());
  gtag('config', candidate, {
    send_page_view: false,
    anonymize_ip: true,
  });

  configuredMeasurementId = candidate;

  // Immediately flush the current route page_view if GA4 initialized after first mount
  if (lastTrackedPath) {
    gtag('event', 'page_view', {
      page_path: lastTrackedPath,
      page_title: document.title,
      page_location: window.location.href,
      send_to: candidate,
    });
  }

  return configuredMeasurementId;
}

/**
 * Sends a SPA page_view event to Google Analytics 4 / Google Tag Manager.
 */
export function trackPageView(path: string, title: string): void {
  if (typeof window === 'undefined') return;
  if (lastTrackedPath === path) return;
  lastTrackedPath = path;

  const gtag = ensureGtag();
  gtag('event', 'page_view', {
    page_path: path,
    page_title: title,
    page_location: window.location.href,
  });
}

/**
 * Sends a privacy-safe custom event to Google Analytics 4 / Google Tag Manager.
 * Never pass PII (emails, phone numbers, full names) in params.
 */
export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined' || !eventName) return;
  const gtag = ensureGtag();

  const cleanParams: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value;
      }
    }
  }

  gtag('event', eventName, cleanParams);
}

/**
 * Fires the standard GA4 `generate_lead` conversion event (without PII).
 */
export function trackLeadSubmission(serviceInterest: string): void {
  trackAnalyticsEvent('generate_lead', {
    service_interest: serviceInterest,
    lead_source: 'website_enquiry_form',
  });
}
