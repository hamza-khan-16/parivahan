import test from "node:test";
import assert from "node:assert/strict";
import { analyzeFraudChallan, feeCalculatorService } from "../server/services/domainServices.ts";
import { maskMobile, signDemoToken } from "../server/middleware/security.ts";
import { escapeHtml } from "../src/lib/printReceipt.ts";
import { translateTextBatch } from "../server/services/translateService.ts";
import { REAL_CMV_FORMS } from "../src/data/cmvForms.ts";

test("Statutory CMVR 1989 real forms catalog covers Sarathi, Vahan and Medical forms", () => {
  const codes = new Set(REAL_CMV_FORMS.map((f) => f.code));
  for (const requiredCode of ["Form 1", "Form 1A", "Form 2", "Form 4A", "Form 5", "Form 9", "Form 20", "Form 26", "Form 28", "Form 29", "Form 30", "Form 35", "Form 38"]) {
    assert.ok(codes.has(requiredCode), `Missing statutory form ${requiredCode}`);
  }
  for (const form of REAL_CMV_FORMS) {
    assert.ok(form.ruleCitation.includes("CMVR") || form.ruleCitation.includes("Central Motor Vehicles Rules"));
    assert.ok(form.fields.length >= 5, `Form ${form.code} should have structured fields`);
    assert.ok(form.declarationText.length > 20);
  }
});

test("Fraud Analyzer flags suspicious SMS phishing challan as HIGH RISK", () => {
  const result = analyzeFraudChallan({
    challanId: "CH-FAKE-SMS-00912",
    regNo: "UP16AT3319",
    amount: 1500,
    location: "Unverified Sector Location",
    paymentUrl: "https://pay-echallan-fast.xyz/upi",
  });
  assert.ok(result.riskScore >= 60, `Expected high risk score, got ${result.riskScore}`);
  assert.match(result.verdict, /HIGH RISK/);
  assert.ok(result.flags.length >= 2);
});

test("Fraud Analyzer passes valid State-RTO challan syntax as LOW RISK", () => {
  const result = analyzeFraudChallan({
    challanId: "CH-DL14-2026-88412",
    regNo: "DL01CAB4821",
    amount: 2000,
    location: "DND Flyway Toll Gantry",
    paymentUrl: "https://parivahan.gov.in/echallan",
  });
  assert.ok(result.riskScore < 30, `Expected low risk score, got ${result.riskScore}`);
  assert.match(result.verdict, /LOW RISK/);
});

test("Fee Calculator applies Delhi 0% EV tax incentive vs Karnataka Petrol tax", () => {
  const delhiEv = feeCalculatorService.calculate({
    module: "VAHAN",
    serviceType: "New Vehicle Registration",
    state: "Delhi",
    vehicleClass: "Motor Car (LMV)",
    fuelType: "PURE ELECTRIC (BEV)",
    vehiclePriceInr: 1000000,
    engineCc: 0,
    daysLate: 0,
  });

  const karnatakaPetrol = feeCalculatorService.calculate({
    module: "VAHAN",
    serviceType: "New Vehicle Registration",
    state: "Karnataka",
    vehicleClass: "Motor Car (LMV)",
    fuelType: "PETROL",
    vehiclePriceInr: 1000000,
    engineCc: 1498,
    daysLate: 0,
  });

  assert.equal(delhiEv.totalAmount, 600 + 0 + 550);
  assert.ok(karnatakaPetrol.totalAmount > delhiEv.totalAmount);
});

test("Fee Calculator computes Sarathi late renewal grace penalty", () => {
  const estimate = feeCalculatorService.calculate({
    module: "SARATHI",
    serviceType: "DL Renewal",
    state: "Maharashtra",
    vehicleClass: "Motor Car (LMV)",
    fuelType: "PETROL",
    vehiclePriceInr: 500000,
    engineCc: 1200,
    daysLate: 400,
  });
  assert.equal(estimate.totalAmount, 400 + 200 + 2000);
});

test("Security helpers mask mobile digits and sign demo tokens", () => {
  assert.equal(maskMobile("+91 98100 48412"), "XXXXXX8412");
  const token = signDemoToken({
    uid: "demo_aarav",
    email: "aarav@parivahan-one.demo",
    role: "citizen",
  });
  assert.ok(token.startsWith("demo."));
  assert.equal(token.split(".").length, 3);
});

test("HTML receipt escaping prevents script injection", () => {
  const escaped = escapeHtml('<script>alert("xss")</script>');
  assert.equal(escaped, "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
});

test("Batch translator passes through English and empty inputs safely", async () => {
  const enResult = await translateTextBatch(["Driving Licence Services", "Smart RTO"], "en");
  assert.equal(enResult.provider, "passthrough");
  assert.deepEqual(enResult.translations, ["Driving Licence Services", "Smart RTO"]);

  const emptyResult = await translateTextBatch([], "hi");
  assert.equal(emptyResult.provider, "passthrough");
  assert.deepEqual(emptyResult.translations, []);
});
