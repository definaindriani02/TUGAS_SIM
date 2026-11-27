import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  escapeCsvCell,
  validateMenuPayload,
  validateProfilePayload,
  validateTransactionPayload,
} from "../lib/validators.js";
import {
  formatRupiah,
  getJakartaDateKey,
  getJakartaDateRange,
  getJakartaGreeting,
  jakartaDateTimeInputToIso,
} from "../lib/format.js";
import { computeAnalytics } from "../lib/analytics.js";

const VALID_UUID_1 = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

test("validateMenuPayload accepts valid menu and rejects invalid price/name", () => {
  const ok = validateMenuPayload({
    name: "Nasi Pecel",
    category_id: VALID_UUID_1,
    price: 8000,
    is_available: true,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.data.price, 8000);

  const badPrice = validateMenuPayload({
    name: "Nasi Pecel",
    category_id: VALID_UUID_1,
    price: -500,
  });
  assert.equal(badPrice.valid, false);

  const badName = validateMenuPayload({
    name: "   ",
    category_id: VALID_UUID_1,
    price: 8000,
  });
  assert.equal(badName.valid, false);
});

test("validateTransactionPayload enforces non-empty items and positive quantities", () => {
  const empty = validateTransactionPayload({
    order_channel: "Datang langsung",
    payment_method: "Cash",
    items: [],
  });
  assert.equal(empty.valid, false);

  const zeroQty = validateTransactionPayload({
    order_channel: "WhatsApp",
    payment_method: "QRIS",
    items: [{ menu_id: VALID_UUID_1, quantity: 0 }],
  });
  assert.equal(zeroQty.valid, false);

  const valid = validateTransactionPayload({
    order_channel: "GrabFood",
    payment_method: "QRIS",
    transaction_at: "2026-11-26T08:30:00.000Z",
    notes: "  Sambal pisah ",
    items: [{ menu_id: VALID_UUID_1, quantity: 2 }],
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.data.notes, "Sambal pisah");
  assert.equal(valid.data.items[0].quantity, 2);

  const validEditWithExistingSnapshot = validateTransactionPayload(
    {
      order_channel: "GoFood",
      payment_method: "Cash",
      items: [
        { item_id: VALID_UUID_2, menu_id: null, quantity: 3 },
        { item_id: null, menu_id: VALID_UUID_1, quantity: 1 },
      ],
    },
    { isEdit: true }
  );
  assert.equal(validEditWithExistingSnapshot.valid, true);
  assert.equal(validEditWithExistingSnapshot.data.items.length, 2);
});

test("validateProfilePayload validates required fields", () => {
  const invalid = validateProfilePayload({
    full_name: "",
    warung_name: "Warung Uleg Bu Watik",
    warung_address: "Ngaliyan, Semarang",
  });
  assert.equal(invalid.valid, false);

  const valid = validateProfilePayload({
    full_name: "Bu Watik",
    warung_name: "Warung Uleg Bu Watik",
    warung_address: "Ngaliyan, Semarang",
    phone: "08123456789",
  });
  assert.equal(valid.valid, true);
});

test("escapeCsvCell neutralizes formula injection and escapes commas/quotes", () => {
  assert.equal(escapeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('Ayam, "Jumbo"'), '"Ayam, ""Jumbo"""');
});

test("format utilities handle Rupiah and Asia/Jakarta ranges accurately", () => {
  assert.equal(formatRupiah(11000), "Rp11.000");

  const refNow = new Date("2026-11-26T05:00:00.000Z"); // 12:00 WIB
  assert.equal(getJakartaDateKey(refNow), "2026-11-26");

  const monthRange = getJakartaDateRange("month", null, null, refNow);
  assert.equal(monthRange.startDate, "2026-11-01");
  assert.equal(monthRange.endDate, "2026-11-26");

  const iso = jakartaDateTimeInputToIso("2026-11-26T14:30");
  assert.equal(iso, "2026-11-26T07:30:00.000Z");

  assert.equal(getJakartaGreeting(new Date("2026-11-26T01:00:00.000Z")), "Selamat Pagi"); // 08:00 WIB
  assert.equal(getJakartaGreeting(new Date("2026-11-26T06:00:00.000Z")), "Selamat Siang"); // 13:00 WIB
  assert.equal(getJakartaGreeting(new Date("2026-11-26T09:00:00.000Z")), "Selamat Sore"); // 16:00 WIB
  assert.equal(getJakartaGreeting(new Date("2026-11-26T13:00:00.000Z")), "Selamat Malam"); // 20:00 WIB
});

test("computeAnalytics aggregates KPIs, channels, payments, and top menus accurately", () => {
  const now = new Date("2026-11-26T05:00:00.000Z"); // 2026-11-26 WIB
  const transactions = [
    {
      id: "t1",
      order_channel: "Datang langsung",
      payment_method: "Cash",
      total_amount: 22000,
      transaction_at: "2026-11-26T03:00:00.000Z", // 2026-11-26 WIB
      transaction_items: [
        {
          menu_name_snapshot: "Nasi Soto + Gorengan 1 + Teh panas/es",
          unit_price_snapshot: 11000,
          quantity: 2,
          subtotal: 22000,
        },
      ],
    },
    {
      id: "t2",
      order_channel: "GrabFood",
      payment_method: "QRIS",
      total_amount: 17000,
      transaction_at: "2026-11-25T10:00:00.000Z", // 2026-11-25 WIB
      transaction_items: [
        {
          menu_name_snapshot: "Nasi Ayam Geprek Black Paper + Teh panas/es",
          unit_price_snapshot: 17000,
          quantity: 1,
          subtotal: 17000,
        },
      ],
    },
  ];

  const result = computeAnalytics({
    allTransactions: transactions,
    period: "month",
    now,
  });

  assert.equal(result.kpis.todayIncome, 22000);
  assert.equal(result.kpis.todayTransactionsCount, 1);
  assert.equal(result.kpis.yesterdayIncome, 17000);
  assert.equal(result.kpis.todayVsYesterdayPct, 29);
  assert.equal(result.kpis.monthIncome, 39000);
  assert.equal(result.kpis.monthVsLastMonthPct, null);
  assert.equal(result.kpis.cashIncome, 22000);
  assert.equal(result.kpis.qrisIncome, 17000);
  assert.equal(
    result.kpis.topMenu.name,
    "Nasi Soto + Gorengan 1 + Teh panas/es"
  );
  assert.equal(result.kpis.topMenu.quantity, 2);
  assert.equal(result.charts.dailySeries.length, 2);
});

test("supabase seed.sql contains all 16 initial menu items with exact prices", () => {
  const seedSql = readFileSync(
    new URL("../supabase/seed.sql", import.meta.url),
    "utf8"
  );
  const expectedItems = [
    "('Nasi Soto + Gorengan 1 + Teh panas/es', 11000)",
    "('Nasi Ayam Geprek Ori (goreng/bakar) + Teh panas/es', 11000)",
    "('Nasi Ayam Geprek Black Paper + Teh panas/es', 17000)",
    "('Ayam Geprek Jumbo Keju + Teh panas/es', 17000)",
    "('Ayam Geprek Jumbo BBQ + Teh panas/es', 17000)",
    "('Nasi Pecel', 8000)",
    "('Gado-gado', 12000)",
    "('Nasi/Lontong Tahu Campur', 8000)",
    "('Ayam Geprek Biasa/Bakar', 7000)",
    "('Ayam Geprek Jumbo (Keju/Black Paper/BBQ)', 10000)",
    "('Aneka Gorengan', 1000)",
    "('Perkedel Kentang', 3000)",
    "('Teh panas/es', 3000)",
    "('Jeruk panas/es', 5000)",
    "('Kopi panas/es', 4000)",
    "('Kopi Hitam Kapal Api', 4000)",
  ];

  for (const item of expectedItems) {
    assert.ok(seedSql.includes(item), `Missing seed entry: ${item}`);
  }
  assert.ok(
    seedSql.includes("ON CONFLICT ON CONSTRAINT menus_category_name_unique"),
    "seed.sql should use idempotent ON CONFLICT ON CONSTRAINT menus_category_name_unique"
  );
});
