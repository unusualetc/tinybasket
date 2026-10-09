# SobatBunda — Website Resmi MPASI & Teman Makan Si Kecil

> *"Menemani Bunda di setiap perjalanan MPASI si kecil."*

Website e-commerce editorial dan panduan MPASI untuk **SobatBunda** (`So-bat Bun-da`), dirancang dengan bahasa visual hangat, playful, organik, dan terstruktur dengan **TypeScript**, **CSS Design Tokens**, **Katalog 12 Produk Terpusat**, serta integrasi **Notion CMS** untuk halaman `/artikel/`.

---

## Daftar Isi

1. [Persiapan Proyek (Project Setup)](#1-persiapan-proyek-project-setup)
2. [Instalasi Dependensi](#2-instalasi-dependensi)
3. [Variabel Lingkungan (Environment Variables)](#3-variabel-lingkungan-environment-variables)
4. [Menjalankan di Lokal (Local Development)](#4-menjalankan-di-lokal-local-development)
5. [Mengedit 12 Produk (Product Editing)](#5-mengedit-12-produk-product-editing)
6. [Persiapan Notion CMS (Notion Setup)](#6-persiapan-notion-cms-notion-setup)
7. [Struktur Database Notion](#7-struktur-database-notion)
8. [Cara Mempublikasikan Artikel dari Notion](#8-cara-mempublikasikan-artikel-dari-notion)
9. [Mengganti Gambar & Aset Brand](#9-mengganti-gambar--aset-brand)
10. [Mengedit Navigasi & Mega Menu](#10-mengedit-navigasi--mega-menu)
11. [Deployment ke Vercel](#11-deployment-ke-vercel)
12. [Konfigurasi Domain Kustom](#12-konfigurasi-domain-kustom)
13. [Perintah Build (Build Command)](#13-perintah-build-build-command)
14. [Pemecahan Masalah (Troubleshooting)](#14-pemecahan-masalah-troubleshooting)

---

## 1. Persiapan Proyek (Project Setup)

Arsitektur proyek dipisahkan dengan rapi agar mudah dikelola:

```text
src/
  components/       # Komponen Astro & UI modular (Header, Hero, ProductCard, Doodle, WaveDivider, dll.)
  layouts/          # BaseLayout, ArticleLayout, ProductLayout
  pages/            # Rute halaman (/, /shop, /product/[slug], /artikel, /tentang-kami, /faq, /kontak)
  lib/
    notion.ts       # Abstraksi ContentProvider & NotionContentProvider (Server-side)
    products.ts     # Filter, pencarian, dan query katalog produk
    site.ts         # Akses konfigurasi situs & testimoni
    seo.ts          # Generator Canonical URL & Schema.org JSON-LD
    utils.ts        # Formatter harga, tanggal Indonesia, dan resolver tombol pembelian
  data/
    products.ts     # 12 produk SobatBunda (10 Kremesan Bayi + 2 Abon)
    navigation.ts   # Struktur menu navigasi & mega-menu dropdown
    testimonials.ts # Placeholder testimoni Bunda
    siteConfig.ts   # Konfigurasi utama brand, kontak, dan mode pembelian
  styles/
    tokens.css      # Variabel CSS warna, tipografi, radius, dan spasi
    fonts.css       # Kelas tipografi display (Fredoka) & body (Plus Jakarta Sans)
    global.css      # Gaya global, kartu organik, dan dukungan aksesibilitas
public/
  images/           # Folder brand, hero, products, articles, testimonials, decorations
  robots.txt        # Konfigurasi crawler mesin pencari
```

---

## 2. Instalasi Dependensi

Pastikan **Node.js 18+** atau **Bun** telah terpasang, lalu jalankan:

```bash
npm install
```

---

## 3. Variabel Lingkungan (Environment Variables)

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Daftar variabel yang didukung:

| Nama Variabel | Sifat | Keterangan |
| :--- | :--- | :--- |
| `NOTION_API_KEY` | **PRIVATE** (Server-only) | Token rahasia integrasi Notion (`secret_...`). **Jangan pernah** diekspos ke browser/client JS. |
| `NOTION_DATABASE_ID` | **PRIVATE** (Server-only) | ID database Artikel di Notion (32 karakter). |
| `PUBLIC_SITE_URL` | **PUBLIC** | URL utama situs produksi (contoh: `https://sobatbunda.id`). |
| `PUBLIC_SHOP_URL` | **PUBLIC** (Opsional) | URL toko eksternal default bila menggunakan mode pembelian eksternal. |
| `PUBLIC_WHATSAPP_NUMBER` | **PUBLIC** (Opsional) | Nomor WhatsApp Bunda Care dalam format internasional (contoh: `6281234567890`). |
| `PUBLIC_INSTAGRAM_URL` | **PUBLIC** (Opsional) | Tautan profil Instagram resmi SobatBunda. |
| `PUBLIC_TIKTOK_URL` | **PUBLIC** (Opsional) | Tautan profil TikTok resmi SobatBunda. |

---

## 4. Menjalankan di Lokal (Local Development)

Untuk menjalankan server pengembangan di `http://localhost:3000`:

```bash
npm run dev
```

---

## 5. Mengedit 12 Produk (Product Editing)

Buka file `src/data/products.ts`. Terdapat tepat **12 entri produk**:
- `kremesan-01` s/d `kremesan-10` (**10 varian Kremesan Bayi**)
- `abon-01` s/d `abon-02` (**2 varian Abon**)

Setiap produk menggunakan struktur berikut:

```ts
{
  id: 'kremesan-01',
  slug: 'kremesan-01',
  name: 'Kremesan Bayi — [Varian 01]',
  variantLabel: '[Varian 01]',
  category: 'kremesan',
  shortDescription: '...',
  description: '...',
  ingredients: ['...'],
  ageRange: '6M+',
  weight: '50g',
  price: 35000,
  image: '/images/products/kremesan-01.webp',
  featured: true,
  bestSeller: true,
  available: true,
  purchaseUrl: ''
}
```

Ketika `price` masih bernilai `0`, situs menampilkan `[Harga — Editable]` secara jujur tanpa mengarang angka. Begitu Anda mengisi nominal Rupiah (misal `35000`), harga akan otomatis diformat menjadi `Rp 35.000` dan dimasukkan ke Schema.org Product JSON-LD.

---

## 6. Persiapan Notion CMS (Notion Setup)

Ikuti langkah ramah pemula berikut untuk menghubungkan Notion sebagai CMS artikel SobatBunda:

1. Buka [https://www.notion.so/my-integrations](https://www.notion.so/my-integrations) dan klik **"New integration"**.
2. Beri nama integrasi **`SobatBunda Website CMS`**, pilih workspace Notion Anda, lalu simpan.
3. Salin **Internal Integration Secret** (`secret_...` atau `ntn_...`) dan tempelkan ke variabel `NOTION_API_KEY` di `.env`.
4. Buat sebuah halaman baru di Notion berisi **Database — Full page** bernama **`Artikel SobatBunda`**.
5. Klik menu **`•••`** di pojok kanan atas database Notion tersebut $\rightarrow$ pilih **"Connections"** (atau **"Add connections"**) $\rightarrow$ cari dan pilih **`SobatBunda Website CMS`**.
6. Salin **Database ID** dari URL database Notion Anda:
   `https://www.notion.so/workspace-anda/<DATABASE_ID_32_KARAKTER>?v=...`
7. Tempelkan ID tersebut ke `NOTION_DATABASE_ID` di `.env`.

---

## 7. Struktur Database Notion

Buat properti (kolom) berikut pada database Notion Anda (nama kolom peka huruf besar/kecil):

| Nama Properti | Tipe di Notion | Keterangan |
| :--- | :--- | :--- |
| `Title` | **Title** | Judul utama artikel |
| `Slug` | **Text (Rich text)** | URL ramah SEO, contoh: `tips-mpasi-hari-pertama` |
| `Excerpt` | **Text (Rich text)** | Ringkasan singkat artikel (1–2 kalimat) |
| `Category` | **Select** | Pilihan: `MPASI`, `Nutrisi Anak`, `Resep`, `Tips Bunda`, `Feeding`, `Parenting`, `Produk SobatBunda` |
| `Tags` | **Multi-select** | Tag topik artikel |
| `Author` | **Text (Rich text)** | Nama penulis / tim redaksi |
| `Cover` | **URL** | URL gambar sampul artikel |
| `Published Date` | **Date** | Tanggal publikasi |
| `Updated Date` | **Date** | Tanggal pembaruan terakhir |
| `Status` | **Select** | `Draft` atau `Published` (Hanya `Published` yang tampil di website) |
| `Featured` | **Checkbox** | Centang untuk menampilkan artikel di sorotan utama |
| `SEO Title` | **Text (Rich text)** | Judul khusus tag `<title>` (opsional) |
| `SEO Description` | **Text (Rich text)** | Deskripsi khusus `<meta name="description">` (opsional) |

---

## 8. Cara Mempublikasikan Artikel dari Notion

1. Tambahkan baris baru di database Notion **`Artikel SobatBunda`**.
2. Isi `Title`, `Slug`, `Excerpt`, `Category`, dan tulis isi artikel di bagian body halaman Notion (mendukung Heading, Paragraf, Bullet List, Numbered List, Quote, Callout, dan Gambar).
3. Ubah properti `Status` menjadi **`Published`**.
4. Website akan otomatis mengambil artikel tersebut melalui `NotionContentProvider` (`src/lib/notion.ts`) dan membuat halaman `/artikel/[slug]` lengkap dengan metadata SEO serta JSON-LD.

---

## 9. Mengganti Gambar & Aset Brand

- Seluruh referensi gambar utama dikelola terpusat di `src/data/siteConfig.ts` dan `src/data/products.ts`.
- Simpan aset lokal di dalam folder `public/images/`:
  - `public/images/brand/` (logo, favicon, OG image)
  - `public/images/hero/`
  - `public/images/products/`
  - `public/images/articles/`
  - `public/images/testimonials/`
  - `public/images/decorations/`

---

## 10. Mengedit Navigasi & Mega Menu

Buka `src/data/navigation.ts` untuk mengubah label menu, tautan (`href`), deskripsi sub-menu, maupun ilustrasi doodle pendamping di setiap item dropdown tanpa perlu menyentuh komponen `Header`.

---

## 11. Deployment ke Vercel

1. Push repositori proyek ini ke **GitHub / GitLab / Bitbucket**.
2. Buka dashboard [Vercel](https://vercel.com) dan klik **"Add New... -> Project"**.
3. Impor repositori **SobatBunda**.
4. Pada bagian **Environment Variables**, tambahkan:
   - `NOTION_API_KEY` (Private)
   - `NOTION_DATABASE_ID` (Private)
   - `PUBLIC_SITE_URL` (Public)
5. Klik **Deploy**.

---

## 12. Konfigurasi Domain Kustom

1. Di dashboard proyek Vercel Anda, buka tab **Settings -> Domains**.
2. Masukkan domain resmi Anda (contoh: `sobatbunda.id` dan `www.sobatbunda.id`).
3. Arahkan A Record / CNAME DNS domain Anda sesuai instruksi Vercel.
4. Pastikan variabel `PUBLIC_SITE_URL` diperbarui sesuai domain utama agar canonical URL dan `sitemap.xml` akurat.

---

## 13. Perintah Build (Build Command)

Untuk memeriksa tipe TypeScript dan membuat bundel produksi:

```bash
npm run lint
npm run build
```

---

## 14. Pemecahan Masalah (Troubleshooting)

- **Artikel Notion belum muncul:** Pastikan properti `Status` di Notion bernilai persis `Published` (dengan huruf P kapital) dan database sudah dibagikan ke koneksi integrasi Notion Anda. Bila `NOTION_API_KEY` kosong atau Notion sedang gangguan, situs secara otomatis menampilkan artikel fallback tanpa membuat halaman error.
- **Harga produk masih tertulis `[Harga — Editable]`:** Buka `src/data/products.ts` dan ubah nilai `price: 0` menjadi angka harga resmi (misalnya `price: 38000`).
- **Tombol beli mengarah ke halaman kontak:** Atur `purchaseSettings.mode` dan `whatsappNumber` atau `defaultPurchaseUrl` di `src/data/siteConfig.ts`, atau isi `purchaseUrl` pada masing-masing produk di `src/data/products.ts`.
