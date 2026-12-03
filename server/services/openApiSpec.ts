export const OPENAPI_SPEC = {
  openapi: "3.0.3",
  info: {
    title: "Parivahan One — Transport Services Prototype REST API",
    version: "1.0.0",
    description:
      "Independent prototype transport services API backed by Cloud SQL (PostgreSQL + Drizzle ORM), Firebase Authentication, RBAC, and Gemini AI. Not affiliated with any government ministry.",
  },
  servers: [{ url: "/api", description: "Express REST API Base" }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "Firebase ID Token / Signed Demo JWT",
      },
    },
  },
  paths: {
    "/health": {
      get: { summary: "Health Check", responses: { "200": { description: "Service operational" } } },
    },
    "/public/overview": {
      get: { summary: "Public RTO & State Service Availability Metrics", responses: { "200": { description: "RTOs and public counters" } } },
    },
    "/auth/demo-login": {
      post: { summary: "Sign in with a Hackathon Demo Role (Citizen / Fleet Owner / RTO Admin)", responses: { "200": { description: "Signed Bearer token + user profile" } } },
    },
    "/auth/me": {
      get: { summary: "Get Authenticated User Profile", security: [{ BearerAuth: [] }], responses: { "200": { description: "User profile synced in PostgreSQL" } } },
    },
    "/citizen/dashboard": {
      get: { summary: "Unified Citizen 360 Dashboard Payload", security: [{ BearerAuth: [] }], responses: { "200": { description: "Vehicles, DLs, Applications, Challans, Documents, Notifications" } } },
    },
    "/applications": {
      get: { summary: "List & Track Citizen Applications (Sarathi & Vahan)", security: [{ BearerAuth: [] }], responses: { "200": { description: "Filtered application records" } } },
      post: { summary: "Submit Sarathi DL or Vahan RC Application (Transactional)", security: [{ BearerAuth: [] }], responses: { "201": { description: "Created application + payment receipt" } } },
    },
    "/applications/{id}/withdraw": {
      patch: { summary: "Cancel or Withdraw Pending Application", security: [{ BearerAuth: [] }], responses: { "200": { description: "Withdrawn application" } } },
    },
    "/vehicles": {
      post: { summary: "Register New Vehicle into Vahan Prototype Registry", security: [{ BearerAuth: [] }], responses: { "201": { description: "Created vehicle" } } },
    },
    "/vehicles/tick-telemetry": {
      post: { summary: "Advance Live GPS Telemetry for User Vehicles", security: [{ BearerAuth: [] }], responses: { "200": { description: "Updated coordinates" } } },
    },
    "/challans": {
      get: { summary: "Search User Challans by Vehicle or Challan ID", security: [{ BearerAuth: [] }], responses: { "200": { description: "User challans" } } },
    },
    "/challans/{id}/pay": {
      post: { summary: "Settle eChallan Atomically with Payment Receipt", security: [{ BearerAuth: [] }], responses: { "200": { description: "Paid challan + receipt" } } },
    },
    "/challans/verify-fraud": {
      post: { summary: "Run Fake / Phishing eChallan Risk Analysis", security: [{ BearerAuth: [] }], responses: { "200": { description: "Fraud risk score & flags" } } },
    },
    "/documents/ocr-save": {
      post: { summary: "Save OCR-Parsed Document to Citizen Wallet", security: [{ BearerAuth: [] }], responses: { "201": { description: "Saved document" } } },
    },
    "/appointments": {
      post: { summary: "Book Smart RTO / ADTT Driving Test Slot", security: [{ BearerAuth: [] }], responses: { "201": { description: "Confirmed appointment QR" } } },
    },
    "/grievances": {
      post: { summary: "Submit Citizen Grievance or Challan Dispute", security: [{ BearerAuth: [] }], responses: { "201": { description: "Logged grievance" } } },
    },
    "/fee-calculator": {
      post: { summary: "Compute State-Specific RTO Fees & Road Tax", responses: { "200": { description: "Itemized fee breakdown" } } },
    },
    "/ai/assistant": {
      post: { summary: "Query Multilingual Gemini AI Transport Assistant", security: [{ BearerAuth: [] }], responses: { "200": { description: "AI reply + tool results" } } },
    },
    "/admin/dashboard": {
      get: { summary: "Paginated RTO Admin Console (Applications, Grievances, Audit Logs)", security: [{ BearerAuth: [] }], responses: { "200": { description: "Admin metrics and paginated queues" } } },
    },
  },
};

export function renderSwaggerHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Parivahan One — OpenAPI 3.0 Documentation</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; padding: 32px; background: #F8FAFC; color: #0F172A; max-width: 980px; margin: 0 auto; }
    .card { background: #fff; border: 1px solid #E2E8F0; border-radius: 10px; padding: 20px; margin-bottom: 16px; }
    code { background: #F1F5F9; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
    .method { display: inline-block; font-weight: 700; font-size: 12px; padding: 2px 8px; border-radius: 4px; color: #fff; background: #1E3A8A; margin-right: 8px; }
  </style>
</head>
<body>
  <div class="card">
    <h1 style="margin:0 0 8px;">Parivahan One — OpenAPI 3.0.3 API Reference</h1>
    <p style="margin:0;color:#475569;">Independent Prototype REST API · Raw JSON Spec: <a href="/api/openapi.json">/api/openapi.json</a></p>
  </div>
  ${Object.entries(OPENAPI_SPEC.paths)
    .map(([path, ops]) =>
      Object.entries(ops)
        .map(
          ([method, meta]) => `
    <div class="card">
      <div><span class="method">${method.toUpperCase()}</span> <code>/api${path}</code></div>
      <p style="margin:8px 0 0;color:#334155;">${(meta as { summary: string }).summary}</p>
    </div>`
        )
        .join("")
    )
    .join("")}
</body>
</html>`;
}
