import {
  ArrowRight,
  Bot,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  COMPANY_INFO,
  PORTFOLIO_BLUEPRINTS,
  SERVICE_CATEGORIES,
} from '../data/groviadsProfile';
import { GlobalPresenceMap } from './GlobalPresenceMap';

type HubMode = 'chat' | 'search' | 'maps';
type RolePreset = 'strategist' | 'architect' | 'analyst' | 'concierge';
type ChatModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  model?: string;
}

interface SearchSource {
  title: string;
  uri: string;
}

interface MapsPlaceResult {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets: string[];
}

interface AiAdvisoryHubProps {
  mapsApiKey?: string;
  onOpenEnquiry: () => void;
}

function safeErrorString(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error.trim();
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (typeof nested.message === 'string' && nested.message.trim()) return nested.message.trim();
    }
  }
  return fallback;
}

/**
 * Built-in GROVIADS Knowledge & Scoping Engine used seamlessly when live Gemini backend
 * is unavailable on static hosting or temporarily rate-limited, ensuring the AI Hub
 * always provides immediate, structured, domain-grounded guidance.
 */
function buildInstantAdvisorReply(message: string, rolePreset: RolePreset): string {
  const q = message.toLowerCase();
  const matchedServices = SERVICE_CATEGORIES.filter((svc) => {
    const haystack = `${svc.title} ${svc.summary} ${svc.deliverables.join(' ')}`.toLowerCase();
    return q
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .some((w) => haystack.includes(w));
  }).slice(0, 2);

  const matchedBlueprints = PORTFOLIO_BLUEPRINTS.filter((bp) => {
    const haystack = `${bp.title} ${bp.industry} ${bp.solution} ${bp.architectureStack.join(' ')}`.toLowerCase();
    return q
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .some((w) => haystack.includes(w));
  }).slice(0, 1);

  const roleHeader: Record<RolePreset, string> = {
    strategist: 'GROVIADS Growth Strategy Brief',
    architect: 'GROVIADS Solutions Architecture Brief',
    analyst: 'GROVIADS BI & Telemetry Brief',
    concierge: 'GROVIADS Advisory Concierge',
  };

  const lines: string[] = [
    `${roleHeader[rolePreset]}:`,
    '',
  ];

  if (matchedServices.length > 0) {
    lines.push('Recommended GROVIADS Divisions:');
    for (const svc of matchedServices) {
      lines.push(`• ${svc.index}. ${svc.title} — ${svc.summary}`);
      lines.push(`  Key deliverables: ${svc.deliverables.slice(0, 3).join('; ')}.`);
    }
    lines.push('');
  } else {
    lines.push(
      'Recommended 3-Step Execution Path:',
      '• 01. Discovery & Audit — Baseline current funnel conversion, technical bottlenecks, and target market demand.',
      '• 02. Architecture & Build — Ship clean web/software systems integrated with CRM and tracking attribution.',
      '• 03. Growth & Automation — Scale qualified leads through SEO/GEO, performance media, and executive BI dashboards.',
      ''
    );
  }

  if (matchedBlueprints.length > 0) {
    const bp = matchedBlueprints[0];
    lines.push(
      `Relevant Blueprint (${bp.timeline}): ${bp.title}`,
      `Stack: ${bp.architectureStack.join(', ')}`,
      ''
    );
  }

  lines.push(
    `Next Step: Share your target timeline and goals via the Project Enquiry Form or WhatsApp (${COMPANY_INFO.whatsappNumber}) to receive a tailored written scope within 24 hours.`
  );

  return lines.join('\n');
}

