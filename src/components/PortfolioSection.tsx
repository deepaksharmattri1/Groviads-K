import { ArrowRight, ArrowUpRight, CheckCircle2, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  PILLARS,
  PORTFOLIO_BLUEPRINTS,
  type PillarKey,
  type PortfolioBlueprint,
} from '../data/groviadsProfile';
import { BlueprintAnimatedSchematic } from './ArchitecturalGraphics';

interface PortfolioSectionProps {
  onBookForBlueprint: (serviceTitle: string) => void;
  onTrackEvent: (eventType: string, section: string, label: string) => void;
}

const PORTFOLIO_ATELIER_IMAGE = '/src/assets/images/portfolio_design_atelier_1796193789231.jpg';

const PILLAR_TEXT: Record<PillarKey, string> = {
  growth: 'text-[#EA580C]',
  technology: 'text-[#2B4EFF]',
  intelligence: 'text-[#0D9488]',
};

export function PortfolioSection({ onBookForBlueprint, onTrackEvent }: PortfolioSectionProps) {
  const [filter, setFilter] = useState<'all' | PillarKey>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBlueprint, setActiveBlueprint] = useState<PortfolioBlueprint | null>(null);
  const [atelierImgFailed, setAtelierImgFailed] = useState(false);

  const industries = useMemo(
    () => Array.from(new Set(PORTFOLIO_BLUEPRINTS.map((b) => b.industry))),
    []
  );

  const items = useMemo(() => {
    return PORTFOLIO_BLUEPRINTS.filter((b) => {
      if (filter !== 'all' && b.pillar !== filter) return false;
      if (industryFilter !== 'all' && b.industry !== industryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          b.solution.toLowerCase().includes(q) ||
          b.architectureStack.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [filter, industryFilter, searchQuery]);

  const handleFilterChange = (next: 'all' | PillarKey) => {
    setFilter(next);
    onTrackEvent('portfolio_filter', 'portfolio', `Filter: ${next}`);
  };

  const isDefaultView = filter === 'all' && industryFilter === 'all' && !searchQuery.trim();

  return (
    <div className="bg-[#FAFBFD]">
      {/* Editorial Atelier Page Header */}
      <section className="bg-[#090B10] text-white border-b border-white/[0.08] relative overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-[#7C9BFF] mb-3">
                  GROVIADS · Portfolio &amp; Solution Blueprints
                </p>
                <h1
                  className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Documented system architectures and growth frameworks
                </h1>
                <p className="text-sm sm:text-base text-slate-300 mt-4 leading-relaxed max-w-xl">
                  Representative delivery blueprints across software engineering, search
                  optimization, automation, and business intelligence—structured around verifiable
                  deliverables.
                </p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onBookForBlueprint('Custom Solution Architecture')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2B4EFF] hover:bg-[#1E3CE0] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Discuss Your Architecture
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="relative w-full min-h-[240px] lg:min-h-full rounded-2xl overflow-hidden border border-white/10 bg-[#11141D]">
                {!atelierImgFailed ? (
                  <img
                    src={PORTFOLIO_ATELIER_IMAGE}
                    alt="GROVIADS digital product and analytics architecture studio"
                    referrerPolicy="no-referrer"
                    onError={() => setAtelierImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, #090B10 0%, #1E3A8A 55%, #0F766E 100%)',
                    }}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#090B10]/85 via-[#090B10]/20 to-transparent"
                />
                <div className="relative h-full flex items-end p-5">
                  <p className="text-xs font-mono text-slate-200">
                    6 Production-Grade System Blueprints
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-20 border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          {/* Interactive Multi-Color Filter + Industry + Search Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
            <div
              role="tablist"
              aria-label="Filter portfolio blueprints"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E9EEF7] rounded-lg self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                onClick={() => handleFilterChange('all')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === 'all'
                    ? 'bg-[#090B10] text-white'
                    : 'text-slate-600 hover:text-[#090B10]'
                }`}
              >
                All Blueprints ({PORTFOLIO_BLUEPRINTS.length})
              </button>
              {PILLARS.map((p) => {
                const active = filter === p.key;
                const activeBg =
                  p.key === 'growth'
                    ? 'bg-[#EA580C] text-white'
                    : p.key === 'technology'
                      ? 'bg-[#2B4EFF] text-white'
                      : 'bg-[#0D9488] text-white';
                return (
                  <button
                    key={p.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilterChange(p.key)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? activeBg : 'text-slate-600 hover:text-[#090B10]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div>
                <label htmlFor="portfolio-industry" className="sr-only">
                  Filter by industry
                </label>
                <select
                  id="portfolio-industry"
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  className="w-full sm:w-48 rounded-lg border border-[#D4DAE8] bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#2B4EFF]"
                >
                  <option value="all">All Industries</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative w-full sm:w-64">
                <label htmlFor="portfolio-search" className="sr-only">
                  Search blueprints
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="portfolio-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stack or blueprint..."
                  className="w-full rounded-lg border border-[#D4DAE8] bg-white pl-10 pr-3 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2B4EFF]"
                />
              </div>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2E7F0] p-10 text-center">
              <p className="text-sm text-slate-600 mb-3">
                No solution blueprints matched the active filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setIndustryFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-[#090B10] text-white text-xs font-semibold cursor-pointer"
              >
                Show All Blueprints
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item, idx) => {
                const isFeatured = isDefaultView && idx === 0;
                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                    className={`rounded-2xl border border-[#E2E7F0] bg-white p-6 flex flex-col justify-between hover:border-slate-300 transition-colors ${
                      isFeatured ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div className={isFeatured ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-center' : ''}>
                      <div className={isFeatured ? 'lg:col-span-6' : ''}>
                        <BlueprintAnimatedSchematic
                          blueprintId={item.id}
                          tone={item.accentTone}
                          index={PORTFOLIO_BLUEPRINTS.findIndex((b) => b.id === item.id)}
                        />
                      </div>

                      <div className={isFeatured ? 'lg:col-span-6' : ''}>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                          <span className={`font-semibold ${PILLAR_TEXT[item.pillar]}`}>
                            {item.pillarLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.industry}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.timeline}</span>
                        </div>

                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#090B10] mb-2">
                          {item.title}
                        </h2>
                        <p className="text-sm text-slate-600 leading-relaxed mb-4">
                          {item.solution}
                        </p>
                        {isFeatured && (
                          <p className="text-xs text-slate-500 leading-relaxed mb-2">
                            Core Challenge: {item.challenge}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-[#E2E7F0]">
                      <p className="text-xs font-medium text-slate-800 mb-4">{item.outcomeMetric}</p>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500 truncate">
                          {item.architectureStack.slice(0, 3).join(' · ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBlueprint(item);
                            onTrackEvent('portfolio_inspect', 'portfolio', item.title);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#090B10] hover:text-[#2B4EFF] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Inspect Scope
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Case Blueprint Detail Modal */}
      {activeBlueprint && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blueprint-modal-title"
          className="fixed inset-0 z-50 bg-[#090B10]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white rounded-2xl border border-[#E2E7F0] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E7F0] mb-6">
              <div>
                <p className="text-xs text-slate-500 mb-1">
                  <span className={`font-semibold ${PILLAR_TEXT[activeBlueprint.pillar]}`}>
                    {activeBlueprint.pillarLabel}
                  </span>{' '}
                  · {activeBlueprint.clientType} · {activeBlueprint.timeline}
                </p>
                <h3
                  id="blueprint-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#090B10]"
                >
                  {activeBlueprint.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close blueprint modal"
                onClick={() => setActiveBlueprint(null)}
                className="w-9 h-9 rounded-lg border border-[#E2E7F0] flex items-center justify-center text-slate-600 hover:bg-[#FAFBFD] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5 text-sm">
              <div>
                <h4 className="font-semibold text-[#090B10] mb-1">Business Challenge</h4>
                <p className="text-slate-600 leading-relaxed">{activeBlueprint.challenge}</p>
              </div>
              <div>
                <h4 className="font-semibold text-[#090B10] mb-1">GROVIADS Implementation</h4>
                <p className="text-slate-600 leading-relaxed">{activeBlueprint.solution}</p>
              </div>
              <div>
                <h4 className="font-semibold text-[#090B10] mb-2">Core Deliverables</h4>
                <ul className="space-y-2">
                  {activeBlueprint.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 border-t border-[#E2E7F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500">
                  Stack: {activeBlueprint.architectureStack.join(' · ')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const title = activeBlueprint.title;
                    setActiveBlueprint(null);
                    onBookForBlueprint(title);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#2B4EFF] hover:bg-[#1E3CE0] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Send Enquiry for Similar Scope
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
