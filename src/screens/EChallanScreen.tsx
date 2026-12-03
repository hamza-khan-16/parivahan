import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, Download, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import type { CitizenDashboardPayload, PaymentRecord, ScreenId, UserProfile } from "../types";
import { AuthGateNotice, Button, Card, SectionHeader } from "../components/ui/Primitives";
import { apiFetch } from "../lib/authClient";
import { downloadStructuredRecord } from "../lib/printReceipt";

interface EChallanScreenProps {
  user: UserProfile | null;
  dashboard: CitizenDashboardPayload | null;
  onRefresh: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const EChallanScreen: React.FC<EChallanScreenProps> = ({
  user,
  dashboard,
  onRefresh,
  onNavigate,
}) => {
  const [query, setQuery] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<"UPI" | "NETBANKING" | "CARD">("UPI");
  const [error, setError] = useState<string | null>(null);

  // Public Masked eChallan Status Lookup
  const [publicQuery, setPublicQuery] = useState("DL01");
  const [publicLoading, setPublicLoading] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [publicMatches, setPublicMatches] = useState<
    Array<{
      challanId: string;
      regNoMasked: string;
      offence: string;
      section: string;
      amount: number;
      status: string;
      state: string;
      issuedAt: string;
      fraudRiskScore: number;
    }> | null
  >(null);

  // Fraud & Fake Challan Analyzer
  const [fraudChallanId, setFraudChallanId] = useState("CH-FAKE-SMS-00912");
  const [fraudRegNo, setFraudRegNo] = useState("UP16AT3319");
  const [fraudAmount, setFraudAmount] = useState("1500");
  const [fraudUrl, setFraudUrl] = useState("https://pay-echallan-now.xyz/upi");
  const [fraudResult, setFraudResult] = useState<{
    riskScore: number;
    verdict: string;
    flags: string[];
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch("/api/payments")
      .then((r) => (r.ok ? r.json() : { payments: [] }))
      .then((d) => setPayments(d.payments || []))
      .catch(() => {});
  }, [user, dashboard]);

  const handlePublicLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublicError(null);
    setPublicLoading(true);
    try {
      const res = await fetch(
        `/api/challans/public-lookup?q=${encodeURIComponent(publicQuery.trim().toUpperCase())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lookup failed.");
      setPublicMatches(data.matches || []);
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : "Could not check eChallan status.");
    } finally {
      setPublicLoading(false);
    }
  };

  const handlePayChallan = async (challanId: string) => {
    setPayingId(challanId);
    setError(null);
    try {
      const res = await apiFetch(`/api/challans/${encodeURIComponent(challanId)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: payMethod }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Challan payment failed");
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to process payment.");
    } finally {
      setPayingId(null);
    }
  };

