const MENU_SELECT =
  "id, category_id, name, price, is_available, created_at, updated_at, categories(id, name, sort_order)";

const TRANSACTION_SELECT =
  "id, transaction_code, order_channel, payment_method, total_amount, notes, transaction_at, created_at, updated_at, transaction_items(id, menu_id, menu_name_snapshot, unit_price_snapshot, quantity, subtotal)";

export async function fetchCategoriesAndMenus(supabase) {
  const [categoriesRes, menusRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("menus")
      .select(MENU_SELECT)
      .order("name", { ascending: true }),
  ]);

  if (categoriesRes.error) {
    throw new Error(
      `Gagal mengambil kategori menu: ${categoriesRes.error.message}`
    );
  }
  if (menusRes.error) {
    throw new Error(`Gagal mengambil daftar menu: ${menusRes.error.message}`);
  }

  return {
    categories: categoriesRes.data || [],
    menus: menusRes.data || [],
  };
}

export async function insertMenu(supabase, payload) {
  const { data, error } = await supabase
    .from("menus")
    .insert(payload)
    .select(MENU_SELECT)
    .single();

  if (error) {
    const err = new Error(error.message);
    err.code = error.code;
    throw err;
  }
  return data;
}

export async function patchMenu(supabase, id, payload) {
  const { data, error } = await supabase
    .from("menus")
    .update(payload)
    .eq("id", id)
    .select(MENU_SELECT)
    .single();

  if (error) {
    const err = new Error(error.message);
    err.code = error.code;
    throw err;
  }
  return data;
}

export async function removeMenu(supabase, id) {
  const { error } = await supabase.from("menus").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Gagal menghapus menu.");
  }
}

export async function fetchTransactionsList(
  supabase,
  { search = "", startDate = "", endDate = "", channel = "", paymentMethod = "" } = {}
) {
  let query = supabase
    .from("transactions")
    .select(TRANSACTION_SELECT)
    .order("transaction_at", { ascending: false });

  if (startDate) {
    query = query.gte("transaction_at", `${startDate}T00:00:00+07:00`);
  }
  if (endDate) {
    query = query.lte("transaction_at", `${endDate}T23:59:59.999+07:00`);
  }
  if (channel) {
    query = query.eq("order_channel", channel);
  }
  if (paymentMethod) {
    query = query.eq("payment_method", paymentMethod);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal memuat riwayat transaksi: ${error.message}`);
  }

  let transactions = data || [];
  const q = search.trim().toLowerCase();
  if (q) {
    transactions = transactions.filter((tx) => {
      const codeMatch = tx.transaction_code?.toLowerCase().includes(q);
      const notesMatch = tx.notes?.toLowerCase().includes(q);
      const itemsMatch = tx.transaction_items?.some((item) =>
        item.menu_name_snapshot?.toLowerCase().includes(q)
      );
      return codeMatch || notesMatch || itemsMatch;
    });
  }

  return transactions;
}

export async function fetchTransactionById(supabase, id) {
  const { data, error } = await supabase
    .from("transactions")
    .select(TRANSACTION_SELECT)
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }
  return data;
}

export async function fetchAllTransactionsForAnalytics(supabase) {
  const pageSize = 1000;
  let from = 0;
  const allRows = [];

  while (true) {
    const { data, error } = await supabase
      .from("transactions")
      .select(
        "id, transaction_code, order_channel, payment_method, total_amount, transaction_at, transaction_items(menu_name_snapshot, unit_price_snapshot, quantity, subtotal)"
      )
      .order("transaction_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Gagal memuat data analitik: ${error.message}`);
    }

    if (!data || data.length === 0) break;
    allRows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
}

export async function createTransactionAtomic(supabase, payload) {
  const { data, error } = await supabase.rpc("create_transaction_with_items", {
    p_order_channel: payload.order_channel,
    p_payment_method: payload.payment_method,
    p_transaction_at: payload.transaction_at,
    p_notes: payload.notes,
    p_items: payload.items,
  });

  if (error) {
    throw new Error(error.message || "Gagal menyimpan transaksi.");
  }
  return data;
}

export async function updateTransactionAtomic(supabase, id, payload) {
  const { data, error } = await supabase.rpc("update_transaction_with_items", {
    p_transaction_id: id,
    p_order_channel: payload.order_channel,
    p_payment_method: payload.payment_method,
    p_transaction_at: payload.transaction_at,
    p_notes: payload.notes,
    p_items: payload.items,
  });

  if (error) {
    throw new Error(error.message || "Gagal memperbarui transaksi.");
  }
  return data;
}

export async function removeTransaction(supabase, id) {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Gagal menghapus transaksi.");
  }
}

export async function updateAdminProfile(supabase, userId, payload) {
  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message || "Gagal memperbarui pengaturan profil.");
  }
  return data;
}
