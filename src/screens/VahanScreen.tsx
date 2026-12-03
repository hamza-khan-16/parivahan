import React, { useEffect, useState } from "react";
import { CarFront, Download, FileText, LocateFixed, PlusCircle, ShieldCheck } from "lucide-react";
import type {
  ApplicationRecord,
  CitizenDashboardPayload,
  RtoOffice,
  ScreenId,
  UserProfile,
} from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";
import { downloadStructuredRecord } from "../lib/printReceipt";
import { requestLiveLocationAndResolveRto } from "../lib/liveLocation";
import { REAL_CMV_FORMS, type CmvFormSpec } from "../data/cmvForms";
import { RealCmvFormsModal } from "../components/RealCmvFormsModal";

interface VahanScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  rtos: RtoOffice[];
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const VAHAN_SERVICES = [
  "New Vehicle Registration",
  "RC Details & Status",
  "Duplicate RC (Form 26)",
  "RC Renewal (15 Years)",
  "Ownership Transfer (Form 29/30)",
  "Address Change (Form 33)",
  "Hypothecation Termination (Form 35)",
  "Vehicle Fitness (Form 38)",
  "National / State Permits",
  "Road Tax Settlement",
  "Inter-State NOC (Form 28)",
  "HSRP Plate Replacement",
];

