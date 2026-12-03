import React, { useState } from "react";
import Tesseract from "tesseract.js";
import { CheckCircle2, Download, FileCheck2, QrCode, ScanText, ShieldCheck } from "lucide-react";
import walletBannerImg from "../assets/images/parivahan_one_wallet_1796287345010.jpg";
import type { CitizenDashboardPayload, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { QrCodeSvg } from "../components/QrCodeSvg";
import { apiFetch } from "../lib/authClient";
import { downloadStructuredRecord } from "../lib/printReceipt";

interface DocumentWalletScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const DocumentWalletScreen: React.FC<DocumentWalletScreenProps> = ({
  user,
  dashboard,
  onRefresh,
  onNavigate,
}) => {
  // QR Verifier
  const [qrInput, setQrInput] = useState("PARIVAHAN-ONE|DL|DL14-20210048219|AARAV-SHARMA|VALID-2041");
  const [qrResult, setQrResult] = useState<{
    verified: boolean;
    source: string;
    document?: { title: string; refNumber: string; validUpto: string } | null;
  } | null>(null);

  // Browser Tesseract OCR Upload
  const [ocrType, setOcrType] = useState<"DL" | "RC" | "INSURANCE" | "PUCC" | "FITNESS">("PUCC");
  const [ocrTitle, setOcrTitle] = useState("Scanned Vehicle Certificate");
  const [ocrRef, setOcrRef] = useState("");
  const [ocrRegNo, setOcrRegNo] = useState("");
  const [ocrValidUpto, setOcrValidUpto] = useState("2027-12-31");
  const [ocrText, setOcrText] = useState("");
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [savingOcr, setSavingOcr] = useState(false);

  if (!user) {
    return (
      <AuthGateNotice
        title="Digital Document Wallet & Smart OCR"
        description="Sign in to view your DL Wallet, RC Wallet, DigiLocker & mParivahan sync status, verify QR credentials, and scan documents with Tesseract OCR."
        onSignIn={() => onNavigate("auth")}
      />
    );
  }

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/documents/verify-qr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: qrInput }),
    });
    const data = await res.json();
    if (res.ok) setQrResult(data);
  };

  const handleRunOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrStatus("Loading Tesseract OCR worker in browser...");
    try {
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrStatus(`Extracting text (${Math.round((m.progress || 0) * 100)}%)...`);
          }
        },
      });
      const text = result.data.text.trim();
      setOcrText(text || "No readable text found in image.");
      const regMatch = text.match(/[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{3,4}/i);
      if (regMatch) {
        setOcrRegNo(regMatch[0].toUpperCase());
        setOcrRef(regMatch[0].toUpperCase());
      }
      const dlMatch = text.match(/[A-Z]{2}\d{2}[- ]?\d{7,12}/i);
      if (dlMatch && !regMatch) setOcrRef(dlMatch[0].toUpperCase());
      setOcrStatus("OCR extraction complete. Review fields below and save to your PostgreSQL Wallet.");
    } catch {
      setOcrStatus("OCR scan failed on this file. You can still enter document fields manually.");
    }
  };

  const handleSaveOcrDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOcr(true);
    try {
      const res = await apiFetch("/api/documents/ocr-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: ocrType,
          title: ocrTitle,
          refNumber: ocrRef || `SCAN-${Date.now().toString().slice(-6)}`,
          vehicleRegNo: ocrRegNo || undefined,
          validUpto: ocrValidUpto,
          ocrText: ocrText || `${ocrType} document scanned by user`,
        }),
      });
      if (res.ok) {
        setOcrStatus("Document verified and saved to your Digital Wallet.");
        setOcrRef("");
        setOcrText("");
        onRefresh();
      }
    } finally {
      setSavingOcr(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Digital Vault & OCR"
        title="Document Wallet (DL, RC, DigiLocker & mParivahan)"
        subtitle="Inspect verified credentials with scannable QR codes, check Insurance/PUCC/Fitness validity, and extract new certificates via browser OCR."
      />

      {/* Architecture Sync Overview */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-4 bg-slate-100">
            <img
              src={walletBannerImg}
              alt="Digital transit wallet card and mobile credential flat-lay"
              className="w-full h-full object-cover min-h-[180px]"
            />
          </div>
          <div className="md:col-span-8 p-6 flex flex-col justify-center space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B45309]">
              Simulated Digital Integration Architecture
            </p>
            <h3 className="text-lg font-bold text-[#0F2942]">
              DigiLocker URI & mParivahan Token Sync (Prototype Simulation)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every document in this wallet carries a deterministic verification QR payload, a simulated DigiLocker URI (`in.gov.transport.sim://...`), and an mParivahan offline token. These represent architecture placeholders and are not connected to live government DigiLocker servers.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-[#0F2942]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                {dashboard?.documents.length ?? 0} Stored Wallet Credentials
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#1E3A8A]" />
                Client-Side Tesseract OCR Ready
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Digital Credentials Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(dashboard?.documents ?? []).map((doc) => (
          <Card key={doc.docId} className="p-5 flex gap-4 justify-between">
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-[#0F2942]">{doc.docType}</span>
                <span
                  className={`font-bold ${
                    doc.status === "VERIFIED" ? "text-emerald-700" : "text-[#B45309]"
                  }`}
                >
                  · {doc.status}
                </span>
              </div>
              <h4 className="text-base font-bold text-[#0F2942]">{doc.title}</h4>
              <div className="font-mono text-xs font-bold text-slate-800">{doc.refNumber}</div>
              <div className="text-xs text-slate-600">
                Issuer: {doc.issuer} · Valid {doc.validFrom} to <strong>{doc.validUpto}</strong>
              </div>
              <div className="text-[11px] font-mono text-slate-500 truncate">
                {doc.digilockerUri} · {doc.mparivahanToken}
              </div>
              <div className="pt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadStructuredRecord({
                      filename: `${doc.docId}.html`,
                      title: doc.title,
                      subtitle: "Parivahan One Digital Document Extract",
                      referenceId: doc.refNumber,
                      fields: [
                        { label: "Document Type", value: doc.docType },
                        { label: "Issuer", value: doc.issuer },
                        { label: "Valid From / Upto", value: `${doc.validFrom} to ${doc.validUpto}` },
                        { label: "DigiLocker URI (Sim)", value: doc.digilockerUri },
                        { label: "mParivahan Token (Sim)", value: doc.mparivahanToken },
                        { label: "QR Payload", value: doc.qrCodePayload },
                      ],
                    })
                  }
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setQrInput(doc.qrCodePayload)}
                >
                  Test QR
                </Button>
              </div>
            </div>
            <QrCodeSvg value={doc.qrCodePayload} size={96} />
          </Card>
        ))}
      </div>

      {/* QR Verification + Smart OCR Uploader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
            <QrCode className="w-5 h-5" /> QR Verification Tool
          </h3>
          <p className="text-xs text-slate-600">
            Verify any Parivahan One QR payload, document reference ID, or simulated mParivahan token against PostgreSQL.
          </p>
          <form onSubmit={handleVerifyQr} className="space-y-3">
            <textarea
              rows={3}
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
            />
            <Button type="submit" size="sm">
              Verify QR Credential
            </Button>
          </form>

          {qrResult && (
            <div
              className={`p-3.5 rounded-lg border text-xs ${
                qrResult.verified
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <div className="font-bold">
                {qrResult.verified ? "VERIFIED CREDENTIAL" : "NOT MATCHED IN ACCOUNT"}
              </div>
              <div className="mt-1">{qrResult.source}</div>
              {qrResult.document && (
                <div className="mt-1 font-mono">
                  {qrResult.document.title} · Valid Upto {qrResult.document.validUpto}
                </div>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
            <ScanText className="w-5 h-5 text-[#B45309]" /> Smart Document OCR Upload (Tesseract.js)
          </h3>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <span className="text-xs font-semibold text-slate-700">
              Select a document photo (RC / DL / PUCC / Insurance) to extract fields locally in your browser:
            </span>
            <input type="file" accept="image/*" onChange={handleRunOcr} className="text-xs" />
          </div>
          {ocrStatus && <p className="text-xs font-medium text-[#1E3A8A]">{ocrStatus}</p>}

          <form onSubmit={handleSaveOcrDoc} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Doc Type</label>
                <select
                  value={ocrType}
                  onChange={(e) => setOcrType(e.target.value as "DL" | "RC" | "INSURANCE" | "PUCC" | "FITNESS")}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="PUCC">PUCC</option>
                  <option value="INSURANCE">INSURANCE</option>
                  <option value="RC">RC</option>
                  <option value="DL">DL</option>
                  <option value="FITNESS">FITNESS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reference Number</label>
                <input
                  type="text"
                  required
                  value={ocrRef}
                  onChange={(e) => setOcrRef(e.target.value.toUpperCase())}
                  placeholder="e.g. DL14-PUCC-55102"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Upto</label>
                <input
                  type="date"
                  required
                  value={ocrValidUpto}
                  onChange={(e) => setOcrValidUpto(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={ocrTitle}
                  onChange={(e) => setOcrTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Reg No (Optional)</label>
                <input
                  type="text"
                  value={ocrRegNo}
                  onChange={(e) => setOcrRegNo(e.target.value.toUpperCase())}
                  placeholder="e.g. DL01CAB4821"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Extracted / Verified OCR Text</label>
              <textarea
                rows={2}
                required
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                placeholder="OCR text appears here after scanning an image..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>

            <Button type="submit" disabled={savingOcr}>
              <FileCheck2 className="w-4 h-4" />
              {savingOcr ? "Saving to Wallet..." : "Save Scanned Document to Wallet"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
