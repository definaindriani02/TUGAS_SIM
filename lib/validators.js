import { ORDER_CHANNELS, PAYMENT_METHODS } from "./constants.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export function validateMenuPayload(payload, { partial = false } = {}) {
  const errors = [];
  const clean = {};

  if (!partial || payload.name !== undefined) {
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    if (!name) {
      errors.push("Nama menu wajib diisi.");
    } else if (name.length > 150) {
      errors.push("Nama menu maksimal 150 karakter.");
    } else {
      clean.name = name;
    }
  }

  if (!partial || payload.category_id !== undefined) {
    if (!isValidUuid(payload.category_id)) {
      errors.push("Kategori menu tidak valid.");
    } else {
      clean.category_id = payload.category_id;
    }
  }

  if (!partial || payload.price !== undefined) {
    const parsedPrice = Number(payload.price);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      errors.push("Harga harus berupa bilangan bulat non-negatif.");
    } else {
      clean.price = parsedPrice;
    }
  }

  if (payload.is_available !== undefined) {
    if (typeof payload.is_available !== "boolean") {
      errors.push("Status ketersediaan tidak valid.");
    } else {
      clean.is_available = payload.is_available;
    }
  } else if (!partial) {
    clean.is_available = true;
  }

  return {
    valid: errors.length === 0,
    errors,
    data: clean,
  };
}

export function validateTransactionPayload(payload, { isEdit = false } = {}) {
  const errors = [];

  if (!ORDER_CHANNELS.includes(payload?.order_channel)) {
    errors.push("Kanal pesanan tidak valid.");
  }

  if (!PAYMENT_METHODS.includes(payload?.payment_method)) {
    errors.push("Metode pembayaran tidak valid.");
  }

  let transactionAtIso = new Date().toISOString();
  if (payload?.transaction_at) {
    const parsedDate = new Date(payload.transaction_at);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push("Tanggal dan waktu transaksi tidak valid.");
    } else {
      transactionAtIso = parsedDate.toISOString();
    }
  }

  const notes =
    typeof payload?.notes === "string" ? payload.notes.trim().slice(0, 500) : "";

  const rawItems = Array.isArray(payload?.items) ? payload.items : [];
  if (rawItems.length === 0) {
    errors.push("Transaksi harus memiliki minimal satu item pesanan.");
  }

  const cleanItems = [];
  for (const item of rawItems) {
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      errors.push("Jumlah setiap menu harus berupa angka bulat positif.");
      break;
    }

    if (isEdit && item?.item_id && isValidUuid(item.item_id)) {
      cleanItems.push({
        item_id: item.item_id,
        menu_id: isValidUuid(item?.menu_id) ? item.menu_id : null,
        quantity,
      });
    } else if (isValidUuid(item?.menu_id)) {
      cleanItems.push({
        ...(isEdit ? { item_id: null } : {}),
        menu_id: item.menu_id,
        quantity,
      });
    } else {
      errors.push("Terdapat item menu yang tidak valid.");
      break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      order_channel: payload?.order_channel,
      payment_method: payload?.payment_method,
      transaction_at: transactionAtIso,
      notes,
      items: cleanItems,
    },
  };
}

export function validateProfilePayload(payload) {
  const errors = [];
  const fullName =
    typeof payload?.full_name === "string" ? payload.full_name.trim() : "";
  const warungName =
    typeof payload?.warung_name === "string" ? payload.warung_name.trim() : "";
  const warungAddress =
    typeof payload?.warung_address === "string"
      ? payload.warung_address.trim()
      : "";
  const phone = typeof payload?.phone === "string" ? payload.phone.trim() : "";

  if (!fullName) errors.push("Nama admin wajib diisi.");
  if (!warungName) errors.push("Nama warung wajib diisi.");
  if (!warungAddress) errors.push("Alamat warung wajib diisi.");
  if (phone.length > 30) errors.push("Nomor telepon maksimal 30 karakter.");

  return {
    valid: errors.length === 0,
    errors,
    data: {
      full_name: fullName,
      warung_name: warungName,
      warung_address: warungAddress,
      phone,
    },
  };
}

export function escapeCsvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
