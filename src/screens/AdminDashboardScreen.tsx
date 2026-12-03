import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, Lock, ShieldCheck, XCircle } from "lucide-react";
import type {
  ApplicationRecord,
  AuditLogRecord,
  GrievanceRecord,
  ScreenId,
  UserProfile,
} from "../types";
import { Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";

interface AdminDashboardScreenProps {
  user: UserProfile | null;
  onNavigate: (screen: ScreenId) => void;
}

interface AdminDashboardPayload {
  pagination: { page: number; pageSize: number; totalApplications: number; totalPages: number };
  applications: ApplicationRecord[];
  grievances: GrievanceRecord[];
  auditLogs: AuditLogRecord[];
  stats: {
    totalApplications: number;
    pendingApproval: number;
    approvedCount: number;
    openGrievances: number;
    flaggedFraudChallans: number;
    rtoCount: number;
  };
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({ user, onNavigate }) => {
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [remarksInput, setRemarksInput] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAuthorized = user && (user.role === "admin" || user.role === "rto_officer");

  const loadAdminData = useCallback(async () => {
    if (!isAuthorized) return;
    setError(null);
    const res = await apiFetch(
      `/api/admin/dashboard?page=${page}&pageSize=6&q=${encodeURIComponent(search)}`
    );
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to load admin console");
      return;
    }
    setData(json);
  }, [isAuthorized, page, search]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!isAuthorized) {
    return (
      <Card className="p-8 max-w-xl mx-auto text-center space-y-3">
        <Lock className="w-8 h-8 text-[#B45309] mx-auto" />
        <h2 className="text-xl font-bold text-[#0F2942]">RBAC Restricted: RTO Officer / Admin Only</h2>
        <p className="text-sm text-slate-600">
          This console is protected by server-side Role-Based Access Control (`admin` or `rto_officer`). Use the Demo Role Switcher on the Login screen to evaluate Officer capabilities.
        </p>
        <Button onClick={() => onNavigate("auth")}>Switch to Demo RTO Admin</Button>
      </Card>
    );
  }

  const handleReviewApp = async (appId: string, decision: "APPROVE" | "REJECT") => {
    const res = await apiFetch(`/api/admin/applications/${encodeURIComponent(appId)}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        remarks: remarksInput.trim() || `Processed by ${user.fullName}`,
      }),
    });
    if (res.ok) {
      setStatusMsg(`Application ${appId} marked as ${decision === "APPROVE" ? "Approved" : "Action Required"}.`);
      setRemarksInput("");
      void loadAdminData();
    }
  };

  const handleResolveGrievance = async (grievanceId: string, status: "IN_REVIEW" | "RESOLVED" | "REJECTED") => {
    const res = await apiFetch(`/api/admin/grievances/${encodeURIComponent(grievanceId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        remarks: remarksInput.trim() || `Updated to ${status} by RTO Officer`,
      }),
    });
    if (res.ok) {
      setStatusMsg(`Grievance ${grievanceId} updated to ${status}.`);
      setRemarksInput("");
      void loadAdminData();
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Role-Based Access Control (RBAC)"
        title="RTO Officer & Platform Admin Console"
        subtitle="Review paginated Sarathi & Vahan applications, resolve citizen grievances, and audit security events."
        right={
          <a
            href="/api/docs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0F2942] hover:bg-slate-50"
          >
            <FileText className="w-3.5 h-3.5" />
            Swagger / OpenAPI Spec
          </a>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}

      {/* Admin KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Apps</div>
          <div className="text-xl font-extrabold text-[#0F2942] mt-1 tabular-nums">
            {data?.stats.totalApplications ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Pending Review</div>
          <div className="text-xl font-extrabold text-[#B45309] mt-1 tabular-nums">
            {data?.stats.pendingApproval ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Approved</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {data?.stats.approvedCount ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Open Grievances</div>
          <div className="text-xl font-extrabold text-[#0F2942] mt-1 tabular-nums">
            {data?.stats.openGrievances ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Flagged Fraud</div>
          <div className="text-xl font-extrabold text-rose-700 mt-1 tabular-nums">
            {data?.stats.flaggedFraudChallans ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Active RTOs</div>
          <div className="text-xl font-extrabold text-[#0F2942] mt-1 tabular-nums">
            {data?.stats.rtoCount ?? 0}
          </div>
        </Card>
      </div>

      {/* Officer Remarks Input + Search */}
      <Card className="p-4 flex flex-col md:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search applications by ID, applicant, or RTO code..."
          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <input
          type="text"
          value={remarksInput}
          onChange={(e) => setRemarksInput(e.target.value)}
          placeholder="Officer remarks applied to next Approve/Reject/Resolve action..."
          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </Card>

      {/* Paginated Applications Queue */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F2942]">Applications Scrutiny Queue</h3>
          <div className="flex items-center gap-2 text-xs">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span className="tabular-nums font-semibold">
              Page {data?.pagination.page ?? 1} / {data?.pagination.totalPages ?? 1}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= (data?.pagination.totalPages ?? 1)}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {(data?.applications ?? []).map((app) => (
            <div
              key={app.id}
              className="p-4 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0F2942]">{app.id}</span>
                  <span>· {app.module}</span>
                  <span>· {app.rtoCode}</span>
                  <span className="font-bold text-[#B45309]">· {app.overallStatus}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  {app.applicantName} — {app.serviceName}
                </div>
                <div className="text-xs text-slate-500">
                  Submitted {app.submittedDate} · Fee ₹{app.feePaid}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" onClick={() => handleReviewApp(app.id, "APPROVE")}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleReviewApp(app.id, "REJECT")}>
                  <XCircle className="w-3.5 h-3.5" />
                  Request Action
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Grievance Resolution + Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-3">
          <h3 className="text-base font-bold text-[#0F2942]">Citizen Grievances Queue</h3>
          {(data?.grievances ?? []).map((g) => (
            <div key={g.grievanceId} className="p-3.5 border border-slate-200 rounded-lg text-xs space-y-2">
              <div className="flex justify-between font-bold">
                <span className="font-mono text-[#0F2942]">{g.grievanceId}</span>
                <span className="text-[#B45309]">{g.status}</span>
              </div>
              <div className="font-semibold text-slate-800">{g.subject}</div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleResolveGrievance(g.grievanceId, "RESOLVED")}>
                  Mark Resolved
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleResolveGrievance(g.grievanceId, "IN_REVIEW")}
                >
                  In Review
                </Button>
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-6 space-y-3">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Security & Activity Audit Log
          </h3>
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {(data?.auditLogs ?? []).map((log) => (
              <div key={log.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div className="flex justify-between font-bold text-[#0F2942]">
                  <span className="font-mono">{log.action}</span>
                  <span className="text-slate-500">{log.actorRole}</span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  {log.resourceType} ({log.resourceId}) — {log.summary}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
