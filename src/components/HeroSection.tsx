import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Layers,
  MessageCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  COMPANY_INFO,
  PILLARS,
  PORTFOLIO_BLUEPRINTS,
  SERVICE_CATEGORIES,
  type PillarKey,
} from '../data/groviadsProfile';
import type { VisitorProfile } from '../types';
import type { AppRoute } from '../utils/routing';
import {
  BlueprintAnimatedSchematic,
  HeroSystemTopology,
  OperatingModelDiagram,
} from './ArchitecturalGraphics';

interface HeroSectionProps {
  visitor: VisitorProfile | null;
  onNavigate: (route: AppRoute, options?: { pillar?: PillarKey; serviceTitle?: string }) => void;
  onOpenEnquiry: (serviceTitle?: string) => void;
}

const HERO_STUDIO_IMAGE = '/src/assets/images/hero_studio_architecture_1796193785849.jpg';

const PILLAR_STYLES: Record<
  PillarKey,
  {
    accentText: string;
    activeTab: string;
    softBg: string;
    softBorder: string;
    darkHoverBorder: string;
    indexColor: string;
  }
> = {
  growth: {
    accentText: 'text-[#EA580C]',
    activeTab: 'bg-[#EA580C] text-white',
    softBg: 'bg-[#FFF7ED]',
    softBorder: 'border-[#FED7AA]',
    darkHoverBorder: 'hover:border-[#FB923C]/60',
    indexColor: 'text-[#FB923C]',
  },
  technology: {
    accentText: 'text-[#2B4EFF]',
    activeTab: 'bg-[#2B4EFF] text-white',
    softBg: 'bg-[#EEF2FF]',
    softBorder: 'border-[#C7D2FE]',
    darkHoverBorder: 'hover:border-[#7C9BFF]/60',
    indexColor: 'text-[#7C9BFF]',
  },
  intelligence: {
    accentText: 'text-[#0D9488]',
    activeTab: 'bg-[#0D9488] text-white',
    softBg: 'bg-[#F0FDFA]',
    softBorder: 'border-[#99F6E4]',
    darkHoverBorder: 'hover:border-[#2DD4BF]/60',
    indexColor: 'text-[#2DD4BF]',
  },
};

