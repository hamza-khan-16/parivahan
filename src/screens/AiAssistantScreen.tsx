import React, { useState } from "react";
import { Bot, Mic, MicOff, Send, Volume2, VolumeX } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../i18n/translations";
import type { LanguageCode, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";

interface AiAssistantScreenProps {
  user: UserProfile | null;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onNavigate: (screen: ScreenId) => void;
}

interface ChatTurn {
  role: "user" | "model";
  text: string;
  toolsUsed?: string[];
}

export const AiAssistantScreen: React.FC<AiAssistantScreenProps> = ({
  user,
  language,
  onLanguageChange,
  onNavigate,
}) => {
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "model",
      text: "Namaste! I am your Parivahan One Multilingual AI Assistant. Ask about your vehicles, pending eChallans, fake SMS links, RTO fees, or say voice commands like 'open echallan', 'open document wallet', or 'open fee calculator'.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  const matchVoiceNavigation = (transcript: string): ScreenId | null => {
    const t = transcript.toLowerCase();
    if (t.includes("open home") || t.includes("go to home")) return "home";
    if (t.includes("citizen") || t.includes("dashboard")) return "citizen";
    if (t.includes("sarathi") || t.includes("driving licence") || t.includes("license")) return "sarathi";
    if (t.includes("vahan") || t.includes("vehicle")) return "vahan";
    if (t.includes("challan") && t.includes("open")) return "echallan";
    if (t.includes("wallet") || t.includes("document") || t.includes("ocr")) return "documents";
    if (t.includes("tracker") || t.includes("track application")) return "tracker";
    if (t.includes("rto") || t.includes("map") || t.includes("slot")) return "rto-finder";
    if (t.includes("calculator") || t.includes("fee")) return "fee-calculator";
    if (t.includes("grievance") || t.includes("dispute")) return "grievances";
    if (t.includes("admin")) return "admin";
    return null;
  };

  const speakText = (text: string) => {
    if (!speakReplies || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 320));
    utter.lang = activeLangObj.speechLocale;
    window.speechSynthesis.speak(utter);
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text) return;

    const navTarget = matchVoiceNavigation(text);
    if (navTarget && (text.toLowerCase().startsWith("open ") || text.toLowerCase().startsWith("go to "))) {
      setVoiceFeedback(`Voice Navigation triggered -> ${navTarget}`);
      onNavigate(navTarget);
      return;
    }

    if (!user) {
      onNavigate("auth");
      return;
    }

    const nextHistory = [...messages, { role: "user" as const, text }];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await apiFetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          language: activeLangObj.englishName,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assistant request failed");
      const toolsUsed = Array.isArray(data.toolsExecuted)
        ? data.toolsExecuted.map((t: { name: string }) => t.name)
        : [];
      setMessages((prev) => [...prev, { role: "model", text: data.reply, toolsUsed }]);
      speakText(data.reply);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: err instanceof Error ? err.message : "Could not reach Gemini Assistant.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceCapture = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceFeedback("Browser SpeechRecognition API is unavailable in this headless/browser environment. Type a command like 'open echallan' below.");
      return;
    }

    const rec = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();

    rec.lang = activeLangObj.speechLocale;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    setVoiceFeedback(`Listening in ${activeLangObj.nativeName} (${activeLangObj.speechLocale})...`);

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setVoiceFeedback(`Heard: "${transcript}"`);
      void handleSend(transcript);
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceFeedback("Voice capture failed or microphone permission denied.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Multilingual Gemini AI & Voice Navigation"
        title="Ask Parivahan One AI Assistant"
        subtitle="Query your PostgreSQL vehicle, DL, challan, and application status or use hands-free voice commands in 11 Indian languages."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Assistant Response Language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.englishName})
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSpeakReplies((prev) => !prev)}
            >
              {speakReplies ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {speakReplies ? "Speech Output On" : "Speech Output Off"}
            </Button>
          </div>
        }
      />

      {!user ? (
        <AuthGateNotice
          title="Sign In to Chat with Your Transport Data"
          description="Your AI Assistant queries only your signed-in PostgreSQL vehicles, challans, and applications."
          onSignIn={() => onNavigate("auth")}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 p-6 flex flex-col min-h-[460px]">
            {voiceFeedback && (
              <div className="mb-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-[#0F2942]">
                {voiceFeedback}
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto pr-1 mb-4 max-h-[380px]">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#0F2942] text-white ml-8"
                      : "bg-slate-50 border border-slate-200 text-slate-800 mr-8"
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-70 mb-1 flex items-center gap-1.5">
                    {m.role === "model" && <Bot className="w-3.5 h-3.5" />}
                    {m.role === "user" ? user.fullName : "Parivahan One AI"}
                    {m.toolsUsed && m.toolsUsed.length > 0 && (
                      <span className="font-mono text-[10px]">· Tools: {m.toolsUsed.join(", ")}</span>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap">{m.text}</div>
                </div>
              ))}
              {loading && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 mr-8">
                  Checking PostgreSQL transport records and formulating reply in {activeLangObj.englishName}...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex gap-2 pt-3 border-t border-slate-200"
            >
              <Button
                type="button"
                variant={listening ? "danger" : "secondary"}
                onClick={handleVoiceCapture}
                title="Voice Command or Query"
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask in ${activeLangObj.nativeName} or say 'open fee calculator'...`}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
                Send
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-[#0F2942]">Quick Prompts & Voice Commands</h3>
            <div className="space-y-2">
              {[
                "Summarize my vehicles, pending challans, and active applications.",
                "Is challan CH-FAKE-SMS-00912 for UP16AT3319 real or a scam?",
                "Estimate road tax for a ₹9,00,000 electric car in Delhi vs Karnataka.",
                "Which RTO centers near Mumbai have Smart Track ADTT?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => void handleSend(prompt)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-[#0F2942] bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-[#0F2942]">Voice Navigation Phrases</div>
              <p>Try speaking or typing: "open sarathi", "open vahan", "open echallan", "open wallet", "open rto", or "open calculator".</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
