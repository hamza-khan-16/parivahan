import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Bot,
  Calculator,
  CarFront,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileCheck2,
  FileSearch,
  FileText,
  HelpCircle,
  IdCard,
  LocateFixed,
  MapPin,
  MessageSquareWarning,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import heroImage from "../assets/images/parivahan_one_hero_1796287343305.jpg";
import pmVisionImage from "../assets/images/pm_india_vision.jpg";
import pmOfficialImage from "../assets/images/pm_india_official.jpg";
import bharatTollImage from "../assets/images/parivahan_bharat_banner_1796285979843.jpg";
import type { CitizenDashboardPayload, PublicOverviewPayload, ScreenId, UserProfile } from "../types";
import type { TranslationStrings } from "../i18n/translations";
import { IndianTricolourFlag, ParivahanLogoMark } from "../components/IndianEmblems";
import { Button, Card, SectionHeader } from "../components/ui/Primitives";
import { REAL_CMV_FORMS, type CmvFormCategory, type CmvFormSpec } from "../data/cmvForms";
import { RealCmvFormsModal } from "../components/RealCmvFormsModal";
import { requestLiveLocationAndResolveRto, type LiveRtoResolution } from "../lib/liveLocation";

interface HomeScreenProps {
  t: TranslationStrings;
  overview: PublicOverviewPayload | null;
  selectedState: string;
  onSelectState: (state: string) => void;
  onNavigate: (screen: ScreenId) => void;
  isAuthenticated: boolean;
  user?: UserProfile | null;
  dashboard?: CitizenDashboardPayload | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  overview,
  selectedState,
  onSelectState,
  onNavigate,
  isAuthenticated,
  user,
  dashboard,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string>("faq-prototype");
  const [quickQuery, setQuickQuery] = useState("");
  const [rtoQueryResult, setRtoQueryResult] = useState<string | null>(null);
  const [liveLocating, setLiveLocating] = useState(false);
  const [liveRtoData, setLiveRtoData] = useState<LiveRtoResolution | null>(null);
  const [formCategoryFilter, setFormCategoryFilter] = useState<"ALL" | CmvFormCategory>("ALL");
  const [formSearch, setFormSearch] = useState("");
  const [activeCmvForm, setActiveCmvForm] = useState<CmvFormSpec | null>(null);

  const states = overview?.allStates ?? [
    "Delhi",
    "Maharashtra",
    "Karnataka",
    "Uttar Pradesh",
    "Tamil Nadu",
    "Gujarat",
    "Telangana",
  ];
  const activeStateRule = overview?.stateRules?.[selectedState] ?? overview?.stateRules?.Delhi;

  const stateRtos = useMemo(() => {
    const all = overview?.rtos ?? [];
    if (!selectedState || selectedState === "All") return all;
    return all.filter((r) => r.state === selectedState);
  }, [overview, selectedState]);

