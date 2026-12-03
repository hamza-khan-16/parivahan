import React, { useState } from "react";
import { MessageSquareWarning, Send } from "lucide-react";
import type { CitizenDashboardPayload, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";

interface GrievanceScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const GrievanceScreen: React.FC<GrievanceScreenProps> = ({
  user,
  dashboard,
  onRefresh,
  onNavigate,
}) => {
  const [category, setCategory] = useState("CHALLAN_DISPUTE");
  const [referenceId, setReferenceId] = useState("CH-DL14-2026-88412");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <AuthGateNotice
        title="Citizen Grievance & Dispute Cell"
        description="Sign in to raise eChallan disputes, report fake SMS phishing links, or track officer grievance resolution."
        onSignIn={() => onNavigate("auth")}
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch("/api/grievances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          referenceId: referenceId.trim(),
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not file grievance");
      setSuccessMsg(`Grievance logged: ${data.grievance.grievanceId}`);
      setSubject("");
      setDescription("");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit grievance.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Citizen Redressal"
        title="Grievance Management & Challan Disputes"
        subtitle="File traffic challan disputes, fake SMS phishing reports, fee refund tickets, or RTO delay escalations and track officer remarks."
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-4">
            <MessageSquareWarning className="w-5 h-5 text-[#B45309]" />
            Raise New Grievance
          </h3>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grievance Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="CHALLAN_DISPUTE">eChallan Dispute</option>
                <option value="FAKE_CHALLAN_REPORT">Report Fake SMS / Phishing Challan</option>
                <option value="FEE_REFUND">Fee / Double Payment Refund</option>
                <option value="RTO_DELAY">RTO Application Scrutiny Delay</option>
                <option value="DOCUMENT_CORRECTION">DL / RC Record Correction</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference ID (Challan / Application / Vehicle No.)
              </label>
              <input
                type="text"
                required
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Description</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain why you are disputing or what correction is needed..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              <Send className="w-4 h-4" />
              {submitting ? "Submitting..." : "Submit Grievance"}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6">
          <h3 className="text-base font-bold text-[#0F2942] mb-4">Your Grievance Status History</h3>
          <div className="space-y-3">
            {(dashboard?.grievances ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No grievances filed under your account yet.</p>
            ) : (
              dashboard?.grievances.map((g) => (
                <div key={g.grievanceId} className="p-4 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0F2942]">{g.grievanceId}</span>
                    <span
                      className={`text-xs font-bold ${
                        g.status === "RESOLVED"
                          ? "text-emerald-700"
                          : g.status === "REJECTED"
                            ? "text-rose-700"
                            : "text-[#B45309]"
                      }`}
                    >
                      {g.status}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{g.subject}</div>
                  <p className="text-xs text-slate-600">{g.description}</p>
                  <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                    Ref: <span className="font-mono">{g.referenceId}</span> · Updated {g.updatedAt} · Officer Remarks:{" "}
                    <strong>{g.officerRemarks || "Awaiting review"}</strong>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
