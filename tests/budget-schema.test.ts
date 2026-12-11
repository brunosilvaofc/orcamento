import assert from "node:assert/strict";
import test from "node:test";
import { budgetSnapshotSchema, historyQuerySchema, safeHistorySearch } from "../lib/budget-schema";

function snapshot() {
  return {
    budget: {
      id: "202612-abc123", date: "2026-12-11T12:00:00.000Z",
      client: { name: "Ana", phone: "(11) 99999-9999" },
      services: [{ id: "service-1", name: "Instalação", unitPrice: 0.1, quantity: 3, total: 0.1 * 3 }],
      materials: [{ id: "material-1", name: "Cabo", unit: "m", unitPrice: 10, quantity: 2, profitMargin: 20, total: 24 }],
      servicesTotal: 0.1 * 3, materialsTotal: 24, grandTotal: 24 + 0.1 * 3,
      warranty: "90 dias", validity: "7 dias", paymentMethods: "PIX",
      description: "Descrição preservada\ncom outra linha.",
    },
    logo: null as string | null,
    themeColor: "from-blue-700 to-blue-500",
  };
}

test("preserves the PDF snapshot including fractional arithmetic and material margin", () => {
  const input = snapshot();
  assert.deepEqual(budgetSnapshotSchema.parse(input), input);
});

test("rejects owner injection and unexpected fields", () => {
  assert.equal(budgetSnapshotSchema.safeParse({ ...snapshot(), user_id: "another-user" }).success, false);
});

test("rejects manipulated line totals, margin totals and grand totals", () => {
  const line = snapshot(); line.budget.services[0].total = 4;
  const margin = snapshot(); margin.budget.materials[0].profitMargin = 10;
  const grand = snapshot(); grand.budget.grandTotal = 999;
  for (const input of [line, margin, grand]) assert.equal(budgetSnapshotSchema.safeParse(input).success, false);
});

test("rejects negative, infinite, zero quantity and excessive item lists", () => {
  const negative = snapshot(); negative.budget.services[0].unitPrice = -1;
  const infinite = snapshot(); infinite.budget.grandTotal = Infinity;
  const zero = snapshot(); zero.budget.materials[0].quantity = 0;
  const many = snapshot(); many.budget.services = Array(201).fill(many.budget.services[0]);
  for (const input of [negative, infinite, zero, many]) assert.equal(budgetSnapshotSchema.safeParse(input).success, false);
});

test("rejects SVG and externally hosted or disguised logos and allows PNG", () => {
  for (const logo of ["https://example.com/image.png", "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", "data:image/png;base64,PHN2Zz48L3N2Zz4="]) {
    assert.equal(budgetSnapshotSchema.safeParse({ ...snapshot(), logo }).success, false);
  }
  const logo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP1EAAAAASUVORK5CYII=";
  assert.equal(budgetSnapshotSchema.safeParse({ ...snapshot(), logo }).success, true);
});

test("rejects oversized logos and unexpected theme values", () => {
  assert.equal(budgetSnapshotSchema.safeParse({ ...snapshot(), logo: `data:image/png;base64,${"A".repeat(3 * 1024 * 1024)}` }).success, false);
  assert.equal(budgetSnapshotSchema.safeParse({ ...snapshot(), themeColor: "arbitrary-css" }).success, false);
});

test("validates pagination and prevents search filter injection", () => {
  assert.deepEqual(historyQuerySchema.parse({}), { page: 1, q: "" });
  assert.equal(historyQuerySchema.safeParse({ page: "0" }).success, false);
  assert.equal(historyQuerySchema.safeParse({ page: "1.5" }).success, false);
  assert.equal(historyQuerySchema.safeParse({ q: "a".repeat(101) }).success, false);
  assert.equal(safeHistorySearch("Ana D'Ávila"), "Ana D'Ávila");
  assert.doesNotMatch(safeHistorySearch('a%,user_id.eq.foo"(x)\\'), /[,()%*\\"]/);
});
