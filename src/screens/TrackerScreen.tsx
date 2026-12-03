import React, { useState } from "react";
import { CheckCircle2, CircleDashed, Clock, Download, Search, XCircle } from "lucide-react";
import type { ApplicationRecord, CitizenDashboardPayload, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";
import { downloadStructuredRecord } from "../lib/printReceipt";

interface TrackerScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const TrackerScreen: React.FC<TrackerScreenProps> = ({
  user,
  dashboard,
  onRefresh,
  onNavigate,
}) => {
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState<"ALL" | "SARATHI" | "VAHAN">("ALL");
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [findName, setFindName] = useState(user?.fullName || "");
  const [findResults, setFindResults] = useState<ApplicationRecord[] | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Public Know Your Application Status check
  const [publicAppId, setPublicAppId] = useState("P1-SAR-DL14-10048");
  const [publicApp, setPublicApp] = useState<{
    id: string;
    module: string;
    serviceName: string;
    rtoCode: string;
    rtoName: string;
    state: string;
    submittedDate: string;
    estimatedCompletion: string;
    currentStage: number;
    overallStatus: string;
    milestonesJson: ApplicationRecord["milestonesJson"];
  } | null>(null);
  const [publicErr, setPublicErr] = useState<string | null>(null);
  const [publicLoading, setPublicLoading] = useState(false);

  const handlePublicLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublicErr(null);
    setPublicApp(null);
    setPublicLoading(true);
    try {
      const res = await fetch(
        `/api/applications/public-status/${encodeURIComponent(publicAppId.trim().toUpperCase())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Application ID not found.");
      setPublicApp(data.application);
    } catch (err) {
      setPublicErr(err instanceof Error ? err.message : "Could not check application status.");
    } finally {
      setPublicLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHeader
          kicker="Public Application Status Portal"
          title="Know Your Sarathi / Vahan Application Status"
          subtitle="Check real-time 6-stage RTO scrutiny and ADTT milestones publicly by Application ID without exposing personal PII, or sign in for full account recovery and withdrawal."
        />

        <Card className="p-6 space-y-4">
          <form onSubmit={handlePublicLookup} className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2 flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                required
                value={publicAppId}
                onChange={(e) => setPublicAppId(e.target.value.toUpperCase())}
                placeholder="Enter Application ID (e.g. P1-SAR-DL14-10048)"
                className="w-full text-sm font-mono outline-none"
              />
            </div>
            <Button type="submit" disabled={publicLoading}>
              {publicLoading ? "Checking..." : "Check Application Status"}
            </Button>
          </form>

          {publicErr && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {publicErr}
            </div>
          )}

          {publicApp && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-sm font-bold text-[#B45309]">{publicApp.id}</div>
                  <h3 className="text-lg font-bold text-[#0F2942]">{publicApp.serviceName}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {publicApp.module} · {publicApp.rtoName} ({publicApp.rtoCode}, {publicApp.state}) · Submitted{" "}
                    {publicApp.submittedDate}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-sm font-extrabold text-[#0F2942]">{publicApp.overallStatus}</div>
                  <div className="text-xs text-slate-500">
                    Stage {publicApp.currentStage}/6 · ETA {publicApp.estimatedCompletion}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {publicApp.milestonesJson.map((m) => (
                  <div key={m.step} className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {m.status === "completed" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      ) : m.status === "in_progress" ? (
                        <Clock className="w-4 h-4 text-[#B45309]" />
                      ) : (
                        <CircleDashed className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 pb-2.5 border-b border-slate-100 last:border-b-0">
                      <div className="flex flex-wrap justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0F2942]">
                          Step {m.step}: {m.title}
                        </span>
                        <span className="font-mono text-slate-500">{m.timestamp || "Pending"}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {m.department} — {m.remarks}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <AuthGateNotice
          title="Sign In for Personal Application Vault & Withdrawal"
          description="Sign in to browse all applications linked to your citizen profile, recover forgotten application numbers by name, or withdraw pending requests."
          onSignIn={() => onNavigate("auth")}
        />
      </div>
    );
  }

  const apps = (dashboard?.applications ?? []).filter((a) => {
    if (moduleFilter !== "ALL" && a.module !== moduleFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      a.id.toLowerCase().includes(q) ||
      a.serviceName.toLowerCase().includes(q) ||
      a.rtoCode.toLowerCase().includes(q) ||
      (a.vehicleRegNo?.toLowerCase().includes(q) ?? false)
    );
  });

  const activeApp = apps.find((a) => a.id === selectedAppId) ?? apps[0] ?? null;

  const handleFind = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch(`/api/applications/find?name=${encodeURIComponent(findName)}`);
    const data = await res.json();
    if (res.ok) setFindResults(data.applications);
  };

  const handleWithdraw = async (appId: string) => {
    setActionMsg(null);
    const res = await apiFetch(`/api/applications/${encodeURIComponent(appId)}/withdraw`, {
      method: "PATCH",
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(`Application ${appId} marked as Withdrawn / Cancelled.`);
      onRefresh();
    } else {
      setActionMsg(data.error || "Unable to withdraw application.");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="End-to-End Application Tracking"
        title="Application Timeline, Recovery & Withdrawal"
        subtitle="Inspect step-by-step officer scrutiny, ADTT track testing, fee settlement, and digital issuance milestones."
      />

      {actionMsg && (
        <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold text-[#0F2942]">
          {actionMsg}
        </div>
      )}

      {/* Search & Find Forgotten Application No */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex items-center gap-2 flex-1">
            <Search className="w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by Application ID (P1-SAR-...) or Service..."
              className="w-full text-sm outline-none"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as "ALL" | "SARATHI" | "VAHAN")}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
          >
            <option value="ALL">All Modules</option>
            <option value="SARATHI">SARATHI (DL)</option>
            <option value="VAHAN">VAHAN (RC)</option>
          </select>
        </Card>

        <Card className="lg:col-span-5 p-4">
          <form onSubmit={handleFind} className="flex gap-2">
            <input
              type="text"
              value={findName}
              onChange={(e) => setFindName(e.target.value)}
              placeholder="Find forgotten app no. by name..."
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              Find App No.
            </Button>
          </form>
          {findResults && (
            <div className="mt-2 text-xs text-slate-600">
              Found {findResults.length} record(s):{" "}
              {findResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedAppId(r.id)}
                  className="font-mono font-bold text-[#1E3A8A] underline mr-2 cursor-pointer"
                >
                  {r.id}
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Master-Detail Timeline View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {apps.length === 0 ? (
            <Card className="p-6 text-center text-sm text-slate-500">
              No matching applications found. Submit a Sarathi or Vahan service first.
            </Card>
          ) : (
            apps.map((app) => (
              <Card
                key={app.id}
                onClick={() => setSelectedAppId(app.id)}
                className={`p-4 cursor-pointer transition-colors ${
                  activeApp?.id === app.id ? "border-[#0F2942] bg-slate-50" : "hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#0F2942]">{app.id}</span>
                  <span className="font-bold text-[#B45309]">{app.overallStatus}</span>
                </div>
                <div className="text-sm font-bold text-slate-800 mt-1">{app.serviceName}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {app.module} · {app.rtoCode} · Stage {app.currentStage}/6
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {activeApp ? (
            <Card className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="font-mono text-sm font-bold text-[#B45309]">{activeApp.id}</div>
                  <h3 className="text-xl font-bold text-[#0F2942] mt-0.5">{activeApp.serviceName}</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {activeApp.applicantName} · {activeApp.rtoName} ({activeApp.rtoCode}) · ETA{" "}
                    {activeApp.estimatedCompletion}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      downloadStructuredRecord({
                        filename: `${activeApp.id}_Status.html`,
                        title: "Application Timeline Summary",
                        subtitle: activeApp.serviceName,
                        referenceId: activeApp.id,
                        fields: [
                          { label: "Applicant", value: activeApp.applicantName },
                          { label: "Module / Category", value: `${activeApp.module} · ${activeApp.category}` },
                          { label: "RTO", value: `${activeApp.rtoCode} (${activeApp.state})` },
                          { label: "Status", value: `${activeApp.overallStatus} (Stage ${activeApp.currentStage}/6)` },
                          { label: "Fee Paid", value: `INR ${activeApp.feePaid}` },
                        ],
                      })
                    }
                  >
                    <Download className="w-3.5 h-3.5" />
                    Print Status
                  </Button>
                  {activeApp.overallStatus !== "Approved" &&
                    activeApp.overallStatus !== "Withdrawn / Cancelled" && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleWithdraw(activeApp.id)}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Withdraw
                      </Button>
                    )}
                </div>
              </div>

              {/* 6-Stage Vertical Milestone Timeline */}
              <div className="space-y-4">
                {activeApp.milestonesJson.map((m) => (
                  <div key={m.step} className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {m.status === "completed" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                      ) : m.status === "in_progress" ? (
                        <Clock className="w-5 h-5 text-[#B45309]" />
                      ) : (
                        <CircleDashed className="w-5 h-5 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 pb-3 border-b border-slate-100 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-bold text-[#0F2942]">
                          Step {m.step}: {m.title}
                        </div>
                        <span className="text-xs font-mono text-slate-500">
                          {m.timestamp || "Pending"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {m.department} — {m.remarks}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-sm text-slate-500">
              Select an application from the left list to inspect its milestone timeline.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