export function HeroSection({ visitor, onNavigate, onOpenEnquiry }: HeroSectionProps) {
  const [selectedPillar, setSelectedPillar] = useState<PillarKey>('technology');
  const [comparisonMode, setComparisonMode] = useState<'unified' | 'siloed'>('unified');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const activePillarInfo = PILLARS.find((p) => p.key === selectedPillar) || PILLARS[0];
  const pillarServices = SERVICE_CATEGORIES.filter((s) => s.pillar === selectedPillar);
  const activeStyle = PILLAR_STYLES[selectedPillar];

  return (
    <div>
      {/* Band 1: Bright Multi-Color Editorial Hero + Full-Width Architectural Showcase */}
      <section className="relative overflow-hidden bg-[#FAFBFD] border-b border-[#E2E7F0]">
        {/* Soft Multi-Color Studio Atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full opacity-[0.14] blur-3xl"
          style={{ background: 'radial-gradient(circle, #F97316 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[560px] h-[420px] rounded-full opacity-[0.12] blur-3xl"
          style={{ background: 'radial-gradient(circle, #2B4EFF 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 -right-24 w-[460px] h-[460px] rounded-full opacity-[0.13] blur-3xl"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
        />

        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
          {/* Editorial Top Statement Row */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-10 lg:mb-12"
          >
            <div className="lg:col-span-7">
              <p className="text-xs sm:text-sm font-medium text-slate-600 mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-[#EA580C]">Growth</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#2B4EFF]">Engineering</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0D9488]">AI &amp; Intelligence</span>
                <span aria-hidden="true">·</span>
                <span>
                  {visitor?.name ? `Welcome back, ${visitor.name}` : 'Worldwide Delivery'}
                </span>
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-[#090B10] leading-[1.03]"
                style={{
                  fontSize: 'clamp(2.4rem, 4.7vw, 4.15rem)',
                  textWrap: 'balance',
                }}
              >
                Your Ideas. Our Expertise.{' '}
                <span className="bg-gradient-to-r from-[#EA580C] via-[#2B4EFF] to-[#0D9488] bg-clip-text text-transparent">
                  Bigger Growth.
                </span>
              </h1>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-end">
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                GROVIADS brings performance marketing, custom web and mobile software, business
                intelligence, and AI automation into one accountable partner—engineered for
                startups, scaling companies, and enterprises worldwide.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry()}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#2B4EFF] hover:bg-[#1E3CE0] text-white font-semibold text-sm sm:text-base shadow-sm transition-all duration-150 hover:-translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#090B10]"
                >
                  <Send className="w-4 h-4" />
                  Send Project Enquiry
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-hub')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-[#D4DAE8] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-[#090B10] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-[#0D9488]" />
                  Open AI Hub
                </button>
              </div>
            </div>
          </motion.div>

          {/* Architectural Showcase Split: Studio Photography + Multi-Color Interactive Topology */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Showcase Frame: Bespoke Twilight Studio Photo + Crisp Proof Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex"
            >
              <div className="relative w-full min-h-[340px] lg:min-h-full rounded-2xl overflow-hidden bg-[#090B10] border border-[#E2E7F0] flex flex-col justify-end">
                {!heroImgFailed ? (
                  <img
                    src={HERO_STUDIO_IMAGE}
                    alt="GROVIADS international digital strategy and software engineering studio at dusk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, #090B10 0%, #172145 50%, #0C2B2A 100%)',
                    }}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#090B10]/95 via-[#090B10]/45 to-[#090B10]/15"
                />

                <div className="relative p-6 sm:p-7 text-white space-y-5">
                  <div>
                    <p className="text-xs font-mono text-[#FDBA74] mb-1.5">
                      Global Advisory &amp; Build Studio
                    </p>
                    <p className="font-display text-xl sm:text-2xl font-bold leading-snug max-w-sm">
                      Strategy, engineering, and analytics aligned from day one.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-4">
                    <div>
                      <p className="font-display text-xl font-bold text-[#FDBA74] tabular-nums">
                        9 Lines
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">Core divisions</p>
                    </div>
                    <div>
                      <p className="font-display text-xl font-bold text-[#93C5FD] tabular-nums">
                        24 Hrs
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">Response target</p>
                    </div>
                    <div>
                      <p className="font-display text-xl font-bold text-[#5EEAD4] tabular-nums">
                        AES-256
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">E2EE advisory</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Showcase Frame: Interactive Multi-Color Topology & Live Pillar Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex"
            >
              <div className="w-full rounded-2xl bg-[#11141D] text-white p-5 sm:p-6 flex flex-col justify-between border border-[#1E2433]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div
                      role="tablist"
                      aria-label="Preview service pillar"
                      className="grid grid-cols-3 gap-1 p-1 bg-[#090B10] rounded-lg border border-white/10 w-full sm:w-auto"
                    >
                      {PILLARS.map((pillar) => {
                        const active = selectedPillar === pillar.key;
                        const shortLabel =
                          pillar.key === 'growth'
                            ? 'Growth'
                            : pillar.key === 'technology'
                              ? 'Technology'
                              : 'Intelligence';
                        return (
                          <button
                            key={pillar.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedPillar(pillar.key)}
                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? PILLAR_STYLES[pillar.key].activeTab
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('/services', { pillar: selectedPillar })}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Explore {activePillarInfo.title}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <HeroSystemTopology
                    activePillar={selectedPillar}
                    onSelectPillar={setSelectedPillar}
                  />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedPillar}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-4"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <h2 className="font-display text-base font-bold text-white">
                          {activePillarInfo.title}
                        </h2>
                        <span className="text-[11px] font-mono text-slate-400">
                          {COMPANY_INFO.followUpSla}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {pillarServices.map((svc) => (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() => onOpenEnquiry(svc.title)}
                            aria-label={`Send enquiry for ${svc.title}`}
                            className={`text-left rounded-xl bg-[#090B10] hover:bg-[#171C2B] border border-white/10 ${activeStyle.darkHoverBorder} p-3.5 transition-colors cursor-pointer group flex flex-col justify-between`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span
                                className={`text-[11px] font-mono font-semibold tabular-nums ${activeStyle.indexColor}`}
                              >
                                {svc.index}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
                            </div>
                            <p className="text-xs font-semibold text-white leading-snug line-clamp-2">
                              {svc.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Clean Unboxed Trust Row */}
          <div className="mt-8 pt-6 border-t border-[#E2E7F0] flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-2 font-medium text-[#090B10]">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" />
              Problem-first scoping · Written deliverables before build · E2EE advisory desk
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#2B4EFF] hover:text-[#1E3CE0] whitespace-nowrap cursor-pointer"
            >
              Browse All 9 Service Divisions
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Band 2: Multi-Color 3-Pillar Capability Deck (Horizontal Tinted Showcase) */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#EA580C] mb-2">
                Three Connected Growth Pillars
              </p>
              <h2
                className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#090B10]"
                style={{ textWrap: 'balance' }}
              >
                Specialized teams across demand, engineering, and AI automation
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#090B10] hover:text-[#2B4EFF] whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              Build Custom Scope
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PILLARS.map((pillar, idx) => {
              const style = PILLAR_STYLES[pillar.key];
              const services = SERVICE_CATEGORIES.filter((s) => s.pillar === pillar.key);
              return (
                <motion.div
                  key={pillar.key}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.25, delay: idx * 0.05 }}
                  className={`rounded-2xl ${style.softBg} border ${style.softBorder} p-6 sm:p-7 flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono mb-4">
                      <span className={`font-semibold ${style.accentText}`}>
                        0{idx + 1} · {pillar.title}
                      </span>
                      <span className="text-slate-500 tabular-nums">{services.length} divisions</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#090B10] mb-2.5">
                      {pillar.focus}
                    </h3>
                    <ul className="space-y-2.5 mt-5 mb-6 text-sm text-slate-700">
                      {services.map((svc) => (
                        <li key={svc.id} className="flex items-start gap-2.5">
                          <span className={`font-mono text-xs font-semibold mt-0.5 ${style.accentText}`}>
                            {svc.index}
                          </span>
                          <span className="font-medium text-[#090B10]">{svc.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/services', { pillar: pillar.key })}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${style.accentText} hover:underline underline-offset-4 cursor-pointer self-start`}
                  >
                    Inspect {pillar.title}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Flipped Interactive Unified vs Siloed Architecture Proof */}
      <section className="py-16 lg:py-20 bg-[#FAFBFD] border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <OperatingModelDiagram mode={comparisonMode} />
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2">
              <p className="text-sm font-semibold text-[#0D9488] mb-2">
                Why One Partner Outperforms Fragmented Vendors
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#090B10] mb-4"
                style={{ textWrap: 'balance' }}
              >
                Align acquisition, software architecture, and analytics under one accountable roadmap
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Companies lose momentum between ad agencies that do not ship code and dev shops
                that ignore conversion telemetry. Toggle below to compare the structural difference.
              </p>

              <div
                role="tablist"
                aria-label="Compare operating model"
                className="inline-flex flex-wrap p-1 bg-[#E9EEF7] rounded-lg mb-6 max-w-full"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={comparisonMode === 'unified'}
                  onClick={() => setComparisonMode('unified')}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    comparisonMode === 'unified'
                      ? 'bg-[#090B10] text-white'
                      : 'text-slate-600 hover:text-[#090B10]'
                  }`}
                >
                  Unified GROVIADS
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={comparisonMode === 'siloed'}
                  onClick={() => setComparisonMode('siloed')}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    comparisonMode === 'siloed'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-slate-600 hover:text-[#090B10]'
                  }`}
                >
                  Siloed Vendors
                </button>
              </div>

              <ul className="space-y-2.5 text-sm text-slate-700">
                {comparisonMode === 'unified' ? (
                  <>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                      <span>Direct tracking from paid/search click to database lead and reply.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#2B4EFF] shrink-0 mt-0.5" />
                      <span>One written scope linking design, engineering, automation, and BI.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>Automated lead triage and direct advisory response with zero dropped enquiries.</span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-start gap-2.5 text-slate-600">
                      <span className="font-mono text-[#EA580C] font-bold mt-0.5">01</span>
                      <span>Ad agencies optimize clicks while landing pages fail to convert.</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-600">
                      <span className="font-mono text-[#EA580C] font-bold mt-0.5">02</span>
                      <span>Manual CSV exports between forms, spreadsheets, and sales teams.</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-600">
                      <span className="font-mono text-[#EA580C] font-bold mt-0.5">03</span>
                      <span>No unified executive telemetry tying spend to pipeline outcomes.</span>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Asymmetric Blueprints Bento + Multi-Color Action Cards */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#2B4EFF] mb-2">
                Architecture Blueprints &amp; Creative Systems
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#090B10]"
                style={{ textWrap: 'balance' }}
              >
                Explore how GROVIADS translates complex challenges into working systems
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#2B4EFF] hover:text-[#1E3CE0] whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              View All 6 Blueprints
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
            {PORTFOLIO_BLUEPRINTS.slice(0, 3).map((bp, idx) => {
              const isSpotlight = idx === 0;
              const style = PILLAR_STYLES[bp.pillar];
              return (
                <motion.article
                  key={bp.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className={`bg-[#FAFBFD] rounded-2xl border border-[#E2E7F0] p-6 flex flex-col justify-between hover:border-slate-300 transition-colors ${
                    isSpotlight ? 'lg:col-span-6' : 'lg:col-span-3'
                  }`}
                >
                  <div>
                    <BlueprintAnimatedSchematic
                      blueprintId={bp.id}
                      tone={bp.accentTone}
                      index={idx}
                    />
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5">
                      <span className={`font-semibold ${style.accentText}`}>{bp.pillarLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bp.industry}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{bp.timeline}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#090B10] mb-2">
                      {bp.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{bp.solution}</p>
                  </div>
                  <div className="pt-4 border-t border-[#E2E7F0] flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {bp.architectureStack.slice(0, 2).join(' · ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('/portfolio')}
                      className={`inline-flex items-center gap-1 text-xs font-semibold text-[#090B10] hover:underline whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Inspect
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* Multi-Color 3-Card Quick Entry Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#090B10] text-white p-6 flex flex-col justify-between border border-white/10">
              <div>
                <Layers className="w-5 h-5 text-[#FB923C] mb-3" />
                <h3 className="font-display text-lg font-bold mb-1.5">
                  Interactive Scope Builder
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-5">
                  Search all 9 service divisions, shortlist deliverables tailored to your stage, and
                  carry your scope directly into our project enquiry form.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDBA74] hover:text-white cursor-pointer self-start"
              >
                Open Services Page
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#0B2322] text-white p-6 flex flex-col justify-between border border-[#134E4A]">
              <div>
                <Bot className="w-5 h-5 text-[#2DD4BF] mb-3" />
                <h3 className="font-display text-lg font-bold mb-1.5">
                  AI Advisory &amp; Maps Hub
                </h3>
                <p className="text-xs text-teal-100/80 leading-relaxed mb-5">
                  Scope technical architectures with our multi-turn AI advisor, research live market
                  benchmarks, and explore global delivery hubs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/ai-hub')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EEAD4] hover:text-white cursor-pointer self-start"
              >
                Open AI Advisory Hub
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#111938] text-white p-6 flex flex-col justify-between border border-[#2B4EFF]/40">
              <div>
                <MessageCircle className="w-5 h-5 text-[#7C9BFF] mb-3" />
                <h3 className="font-display text-lg font-bold mb-1.5">
                  Project Enquiry &amp; WhatsApp
                </h3>
                <p className="text-xs text-indigo-100/80 leading-relaxed mb-5">
                  Share your business goals and timeline directly—no registration needed, with a
                  24-hour advisory response or instant WhatsApp messaging.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:text-white cursor-pointer self-start"
              >
                Open Enquiry Form
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
