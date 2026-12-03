import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import { eq } from "drizzle-orm";
import { db } from "../../src/db/index.ts";
import { applications, challans, rtoOffices, vehicles } from "../../src/db/schema.ts";
import { analyzeFraudChallan, feeCalculatorService } from "./domainServices.ts";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const agentTools: FunctionDeclaration[] = [
  {
    name: "get_my_summary",
    description:
      "Retrieve the signed-in citizen's vehicles, applications, and pending challans from PostgreSQL.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: { type: Type.STRING, description: "Optional: 'all', 'vehicles', 'challans', or 'applications'" },
      },
    },
  },
  {
    name: "verify_challan_fraud",
    description:
      "Analyze a challan ID, vehicle number, amount, or suspicious SMS URL for fake/phishing challan indicators.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        challanId: { type: Type.STRING, description: "Challan ID to analyze" },
        regNo: { type: Type.STRING, description: "Vehicle registration number" },
        amount: { type: Type.NUMBER, description: "Fine amount in INR" },
        paymentUrl: { type: Type.STRING, description: "Optional SMS payment link to inspect" },
      },
      required: ["challanId", "regNo", "amount"],
    },
  },
  {
    name: "estimate_fee",
    description:
      "Calculate estimated RTO fee or state road tax for Sarathi DL or Vahan RC services.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        module: { type: Type.STRING, description: "'SARATHI' or 'VAHAN'" },
        serviceType: { type: Type.STRING, description: "Service name e.g. 'New Vehicle Registration', 'DL Renewal'" },
        state: { type: Type.STRING, description: "Indian State name e.g. Delhi, Maharashtra, Karnataka" },
        vehiclePriceInr: { type: Type.NUMBER, description: "Vehicle price in INR (default 800000)" },
      },
      required: ["module", "serviceType", "state"],
    },
  },
  {
    name: "find_rto_info",
    description: "Find Parivahan One prototype RTO offices, addresses, wait times, and state services.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        stateOrCity: { type: Type.STRING, description: "State, city, or RTO code" },
      },
      required: ["stateOrCity"],
    },
  },
];

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  userUid: string
): Promise<Record<string, unknown>> {
  if (name === "get_my_summary") {
    const [myVehicles, myApps, myChallans] = await Promise.all([
      db.select().from(vehicles).where(eq(vehicles.userUid, userUid)),
      db.select().from(applications).where(eq(applications.userUid, userUid)),
      db.select().from(challans).where(eq(challans.userUid, userUid)),
    ]);
    return {
      vehicles: myVehicles.map((v) => ({
        regNo: v.regNo,
        model: v.makerModel,
        puccValidUpto: v.puccValidUpto,
        insuranceValidUpto: v.insuranceValidUpto,
        fitnessValidUpto: v.fitnessValidUpto,
      })),
      applications: myApps.map((a) => ({
        id: a.id,
        service: a.serviceName,
        status: a.overallStatus,
        stage: `${a.currentStage}/6`,
        rto: a.rtoCode,
      })),
      challans: myChallans.map((c) => ({
        challanId: c.challanId,
        regNo: c.regNo,
        amount: c.amount,
        status: c.status,
        fraudRiskScore: c.fraudRiskScore,
      })),
    };
  }

  if (name === "verify_challan_fraud") {
    return analyzeFraudChallan({
      challanId: String(args.challanId || ""),
      regNo: String(args.regNo || ""),
      amount: Number(args.amount || 0),
      location: "User Query",
      paymentUrl: typeof args.paymentUrl === "string" ? args.paymentUrl : undefined,
    });
  }

  if (name === "estimate_fee") {
    return feeCalculatorService.calculate({
      module: String(args.module).toUpperCase() === "SARATHI" ? "SARATHI" : "VAHAN",
      serviceType: String(args.serviceType || "DL Renewal"),
      state: String(args.state || "Delhi"),
      vehicleClass: "Motor Car (LMV)",
      fuelType: "PETROL",
      vehiclePriceInr: Number(args.vehiclePriceInr || 800000),
      engineCc: 1498,
      daysLate: 0,
    });
  }

  if (name === "find_rto_info") {
    const q = String(args.stateOrCity || "").toLowerCase();
    const all = await db.select().from(rtoOffices);
    const matches = all.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q)
    );
    return { rtos: matches.length ? matches : all.slice(0, 3) };
  }

  return { error: `Unknown tool: ${name}` };
}

export async function runParivahanOneAssistant(params: {
  userUid: string;
  message: string;
  language: string;
  history: Array<{ role: "user" | "model"; text: string }>;
}) {
  const ai = getGeminiClient();
  const systemInstruction = `You are the Parivahan One AI Assistant (independent citizen transport prototype, NOT an official government website).
Always reply clearly in ${params.language}.
Remind citizens when relevant that this is a demonstration prototype with simulated records.
Use the provided tools to inspect the signed-in citizen's records, calculate RTO fees, verify fake challans, or locate RTO centers.
Keep answers structured, actionable, and concise.`;

  const contents = [
    ...params.history.slice(-6).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    { role: "user" as const, parts: [{ text: params.message }] },
  ];

  const toolsExecuted: Array<{ name: string; result: Record<string, unknown> }> = [];
  let response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: agentTools }],
    },
  });

  for (let i = 0; i < 3; i++) {
    const calls = response.functionCalls;
    if (!calls || calls.length === 0) break;

    const toolResponses = [];
    for (const call of calls) {
      const result = await executeTool(
        call.name || "",
        (call.args as Record<string, unknown>) || {},
        params.userUid
      );
      toolsExecuted.push({ name: call.name || "tool", result });
      toolResponses.push({
        functionResponse: {
          name: call.name || "tool",
          response: result,
        },
      });
    }

    const candidateContent = response.candidates?.[0]?.content;
    if (candidateContent) {
      contents.push({ role: "model", parts: candidateContent.parts || [] } as never);
    }
    contents.push({ role: "user", parts: toolResponses } as never);

    response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: agentTools }],
      },
    });
  }

  return {
    reply: response.text || "Unable to formulate a response right now.",
    toolsExecuted,
  };
}
