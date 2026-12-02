import { COMPANY_INFO } from '../data/groviadsProfile';
import { trackAnalyticsEvent } from '../utils/analytics';
import type { AppRoute } from '../utils/routing';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#090B10] text-slate-300 border-t border-white/[0.08]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/[0.08]">
          <div className="md:col-span-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="font-display text-2xl font-extrabold text-white tracking-tight mb-2 inline-block hover:text-[#7C9BFF] transition-colors"
            >
              {COMPANY_INFO.name}
            </a>
            <p className="text-sm text-[#7C9BFF] font-medium mb-3">{COMPANY_INFO.tagline}</p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {COMPANY_INFO.positioning}. Serving startups, growing businesses, and established
              organizations worldwide.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs">
            <p className="font-display text-sm font-semibold text-white mb-3">Pages</p>
            {[
              { route: '/' as AppRoute, label: 'Home Overview' },
              { route: '/services' as AppRoute, label: 'Services & Process' },
              { route: '/portfolio' as AppRoute, label: 'Solution Blueprints' },
              { route: '/ai-hub' as AppRoute, label: 'AI Advisory Hub' },
              { route: '/contact' as AppRoute, label: 'Project Enquiry Form' },
            ].map((item) => (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className="block text-slate-400 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs">
            <p className="font-display text-sm font-semibold text-white mb-3">Direct Contact</p>
            <p className="text-slate-400">
              Website: <span className="text-white font-medium">{COMPANY_INFO.website}</span>
            </p>
            <p className="text-slate-400 leading-relaxed">
              For more enquiries, send a WhatsApp message to{' '}
              <a
                href={COMPANY_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('whatsapp_enquiry_click', { location: 'footer' })}
                className="text-white hover:text-[#7C9BFF] underline underline-offset-4 decoration-[#7C9BFF]/60 whitespace-nowrap font-medium transition-colors"
              >
                {COMPANY_INFO.whatsappNumber}
              </a>
            </p>
            <p className="text-slate-400">
              Market Coverage: <span className="text-slate-200">{COMPANY_INFO.market}</span>
            </p>
            <p className="text-slate-400">
              Follow-Up Target: <span className="text-slate-200">{COMPANY_INFO.followUpSla}</span>
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} GROVIADS. All rights reserved.</p>
          <p>
            All service scopes, timelines, and deliverables are confirmed in writing prior to
            project commencement.
          </p>
        </div>
      </div>
    </footer>
  );
}
