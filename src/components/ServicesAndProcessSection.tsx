import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  COMPANY_INFO,
  DELIVERY_PROCESS,
  INDUSTRIES,
  PILLARS,
  SERVICE_CATEGORIES,
  TARGET_GROUPS,
  type PillarKey,
} from '../data/groviadsProfile';
import { filterItemsByQuery } from '../utils/routing';
import { DeliveryArcDiagram } from './ArchitecturalGraphics';

interface ServicesAndProcessSectionProps {
  initialPillar?: PillarKey | 'all';
  selectedScopeServices: string[];
  onToggleScopeService: (serviceTitle: string) => void;
  onSelectServiceForBooking: (serviceTitle: string) => void;
  onEnquireWithScope: () => void;
}

const SERVICES_STUDIO_IMAGE = '/src/assets/images/services_engineering_studio_1796193786678.jpg';

const PILLAR_THEME: Record<
  PillarKey,
  { text: string; bgSoft: string; borderActive: string; btnActive: string; dash: string }
> = {
  growth: {
    text: 'text-[#EA580C]',
    bgSoft: 'bg-[#FFF7ED]',
    borderActive: 'border-[#F97316] ring-1 ring-[#F97316]/25',
    btnActive: 'bg-[#EA580C] border-[#EA580C] text-white',
    dash: 'text-[#EA580C]',
  },
  technology: {
    text: 'text-[#2B4EFF]',
    bgSoft: 'bg-[#EEF2FF]',
    borderActive: 'border-[#2B4EFF] ring-1 ring-[#2B4EFF]/25',
    btnActive: 'bg-[#2B4EFF] border-[#2B4EFF] text-white',
    dash: 'text-[#2B4EFF]',
  },
  intelligence: {
    text: 'text-[#0D9488]',
    bgSoft: 'bg-[#F0FDFA]',
    borderActive: 'border-[#0D9488] ring-1 ring-[#0D9488]/25',
    btnActive: 'bg-[#0D9488] border-[#0D9488] text-white',
    dash: 'text-[#0D9488]',
  },
};