  const handleFraudScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/challans/verify-fraud", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challanId: fraudChallanId,
        regNo: fraudRegNo,
        amount: Number(fraudAmount || 0),
        location: "SMS Verification Check",
        paymentUrl: fraudUrl || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) setFraudResult(data);
    else setError(data.error || "Fraud scan failed.");
  };

  const filteredChallans = (dashboard?.challans ?? []).filter((c) => {
    if (!query.trim()) return true;
    const needle = query.trim().toUpperCase();
    return (
      c.challanId.toUpperCase().includes(needle) ||
      c.regNo.toUpperCase().includes(needle) ||
      c.offence.toUpperCase().includes(needle)
    );
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="eChallan & Fraud Defense"
        title="eChallan Search, Settlement & Fake Challan Detector"
        subtitle="Search pending or paid traffic notices by Vehicle or Challan ID, settle genuine dues with downloadable receipts, check transaction history, and scan suspicious SMS challan links."
        right={
          <Button variant="secondary" size="sm" onClick={() => onNavigate("grievances")}>
            Raise Challan Dispute
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}

      {/* Public Masked eChallan Status Lookup */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A8A]">
              Public Notice Verification
            </p>
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#1E3A8A]" />
              Public eChallan Status Check (Vehicle Reg No or Challan ID)
            </h3>
          </div>
          <span className="text-xs text-slate-500">Masked output · Sign in below to settle dues</span>
        </div>

        <form onSubmit={handlePublicLookup} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={publicQuery}
            onChange={(e) => setPublicQuery(e.target.value.toUpperCase())}
            placeholder="Enter Vehicle Reg No (e.g. DL01) or Challan ID (CH-DL...)"
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <Button type="submit" disabled={publicLoading}>
            {publicLoading ? "Searching..." : "Check eChallan Status"}
          </Button>
        </form>

        {publicError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {publicError}
          </div>
        )}

        {publicMatches && (
          <div className="space-y-2.5">
            {publicMatches.length === 0 ? (
              <p className="text-xs text-slate-500">No eChallans matched "{publicQuery}".</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {publicMatches.map((m) => (
                  <div
                    key={m.challanId}
                    className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0F2942]">{m.challanId}</span>
                      <span
                        className={`font-bold ${
                          m.status === "Paid"
                            ? "text-emerald-700"
                            : m.fraudRiskScore >= 60
                              ? "text-rose-700"
                              : "text-[#B45309]"
                        }`}
                      >
                        {m.status} · ₹{m.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800">
                      {m.offence} ({m.section})
                    </div>
                    <div className="text-slate-500">
                      Reg: {m.regNoMasked} · {m.state} · Issued {m.issuedAt} · Fraud Score {m.fraudRiskScore}/100
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Fraud & Fake Challan Verification Tool (Available Publicly & Logged-In) */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B45309]">
              Scam Shield Analyzer
            </p>
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#B45309]" />
              Fraud & Fake SMS Challan Detector
            </h3>
          </div>
          <span className="text-xs text-slate-500">Checks RTO ID format, MV Act fine bounds & URL domain</span>
        </div>

        <form onSubmit={handleFraudScan} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={fraudChallanId}
            onChange={(e) => setFraudChallanId(e.target.value)}
            placeholder="Challan ID"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <input
            type="text"
            required
            value={fraudRegNo}
            onChange={(e) => setFraudRegNo(e.target.value)}
            placeholder="Vehicle Reg No"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <input
            type="number"
            required
            value={fraudAmount}
            onChange={(e) => setFraudAmount(e.target.value)}
            placeholder="Amount INR"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
          />
          <input
            type="text"
            value={fraudUrl}
            onChange={(e) => setFraudUrl(e.target.value)}
            placeholder="SMS Payment URL (optional)"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <Button type="submit" variant="accent">
            Scan for Fraud
          </Button>
        </form>

        {fraudResult && (
          <div
            className={`mt-4 p-4 rounded-xl border ${
              fraudResult.riskScore >= 60
                ? "bg-rose-50 border-rose-200"
                : fraudResult.riskScore >= 30
                  ? "bg-amber-50 border-amber-200"
                  : "bg-emerald-50 border-emerald-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#0F2942]">{fraudResult.verdict}</div>
              <div className="text-xs font-bold tabular-nums">Risk Score: {fraudResult.riskScore}/100</div>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-700 list-disc pl-5">
              {fraudResult.flags.map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {!user ? (
        <AuthGateNotice
          title="Sign In to View & Pay Your eChallans"
          description="Your vehicle challans, settlement receipts, and payment ledger are private to your account."
          onSignIn={() => onNavigate("auth")}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <Search className="w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by Vehicle Reg No (DL01CAB4821) or Challan ID..."
                  className="w-full text-sm outline-none"
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Payment Mode:</span>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as "UPI" | "NETBANKING" | "CARD")}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="UPI">UPI (Simulated)</option>
                  <option value="NETBANKING">NetBanking</option>
                  <option value="CARD">Debit / Credit Card</option>
                </select>
              </div>
            </Card>

            {filteredChallans.length === 0 ? (
              <Card className="p-6 text-center text-sm text-slate-500">
                No matching eChallans found under your account.
              </Card>
            ) : (
              filteredChallans.map((ch) => (
                <Card key={ch.challanId} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#0F2942]">{ch.challanId}</span>
                        <span className="text-xs font-semibold text-slate-500">· {ch.regNo}</span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900 mt-1">{ch.offence}</h4>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-xl font-extrabold text-[#0F2942] tabular-nums">
                        ₹{ch.amount.toLocaleString("en-IN")}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          ch.status === "Paid"
                            ? "text-emerald-700"
                            : ch.fraudRiskScore >= 60
                              ? "text-rose-700"
                              : "text-[#B45309]"
                        }`}
                      >
                        {ch.status} · Fraud Risk {ch.fraudRiskScore}/100
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{ch.reasonDetail}</p>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Section: {ch.section}</span>
                    <span>Location: {ch.location}</span>
                    <span>Issued: {ch.issuedAt}</span>
                    <span>Source: {ch.cameraOrOfficer}</span>
                  </div>

                  {ch.fraudRiskScore >= 60 && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Payment locked by Fraud Shield. Report or confirm via Grievance Cell before paying.
                      </span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                    {ch.status === "Pending" && ch.fraudRiskScore < 60 && (
                      <Button
                        size="sm"
                        disabled={payingId === ch.challanId}
                        onClick={() => handlePayChallan(ch.challanId)}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        {payingId === ch.challanId ? "Settling..." : `Pay ₹${ch.amount}`}
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        downloadStructuredRecord({
                          filename: `${ch.challanId}_${ch.status === "Paid" ? "Receipt" : "Notice"}.html`,
                          title:
                            ch.status === "Paid"
                              ? "eChallan Digital Payment Receipt"
                              : "Traffic eChallan Notice Summary",
                          subtitle: ch.offence,
                          referenceId: ch.receiptNo || ch.challanId,
                          fields: [
                            { label: "Challan ID", value: ch.challanId },
                            { label: "Vehicle Reg No", value: ch.regNo },
                            { label: "Section", value: ch.section },
                            { label: "Fine Amount", value: `INR ${ch.amount}` },
                            { label: "Status", value: ch.status },
                            { label: "Transaction Ref", value: ch.transactionRef || "Pending Settlement" },
                            { label: "Location & Time", value: `${ch.location} (${ch.issuedAt})` },
                          ],
                        })
                      }
                    >
                      <Download className="w-3.5 h-3.5" />
                      {ch.status === "Paid" ? "Download Receipt" : "Download Notice"}
                    </Button>

                    {ch.status !== "Paid" && (
                      <Button size="sm" variant="ghost" onClick={() => onNavigate("grievances")}>
                        Dispute / Report
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Pending Transactions & Payment Ledger */}
          <Card className="lg:col-span-4 p-5 h-fit">
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Payment & Transaction Ledger
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Track settled receipts and check any pending treasury transactions.
            </p>
            <div className="space-y-3">
              {payments.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded payment transactions yet.</p>
              ) : (
                payments.map((p) => (
                  <div key={p.paymentId} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-bold text-[#0F2942]">
                      <span className="font-mono">{p.receiptNo}</span>
                      <span className="tabular-nums">₹{p.amount.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="text-slate-600">
                      {p.targetType} · {p.targetId}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{p.method} · {p.paidAt}</span>
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {p.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
