# Parivahan One — Transport Services Prototype

> **Disclaimer:** **Parivahan One** is an **independent transport services prototype** built for demonstration and modernization research. It is **not** an official Government of India website. All DigiLocker URIs, mParivahan tokens, payment receipts, and RTO workflows are simulated inside PostgreSQL.

## Core Capabilities

- **13 Complete Screens:** Homepage, Login & Registration, Unified Citizen 360° Dashboard, Driving Licence (Sarathi), Vehicle Services (Vahan), eChallan & Fraud Shield, Document Wallet & OCR, Application Tracker, Smart RTO Finder, Multilingual AI & Voice Assistant, State Fee & Tax Calculator, Grievance Management, and RBAC Admin Console.
- **Sarathi & Vahan Coverage:** Learner Licence, New DL, ADTT Test Slots, DL Renewal, Duplicate DL, Address/Detail Change, Add Vehicle Class, New Vehicle Registration, RC Details, Duplicate/Renewal RC, Ownership Transfer, Hypothecation Termination, Fitness, Permits, Road Tax, and Inter-State NOC.
- **Intelligent Features:** Browser-side `tesseract.js` Smart OCR document extraction, automatic Zod validation, eChallan phishing/fake SMS risk scoring, Web Speech API voice navigation, 11 Indian languages, Accessibility Mode (`A11y`), and Google Maps RTO/telemetry viewer (`@vis.gl/react-google-maps`).
- **OpenAPI 3.0 Documentation:** Interactive reference at `/api/docs` and raw spec at `/api/openapi.json`.

## Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion (`motion/react`), Lucide Icons, Tesseract.js.
- **Backend:** Express REST API (`server.ts`) organized into modular domain services (`server/services/domainServices.ts`, `aiService.ts`, `seedService.ts`, `openApiSpec.ts`) and security middleware (`server/middleware/security.ts`).
- **Database:** Cloud SQL PostgreSQL with Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`) across 12 indexed tables.
- **Authentication & RBAC:** Firebase Google Authentication + HMAC-signed Demo Role Switcher (`citizen`, `fleet_owner`, `admin`), with strict ownership checks on citizen data and `requireRole("admin", "rto_officer")` on admin endpoints.

## Running & Deployment

```bash
# Development server (port 3000)
npm run dev

# Run automated test suite
npm test

# Typecheck & Production Build
npm run lint
npm run build
npm start
```
