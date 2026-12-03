import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CarFront,
  CheckCheck,
  CreditCard,
  FileText,
  IdCard,
  ShieldAlert,
} from "lucide-react";
import type { CitizenDashboardPayload, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";

interface CitizenDashboardScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CitizenDashboardScreen: React.FC<CitizenDashboardScreenProps> = ({
  user,
  dashboard,
  loading,
  onRefresh,
  onNavigate,
}) => {
  if (!user) {
    return (
      <AuthGateNotice
        title="Unified Citizen 360° Dashboard"
        description="Sign in as a Citizen, Fleet Owner, or via Google Sign-In to view your vehicles, driving licences, expiry notifications, challans, and active applications."
        onSignIn={() => onNavigate("auth")}
      />
    );
  }

  const handleMarkAllRead = async () => {
    await apiFetch("/api/notifications/read-all", { method: "PATCH" });
    onRefresh();
  };

  const counts = dashboard?.counts;

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker={`Citizen 360° Hub · ${user.state}`}
        title={`Welcome, ${user.fullName}`}
        subtitle="Unified status of your Driving Licences, Registered Vehicles, Document Expiry Alerts, Pending eChallans, and RTO Applications."
        right={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
              {loading ? "Syncing..." : "Refresh Data"}
            </Button>
            <Button size="sm" onClick={() => onNavigate("sarathi")}>
              New DL Request
            </Button>
            <Button variant="accent" size="sm" onClick={() => onNavigate("vahan")}>
              New Vehicle Request
            </Button>
          </div>
        }
      />

      {/* Key Metrics */}
      {loading && !dashboard ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" aria-label="Loading dashboard metrics">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl skeleton-shimmer border border-slate-200" />
          ))}
        </div>
      ) : (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Driving Licences</span>
            <IdCard className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-2xl font-extrabold text-[#0F2942] mt-2 tabular-nums">
            {counts?.licences ?? 0}
          </div>
          <button
            onClick={() => onNavigate("sarathi")}
            className="text-xs font-semibold text-[#1E3A8A] mt-2 hover:underline cursor-pointer"
          >
            Open Sarathi
          </button>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Vehicles (Vahan)</span>
            <CarFront className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-2xl font-extrabold text-[#0F2942] mt-2 tabular-nums">
            {counts?.vehicles ?? 0}
          </div>
          <button
            onClick={() => onNavigate("vahan")}
            className="text-xs font-semibold text-[#1E3A8A] mt-2 hover:underline cursor-pointer"
          >
            Manage RCs
          </button>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Challans</span>
            <CreditCard className="w-4 h-4 text-[#B45309]" />
          </div>
          <div className="text-2xl font-extrabold text-[#B45309] mt-2 tabular-nums">
            ₹{(counts?.pendingChallanAmount ?? 0).toLocaleString("en-IN")}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {counts?.pendingChallans ?? 0} pending notice(s)
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Expiring Docs</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-2 tabular-nums">
            {counts?.expiringDocuments ?? 0}
          </div>
          <button
            onClick={() => onNavigate("documents")}
            className="text-xs font-semibold text-[#1E3A8A] mt-2 hover:underline cursor-pointer"
          >
            Check Wallet
          </button>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Applications</span>
            <FileText className="w-4 h-4 text-[#0F2942]" />
          </div>
          <div className="text-2xl font-extrabold text-[#0F2942] mt-2 tabular-nums">
            {counts?.applications ?? 0}
          </div>
          <button
            onClick={() => onNavigate("tracker")}
            className="text-xs font-semibold text-[#1E3A8A] mt-2 hover:underline cursor-pointer"
          >
            Track Progress
          </button>
        </Card>
      </div>
      )}

      {/* Expiry & Security Notifications + Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-base font-bold text-[#0F2942]">
                Expiry & Compliance Notifications ({counts?.unreadNotifications ?? 0} unread)
              </h3>
            </div>
            {(counts?.unreadNotifications ?? 0) > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="w-3.5 h-3.5" />
                Mark Read
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {(dashboard?.notifications ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No active notifications for your account.</p>
            ) : (
              dashboard?.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-lg border ${
                    n.severity === "critical"
                      ? "bg-rose-50/70 border-rose-200"
                      : n.severity === "warning"
                        ? "bg-amber-50/70 border-amber-200"
                        : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F2942] flex items-center gap-1.5">
                        {n.severity === "critical" && <ShieldAlert className="w-3.5 h-3.5 text-rose-700" />}
                        <span>{n.title}</span>
                        {!n.read && <span className="text-[10px] font-bold text-[#B45309]">· NEW</span>}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                    </div>
                    {n.actionTab && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onNavigate(n.actionTab as ScreenId)}
                      >
                        Resolve
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-6 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-base font-bold text-[#0F2942]">Recent Applications & Slots</h3>
            </div>
            <button
              onClick={() => onNavigate("tracker")}
              className="text-xs font-bold text-[#1E3A8A] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-3">
            {(dashboard?.applications ?? []).slice(0, 4).map((app) => (
              <div key={app.id} className="p-3.5 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F2942]">{app.id}</span>
                  <span className="text-xs font-semibold text-[#B45309]">
                    Stage {app.currentStage}/6 · {app.overallStatus}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-800 mt-1">{app.serviceName}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {app.rtoCode} ({app.state}) · Submitted {app.submittedDate} · Fee ₹{app.feePaid}
                </div>
              </div>
            ))}

            {(dashboard?.appointments ?? []).slice(0, 2).map((apt) => (
              <div key={apt.appointmentId} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F2942]">RTO Slot: {apt.appointmentId}</span>
                  <span className="font-semibold text-emerald-700">{apt.status}</span>
                </div>
                <div className="text-xs text-slate-700 mt-1">
                  {apt.rtoName} · {apt.date} ({apt.timeSlot}) · {apt.assignedCounterOrBay}
                </div>
              </div>
            ))}

            {(dashboard?.applications ?? []).length === 0 && (
              <div className="p-4 border border-dashed border-slate-300 rounded-lg text-center">
                <p className="text-xs text-slate-600">No Sarathi or Vahan applications submitted yet.</p>
                <Button size="sm" className="mt-3" onClick={() => onNavigate("sarathi")}>
                  Start First Application <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Linked Vehicles & Driving Licences Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-base font-bold text-[#0F2942] mb-3">Linked Driving Licences</h3>
          <div className="space-y-3">
            {(dashboard?.licences ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No Driving Licence linked to this profile yet.</p>
            ) : (
              dashboard?.licences.map((dl) => (
                <div key={dl.dlNumber} className="p-3.5 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#0F2942]">{dl.dlNumber}</span>
                    <span className="text-xs font-semibold text-emerald-700">{dl.status}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {dl.holderName} · Classes: {dl.vehicleClassesJson.join(", ")} · Valid Upto {dl.validUpto}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-[#0F2942] mb-3">Registered Vehicles</h3>
          <div className="space-y-3">
            {(dashboard?.vehicles ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No vehicles registered under this account yet.</p>
            ) : (
              dashboard?.vehicles.map((v) => (
                <div key={v.regNo} className="p-3.5 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#0F2942]">{v.regNo}</span>
                    <span className="text-xs font-semibold text-slate-600">
                      {v.fuelType} · {v.rtoCode}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {v.makerModel} · Insurance {v.insuranceValidUpto} · PUCC {v.puccValidUpto}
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
