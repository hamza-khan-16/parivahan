import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { Button, Card, SectionHeader } from "../components/ui/Primitives";

interface FeeCalculatorScreenProps {
  allStates: string[];
  initialState: string;
}

export const FeeCalculatorScreen: React.FC<FeeCalculatorScreenProps> = ({
  allStates,
  initialState,
}) => {
  const [module, setModule] = useState<"SARATHI" | "VAHAN">("VAHAN");
  const [serviceType, setServiceType] = useState("New Vehicle Registration");
  const [state, setState] = useState(initialState || "Delhi");
  const [vehicleClass, setVehicleClass] = useState("Motor Car (LMV)");
  const [fuelType, setFuelType] = useState("PETROL");
  const [vehiclePriceInr, setVehiclePriceInr] = useState("950000");
  const [engineCc, setEngineCc] = useState("1498");
  const [daysLate, setDaysLate] = useState("0");
  const [result, setResult] = useState<{
    totalAmount: number;
    state: string;
    disclaimer: string;
    breakdown: Array<{ label: string; amount: number; rule: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const sarathiOptions = [
    "Learner Licence",
    "New Driving Licence",
    "Driving Test Appointment",
    "DL Renewal",
    "Duplicate DL",
    "Address Change",
    "Add Vehicle Class",
    "International Driving Permit",
  ];

  const vahanOptions = [
    "New Vehicle Registration",
    "RC Renewal (15 Yrs)",
    "Duplicate RC",
    "Ownership Transfer",
    "Hypothecation Termination",
    "NOC Inter-State",
    "Fitness Inspection (Form 38)",
    "National / State Permit",
  ];

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/fee-calculator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module,
          serviceType,
          state,
          vehicleClass,
          fuelType,
          vehiclePriceInr: Number(vehiclePriceInr || 500000),
          engineCc: Number(engineCc || 1200),
          daysLate: Number(daysLate || 0),
        }),
      });
      const data = await res.json();
      if (res.ok) setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Statutory Fee & Road Tax Engine"
        title="State-Aware RTO Fee & EV Tax Calculator"
        subtitle="Estimate Sarathi Driving Licence fees, Vahan registration charges, state road tax slabs, EV tax exemptions, and late renewal penalties."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6 p-6">
          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["VAHAN", "SARATHI"] as const).map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => {
                    setModule(mod);
                    setServiceType(mod === "VAHAN" ? vahanOptions[0] : sarathiOptions[0]);
                  }}
                  className={`py-2.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    module === mod
                      ? "bg-[#0F2942] text-white border-[#0F2942]"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {mod} Services
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {(module === "VAHAN" ? vahanOptions : sarathiOptions).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State / UT</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {allStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Class</label>
                <select
                  value={vehicleClass}
                  onChange={(e) => setVehicleClass(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="Motor Car (LMV)">Motor Car (LMV)</option>
                  <option value="Two-Wheeler (MCWG)">Two-Wheeler (MCWG)</option>
                  <option value="Light Goods Vehicle (LGV)">Light Goods Vehicle (LGV)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type</label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="PETROL">PETROL</option>
                  <option value="PURE ELECTRIC (BEV)">PURE ELECTRIC (BEV)</option>
                  <option value="DIESEL">DIESEL</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ex-Showroom Price (₹)</label>
                <input
                  type="number"
                  value={vehiclePriceInr}
                  onChange={(e) => setVehiclePriceInr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Engine CC</label>
                <input
                  type="number"
                  value={engineCc}
                  onChange={(e) => setEngineCc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Days Late (Penalty)</label>
                <input
                  type="number"
                  value={daysLate}
                  onChange={(e) => setDaysLate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <Calculator className="w-4 h-4" />
              {loading ? "Calculating..." : "Calculate Total Fee & Tax"}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-6 p-6">
          <h3 className="text-base font-bold text-[#0F2942] mb-4">Itemized Fee Estimate</h3>
          {!result ? (
            <p className="text-sm text-slate-500">
              Choose your state, vehicle class, fuel type, and service on the left to generate an itemized breakdown.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-[#0F2942] text-white rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300 uppercase tracking-wider">Estimated Payable ({result.state})</div>
                  <div className="text-3xl font-extrabold tabular-nums mt-1">
                    ₹{result.totalAmount.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {result.breakdown.map((row, i) => (
                  <div key={i} className="p-3.5 flex items-center justify-between gap-3 bg-white">
                    <div>
                      <div className="text-sm font-semibold text-[#0F2942]">{row.label}</div>
                      <div className="text-xs text-slate-500">{row.rule}</div>
                    </div>
                    <div className="font-mono text-sm font-bold text-[#0F2942] tabular-nums">
                      ₹{row.amount.toLocaleString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">{result.disclaimer}</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
