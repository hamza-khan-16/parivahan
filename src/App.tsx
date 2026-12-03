import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Accessibility,
  Bell,
  ChevronRight,
  Globe,
  Menu,
  UserCheck,
  X,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from "./i18n/translations";
import type {
  CitizenDashboardPayload,
  LanguageCode,
  PublicOverviewPayload,
  ScreenId,
  UserProfile,
} from "./types";
import { apiFetch, getAuthUser, setAuthSession } from "./lib/authClient";
import { usePageTranslator } from "./lib/pageTranslator";
import { IndianTricolourFlag, ParivahanLogoMark, TricolourTopStrip } from "./components/IndianEmblems";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { HomeScreen } from "./screens/HomeScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { CitizenDashboardScreen } from "./screens/CitizenDashboardScreen";
import { SarathiScreen } from "./screens/SarathiScreen";
import { VahanScreen } from "./screens/VahanScreen";
import { EChallanScreen } from "./screens/EChallanScreen";
import { DocumentWalletScreen } from "./screens/DocumentWalletScreen";
import { TrackerScreen } from "./screens/TrackerScreen";
import { RtoFinderScreen } from "./screens/RtoFinderScreen";
import { AiAssistantScreen } from "./screens/AiAssistantScreen";
import { FeeCalculatorScreen } from "./screens/FeeCalculatorScreen";
import { GrievanceScreen } from "./screens/GrievanceScreen";
import { AdminDashboardScreen } from "./screens/AdminDashboardScreen";

