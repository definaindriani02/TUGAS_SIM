const JAKARTA_TIMEZONE = "Asia/Jakarta";

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(num)
    .replace(/\s/g, "");
}

export function formatDateTime(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDateOnly(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getJakartaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return map;
}

export function getJakartaDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month, day } = getJakartaDateParts(date);
  return `${year}-${month}-${day}`;
}

export function getJakartaMonthKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month } = getJakartaDateParts(date);
  return `${year}-${month}`;
}

export function toJakartaDateTimeInputValue(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month, day, hour, minute } = getJakartaDateParts(date);
  const safeHour = hour === "24" ? "00" : hour;
  return `${year}-${month}-${day}T${safeHour}:${minute}`;
}

export function jakartaDateTimeInputToIso(value) {
  if (!value) return new Date().toISOString();
  if (value.includes("Z") || /[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value).toISOString();
  }
  const normalized = value.length === 16 ? `${value}:00+07:00` : `${value}+07:00`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function formatDateKeyLabel(dateKey) {
  if (!dateKey) return "-";
  const date = new Date(`${dateKey}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatMonthKeyLabel(monthKey) {
  if (!monthKey) return "-";
  const date = new Date(`${monthKey}-01T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return monthKey;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatLongDate(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function getJakartaGreeting(input = new Date()) {
  const { hour } = getJakartaDateParts(input);
  const h = Number(hour === "24" ? 0 : hour);
  if (h >= 4 && h < 11) return "Selamat Pagi";
  if (h >= 11 && h < 15) return "Selamat Siang";
  if (h >= 15 && h < 18) return "Selamat Sore";
  return "Selamat Malam";
}

export function getJakartaDateRange(preset, customStart, customEnd, now = new Date()) {
  const todayKey = getJakartaDateKey(now);
  const [y, m, d] = todayKey.split("-").map(Number);

  if (preset === "today") {
    return {
      startDate: todayKey,
      endDate: todayKey,
      startIso: `${todayKey}T00:00:00+07:00`,
      endIso: `${todayKey}T23:59:59.999+07:00`,
    };
  }

  if (preset === "7days") {
    const startUtc = new Date(Date.UTC(y, m - 1, d - 6));
    const startKey = startUtc.toISOString().slice(0, 10);
    return {
      startDate: startKey,
      endDate: todayKey,
      startIso: `${startKey}T00:00:00+07:00`,
      endIso: `${todayKey}T23:59:59.999+07:00`,
    };
  }

  if (preset === "week") {
    const refDate = new Date(Date.UTC(y, m - 1, d));
    const dayOfWeek = refDate.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const mondayUtc = new Date(Date.UTC(y, m - 1, d - diffToMonday));
    const startKey = mondayUtc.toISOString().slice(0, 10);
    return {
      startDate: startKey,
      endDate: todayKey,
      startIso: `${startKey}T00:00:00+07:00`,
      endIso: `${todayKey}T23:59:59.999+07:00`,
    };
  }

  if (preset === "month") {
    const startKey = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-01`;
    return {
      startDate: startKey,
      endDate: todayKey,
      startIso: `${startKey}T00:00:00+07:00`,
      endIso: `${todayKey}T23:59:59.999+07:00`,
    };
  }

  if (preset === "custom" && customStart && customEnd) {
    return {
      startDate: customStart,
      endDate: customEnd,
      startIso: `${customStart}T00:00:00+07:00`,
      endIso: `${customEnd}T23:59:59.999+07:00`,
    };
  }

  return {
    startDate: null,
    endDate: null,
    startIso: null,
    endIso: null,
  };
}
