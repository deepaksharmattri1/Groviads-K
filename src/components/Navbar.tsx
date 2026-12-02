import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../utils/routing';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenEnquiry: () => void;
}

const NAV_LINKS: { route: AppRoute; label: string; accentClass: string }[] = [
  { route: '/services', label: 'Services', accentClass: 'decoration-[#F97316]' },
  { route: '/portfolio', label: 'Portfolio', accentClass: 'decoration-[#2B4EFF]' },
  { route: '/ai-hub', label: 'AI Hub', accentClass: 'decoration-[#0D9488]' },
  { route: '/contact', label: 'Enquiry', accentClass: 'decoration-[#2B4EFF]' },
];

export function Navbar({ currentRoute, onNavigate, onOpenEnquiry }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleRouteClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E2E7F0]">
      <div className="h-[2.5px] w-full prism-hairline" aria-hidden="true" />
      <div className="max-w-[1280px] mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single clean text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleRouteClick('/');
          }}
          className="font-display text-xl font-extrabold tracking-tight text-[#090B10] hover:text-[#2B4EFF] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2B4EFF]"
        >
          GROVIADS
        </a>

        {/* Zone 2: Concise single-line multi-page navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleRouteClick(item.route);
                }}
                className={`transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? `text-[#090B10] font-semibold underline underline-offset-8 ${item.accentClass} decoration-2`
                    : 'hover:text-[#090B10] hover:underline underline-offset-8 decoration-slate-300 decoration-2'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary enquiry CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenEnquiry();
            }}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#090B10] hover:bg-[#2B4EFF] rounded-lg transition-all duration-150 hover:-translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B4EFF]"
          >
            Send Enquiry
          </button>
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E2E7F0] text-slate-700 hover:bg-[#F1F4FA] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#E2E7F0] px-4 py-4 space-y-1.5 shadow-lg">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleRouteClick('/');
            }}
            className={`block py-2.5 px-3 rounded-lg text-sm font-medium ${
              currentRoute === '/'
                ? 'bg-[#EEF2FF] text-[#2B4EFF] font-semibold'
                : 'text-slate-700 hover:bg-[#FAFBFD]'
            }`}
          >
            Home
          </a>
          {NAV_LINKS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleRouteClick(item.route);
                }}
                className={`block py-2.5 px-3 rounded-lg text-sm font-medium ${
                  active
                    ? 'bg-[#EEF2FF] text-[#2B4EFF] font-semibold'
                    : 'text-slate-700 hover:bg-[#FAFBFD]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenEnquiry();
            }}
            className="w-full mt-2 py-3 px-4 rounded-lg text-sm font-semibold text-white bg-[#2B4EFF] hover:bg-[#1E3CE0] transition-colors cursor-pointer"
          >
            Send Project Enquiry
          </button>
        </div>
      )}
    </header>
  );
}
