# Warung Uleg Bu Watik — Sistem Informasi Pencatatan Penjualan

Aplikasi web internal full-stack untuk pencatatan pesanan, pemasukan penjualan (Cash & QRIS manual), pengelolaan menu, riwayat transaksi, dashboard analitik, dan laporan penjualan **Warung Uleg Bu Watik** (Ngaliyan, Semarang).

## Teknologi yang Digunakan

- **Next.js App Router** (JavaScript)
- **Tailwind CSS v4**
- **Supabase** (PostgreSQL + Row Level Security + RPC Transaksional + Supabase Auth)
- **Recharts** (Visualisasi grafik pemasukan harian, bulanan, dan perbandingan Cash/QRIS)
- **Lucide React** (Ikon antarmuka)
- **Vercel** (Target deployment)

---

## Struktur Halaman

1. `/login` — Login Admin/Pemilik (tanpa pendaftaran publik)
2. `/dashboard` — Ringkasan pemasukan hari ini/bulan ini, Cash vs QRIS, menu terlaris, grafik harian & bulanan, filter periode
3. `/transaksi` — Pencatatan transaksi penjualan (banyak item, hitung subtotal & total otomatis, kanal pesanan, pembayaran Cash/QRIS, tanggal & waktu, catatan)
4. `/riwayat` — Tabel riwayat transaksi dengan pencarian, filter tanggal/kanal/pembayaran, modal detail, edit transaksi (snapshot harga terjaga), dan hapus dengan konfirmasi
5. `/menu` — CRUD data menu, kategori, harga, pencarian, dan toggle status tersedia/tidak tersedia
6. `/laporan` — Laporan penjualan dengan filter hari ini/minggu ini/bulan ini/rentang khusus, rekap per tanggal, rekap per menu, penjualan per kanal, ekspor CSV, dan cetak laporan
7. `/pengaturan` — Pengaturan profil warung/admin dan ubah kata sandi
8. `/logout` — Mengakhiri sesi admin

---

## 1. Instalasi Lokal

Pastikan **Node.js 20+** sudah terpasang, kemudian jalankan:

```bash
npm install
```

Salin file `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

*(Di Windows PowerShell: `Copy-Item .env.example .env.local`)*

Isi `.env.local` dengan kredensial project Supabase Anda:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Catatan Keamanan:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada variabel berawalan `NEXT_PUBLIC_` atau mengirimkannya ke browser.

---

## 2. Setup Database Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** pada project Supabase Anda.
3. Salin dan jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) untuk membuat:
   - Tabel `profiles`, `categories`, `menus`, `transactions`, `transaction_items`
   - Indeks performa dan trigger `updated_at`
   - Fungsi `is_admin()` dan kebijakan **Row Level Security (RLS)** pada seluruh tabel
   - Fungsi RPC atomik `create_transaction_with_items` dan `update_transaction_with_items` agar transaksi utama dan detail item selalu tersimpan konsisten.
4. Salin dan jalankan seluruh isi file [`supabase/seed.sql`](supabase/seed.sql) untuk mengisi 5 kategori dan 16 menu awal Warung Uleg Bu Watik.

---

## 3. Pembuatan Akun Admin Tunggal

Aplikasi ini **tidak memiliki registrasi publik**. Ikuti langkah berikut agar hanya pemilik/admin yang bisa masuk:

1. Di Supabase Dashboard, buka **Authentication → Sign In / Providers → Email** dan matikan opsi **"Allow new users to sign up"** (atau nonaktifkan public signup).
2. Buka **Authentication → Users → Add user → Create new user**.
3. Masukkan email & password untuk admin (misalnya `admin@warunguleg.com`) dan centang **Auto Confirm User**.
4. Buka **SQL Editor** lalu daftarkan user tersebut ke tabel `public.profiles` dengan role `admin` (ganti email sesuai email yang Anda buat):

```sql
INSERT INTO public.profiles (id, email, full_name, role, warung_name, warung_address)
SELECT id, email, 'Bu Watik', 'admin', 'Warung Uleg Bu Watik', 'Ngaliyan, Semarang'
FROM auth.users
WHERE email = 'admin@warunguleg.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

---

## 4. Menjalankan Secara Lokal

```bash
npm run dev
```

Buka `http://localhost:3000` di browser. Anda akan diarahkan ke halaman `/login` sebelum dapat mengakses `/dashboard`.

Untuk menjalankan pengujian unit dan pemeriksaan build:

```bash
node --test tests/core.test.mjs
npm run lint
npm run build
```

---

## 5. Upload ke GitHub & Deployment ke Vercel

1. Inisialisasi repository Git dan unggah ke GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial release: Warung Uleg Bu Watik"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. Login ke [Vercel](https://vercel.com), klik **Add New Project**, lalu pilih repository GitHub tersebut.
3. Pada bagian **Environment Variables** di Vercel, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**. Setelah selesai, buka URL deployment Vercel dan masuk menggunakan akun Admin yang telah dibuat di Supabase.
5. (Opsional) Di Supabase Dashboard → **Authentication → URL Configuration**, masukkan URL Vercel Anda pada **Site URL**.
