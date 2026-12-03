import React, { useEffect, useState } from "react";
import Tesseract from "tesseract.js";
import { Download, FileCheck2, FileText, IdCard, LocateFixed, ScanText, Search } from "lucide-react";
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

interface SarathiScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  rtos: RtoOffice[];
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const SARATHI_SERVICES = [
  { key: "Learner Licence", category: "Learner Licence", label: "Learner's Licence Application (Form 2)" },
  { key: "New Driving Licence", category: "Driving Licence", label: "New Driving Licence Application (Form 4)" },
  { key: "Driving Test Appointment", category: "Driving Licence", label: "Driving Test Appointment (ADTT)" },
  { key: "DL Renewal", category: "Driving Licence", label: "Driving Licence Renewal" },
  { key: "Duplicate DL", category: "Driving Licence", label: "Duplicate Driving Licence" },
  { key: "Address Change", category: "Driving Licence", label: "Address Change on Driving Licence" },
  { key: "Personal Detail Changes", category: "Driving Licence", label: "Personal Detail Correction (Name / DOB)" },
  { key: "Add Vehicle Class", category: "Driving Licence", label: "Add Vehicle Class Endorsement" },
];

export const SarathiScreen: React.FC<SarathiScreenProps> = ({
  user,
  dashboard,
  rtos,
  onRefresh,
  onNavigate,
}) => {
  const [selectedService, setSelectedService] = useState(SARATHI_SERVICES[0].key);
  const [applicantName, setApplicantName] = useState(user?.fullName || "");
  const [mobile, setMobile] = useState("9810048412");
  const [dob, setDob] = useState("1997-05-14");
  const [rtoCode, setRtoCode] = useState(rtos[0]?.code || "DL-14");
  const [vehicleClass, setVehicleClass] = useState("LMV");
  const [dlNumber, setDlNumber] = useState(dashboard?.licences?.[0]?.dlNumber || "");
  const [address, setAddress] = useState("B-42 Greater Kailash Part I, New Delhi");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdApp, setCreatedApp] = useState<ApplicationRecord | null>(null);
  const [locatingRto, setLocatingRto] = useState(false);
  const [liveRtoNote, setLiveRtoNote] = useState<string | null>(null);
  const [activeCmvForm, setActiveCmvForm] = useState<CmvFormSpec | null>(null);

  // OCR upload state
  const [ocrProgress, setOcrProgress] = useState<string | null>(null);
  const [ocrSnippet, setOcrSnippet] = useState<string | null>(null);

  // Find forgotten application number
  const [findName, setFindName] = useState(user?.fullName || "");
  const [foundApps, setFoundApps] = useState<ApplicationRecord[] | null>(null);

  useEffect(() => {
    if (user?.fullName && !applicantName) setApplicantName(user.fullName);
    if (user?.fullName && !findName) setFindName(user.fullName);
    if (dashboard?.licences?.[0]?.dlNumber && !dlNumber) {
      setDlNumber(dashboard.licences[0].dlNumber);
    }
  }, [user?.fullName, dashboard?.licences]);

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
        title="Sarathi Driving Licence Services"
        description="Sign in to submit Learner Licence, New DL, Renewal, Duplicate, Address/Personal Change, or Add Vehicle Class applications with automatic validation and OCR upload."
        onSignIn={() => onNavigate("auth")}
      />
    );
  }

  const activeServiceMeta =
    SARATHI_SERVICES.find((s) => s.key === selectedService) ?? SARATHI_SERVICES[0];

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrProgress("Initializing browser OCR engine...");
    setError(null);
    try {
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(`Scanning document (${Math.round((m.progress || 0) * 100)}%)...`);
          }
        },
      });
      const text = result.data.text.trim();
      setOcrSnippet(text.slice(0, 320) || "No clear text detected; enter details manually.");
      // Heuristic extraction for DL / DOB
      const dlMatch = text.match(/[A-Z]{2}\d{2}[- ]?\d{7,12}/i);
      if (dlMatch) setDlNumber(dlMatch[0].toUpperCase());
      const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})|(\d{2}\/\d{2}\/\d{4})/);
      if (dateMatch && dateMatch[1]) setDob(dateMatch[1]);
      setOcrProgress("OCR complete — extracted fields prefilled where matched.");
    } catch {
      setOcrProgress(null);
      setError("Could not scan image with OCR. Try a high-contrast PNG/JPG document photo.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedApp(null);

    if (!/^\d{10}$/.test(mobile.trim())) {
      setError("Automatic Validation: Mobile number must be exactly 10 digits.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: applicantName.trim(),
          mobile: mobile.trim(),
          dob,
          module: "SARATHI",
          category: activeServiceMeta.category,
          serviceName: activeServiceMeta.label,
          rtoCode,
          vehicleClass,
          dlNumber: dlNumber.trim() || undefined,
          formPayload: { dob, address, vehicleClass, ocrVerified: Boolean(ocrSnippet) },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setCreatedApp(data.application);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit Sarathi application.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFindApplicationNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch(
      `/api/applications/find?name=${encodeURIComponent(findName)}&rtoCode=${encodeURIComponent(rtoCode)}`
    );
    const data = await res.json();
    if (res.ok) setFoundApps(data.applications);
  };

  const sarathiApps = (dashboard?.applications ?? []).filter((a) => a.module === "SARATHI");
  const sarathiForms = REAL_CMV_FORMS.filter(
    (f) => f.category === "SARATHI" || f.category === "MEDICAL"
  );
  const selectedRtoObj = rtos.find((r) => r.code === rtoCode) || rtos[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="SARATHI Module"
        title="Driving Licence Services Dashboard"
        subtitle="Apply for Learner's Licence, New DL, Test Appointments, Renewals, Duplicates, Address/Detail Changes, or Add Vehicle Class with live age validation and OCR upload."
        right={
          <Button variant="secondary" size="sm" onClick={() => onNavigate("rto-finder")}>
            Book ADTT Test Slot
          </Button>
        }
      />

      {/* Existing DLs */}
      {(dashboard?.licences ?? []).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dashboard?.licences.map((dl) => (
            <Card key={dl.dlNumber} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
                    <IdCard className="w-4 h-4" /> ACTIVE DRIVING LICENCE
                  </span>
                  <span className="text-xs font-bold text-emerald-700">{dl.status}</span>
                </div>
                <div className="text-lg font-extrabold font-mono text-[#0F2942] mt-2">{dl.dlNumber}</div>
                <div className="text-sm font-semibold text-slate-800">{dl.holderName}</div>
                <div className="text-xs text-slate-600 mt-1">
                  Classes: {dl.vehicleClassesJson.join(", ")} · RTO {dl.rtoCode} · Valid Upto {dl.validUpto}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadStructuredRecord({
                      filename: `${dl.dlNumber}_Summary.html`,
                      title: "Driving Licence Digital Extract (Sarathi)",
                      subtitle: "Parivahan One Prototype Record",
                      referenceId: dl.dlNumber,
                      fields: [
                        { label: "Holder Name", value: dl.holderName },
                        { label: "Date of Birth", value: dl.dob },
                        { label: "Vehicle Classes", value: dl.vehicleClassesJson.join(", ") },
                        { label: "Issuing RTO", value: dl.rtoCode },
                        { label: "Valid Upto", value: dl.validUpto },
                        { label: "Address", value: dl.address },
                      ],
                    })
                  }
                >
                  <Download className="w-3.5 h-3.5" />
                  Print / Download DL
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setDlNumber(dl.dlNumber);
                    setSelectedService("DL Renewal");
                  }}
                >
                  Select for Renewal
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Main Sarathi Form + OCR & Find Application Number */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <h3 className="text-base font-bold text-[#0F2942] mb-4">Submit Sarathi Application</h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
            {SARATHI_SERVICES.map((srv) => (
              <button
                key={srv.key}
                type="button"
                onClick={() => setSelectedService(srv.key)}
                className={`p-2.5 text-left rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  selectedService === srv.key
                    ? "bg-[#0F2942] text-white border-[#0F2942]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {srv.key}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {createdApp && (
            <div className="mb-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" />
                Application Submitted: <span className="font-mono">{createdApp.id}</span>
              </div>
              <p>
                Fee settled: ₹{createdApp.feePaid} · Assigned {createdApp.counterNo} · Status: {createdApp.overallStatus}
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onNavigate("tracker")}>
                  Track Application
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadStructuredRecord({
                      filename: `${createdApp.id}_Acknowledgement.html`,
                      title: "Sarathi Application Acknowledgement",
                      subtitle: createdApp.serviceName,
                      referenceId: createdApp.id,
                      fields: [
                        { label: "Applicant Name", value: createdApp.applicantName },
                        { label: "RTO", value: `${createdApp.rtoCode} — ${createdApp.rtoName}` },
                        { label: "Fee Settled", value: `INR ${createdApp.feePaid}` },
                        { label: "Estimated Completion", value: createdApp.estimatedCompletion },
                      ],
                    })
                  }
                >
                  Print Acknowledgement
                </Button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Full Name</label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Class</label>
                <select
                  value={vehicleClass}
                  onChange={(e) => setVehicleClass(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="MCWOG">MCWOG (Gearless 2W · 16+)</option>
                  <option value="MCWG">MCWG (Geared 2W · 18+)</option>
                  <option value="LMV">LMV (Light Motor Vehicle)</option>
                  <option value="LMV-TR">LMV-TR (Transport)</option>
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Target RTO</label>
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

            {selectedService !== "Learner Licence" && selectedService !== "New Driving Licence" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Existing Driving Licence Number
                </label>
                <input
                  type="text"
                  value={dlNumber}
                  onChange={(e) => setDlNumber(e.target.value)}
                  placeholder="e.g. DL14-20210048219"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address / Correction Notes</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            {/* Smart OCR Document Upload */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F2942] flex items-center gap-1.5">
                  <ScanText className="w-4 h-4 text-[#B45309]" />
                  Upload Supporting ID / DL Image (Smart Tesseract OCR)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleOcrUpload}
                  className="text-xs text-slate-600 max-w-[200px]"
                />
              </div>
              {ocrProgress && <p className="text-xs text-[#1E3A8A] font-medium">{ocrProgress}</p>}
              {ocrSnippet && (
                <pre className="text-[11px] font-mono bg-white p-2 rounded border border-slate-200 whitespace-pre-wrap">
                  {ocrSnippet}
                </pre>
              )}
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Validating & Submitting..." : `Submit ${activeServiceMeta.label}`}
            </Button>
          </form>
        </Card>

        {/* Right column: Statutory Forms, Find Application No & Active Sarathi Requests */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-1">
              <FileText className="w-4 h-4 text-[#B45309]" /> Statutory Sarathi & Medical Forms
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Fill and download printable A4 CMVR 1989 forms prefilled from your application details.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {sarathiForms.map((fm) => (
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

          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-3">
              <Search className="w-4 h-4" /> Find Application Number
            </h3>
            <form onSubmit={handleFindApplicationNumber} className="flex gap-2">
              <input
                type="text"
                required
                value={findName}
                onChange={(e) => setFindName(e.target.value)}
                placeholder="Applicant name..."
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <Button type="submit" size="sm">
                Lookup
              </Button>
            </form>
            {foundApps && (
              <div className="mt-3 space-y-2">
                {foundApps.length === 0 ? (
                  <p className="text-xs text-slate-500">No applications found for "{findName}".</p>
                ) : (
                  foundApps.map((fa) => (
                    <div key={fa.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                      <div className="font-mono font-bold text-[#0F2942]">{fa.id}</div>
                      <div className="text-slate-600">{fa.serviceName} · {fa.overallStatus}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F2942] mb-3">Your Sarathi Applications</h3>
            <div className="space-y-3">
              {sarathiApps.length === 0 ? (
                <p className="text-xs text-slate-500">No Sarathi applications yet.</p>
              ) : (
                sarathiApps.map((app) => (
                  <div key={app.id} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-[#0F2942]">{app.id}</span>
                      <span className="font-semibold text-[#B45309]">{app.overallStatus}</span>
                    </div>
                    <div className="font-semibold text-slate-800">{app.serviceName}</div>
                    <div className="text-slate-500">{app.rtoCode} · Fee ₹{app.feePaid}</div>
                  </div>
                ))
              )}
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
          dlNumber,
          vehicleRegNo: dashboard?.vehicles?.[0]?.regNo || "",
          address,
        }}
        onClose={() => setActiveCmvForm(null)}
      />
    </div>
  );
};