  const serviceDirectory: Array<{
    id: ScreenId;
    title: string;
    moduleTag: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "sarathi",
      title: "Driving Licence (SARATHI)",
      moduleTag: "LL · New DL · Renewal · Test",
      desc: "Apply for Learner or Permanent DL, update address/class, upload docs with OCR, or manage tests.",
      icon: IdCard,
    },
    {
      id: "vahan",
      title: "Vehicle Services (VAHAN)",
      moduleTag: "RC · Transfer · NOC · Fitness",
      desc: "Register vehicles, check RC status, transfer ownership, terminate hypothecation, or renew fitness.",
      icon: CarFront,
    },
    {
      id: "echallan",
      title: "eChallan & Fraud Check",
      moduleTag: "Search · Pay · Phishing Scan",
      desc: "Search challans, download verified receipts, settle dues safely, and scan suspicious SMS notices.",
      icon: CreditCard,
    },
    {
      id: "documents",
      title: "Digital Document Wallet",
      moduleTag: "DL · RC · QR · OCR Vault",
      desc: "Verify QR passes, inspect Insurance/PUCC/Fitness validity, and extract document text via OCR.",
      icon: FileCheck2,
    },
    {
      id: "tracker",
      title: "Application Tracker",
      moduleTag: "Timeline · Find App No.",
      desc: "Track 6-stage progress, recover forgotten application numbers, or withdraw pending requests.",
      icon: FileSearch,
    },
    {
      id: "rto-finder",
      title: "Smart RTO Finder & Slots",
      moduleTag: "Live Map · ADTT · Booking",
      desc: "Locate RTOs on Google Maps, inspect ADTT test tracks, monitor geofences, and lock smart slots.",
      icon: MapPin,
    },
    {
      id: "fee-calculator",
      title: "RTO Fee & Tax Calculator",
      moduleTag: "State Slabs · EV Waiver",
      desc: "Compute itemized statutory fees, state road tax, electric vehicle incentives, and late penalties.",
      icon: Calculator,
    },
    {
      id: "grievances",
      title: "Grievance Management",
      moduleTag: "Disputes · Refunds · Escalation",
      desc: "Raise eChallan disputes, report phishing links, or request RTO application corrections.",
      icon: MessageSquareWarning,
    },
    {
      id: "ai-assistant",
      title: "Multilingual Voice AI",
      moduleTag: "11 Languages · Voice Nav",
      desc: "Ask transport questions or navigate screens hands-free using Gemini AI and Speech Recognition.",
      icon: Bot,
    },
  ];

  const handlePublicRtoSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim().toLowerCase();
    if (!q) {
      setRtoQueryResult("Enter an RTO code (e.g. DL-14, MH-02, TG-09) or city (e.g. Mumbai, Pune, Kochi).");
      return;
    }
    const found = (overview?.rtos ?? []).find(
      (r) => r.code.toLowerCase().includes(q) || r.city.toLowerCase().includes(q) || r.state.toLowerCase().includes(q)
    );
    if (!found) {
      setRtoQueryResult(
        `No prototype RTO matched "${quickQuery}". Try DL-14, DL-01, MH-01, MH-02, MH-12, KA-01, UP-16, TN-01, TG-09, KL-07, WB-01, or click Use Live Location.`
      );
    } else {
      setRtoQueryResult(
        `${found.code} · ${found.name} (${found.address}) · Phone ${found.phone} · ${found.workingHours}`
      );
    }
  };

  const handleUseLiveLocationHome = async () => {
    setLiveLocating(true);
    setRtoQueryResult("Requesting live GPS access from your browser...");
    try {
      const resolved = await requestLiveLocationAndResolveRto();
      setLiveRtoData(resolved);
      if (resolved.nearestRto) {
        const matchedState = states.find(
          (st) => st.toLowerCase() === (resolved.liveAddress.state || resolved.nearestRto?.state || "").toLowerCase()
        );
        if (matchedState) onSelectState(matchedState);
        setRtoQueryResult(
          `Live Location (${resolved.liveAddress.locality}${resolved.liveAddress.city ? `, ${resolved.liveAddress.city}` : ""}) -> Nearest RTO: ${resolved.nearestRto.code} · ${resolved.nearestRto.name} (${resolved.nearestRto.distanceKm} km away) · ${resolved.nearestRto.address}`
        );
      }
    } catch (err) {
      setRtoQueryResult(err instanceof Error ? err.message : "Live GPS unavailable.");
    } finally {
      setLiveLocating(false);
    }
  };

  const filteredForms = useMemo(() => {
    return REAL_CMV_FORMS.filter((f) => {
      if (formCategoryFilter !== "ALL" && f.category !== formCategoryFilter) return false;
      if (!formSearch.trim()) return true;
      const q = formSearch.trim().toLowerCase();
      return (
        f.code.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.ruleCitation.toLowerCase().includes(q) ||
        f.purpose.toLowerCase().includes(q)
      );
    });
  }, [formCategoryFilter, formSearch]);

  return (
    <div className="space-y-8">
      {/* Prototype Notice Banner */}
      <div className="bg-[#0F2942] text-white rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{t.prototypeDisclaimer}</p>
        </div>
        <a
          href="/api/docs"
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline shrink-0"
        >
          OpenAPI 3.0 Docs
        </a>
      </div>

      {/* Editorial Hero Section */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <IndianTricolourFlag className="w-8 h-[21px]" />
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B45309]">
                  {t.prototypeTagline}
                </p>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F2942] leading-[1.15]">
                {t.heroTitle}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {t.heroSubtitle}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  onClick={() => onNavigate(isAuthenticated ? "citizen" : "auth")}
                  size="md"
                >
                  {isAuthenticated ? t.heroPrimaryCta : "Sign In / Try Demo Citizen"}
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="secondary" onClick={() => onNavigate("rto-finder")} size="md">
                  {t.rtoFinderTitle}
                </Button>
                <Button variant="accent" onClick={() => onNavigate("fee-calculator")} size="md">
                  {t.calculatorTitle}
                </Button>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xl font-extrabold text-[#0F2942] tabular-nums">
                  {overview?.publicStats.rtoCount ?? 11}
                </div>
                <div className="text-xs text-slate-500">Active Real Indian RTOs</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#0F2942] tabular-nums">
                  {overview?.publicStats.smartTrackCount ?? 9}
                </div>
                <div className="text-xs text-slate-500">ADTT Automated Tracks</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#0F2942] tabular-nums">
                  {overview?.publicStats.avgWaitMins ?? 18} min
                </div>
                <div className="text-xs text-slate-500">Avg Smart Slot Wait</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#0F2942] tabular-nums">11</div>
                <div className="text-xs text-slate-500">Indian Languages + Translate</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-slate-900">
            <img
              src={heroImage}
              alt="Smart Indian expressway transport corridor visualization"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/92 via-[#0F2942]/30 to-transparent flex items-end p-6">
              <div className="text-white space-y-2">
                <div className="flex items-center gap-2">
                  <ParivahanLogoMark className="w-7 h-7" />
                  <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                    Parivahan One · Bharat Mobility Portal
                  </p>
                </div>
                <p className="text-sm font-medium text-slate-100">
                  Sarathi DL · Vahan RC · eChallan Fraud Shield · Tesseract OCR · Real RTO GPS Network
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Digital India · National Transport Vision & PM Leadership Showcase */}
      <Card className="overflow-hidden border-slate-200">
        <div className="h-1 w-full grid grid-cols-3" aria-hidden="true">
          <div className="bg-[#FF9933]" />
          <div className="bg-slate-200" />
          <div className="bg-[#138808]" />
        </div>
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <IndianTricolourFlag className="w-7 h-[19px]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
                Digital India · Contactless Citizen Transport Vision
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-[#0F2942] leading-snug">
              Faceless Governance, Smart Highways & Cashless Bharat Mobility
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Inspired by India&apos;s Digital Public Infrastructure transformation—uniting Aadhaar e-KYC, DigiLocker, FASTag expressways, Automated Driving Test Tracks (ADTT), and real Regional Transport Offices across major Indian cities into one seamless interface.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-[#0F2942]">
              <button
                onClick={() => onNavigate("rto-finder")}
                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#138808]" />
                Explore 11 Real Indian RTOs
              </button>
              <button
                onClick={() => onNavigate("documents")}
                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-[#D97706]" />
                Open Digital RC & DL Wallet
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
              <div className="h-44 overflow-hidden bg-slate-100">
                <img
                  src={pmVisionImage}
                  alt="Prime Minister of India Shri Narendra Modi — Digital India Vision"
                  loading="lazy"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-3 bg-white border-t border-slate-200">
                <div className="text-xs font-bold text-[#0F2942]">Shri Narendra Modi</div>
                <div className="text-[11px] text-slate-600">Hon&apos;ble Prime Minister · Digital India Mission</div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
              <div className="h-44 overflow-hidden bg-slate-100">
                <img
                  src={pmOfficialImage}
                  alt="Prime Minister of India official address portrait"
                  loading="lazy"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-3 bg-white border-t border-slate-200">
                <div className="text-xs font-bold text-[#0F2942]">Minimum Gov, Maximum Governance</div>
                <div className="text-[11px] text-slate-600">Faceless RTO · Cashless e-Governance Tribute</div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col">
              <div className="h-44 overflow-hidden bg-slate-100">
                <img
                  src={bharatTollImage}
                  alt="Indian National Highway FASTag electronic toll plaza corridor"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3 bg-white border-t border-slate-200">
                <div className="text-xs font-bold text-[#0F2942]">National Highway Corridors</div>
                <div className="text-[11px] text-slate-600">FASTag · Smart ADTT · AIS-140 Telemetry</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* State-Specific Service Availability & Public RTO Quick Search */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
                State-Specific Rules & Eligibility
              </p>
              <h2 className="text-lg font-bold text-[#0F2942]">Select State / UT Jurisdiction</h2>
            </div>
            <select
              aria-label="Select State Jurisdiction"
              value={selectedState}
              onChange={(e) => onSelectState(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-[#0F2942] bg-white"
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {activeStateRule && (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {activeStateRule.notes}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Faceless Sarathi</div>
                  <div className="font-bold text-[#0F2942] mt-0.5">
                    {activeStateRule.facelessSarathi ? "Enabled" : "Hybrid"}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">EV Tax Waiver</div>
                  <div className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                    {activeStateRule.evTaxWaiverPct}%
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">ADTT Track Test</div>
                  <div className="font-bold text-[#0F2942] mt-0.5">
                    {activeStateRule.adttMandatory ? "Automated Mandatory" : "Standard"}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Target SLA</div>
                  <div className="font-bold text-[#0F2942] mt-0.5 tabular-nums">
                    {activeStateRule.sakalaOrSlaDays} Working Days
                  </div>
                </div>
              </div>

              {stateRtos.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    State Services Active at {stateRtos[0].code} ({stateRtos[0].city})
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    {stateRtos[0].stateServicesJson.map((srv) => (
                      <li key={srv} className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{srv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-6 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
              Public Directory Lookup
            </p>
            <h2 className="text-lg font-bold text-[#0F2942] mt-0.5">Find an RTO Code or City</h2>
            <p className="text-xs text-slate-600 mt-1">
              Check office address, ADTT availability, working hours, and estimated queue wait times.
            </p>

            <form onSubmit={handlePublicRtoSearch} className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="e.g. DL-14, Pune, Hyderabad, Kochi..."
                className="flex-1 min-w-[160px] px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <Button type="submit" size="md">
                Search
              </Button>
              <Button
                type="button"
                variant="accent"
                size="md"
                onClick={() => void handleUseLiveLocationHome()}
                disabled={liveLocating}
              >
                <LocateFixed className="w-4 h-4" />
                {liveLocating ? "Asking GPS..." : "Use Live Location"}
              </Button>
            </form>

            {rtoQueryResult && (
              <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 space-y-1.5">
                <div>{rtoQueryResult}</div>
                {liveRtoData?.nearbyOsmRtos && liveRtoData.nearbyOsmRtos.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-200 text-[11px] text-slate-600">
                    Local OSM RTO Match: <strong>{liveRtoData.nearbyOsmRtos[0].name}</strong> ({liveRtoData.nearbyOsmRtos[0].distanceKm} km) · {liveRtoData.nearbyOsmRtos[0].address}
                  </div>
                )}
                {liveRtoData?.nearestRto && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${liveRtoData.nearestRto.lat},${liveRtoData.nearestRto.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#1E3A8A] underline"
                    >
                      Directions to {liveRtoData.nearestRto.code}
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigate("rto-finder")}
                      className="font-bold text-[#0F2942] underline cursor-pointer"
                    >
                      Open Live Map & Book Slot
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#0F2942]" />
              Prototype Helpdesk: 1800-11-0000 (Demo)
            </span>
            <button
              onClick={() => onNavigate("grievances")}
              className="font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
            >
              Contact & Grievances
            </button>
          </div>
        </Card>
      </div>

      {/* Complete Transport Services Directory */}
      <section>
        <SectionHeader
          kicker="All Modules"
          title="Citizen Transport Services Directory"
          subtitle="Every preserved Sarathi, Vahan, eChallan, and Digital Wallet workflow combined with smart automation."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {serviceDirectory.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.id}
                className="p-5 hover:border-[#1E3A8A] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F2942] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">{item.moduleTag}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F2942]">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => onNavigate(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1E3A8A] hover:text-[#0F2942] cursor-pointer"
                  >
                    Open Module <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Real Official Central Motor Vehicles Rules (CMVR 1989) Forms & FAQs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309]">
                Official CMVR 1989 Statutory Forms
              </p>
              <h3 className="text-lg font-bold text-[#0F2942] mt-0.5">
                Real Sarathi, Vahan & Medical Forms ({filteredForms.length})
              </h3>
            </div>
            <input
              type="text"
              value={formSearch}
              onChange={(e) => setFormSearch(e.target.value)}
              placeholder="Search Form 1, 2, 20, 28, 35..."
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs w-full sm:w-52"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "SARATHI", "VAHAN", "MEDICAL"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFormCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  formCategoryFilter === cat
                    ? "bg-[#0F2942] text-white border-[#0F2942]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cat === "ALL" ? "All CMVR Forms" : cat === "MEDICAL" ? "Medical (Form 1 / 1A)" : `${cat} Forms`}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredForms.map((f) => (
              <div
                key={f.code}
                className="p-3.5 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#1E3A8A] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0F2942] flex flex-wrap items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                    <span>{f.code}</span>
                    <span className="text-[#B45309]">· {f.category}</span>
                    <span className="text-slate-500 font-normal">· {f.ruleCitation}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0F2942] mt-0.5">{f.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{f.subtitle}</div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setActiveCmvForm(f)}
                >
                  Fill & Print Real Form
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-6">
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-lg font-bold text-[#0F2942]">Frequently Asked Questions</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {(overview?.faqs ?? []).map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3">
                  <button
                    onClick={() => setOpenFaqId(isOpen ? "" : faq.id)}
                    className="w-full flex items-center justify-between text-left gap-3 cursor-pointer"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                        {faq.category}
                      </span>
                      <div className="text-sm font-semibold text-[#0F2942]">{faq.question}</div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{faq.answer}</p>}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <RealCmvFormsModal
        form={activeCmvForm}
        defaults={{
          fullName: user?.fullName || "",
          rtoCode: stateRtos[0]?.code || "DL-14",
          state: selectedState,
          dlNumber: dashboard?.licences?.[0]?.dlNumber || "",
          vehicleRegNo: dashboard?.vehicles?.[0]?.regNo || "",
          address: dashboard?.licences?.[0]?.address || `${selectedState} Resident Address`,
        }}
        onClose={() => setActiveCmvForm(null)}
      />
    </div>
  );
};