export function ServicesAndProcessSection({
  initialPillar = 'all',
  selectedScopeServices,
  onToggleScopeService,
  onSelectServiceForBooking,
  onEnquireWithScope,
}: ServicesAndProcessSectionProps) {
  const [selectedPillar, setSelectedPillar] = useState<'all' | PillarKey>(initialPillar);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>('digital-marketing');
  const [activeStageIdx, setActiveStageIdx] = useState<number>(1);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);

  useEffect(() => {
    setSelectedPillar(initialPillar);
  }, [initialPillar]);

  const byPillar =
    selectedPillar === 'all'
      ? SERVICE_CATEGORIES
      : SERVICE_CATEGORIES.filter((s) => s.pillar === selectedPillar);

  const filteredServices = filterItemsByQuery(byPillar, searchQuery);

  return (
    <div className="bg-[#FAFBFD]">
      {/* Split Architectural Page Header with Editorial Studio Photo */}
      <section className="bg-white border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-[#EA580C] font-semibold mb-3">
                  GROVIADS · Capabilities &amp; Delivery Process
                </p>
                <h1
                  className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#090B10] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Nine specialized divisions unified under three growth pillars
                </h1>
                <p className="text-sm sm:text-base text-slate-600 mt-4 leading-relaxed max-w-xl">
                  Filter capabilities by pillar, search deliverables, or shortlist multiple service
                  lines into a custom brief before submitting your project enquiry.
                </p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={onEnquireWithScope}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#090B10] hover:bg-[#2B4EFF] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Send Project Enquiry
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="relative w-full min-h-[240px] lg:min-h-full rounded-2xl overflow-hidden border border-[#E2E7F0] bg-[#090B10]">
                {!headerImgFailed ? (
                  <img
                    src={SERVICES_STUDIO_IMAGE}
                    alt="GROVIADS architectural advisory boardroom with fluted glass and stone finishes"
                    referrerPolicy="no-referrer"
                    onError={() => setHeaderImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, #1E293B 0%, #2B4EFF 50%, #0D9488 100%)',
                    }}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#090B10]/80 via-[#090B10]/20 to-transparent"
                />
                <div className="relative h-full flex items-end p-5 text-white">
                  <p className="text-xs font-mono text-slate-200">
                    Growth · Technology · Business Intelligence
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Services Explorer */}
      <section className="py-14 lg:py-20 border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          {/* Interactive Multi-Color Filter + Search Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div
              role="tablist"
              aria-label="Filter services by pillar"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E9EEF7] rounded-lg self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedPillar === 'all'}
                onClick={() => setSelectedPillar('all')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPillar === 'all'
                    ? 'bg-[#090B10] text-white'
                    : 'text-slate-600 hover:text-[#090B10]'
                }`}
              >
                All Services (9)
              </button>
              {PILLARS.map((pillar) => {
                const active = selectedPillar === pillar.key;
                const activeBg =
                  pillar.key === 'growth'
                    ? 'bg-[#EA580C] text-white'
                    : pillar.key === 'technology'
                      ? 'bg-[#2B4EFF] text-white'
                      : 'bg-[#0D9488] text-white';
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedPillar(pillar.key)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? activeBg : 'text-slate-600 hover:text-[#090B10]'
                    }`}
                  >
                    {pillar.title}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="service-search" className="sr-only">
                Search services and deliverables
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="service-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search deliverables (e.g. GEO, CRM, Shopify)..."
                className="w-full rounded-lg border border-[#D4DAE8] bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2B4EFF]"
              />
            </div>
          </div>

          {/* Interactive Scope Shortlist Bar */}
          {selectedScopeServices.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mb-8 rounded-2xl bg-[#090B10] text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/10"
            >
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#5EEAD4] mb-1">
                  Enquiry Scope Shortlist ({selectedScopeServices.length} selected)
                </p>
                <p className="text-sm font-medium text-slate-100 truncate">
                  {selectedScopeServices.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onEnquireWithScope}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2B4EFF] hover:bg-[#1E3CE0] text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
                >
                  Send Enquiry with Scope
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Service Grid */}
          {filteredServices.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2E7F0] p-10 text-center">
              <p className="text-sm text-slate-600 mb-3">
                No service divisions match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedPillar('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#090B10] text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
              {filteredServices.map((service, idx) => {
                const isExpanded = expandedId === service.id || searchQuery.trim().length > 0;
                const isShortlisted = selectedScopeServices.includes(service.title);
                const theme = PILLAR_THEME[service.pillar];
                const spanClass =
                  selectedPillar === 'all' && !searchQuery && (idx === 0 || idx === 2)
                    ? 'lg:col-span-2'
                    : '';

                return (
                  <motion.article
                    key={service.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.18) }}
                    className={`bg-white rounded-2xl border p-6 flex flex-col justify-between transition-colors ${
                      isShortlisted
                        ? theme.borderActive
                        : 'border-[#E2E7F0] hover:border-slate-300'
                    } ${spanClass}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                        <span className={`font-mono font-semibold ${theme.text}`}>
                          {service.index} · {service.pillarLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === service.id ? null : service.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-[#090B10] font-medium cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isExpanded ? 'Hide scope' : 'View deliverables'}
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <h2 className="font-display text-lg sm:text-xl font-bold text-[#090B10] mb-2">
                        {service.index}. {service.title}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        {service.summary}
                      </p>

                      {isExpanded && (
                        <ul className="space-y-2 pt-3 border-t border-[#E2E7F0] mb-5 text-sm text-slate-700">
                          {service.deliverables.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                className={`font-semibold mt-0.5 ${theme.dash}`}
                                aria-hidden="true"
                              >
                                —
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#E2E7F0] flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleScopeService(service.title)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isShortlisted
                            ? theme.btnActive
                            : 'bg-white border-[#D4DAE8] text-slate-700 hover:border-[#090B10]'
                        }`}
                      >
                        {isShortlisted ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Added to Scope
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            Add to Scope
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectServiceForBooking(service.title)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold text-[#090B10] hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                      >
                        Enquire Now
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Core Philosophy + Interactive 7-Step Customer Journey */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-12 border-t border-[#E2E7F0]">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#0D9488] mb-2">
                Vision, Philosophy &amp; Who We Serve
              </p>
              <h2
                className="font-display text-2xl font-bold text-[#090B10] mb-4"
                style={{ textWrap: 'balance' }}
              >
                Understand the business problem before recommending a service
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                {COMPANY_INFO.mission}
              </p>

              <div className="bg-white rounded-2xl border border-[#E2E7F0] p-6 mb-6">
                <h3 className="font-display text-sm font-bold text-[#090B10] mb-3">
                  Five Operating Principles
                </h3>
                <ol className="space-y-2.5 text-sm text-slate-700">
                  {COMPANY_INFO.philosophy.map((line, i) => (
                    <li key={line} className="flex items-start gap-3">
                      <span
                        className={`font-mono text-xs font-semibold mt-0.5 tabular-nums ${
                          i % 3 === 0
                            ? 'text-[#EA580C]'
                            : i % 3 === 1
                              ? 'text-[#2B4EFF]'
                              : 'text-[#0D9488]'
                        }`}
                      >
                        0{i + 1}
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Industries Supported Worldwide
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {INDUSTRIES.join(' · ')}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white rounded-2xl border border-[#E2E7F0] p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-5 border-b border-[#E2E7F0]">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#090B10]">
                      7-Stage Client Acquisition &amp; Delivery Process
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Every engagement starts with a direct project enquiry and structured scope review.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectServiceForBooking('Business Planning & Strategy')}
                    className="text-xs font-semibold text-[#2B4EFF] hover:text-[#1E3CE0] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                  >
                    Send Project Enquiry →
                  </button>
                </div>

                <DeliveryArcDiagram
                  activeStep={activeStageIdx}
                  onSelectStep={setActiveStageIdx}
                  steps={DELIVERY_PROCESS}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                  {DELIVERY_PROCESS.map((stage, idx) => {
                    const selected = idx === activeStageIdx;
                    const stageNumColor =
                      idx <= 1
                        ? selected
                          ? 'text-[#FDBA74]'
                          : 'text-[#EA580C]'
                        : idx <= 4
                          ? selected
                            ? 'text-[#93C5FD]'
                            : 'text-[#2B4EFF]'
                          : selected
                            ? 'text-[#5EEAD4]'
                            : 'text-[#0D9488]';
                    return (
                      <button
                        key={stage.step}
                        type="button"
                        onClick={() => setActiveStageIdx(idx)}
                        className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#090B10] text-white border-[#090B10]'
                            : 'bg-[#FAFBFD] text-slate-900 border-[#E2E7F0] hover:border-slate-300'
                        }`}
                      >
                        <p className={`font-mono text-xs font-semibold mb-1 tabular-nums ${stageNumColor}`}>
                          Stage {stage.step}
                        </p>
                        <p
                          className={`font-display text-sm font-semibold mb-1 ${
                            selected ? 'text-white' : 'text-[#090B10]'
                          }`}
                        >
                          {stage.title}
                        </p>
                        <p
                          className={`text-xs leading-relaxed ${
                            selected ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {stage.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 pt-5 border-t border-[#E2E7F0]">
                  <h4 className="text-xs font-semibold text-slate-500 mb-3">
                    Tailored Engagement Tracks
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                    {TARGET_GROUPS.slice(0, 4).map((group) => (
                      <div key={group.name}>
                        <span className="font-semibold text-[#090B10]">{group.name}:</span>{' '}
                        {group.focus}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