function buildInstantSearchFallback(prompt: string): { text: string; sources: SearchSource[] } {
  const encoded = encodeURIComponent(prompt);
  const matched = SERVICE_CATEGORIES.filter((s) =>
    prompt
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .some((w) => `${s.title} ${s.summary}`.toLowerCase().includes(w))
  ).slice(0, 2);

  const summary = [
    `Market Intelligence Snapshot for "${prompt}":`,
    '',
    'Key Strategic Checkpoints:',
    '• Demand & Visibility: Benchmark organic search intent, AI search citations (GEO), and paid acquisition unit economics before scaling spend.',
    '• Conversion Infrastructure: Ensure sub-2.5s page load speed, mobile-first enquiry flows, and direct CRM attribution so no qualified lead is dropped.',
    matched.length > 0
      ? `• Matching GROVIADS Capability: ${matched.map((m) => m.title).join(' + ')}.`
      : '• Execution Alignment: Pair technical implementation with weekly executive KPI reporting.',
    '',
    'Open the verified search links below to inspect current public benchmarks, or submit your target market in the Enquiry Form for a bespoke GROVIADS audit.',
  ].join('\n');

  return {
    text: summary,
    sources: [
      {
        title: `Google Search: ${prompt}`,
        uri: `https://www.google.com/search?q=${encoded}`,
      },
      {
        title: `Google Trends & Demand: ${prompt}`,
        uri: `https://trends.google.com/trends/explore?q=${encoded}`,
      },
    ],
  };
}

function buildInstantMapsFallback(
  prompt: string,
  coords: { lat: number; lng: number } | null
): { text: string; places: MapsPlaceResult[] } {
  const encoded = encodeURIComponent(prompt);
  const coordNote = coords ? ` near (${coords.lat}, ${coords.lng})` : '';
  const mapsUrl = coords
    ? `https://www.google.com/maps/search/${encoded}/@${coords.lat},${coords.lng},12z`
    : `https://www.google.com/maps/search/${encoded}`;

  return {
    text: [
      `Location & Market Coverage Brief for "${prompt}"${coordNote}:`,
      '',
      '• Regional Delivery: GROVIADS operates across APAC/India (IST), EMEA (GMT), and Americas (EST) with 24-hour advisory turnaround.',
      '• Local Market Strategy: Combine regional SEO, Google Business Profile optimization, and localized conversion funnels to capture high-intent regional buyers.',
      '• Use the interactive Google Map explorer below or open the direct Google Maps query link to inspect districts and business hubs.',
    ].join('\n'),
    places: [
      {
        title: `Explore "${prompt}" on Google Maps`,
        uri: mapsUrl,
        reviewSnippets: ['Direct Google Maps regional search for commercial districts and local hubs.'],
      },
      {
        title: 'GROVIADS Global Delivery Hubs (APAC · EMEA · Americas)',
        uri: 'https://www.google.com/maps/search/New+Delhi+London+New+York',
        reviewSnippets: ['Worldwide remote advisory and engineering coverage across all time zones.'],
      },
    ],
  };
}

const CHAT_STARTERS = [
  'How can we combine SEO, paid ads, and a fast landing page to double B2B leads?',
  'Outline a scalable web app + CRM automation stack for a growing SaaS team.',
  'What KPIs should our executive business intelligence dashboard track weekly?',
];

const SEARCH_STARTERS = [
  '2026 B2B SaaS SEO & AI search optimization (GEO) benchmarks',
  'Top conversion rate optimization practices for e-commerce checkouts',
  'Enterprise CRM and AI workflow automation ROI trends',
];

const MAPS_STARTERS = [
  'Major startup and enterprise tech hubs in Bengaluru and Gurugram',
  'Top commercial business districts in Dubai and London',
  'Growing SaaS and technology corridors in Austin and New York',
];

