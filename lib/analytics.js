import { ORDER_CHANNELS, PAYMENT_METHODS } from "./constants.js";
import {
  formatDateKeyLabel,
  formatMonthKeyLabel,
  getJakartaDateKey,
  getJakartaDateRange,
  getJakartaMonthKey,
} from "./format.js";

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function getPreviousMonthKey(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 2, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

function calcGrowthPct(current, previous) {
  if (!previous || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function computeAnalytics({
  allTransactions = [],
  period = "month",
  startDate = null,
  endDate = null,
  now = new Date(),
}) {
  const todayKey = getJakartaDateKey(now);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const currentMonthKey = getJakartaMonthKey(now);
  const lastMonthKey = getPreviousMonthKey(currentMonthKey);

  // KPI tetap (hari ini, kemarin, bulan ini, bulan lalu) dari data nyata
  let todayIncome = 0;
  let todayTransactionsCount = 0;
  let yesterdayIncome = 0;
  let yesterdayTransactionsCount = 0;
  let monthIncome = 0;
  let lastMonthIncome = 0;

  for (const tx of allTransactions) {
    const txDateKey = getJakartaDateKey(tx.transaction_at);
    const txMonthKey = getJakartaMonthKey(tx.transaction_at);
    const total = Number(tx.total_amount) || 0;

    if (txDateKey === todayKey) {
      todayIncome += total;
      todayTransactionsCount += 1;
    } else if (txDateKey === yesterdayKey) {
      yesterdayIncome += total;
      yesterdayTransactionsCount += 1;
    }

    if (txMonthKey === currentMonthKey) {
      monthIncome += total;
    } else if (txMonthKey === lastMonthKey) {
      lastMonthIncome += total;
    }
  }

  // Filter transaksi sesuai periode yang dipilih
  const range =
    period === "all"
      ? { startDate: null, endDate: null }
      : getJakartaDateRange(period, startDate, endDate, now);

  const filteredTransactions = allTransactions.filter((tx) => {
    const txDateKey = getJakartaDateKey(tx.transaction_at);
    if (range.startDate && txDateKey < range.startDate) return false;
    if (range.endDate && txDateKey > range.endDate) return false;
    return true;
  });

  let totalIncome = 0;
  let cashIncome = 0;
  let qrisIncome = 0;
  let cashCount = 0;
  let qrisCount = 0;

  const dailyMap = new Map();
  const monthlyMap = new Map();
  const menuMap = new Map();
  const channelMap = new Map();

  for (const ch of ORDER_CHANNELS) {
    channelMap.set(ch, {
      channel: ch,
      transactionCount: 0,
      totalIncome: 0,
    });
  }

  for (const tx of filteredTransactions) {
    const total = Number(tx.total_amount) || 0;
    const txDateKey = getJakartaDateKey(tx.transaction_at);

    totalIncome += total;

    if (tx.payment_method === "Cash") {
      cashIncome += total;
      cashCount += 1;
    } else if (tx.payment_method === "QRIS") {
      qrisIncome += total;
      qrisCount += 1;
    }

    if (!dailyMap.has(txDateKey)) {
      dailyMap.set(txDateKey, {
        dateKey: txDateKey,
        label: formatDateKeyLabel(txDateKey),
        totalIncome: 0,
        cashIncome: 0,
        qrisIncome: 0,
        transactionCount: 0,
      });
    }
    const dayEntry = dailyMap.get(txDateKey);
    dayEntry.totalIncome += total;
    dayEntry.transactionCount += 1;
    if (tx.payment_method === "Cash") dayEntry.cashIncome += total;
    if (tx.payment_method === "QRIS") dayEntry.qrisIncome += total;

    if (channelMap.has(tx.order_channel)) {
      const chEntry = channelMap.get(tx.order_channel);
      chEntry.transactionCount += 1;
      chEntry.totalIncome += total;
    }

    const items = Array.isArray(tx.transaction_items) ? tx.transaction_items : [];
    for (const item of items) {
      const name = item.menu_name_snapshot || "Menu Terhapus";
      const qty = Number(item.quantity) || 0;
      const subtotal = Number(item.subtotal) || 0;
      const unitPrice = Number(item.unit_price_snapshot) || 0;

      if (!menuMap.has(name)) {
        menuMap.set(name, {
          name,
          quantity: 0,
          totalIncome: 0,
          lastUnitPrice: unitPrice,
        });
      }
      const mEntry = menuMap.get(name);
      mEntry.quantity += qty;
      mEntry.totalIncome += subtotal;
      mEntry.lastUnitPrice = unitPrice;
    }
  }

  for (const tx of allTransactions) {
    const txMonthKey = getJakartaMonthKey(tx.transaction_at);
    const total = Number(tx.total_amount) || 0;
    if (!monthlyMap.has(txMonthKey)) {
      monthlyMap.set(txMonthKey, {
        monthKey: txMonthKey,
        label: formatMonthKeyLabel(txMonthKey),
        totalIncome: 0,
        cashIncome: 0,
        qrisIncome: 0,
        transactionCount: 0,
      });
    }
    const mEntry = monthlyMap.get(txMonthKey);
    mEntry.totalIncome += total;
    mEntry.transactionCount += 1;
    if (tx.payment_method === "Cash") mEntry.cashIncome += total;
    if (tx.payment_method === "QRIS") mEntry.qrisIncome += total;
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );
  const dailyRecapDesc = [...dailySeries].reverse();

  const monthlySeries = Array.from(monthlyMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .slice(-12);

  const menuSales = Array.from(menuMap.values()).sort((a, b) => {
    if (b.quantity !== a.quantity) return b.quantity - a.quantity;
    return b.totalIncome - a.totalIncome;
  });

  const channelSales = Array.from(channelMap.values());

  const paymentComparison = PAYMENT_METHODS.map((method) => ({
    name: method,
    value: method === "Cash" ? cashIncome : qrisIncome,
    count: method === "Cash" ? cashCount : qrisCount,
  }));

  const topMenu = menuSales.length > 0 ? menuSales[0] : null;

  return {
    period,
    range: {
      startDate: range.startDate,
      endDate: range.endDate,
    },
    kpis: {
      todayIncome,
      todayTransactionsCount,
      yesterdayIncome,
      yesterdayTransactionsCount,
      todayVsYesterdayPct: calcGrowthPct(todayIncome, yesterdayIncome),
      monthIncome,
      lastMonthIncome,
      monthVsLastMonthPct: calcGrowthPct(monthIncome, lastMonthIncome),
      totalIncome,
      totalTransactionsCount: filteredTransactions.length,
      cashIncome,
      qrisIncome,
      cashCount,
      qrisCount,
      topMenu,
    },
    charts: {
      dailySeries,
      monthlySeries,
      paymentComparison,
    },
    recaps: {
      dailyRecap: dailyRecapDesc,
      menuSales,
      topMenus: menuSales.slice(0, 8),
      channelSales,
    },
  };
}
