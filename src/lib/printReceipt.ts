export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function downloadStructuredRecord(params: {
  filename: string;
  title: string;
  subtitle: string;
  referenceId: string;
  fields: Array<{ label: string; value: string }>;
}) {
  const rowsHtml = params.fields
    .map(
      (f) =>
        `<tr><th style="text-align:left;padding:8px 12px;border:1px solid #CBD5E1;background:#F8FAFC;width:36%;font-size:13px;">${escapeHtml(
          f.label
        )}</th><td style="padding:8px 12px;border:1px solid #CBD5E1;font-size:13px;">${escapeHtml(
          f.value
        )}</td></tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#F8FAFC;padding:24px;color:#0F172A;">
  <div style="max-width:720px;margin:0 auto;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:10px;padding:28px;">
    <div style="border-bottom:2px solid #0F2942;padding-bottom:12px;margin-bottom:18px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#B45309;">
        Parivahan One — Independent Transport Services Prototype
      </div>
      <h1 style="margin:4px 0 2px;font-size:20px;color:#0F2942;">${escapeHtml(params.title)}</h1>
      <p style="margin:0;font-size:13px;color:#475569;">${escapeHtml(params.subtitle)}</p>
    </div>
    <p style="font-size:13px;margin:0 0 14px;"><strong>Reference ID:</strong> <code>${escapeHtml(
      params.referenceId
    )}</code></p>
    <table style="width:100%;border-collapse:collapse;">
      ${rowsHtml}
    </table>
    <p style="margin-top:20px;font-size:11px;color:#64748B;">
      Generated on ${escapeHtml(new Date().toISOString())}. Prototype record for demonstration purposes only; not an official Government of India document.
    </p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = params.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