export const VahanScreen: React.FC<VahanScreenProps> = ({
  user,
  dashboard,
  rtos,
  onRefresh,
  onNavigate,
}) => {
  const [serviceName, setServiceName] = useState(VAHAN_SERVICES[0]);
  const [vehicleRegNo, setVehicleRegNo] = useState(dashboard?.vehicles?.[0]?.regNo || "");
  const [applicantName, setApplicantName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState("9810048412");
  const [rtoCode, setRtoCode] = useState(rtos[0]?.code || "DL-14");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdApp, setCreatedApp] = useState<ApplicationRecord | null>(null);
  const [locatingRto, setLocatingRto] = useState(false);
  const [liveRtoNote, setLiveRtoNote] = useState<string | null>(null);
  const [activeCmvForm, setActiveCmvForm] = useState<CmvFormSpec | null>(null);

  // Add new vehicle to registry
  const [newRegNo, setNewRegNo] = useState("");
  const [newModel, setNewModel] = useState("");
  const [newFuel, setNewFuel] = useState("PURE ELECTRIC (BEV)");
  const [newClass, setNewClass] = useState("Motor Car (LMV)");
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [vehicleMsg, setVehicleMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.fullName && !applicantName) setApplicantName(user.fullName);
    if (dashboard?.vehicles?.[0]?.regNo && !vehicleRegNo) {
      setVehicleRegNo(dashboard.vehicles[0].regNo);
    }
  }, [user?.fullName, dashboard?.vehicles]);

  const handleAutoSelectLiveRto = async () => {
    setLocatingRto(true);
    setError(null);
    setLiveRtoNote(null);
    try {
      const res = await requestLiveLocationAndResolveRto();
      if (res.nearestRto) {
        setRtoCode(res.nearestRto.code);
        const area = res.liveAddress.city || res.liveAddress.locality || res.liveAddress.state;
        setLiveRtoNote(
          `GPS detected ${area ? `${area} · ` : ""}auto-selected nearest RTO ${res.nearestRto.code} (${res.nearestRto.city}, ${res.nearestRto.distanceKm} km).`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not detect live GPS RTO.");
    } finally {
      setLocatingRto(false);
    }
  };

  if (!user) {
    return (
      <AuthGateNotice
        title="Vahan Vehicle Registration & RC Services"
        description="Sign in to access New Vehicle Registration, RC Details, Duplicate/Renewal RC, Ownership Transfer, Hypothecation, Fitness, Permits, Road Tax, and Inter-State NOC."
        onSignIn={() => onNavigate("auth")}
      />
    );
  }

  const vahanForms = REAL_CMV_FORMS.filter((f) => f.category === "VAHAN");
  const selectedRtoObj = rtos.find((r) => r.code === rtoCode) || rtos[0];

  const handleSubmitService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedApp(null);
    setSubmitting(true);
    try {
      const res = await apiFetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: applicantName.trim(),
          mobile: mobile.trim(),
          module: "VAHAN",
          category: serviceName.includes("Fitness") || serviceName.includes("Permit") ? "Fitness & Permit" : "Vehicle RC",
          serviceName,
          rtoCode,
          vehicleRegNo: vehicleRegNo.trim() || undefined,
          formPayload: { notes },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setCreatedApp(data.application);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit Vahan application.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setVehicleMsg(null);
    setAddingVehicle(true);
    try {
      const res = await apiFetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regNo: newRegNo.trim().toUpperCase(),
          makerModel: newModel.trim(),
          fuelType: newFuel,
          vehicleClass: newClass,
          engineCc: newFuel.includes("ELECTRIC") ? 0 : 1498,
          rtoCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Vehicle registration failed");
      setVehicleMsg(`Vehicle ${data.vehicle.regNo} added to your PostgreSQL Vahan registry.`);
      setNewRegNo("");
      setNewModel("");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add vehicle.");
    } finally {
      setAddingVehicle(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="VAHAN Module"
        title="Vehicle Registration & Compliance Dashboard"
        subtitle="Manage New Registration, RC Details, Duplicate/Renewal, Ownership Transfer, Address Change, Hypothecation, Fitness, Permits, Road Tax, and NOC."
        right={
          <Button variant="accent" size="sm" onClick={() => onNavigate("fee-calculator")}>
            Estimate Road Tax
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}

      {/* Registered Vehicles Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(dashboard?.vehicles ?? []).map((v) => (
          <Card key={v.regNo} className="p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-extrabold text-[#0F2942]">{v.regNo}</span>
                <span className="text-xs font-bold text-emerald-700">{v.rcStatus}</span>
              </div>
              <div className="text-sm font-semibold text-slate-800 mt-1">{v.makerModel}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {v.fuelType} · {v.vehicleClass} · RTO {v.rtoCode}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Insurance:</span>
                  <div className="font-semibold text-slate-800">{v.insuranceValidUpto}</div>
                </div>
                <div>
                  <span className="text-slate-500">PUCC:</span>
                  <div className="font-semibold text-slate-800">{v.puccValidUpto}</div>
                </div>
                <div>
                  <span className="text-slate-500">Fitness:</span>
                  <div className="font-semibold text-slate-800">{v.fitnessValidUpto}</div>
                </div>
                <div>
                  <span className="text-slate-500">Hypothecation:</span>
                  <div className="font-semibold text-slate-800 truncate">{v.hypothecation}</div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  downloadStructuredRecord({
                    filename: `${v.regNo}_Vahan_RC_Extract.html`,
                    title: "Vahan e-Registration Certificate (RC) Extract",
                    subtitle: `${v.makerModel} · ${v.fuelType}`,
                    referenceId: v.regNo,
                    fields: [
                      { label: "Owner (Masked)", value: v.ownerNameMasked },
                      { label: "Chassis / Engine", value: `${v.chassisMasked} / ${v.engineMasked}` },
                      { label: "Registration Date", value: v.registrationDate },
                      { label: "Road Tax Receipt", value: `${v.taxReceiptNo} (INR ${v.taxAmountPaid})` },
                      { label: "Insurance Policy", value: `${v.insuranceProvider} (${v.policyNo})` },
                      { label: "PUCC Certificate", value: `${v.puccCertNo} · Valid ${v.puccValidUpto}` },
                    ],
                  })
                }
              >
                <Download className="w-3.5 h-3.5" />
                RC / Tax Extract
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setVehicleRegNo(v.regNo);
                  setServiceName("Hypothecation Termination (Form 35)");
                }}
              >
                Apply Service
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Vahan Service Request Form + Quick Vehicle Registration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-4">
            <CarFront className="w-5 h-5" /> Apply for Vahan RC, Permit, Tax or NOC Service
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
            {VAHAN_SERVICES.map((srv) => (
              <button
                key={srv}
                type="button"
                onClick={() => setServiceName(srv)}
                className={`p-2 text-left rounded-lg border text-xs font-semibold cursor-pointer ${
                  serviceName === srv
                    ? "bg-[#0F2942] text-white border-[#0F2942]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {srv}
              </button>
            ))}
          </div>

          {createdApp && (
            <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <div className="font-bold">
                Submitted: <span className="font-mono">{createdApp.id}</span> · Fee ₹{createdApp.feePaid}
              </div>
              <button
                onClick={() => onNavigate("tracker")}
                className="underline font-bold mt-1 cursor-pointer"
              >
                Track in Application Timeline
              </button>
            </div>
          )}

          <form onSubmit={handleSubmitService} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant / Owner Name</label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Registration No.</label>
                <input
                  type="text"
                  value={vehicleRegNo}
                  onChange={(e) => setVehicleRegNo(e.target.value.toUpperCase())}
                  placeholder="e.g. DL01CAB4821"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">10-Digit Mobile</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Registering RTO</label>
                  <button
                    type="button"
                    onClick={handleAutoSelectLiveRto}
                    disabled={locatingRto}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E3A8A] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className="w-3 h-3" />
                    {locatingRto ? "Detecting..." : "Live GPS RTO"}
                  </button>
                </div>
                <select
                  value={rtoCode}
                  onChange={(e) => setRtoCode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {rtos.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code} ({r.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {liveRtoNote && (
              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#0F2942] font-medium">
                {liveRtoNote}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Financier / Buyer / NOC Destination Details
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional Form 28/29/35 reference details"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Submitting Request..." : `Submit ${serviceName}`}
            </Button>
          </form>
        </Card>

        {/* Right column: Register Vehicle + Statutory Vahan CMVR Forms */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-3">
              <PlusCircle className="w-5 h-5 text-[#B45309]" /> Add Vehicle to Your Garage
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Register a vehicle into your PostgreSQL Vahan profile with automatic HSRP, tax receipt, and Guardian geofence initialization.
            </p>

            {vehicleMsg && (
              <div className="mb-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{vehicleMsg}</span>
              </div>
            )}

            <form onSubmit={handleAddVehicle} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Registration No.</label>
                <input
                  type="text"
                  required
                  value={newRegNo}
                  onChange={(e) => setNewRegNo(e.target.value.toUpperCase())}
                  placeholder="e.g. KA01EV4092"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Format: 2-letter State + 2-digit RTO + Series + 4 digits (e.g. DL01CAB4821 or KA01EV4092)
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Maker & Model</label>
                <input
                  type="text"
                  required
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  placeholder="e.g. Tata Nexon EV Max"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type</label>
                  <select
                    value={newFuel}
                    onChange={(e) => setNewFuel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="PURE ELECTRIC (BEV)">PURE ELECTRIC (BEV)</option>
                    <option value="PETROL">PETROL</option>
                    <option value="DIESEL (BS-VI)">DIESEL (BS-VI)</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Class</label>
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Motor Car (LMV)">Motor Car (LMV)</option>
                    <option value="Two-Wheeler (MCWG)">Two-Wheeler (MCWG)</option>
                    <option value="Light Goods Vehicle (LGV)">Light Goods Vehicle (LGV)</option>
                  </select>
                </div>
              </div>
              <Button type="submit" variant="secondary" disabled={addingVehicle} className="w-full">
                {addingVehicle ? "Registering..." : "Register Vehicle in Vahan"}
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-[#B45309]" /> Statutory Vahan CMVR Forms
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Fill and download printable A4 CMVR 1989 forms (Form 20, 26, 28, 29, 30, 35, 38) prefilled with your RC details.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {vahanForms.map((fm) => (
                <button
                  key={fm.code}
                  type="button"
                  onClick={() => setActiveCmvForm(fm)}
                  className="p-2.5 text-left rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#0F2942] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-[#0F2942]">{fm.code}</div>
                  <div className="text-[11px] text-slate-600 line-clamp-1">{fm.title}</div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <RealCmvFormsModal
        form={activeCmvForm}
        defaults={{
          fullName: applicantName || user.fullName,
          rtoCode,
          state: selectedRtoObj?.state || user.state,
          dlNumber: dashboard?.licences?.[0]?.dlNumber || "",
          vehicleRegNo: vehicleRegNo || dashboard?.vehicles?.[0]?.regNo || "",
          address: "",
        }}
        onClose={() => setActiveCmvForm(null)}
      />
    </div>
  );
};