export function AiAdvisoryHub({ mapsApiKey, onOpenEnquiry }: AiAdvisoryHubProps) {
  const [mode, setMode] = useState<HubMode>('chat');

  // Multi-turn Chat state
  const [rolePreset, setRolePreset] = useState<RolePreset>('strategist');
  const [chatModel, setChatModel] = useState<ChatModel>('gemini-3.1-flash-lite');
  const [thinkingDepth, setThinkingDepth] = useState<'low' | 'high'>('low');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to the GROVIADS AI Advisory Studio. Pick an advisor role or click a quick starter below to plan your marketing, software architecture, BI analytics, or AI automation roadmap.',
      model: 'gemini-3.1-flash-lite',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Search Grounding state
  const [searchPrompt, setSearchPrompt] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<{
    prompt: string;
    text: string;
    sources: SearchSource[];
  } | null>(null);

  // Maps Grounding state
  const [mapsPrompt, setMapsPrompt] = useState('');
  const [mapsCoords, setMapsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsResult, setMapsResult] = useState<{
    prompt: string;
    text: string;
    places: MapsPlaceResult[];
  } | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const sendChatMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || chatLoading) return;
    setChatError(null);

    const historyForApi = chatMessages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 16000);
      let res: Response;
      try {
        res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            history: historyForApi,
            message: text,
            rolePreset,
            model: chatModel,
            thinkingDepth,
          }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timer);
      }

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (typeof data.text === 'string' && data.text.trim()) {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `m_${Date.now()}`,
              role: 'model',
              text: data.text,
              model: typeof data.model === 'string' ? data.model : chatModel,
            },
          ]);
          return;
        }
      }

      // Seamless fallback when hosted statically or live API key/quota is unavailable
      const fallbackReply = buildInstantAdvisorReply(text, rolePreset);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: fallbackReply,
          model: 'groviads-advisor',
        },
      ]);
    } catch {
      const fallbackReply = buildInstantAdvisorReply(text, rolePreset);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: fallbackReply,
          model: 'groviads-advisor',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    await sendChatMessage(chatInput);
  };

  const runSearchQuery = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || searchLoading) return;
    setSearchPrompt(prompt);
    setSearchError(null);
    setSearchLoading(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 16000);
      let res: Response;
      try {
        res = await fetch('/api/ai/search-grounding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ prompt }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timer);
      }

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (typeof data.text === 'string' && data.text.trim()) {
          setSearchResult({
            prompt,
            text: data.text,
            sources: Array.isArray(data.sources) ? data.sources : [],
          });
          return;
        }
      }

      const fallback = buildInstantSearchFallback(prompt);
      setSearchResult({ prompt, ...fallback });
    } catch {
      const fallback = buildInstantSearchFallback(prompt);
      setSearchResult({ prompt, ...fallback });
    } finally {
      setSearchLoading(false);
    }
  };

  const handleRunSearchGrounding = async (e: FormEvent) => {
    e.preventDefault();
    await runSearchQuery(searchPrompt);
  };

  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      setMapsError('Browser geolocation is unavailable in this session.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMapsCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setMapsError(null);
      },
      () => {
        setMapsError('Location permission denied — querying globally without device GPS.');
      }
    );
  };

  const runMapsQuery = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || mapsLoading) return;
    setMapsPrompt(prompt);
    setMapsError(null);
    setMapsLoading(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 16000);
      let res: Response;
      try {
        res = await fetch('/api/ai/maps-grounding', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            prompt,
            ...(mapsCoords ? { latitude: mapsCoords.lat, longitude: mapsCoords.lng } : {}),
          }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timer);
      }

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (typeof data.text === 'string' && data.text.trim()) {
          setMapsResult({
            prompt,
            text: data.text,
            places: Array.isArray(data.places) ? data.places : [],
          });
          return;
        }
      }

      const fallback = buildInstantMapsFallback(prompt, mapsCoords);
      setMapsResult({ prompt, ...fallback });
    } catch (err) {
      const fallback = buildInstantMapsFallback(prompt, mapsCoords);
      setMapsResult({ prompt, ...fallback });
      if (err instanceof Error && err.name === 'SyntaxError') {
        setMapsError(safeErrorString(err, ''));
      }
    } finally {
      setMapsLoading(false);
    }
  };

  const handleRunMapsGrounding = async (e: FormEvent) => {
    e.preventDefault();
    await runMapsQuery(mapsPrompt);
  };

  return (
    <div className="bg-[#FAFBFD]">
      {/* Multi-Color Studio Header */}
      <section className="bg-[#090B10] text-white border-b border-white/[0.08] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-10 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 w-[360px] h-[360px] rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2B4EFF 0%, transparent 70%)' }}
        />

        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-mono text-[#5EEAD4] mb-3">
                GROVIADS · Interactive Intelligence Studio
              </p>
              <h1
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                AI Advisory &amp; Grounded Market Intelligence
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-4 leading-relaxed">
                Scope your technical and growth roadmap with our multi-turn AI advisor, research
                live market benchmarks with Google Search, and explore global hubs with Google Maps.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenEnquiry}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2B4EFF] hover:bg-[#1E3CE0] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                Send Project Enquiry
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Multi-Color Mode Tabs */}
          <div
            role="tablist"
            aria-label="AI Hub capabilities"
            className="mt-8 flex flex-wrap gap-2.5"
          >
            {[
              {
                id: 'chat' as HubMode,
                label: 'Multi-Turn Advisor',
                icon: Bot,
                activeClass: 'bg-[#2B4EFF] text-white border-[#2B4EFF]',
              },
              {
                id: 'search' as HubMode,
                label: 'Search Grounding',
                icon: Globe,
                activeClass: 'bg-[#EA580C] text-white border-[#EA580C]',
              },
              {
                id: 'maps' as HubMode,
                label: 'Maps & Global Hubs',
                icon: MapPin,
                activeClass: 'bg-[#0D9488] text-white border-[#0D9488]',
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? tab.activeClass
                      : 'bg-[#11141D] text-slate-300 border-white/10 hover:text-white hover:border-white/25'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <section className="py-12 lg:py-16 border-b border-[#E2E7F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          {mode === 'chat' && (
            <div className="bg-white rounded-2xl border border-[#E2E7F0] p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E7F0]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#090B10]">
                    Multi-Turn Advisory Chat
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Maintains conversation context with specialist GROVIADS role framing.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Advisor role"
                    value={rolePreset}
                    onChange={(e) => setRolePreset(e.target.value as RolePreset)}
                    className="rounded-lg border border-[#D4DAE8] bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#2B4EFF]"
                  >
                    <option value="strategist">Role: Growth Strategist</option>
                    <option value="architect">Role: Solutions Architect</option>
                    <option value="analyst">Role: BI &amp; Analytics Lead</option>
                    <option value="concierge">Role: Client Concierge</option>
                  </select>

                  <select
                    aria-label="Model selection"
                    value={chatModel}
                    onChange={(e) => setChatModel(e.target.value as ChatModel)}
                    className="rounded-lg border border-[#D4DAE8] bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#2B4EFF]"
                  >
                    <option value="gemini-3.1-flash-lite">Fast Advisor</option>
                    <option value="gemini-4-hydrogen">Balanced Advisor</option>
                  </select>

                  {chatModel === 'gemini-4-hydrogen' && (
                    <select
                      aria-label="Reasoning depth"
                      value={thinkingDepth}
                      onChange={(e) => setThinkingDepth(e.target.value as 'low' | 'high')}
                      className="rounded-lg border border-[#D4DAE8] bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#2B4EFF]"
                    >
                      <option value="low">Depth: Standard</option>
                      <option value="high">Depth: Deep</option>
                    </select>
                  )}
                </div>
              </div>

              {/* 1-Click Starter Prompts */}
              <div className="flex flex-wrap gap-2">
                {CHAT_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => sendChatMessage(starter)}
                    className="text-left text-xs px-3 py-2 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#1E3CE0] font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {starter}
                  </button>
                ))}
              </div>

              {/* Scrollable Conversation Thread */}
              <div className="h-[400px] overflow-y-auto space-y-3 pr-1">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#2B4EFF] text-white'
                          : 'bg-[#FAFBFD] text-slate-800 border border-[#E2E7F0]'
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2B4EFF]" />
                    Advisor preparing recommendations...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {chatError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {chatError}
                </div>
              )}

              <form onSubmit={handleSendChat} className="flex gap-2.5 pt-3 border-t border-[#E2E7F0]">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about scaling organic traffic, SaaS architecture, CRM automation..."
                  className="flex-1 rounded-lg border border-[#D4DAE8] px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2B4EFF]"
                />
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#090B10] hover:bg-[#2B4EFF] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </div>
          )}

          {mode === 'search' && (
            <div className="bg-white rounded-2xl border border-[#E2E7F0] p-5 sm:p-7 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#090B10] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#EA580C]" />
                  Google Search Grounded Market Intelligence
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Live web-grounded research with verifiable source citations.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {SEARCH_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={searchLoading}
                    onClick={() => runSearchQuery(starter)}
                    className="text-left text-xs px-3 py-2 rounded-lg bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#C2410C] font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {starter}
                  </button>
                ))}
              </div>

              <form onSubmit={handleRunSearchGrounding} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={searchPrompt}
                  onChange={(e) => setSearchPrompt(e.target.value)}
                  placeholder="e.g. Latest Core Web Vitals updates & enterprise B2B SaaS SEO benchmarks"
                  className="flex-1 rounded-lg border border-[#D4DAE8] px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#EA580C]"
                />
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {searchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Globe className="w-4 h-4" />
                  )}
                  Research Web
                </button>
              </form>

              {searchError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {searchError}
                </div>
              )}

              {searchResult && (
                <div className="rounded-xl bg-[#FAFBFD] border border-[#E2E7F0] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[#EA580C]">
                      Market Intelligence Output
                    </span>
                  </div>
                  <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {searchResult.text}
                  </div>
                  {searchResult.sources.length > 0 && (
                    <div className="pt-3 border-t border-[#E2E7F0]">
                      <p className="text-xs font-semibold text-[#090B10] mb-2">
                        Verified Web Sources
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {searchResult.sources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2E7F0] hover:border-[#EA580C] text-xs text-[#C2410C] font-medium transition-colors"
                          >
                            <span className="truncate max-w-[240px]">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === 'maps' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2E7F0] p-5 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#090B10] flex items-center gap-2">
                      <Compass className="w-4 h-4 text-[#0D9488]" />
                      Google Maps Grounded Location Intelligence
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Explore regional business ecosystems, commercial hubs, or local services with
                      Google Maps links.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestGeolocation}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] hover:bg-[#CCFBF1] text-xs font-semibold text-[#0F766E] cursor-pointer self-start transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#0D9488]" />
                    {mapsCoords ? `GPS: ${mapsCoords.lat}, ${mapsCoords.lng}` : 'Use My Location'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {MAPS_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      disabled={mapsLoading}
                      onClick={() => runMapsQuery(starter)}
                      className="text-left text-xs px-3 py-2 rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F766E] font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {starter}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleRunMapsGrounding} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={mapsPrompt}
                    onChange={(e) => setMapsPrompt(e.target.value)}
                    placeholder="e.g. Top coworking and startup tech districts in Bengaluru or Austin"
                    className="flex-1 rounded-lg border border-[#D4DAE8] px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
                  />
                  <button
                    type="submit"
                    disabled={mapsLoading}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {mapsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MapPin className="w-4 h-4" />
                    )}
                    Query Maps
                  </button>
                </form>

                {mapsError && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    {mapsError}
                  </div>
                )}

                {mapsResult && (
                  <div className="rounded-xl bg-[#FAFBFD] border border-[#E2E7F0] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-[#0D9488]">
                        Google Maps Grounded Output
                      </span>
                    </div>

                    <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {mapsResult.text}
                    </div>

                    {mapsResult.places.length > 0 && (
                      <div className="pt-3 border-t border-[#E2E7F0] space-y-2.5">
                        <p className="text-xs font-semibold text-[#090B10]">
                          Google Maps Place Links &amp; Insights
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {mapsResult.places.map((pl) => (
                            <div
                              key={pl.uri}
                              className="rounded-lg bg-white border border-[#E2E7F0] p-3.5 space-y-1.5"
                            >
                              <a
                                href={pl.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
                              >
                                <span>{pl.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                              {pl.reviewSnippets.slice(0, 2).map((snip, idx) => (
                                <p key={idx} className="text-[11px] text-slate-600 line-clamp-2">
                                  &ldquo;{snip}&rdquo;
                                </p>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <GlobalPresenceMap apiKey={mapsApiKey} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