const ALL_SCREEN_CHIPS: Array<{ id: ScreenId; label: string }> = [
  { id: "home", label: "Homepage" },
  { id: "citizen", label: "Citizen 360°" },
  { id: "sarathi", label: "Sarathi (DL)" },
  { id: "vahan", label: "Vahan (RC)" },
  { id: "echallan", label: "eChallan" },
  { id: "documents", label: "Doc Wallet & OCR" },
  { id: "tracker", label: "App Tracker" },
  { id: "rto-finder", label: "RTO Finder" },
  { id: "fee-calculator", label: "Fee Calculator" },
  { id: "grievances", label: "Grievances" },
  { id: "ai-assistant", label: "AI Voice" },
  { id: "admin", label: "Admin Console" },
  { id: "auth", label: "Login / Roles" },
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>("home");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [selectedState, setSelectedState] = useState("Delhi");
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(() => getAuthUser());
  const [overview, setOverview] = useState<PublicOverviewPayload | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [dashboard, setDashboard] = useState<CitizenDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const pageRootRef = useRef<HTMLDivElement | null>(null);
  const { isTranslating } = usePageTranslator(pageRootRef, language, activeScreen);

  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      setNetworkError(null);
      const res = await apiFetch("/api/public/overview");
      if (res.ok) {
        const json = (await res.json()) as PublicOverviewPayload;
        setOverview(json);
      }
    } catch {
      setNetworkError("Unable to reach backend services. Retry below.");
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadDashboard = useCallback(async (signedUser: UserProfile | null) => {
    if (!signedUser) {
      setDashboard(null);
      return;
    }
    setLoadingDash(true);
    try {
      const res = await apiFetch("/api/citizen/dashboard");
      if (res.ok) {
        const json = (await res.json()) as CitizenDashboardPayload;
        setDashboard(json);
      }
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadDashboard(user);
  }, [user, loadDashboard]);

  useEffect(() => {
    const onAuthRequired = () => {
      setAuthSession(null, null);
      setUser(null);
      setDashboard(null);
    };
    window.addEventListener("parivahan-auth-required", onAuthRequired);
    return () => window.removeEventListener("parivahan-auth-required", onAuthRequired);
  }, []);

  const navigate = (screen: ScreenId) => {
    setActiveScreen(screen);
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleToggleAccessibility = async () => {
    const next = !accessibilityMode;
    setAccessibilityMode(next);
    if (user) {
      await apiFetch("/api/citizen/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessibilityEnabled: next }),
      }).catch(() => {});
    }
  };

  const handleLanguageChange = async (lang: LanguageCode) => {
    setLanguage(lang);
    if (user) {
      await apiFetch("/api/citizen/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLanguage: lang }),
      }).catch(() => {});
    }
  };

  const topNavGroupActive = (key: "home" | "citizen" | "services" | "track" | "ai"): boolean => {
    if (key === "home") return activeScreen === "home";
    if (key === "citizen") return activeScreen === "citizen" || activeScreen === "documents";
    if (key === "services")
      return (
        activeScreen === "sarathi" ||
        activeScreen === "vahan" ||
        activeScreen === "echallan" ||
        activeScreen === "fee-calculator" ||
        activeScreen === "grievances"
      );
    if (key === "track") return activeScreen === "tracker" || activeScreen === "rto-finder";
    if (key === "ai") return activeScreen === "ai-assistant";
    return false;
  };

  const rtos = overview?.rtos ?? [];
  const allStates = overview?.allStates ?? [
    "Delhi",
    "Maharashtra",
    "Karnataka",
    "Uttar Pradesh",
    "Tamil Nadu",
    "Gujarat",
    "Telangana",
  ];

  return (
    <div
      ref={pageRootRef}
      className={`min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] ${accessibilityMode ? "a11y-mode" : ""}`}
    >
      {/* Strict 3-Zone Top Header */}
      <header className="sticky top-0 z-40 bg-[#0F2942] text-white border-b border-slate-800">
        <TricolourTopStrip />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Identity */}
          <button
            onClick={() => navigate("home")}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <ParivahanLogoMark className="w-10 h-10" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight leading-none">{t.brandName}</span>
                <IndianTricolourFlag className="w-6 h-4" />
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-300 mt-0.5">
                Independent Prototype
              </div>
            </div>
          </button>

          {/* Zone 2: 5 Primary Navigation Links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1">
            <button
              onClick={() => navigate("home")}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                topNavGroupActive("home") ? "bg-white/15 text-white" : "text-slate-200 hover:text-white"
              }`}
            >
              {t.navHome}
            </button>
            <button
              onClick={() => navigate("citizen")}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                topNavGroupActive("citizen") ? "bg-white/15 text-white" : "text-slate-200 hover:text-white"
              }`}
            >
              {t.navCitizen}
            </button>
            <button
              onClick={() => navigate("sarathi")}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                topNavGroupActive("services") ? "bg-white/15 text-white" : "text-slate-200 hover:text-white"
              }`}
            >
              {t.navServices}
            </button>
            <button
              onClick={() => navigate("tracker")}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                topNavGroupActive("track") ? "bg-white/15 text-white" : "text-slate-200 hover:text-white"
              }`}
            >
              {t.navTrackLocate}
            </button>
            <button
              onClick={() => navigate("ai-assistant")}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                topNavGroupActive("ai") ? "bg-white/15 text-white" : "text-slate-200 hover:text-white"
              }`}
            >
              {t.navAiAssistant}
            </button>
          </nav>

          {/* Zone 3: Account CTA & Mobile Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate("auth")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#0F2942] hover:bg-slate-100 text-xs font-bold cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{user ? user.fullName.split(" ")[0] : t.signInCta}</span>
            </button>
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-white hover:bg-white/10 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0F2942] border-t border-slate-700 px-4 py-3 grid grid-cols-2 gap-2">
            {ALL_SCREEN_CHIPS.map((chip) => (
              <button
                key={chip.id}
                onClick={() => navigate(chip.id)}
                className={`px-3 py-2 rounded-lg text-left text-xs font-semibold cursor-pointer ${
                  activeScreen === chip.id ? "bg-[#D97706] text-white" : "bg-white/10 text-slate-100"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Workspace Quick-Switch & Accessibility/Language Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {ALL_SCREEN_CHIPS.map((chip) => (
              <button
                key={chip.id}
                onClick={() => navigate(chip.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeScreen === chip.id
                    ? "bg-[#0F2942] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0F2942]"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                onClick={() => navigate("citizen")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
                title="View Notifications"
              >
                <Bell className="w-3.5 h-3.5 text-[#B45309]" />
                <span className="tabular-nums">{dashboard?.counts.unreadNotifications ?? 0}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleAccessibility}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                accessibilityMode
                  ? "bg-[#0F2942] text-white border-[#0F2942]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              aria-pressed={accessibilityMode}
            >
              <Accessibility className="w-3.5 h-3.5" />
              <span>A11y Mode</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-2 py-1 border border-slate-300 rounded-md bg-white">
              <Globe className="w-3.5 h-3.5 text-[#0F2942] shrink-0" />
              <select
                aria-label="Interface Language"
                value={language}
                onChange={(e) => void handleLanguageChange(e.target.value as LanguageCode)}
                className="notranslate text-xs font-semibold bg-transparent text-[#0F2942] focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="notranslate">
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {(isTranslating || loadingOverview) && (
          <div className="h-[2.5px] w-full translate-progress-bar" aria-label="Translating or loading content" />
        )}
      </div>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 transition-opacity duration-200 ${
          isTranslating ? "opacity-80" : "opacity-100"
        }`}
      >
        {networkError && (
          <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800">
            <span>{networkError}</span>
            <button
              onClick={() => void loadOverview()}
              className="font-bold underline cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        )}

        {loadingOverview && !overview && activeScreen === "home" && (
          <div className="space-y-6 mb-6" aria-hidden="true">
            <div className="h-64 rounded-xl skeleton-shimmer border border-slate-200" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-36 rounded-xl skeleton-shimmer border border-slate-200" />
              <div className="h-36 rounded-xl skeleton-shimmer border border-slate-200" />
              <div className="h-36 rounded-xl skeleton-shimmer border border-slate-200" />
            </div>
          </div>
        )}

        <ErrorBoundary onReset={() => navigate("home")}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeScreen === "home" && (
                <HomeScreen
                  t={t}
                  overview={overview}
                  selectedState={selectedState}
                  onSelectState={setSelectedState}
                  onNavigate={navigate}
                  isAuthenticated={Boolean(user)}
                  user={user}
                  dashboard={dashboard}
                />
              )}
              {activeScreen === "auth" && (
                <AuthScreen
                  currentUser={user}
                  allStates={allStates}
                  onAuthenticated={(u) => {
                    setUser(u);
                    setSelectedState(u.state);
                    setAccessibilityMode(u.accessibilityEnabled);
                  }}
                  onSignedOut={() => {
                    setUser(null);
                    setDashboard(null);
                    navigate("home");
                  }}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "citizen" && (
                <CitizenDashboardScreen
                  user={user}
                  dashboard={dashboard}
                  loading={loadingDash}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "sarathi" && (
                <SarathiScreen
                  user={user}
                  dashboard={dashboard}
                  rtos={rtos}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "vahan" && (
                <VahanScreen
                  user={user}
                  dashboard={dashboard}
                  rtos={rtos}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "echallan" && (
                <EChallanScreen
                  user={user}
                  dashboard={dashboard}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "documents" && (
                <DocumentWalletScreen
                  user={user}
                  dashboard={dashboard}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "tracker" && (
                <TrackerScreen
                  user={user}
                  dashboard={dashboard}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "rto-finder" && (
                <RtoFinderScreen
                  user={user}
                  rtos={rtos}
                  dashboard={dashboard}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "ai-assistant" && (
                <AiAssistantScreen
                  user={user}
                  language={language}
                  onLanguageChange={(lang) => void handleLanguageChange(lang)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "fee-calculator" && (
                <FeeCalculatorScreen allStates={allStates} initialState={selectedState} />
              )}
              {activeScreen === "grievances" && (
                <GrievanceScreen
                  user={user}
                  dashboard={dashboard}
                  onRefresh={() => void loadDashboard(user)}
                  onNavigate={navigate}
                />
              )}
              {activeScreen === "admin" && (
                <AdminDashboardScreen user={user} onNavigate={navigate} />
              )}
            </motion.div>
          </AnimatePresence>
        </ErrorBoundary>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div>
            <div className="font-bold text-[#0F2942]">
              Parivahan One — Independent Transport Services Prototype
            </div>
            <p className="mt-1">
              Not affiliated with the Ministry of Road Transport & Highways or any official Government portal. Simulated records persisted in Cloud SQL PostgreSQL.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0 font-semibold text-[#0F2942]">
            <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center gap-1">
              API Docs <ChevronRight className="w-3 h-3" />
            </a>
            <button onClick={() => navigate("grievances")} className="hover:underline cursor-pointer">
              Support & Grievances
            </button>
            <button onClick={() => navigate("admin")} className="hover:underline cursor-pointer">
              Officer Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
