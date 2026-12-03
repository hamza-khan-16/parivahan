import React, { useEffect, useState } from "react";
import { Download, FileText, Printer, X } from "lucide-react";
import type { CmvFormSpec } from "../data/cmvForms";
import { Button } from "./ui/Primitives";
import { downloadStructuredRecord } from "../lib/printReceipt";

interface RealCmvFormsModalProps {
  form: CmvFormSpec | null;
  defaults: {
    fullName: string;
    rtoCode: string;
    state: string;
    dlNumber: string;
    vehicleRegNo: string;
    address: string;
  };
  onClose: () => void;
}

export const RealCmvFormsModal: React.FC<RealCmvFormsModalProps> = ({
  form,
  defaults,
  onClose,
}) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [declared, setDeclared] = useState(true);

  useEffect(() => {
    if (!form) return;
    const init: Record<string, string> = {};
    for (const field of form.fields) {
      if (field.autoFillFrom && defaults[field.autoFillFrom]) {
        init[field.key] = defaults[field.autoFillFrom];
      } else {
        init[field.key] = field.defaultValue ?? "";
      }
    }
    setValues(init);
    setDeclared(true);
  }, [form, defaults]);

  if (!form) return null;

  const handleDownloadPrintableForm = () => {
    downloadStructuredRecord({
      filename: `${form.code.replace(/[^a-zA-Z0-9]/g, "_")}_Official_Format.html`,
      title: `${form.code.toUpperCase()} — ${form.title}`,
      subtitle: `${form.ruleCitation} · ${form.subtitle}`,
      referenceId: `${form.code.toUpperCase()}-${values.rtoCode || defaults.rtoCode || "RTO"}-${new Date().getFullYear()}`,
      fields: [
        ...form.fields.map((f) => ({
          label: f.label,
          value: values[f.key] || "__________________________",
        })),
        { label: "Statutory Fee Guidance", value: form.feeNote },
        {
          label: "Statutory Declaration",
          value: `${declared ? "[CONFIRMED] " : "[UNCHECKED] "}${form.declarationText}`,
        },
        {
          label: "Applicant / Authority Signature Block",
          value: "Signature / Thumb Impression: ______________________   Date: ______________",
        },
      ],
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cmv-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-[#0F2942] text-white px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
              {form.code} · {form.category} · {form.ruleCitation}
            </div>
            <h3 id="cmv-modal-title" className="text-lg font-extrabold mt-0.5">
              {form.title}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">{form.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form modal"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <div className="font-bold text-[#0F2942] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#B45309]" />
              Statutory Purpose & Fee Rule
            </div>
            <p>{form.purpose}</p>
            <p className="font-semibold text-[#B45309]">Fee Guidance: {form.feeNote}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {form.fields.map((field) => (
              <div
                key={field.key}
                className={field.type === "yesno" || field.type === "textarea" ? "sm:col-span-2" : ""}
              >
                <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                  {field.label}
                </label>
                {field.type === "select" ? (
                  <select
                    value={values[field.key] ?? ""}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "yesno" ? (
                  <div className="flex items-center gap-4 text-xs pt-1">
                    {["Yes", "No"].map((choice) => (
                      <label key={choice} className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                        <input
                          type="radio"
                          name={`cmv-${field.key}`}
                          checked={(values[field.key] ?? "No") === choice}
                          onChange={() => setValues((prev) => ({ ...prev, [field.key]: choice }))}
                        />
                        <span>{choice}</span>
                      </label>
                    ))}
                  </div>
                ) : field.type === "textarea" ? (
                  <textarea
                    rows={2}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                ) : (
                  <input
                    type={field.type}
                    value={values[field.key] ?? ""}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}
              </div>
            ))}
          </div>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={declared}
              onChange={(e) => setDeclared(e.target.checked)}
              className="mt-0.5"
            />
            <span>{form.declarationText}</span>
          </label>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Official CMVR 1989 structure · Prototype formatted printable A4 record
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button size="sm" onClick={handleDownloadPrintableForm}>
              <Printer className="w-3.5 h-3.5" />
              Download / Print Filled {form.code}
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                setValues({});
                handleDownloadPrintableForm();
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Blank Format
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
