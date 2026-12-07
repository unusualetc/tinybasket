import React from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Video,
} from 'lucide-react';
import {
  EvidenceStatusText,
  Slide09KeywordExplorer,
  Slide10StackArchitecture,
  Slide12ArticleAnthology,
  Slide15LivePlaybook,
} from './SlideVisuals';
import type { SlideRenderProps } from './PortfolioSlidesPart1';

export const Slide09KeywordResearch: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <p className="text-xs sm:text-sm text-[#2B1B1B]/80 shrink-0">
      Pemetaan kata kunci berbasis kebutuhan nyata orang tua (bukan sekadar volume acak). Kolom
      metrik pencarian bulanan Google Keyword Planner ditandai jujur menunggu unggahan tim.
    </p>
    <div className="flex-1 min-h-0">
      <Slide09KeywordExplorer />
    </div>
  </div>
);

export const Slide10TechFoundation: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
      <p className="text-xs sm:text-sm text-[#FFFDF8]/85 max-w-3xl">
        Situs produksi tidak dibangun dengan WordPress/RankMath, melainkan arsitektur modern yang
        memenuhi seluruh standar perayapan, struktur data JSON-LD, dan pengukuran GA4.
      </p>
      <span className="text-xs font-mono text-[#FFD84D]">https://sobatbunda.vercel.app</span>
    </div>
    <div className="flex-1 min-h-0">
      <Slide10StackArchitecture />
    </div>
  </div>
);

const EDITORIAL_PILLARS = [
  {
    code: '01 · Gizi & Pencegahan',
    title: 'Nutrisi Bayi (Zat Besi, DHA, Albumin, Kalsium)',
    detail: 'Menjelaskan peran nutrisi hewani berbasis IDAI/WHO dan mengaitkannya ke varian spesifik (misal Hati Ayam, Ikan Kembung, Ikan Gabus, Teri Nasi).',
  },
  {
    code: '02 · Dapur Praktis',
    title: 'Resep MPASI & Ide Padu Padan (6M–12M+)',
    detail: 'Resep bubur saring, nasi tim, hingga finger food bola-bola nasi agar Bunda langsung mempraktikkan takaran 1–2 sendok teh produk.',
  },
  {
    code: '03 · Masalah Harian',
    title: 'Tips Bunda & Penanganan GTM Tanpa Stres',
    detail: 'Membahas jadwal feeding rules, menaikkan tekstur 8M+, penyimpanan food prep, dan trik menghadapi bayi tutup mulut.',
  },
  {
    code: '04 · Edukasi Keamanan',
    title: 'Parenting & Standar Dapur Produk SobatBunda',
    detail: 'Membedah perbedaan tekstur Abon 6M+ vs Kremesan 8M+, standar 0% MSG sintetis, serta alasan meja makan bebas gawai.',
  },
];

const PIPELINE_STEPS = [
  { step: '1. Naskah / Antrean Keyword Notion', detail: 'Tim mengisi naskah manusia di Notion atau sistem memilih keyword prioritas.' },
  { step: '2. Penyuntingan & Fakta Gizi AI', detail: 'Penyesuaian suara "Bunda", kerapian H2/H3, dan pemeriksaan klaim berdasarkan WHO/IDAI.' },
  { step: '3. Safety Gate & Link Terverifikasi', detail: 'Menahan klaim berisiko tinggi (madu <12 bulan/tersedak) & menanam tautan SKU valid.' },
  { step: '4. Terbit Otomatis & Prerender', detail: 'Jadwal Cron 08.00 WIB menerbitkan artikel beserta Schema BlogPosting.' },
];

export const Slide11BlogStrategy: React.FC<SlideRenderProps> = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
    <div className="lg:col-span-7 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#2B1B1B]">
          4 Pilar Konten Editorial SobatBunda
        </h3>
        <EvidenceStatusText tier="verified" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        {EDITORIAL_PILLARS.map((pillar) => (
          <div
            key={pillar.code}
            className="bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-2xl p-4 flex flex-col justify-between"
          >
            <div>
              <p className="text-[11px] font-bold text-[#6B1F2B]">{pillar.code}</p>
              <h4 className="portfolio-display text-base font-bold text-[#052C65] mt-1">
                {pillar.title}
              </h4>
            </div>
            <p className="text-xs text-[#2B1B1B]/80 mt-2 leading-relaxed">{pillar.detail}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="lg:col-span-5 bg-[#EAF7FC] border border-[#052C65]/15 rounded-2xl p-5 flex flex-col justify-between gap-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
          Alur Kontrol Kualitas Hibrida (Notion + Gemini QC)
        </p>
        <h3 className="portfolio-display text-lg font-bold text-[#052C65] mt-1">
          Self-Correction Pipeline sebelum Publikasi
        </h3>
      </div>

      <div className="space-y-2.5">
        {PIPELINE_STEPS.map((st) => (
          <div
            key={st.step}
            className="bg-[#FFFDF8] border border-[#052C65]/15 rounded-xl p-3"
          >
            <p className="text-xs font-bold text-[#6B1F2B]">{st.step}</p>
            <p className="text-xs text-[#2B1B1B]/80 mt-0.5 leading-relaxed">{st.detail}</p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-[#052C65]/80 border-t border-[#052C65]/15 pt-2.5">
        Terverifikasi melalui 24 unit test otomatis pada modul{' '}
        <span className="font-mono">server/editorial/*</span>.
      </p>
    </div>
  </div>
);

export const Slide12BlogShowcase: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
      <p className="text-xs sm:text-sm text-[#4E151E]/85">
        Seluruh 22 artikel terbit yang tersimpan di kode sumber dapat ditinjau kategori, tanggal,
        tautan SKU, dan ringkasannya langsung di sini.
      </p>
      <EvidenceStatusText tier="verified" />
    </div>
    <div className="flex-1 min-h-0">
      <Slide12ArticleAnthology onOpenLightbox={onOpenLightbox} />
    </div>
  </div>
);

const TECHNICAL_AUDIT_ROWS = [
  {
    item: 'Struktur URL Kanonikal Bersih',
    impl: '/artikel/[slug], /product/[slug], /shop/[kategori], cleanUrls: true di Vercel',
    status: 'verified' as const,
  },
  {
    item: 'Pre-rendering HTML Statis & Meta Tag SEO',
    impl: 'scripts/prerender.ts menghasilkan file HTML penuh + Title, Meta Description & OpenGraph',
    status: 'verified' as const,
  },
  {
    item: 'Dynamic XML Sitemap & Pemisahan Halaman',
    impl: 'api/sitemap + sitemapCore.ts mengindeks 14 halaman statis + 12 produk + 22+ artikel (kecuali /portfolio)',
    status: 'verified' as const,
  },
  {
    item: 'Structured Data Schema.org JSON-LD',
    impl: 'Organization, WebSite, Product/AggregateOffer, BlogPosting, & BreadcrumbList di seo.ts',
    status: 'verified' as const,
  },
  {
    item: 'Internal Link Registry Terverifikasi',
    impl: 'Katalog produk & daftar artikel ditautkan otomatis tanpa URL fiktif/404',
    status: 'verified' as const,
  },
  {
    item: 'Tag Verifikasi Google Search Console',
    impl: 'Meta google-site-verification aktif di index.html & prerendered HTML',
    status: 'verified' as const,
  },
  {
    item: 'Bukti Indeksasi & Impresi GSC Live',
    impl: 'Tangkapan layar Coverage / Performance dari dashboard Google Search Console',
    status: 'pending' as const,
  },
];

export const Slide13TechnicalSeoAudit: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <div className="flex flex-wrap items-end justify-between gap-2 shrink-0">
      <p className="text-xs sm:text-sm text-[#2B1B1B]/80">
        Audit jujur pemenuhan fondasi Technical SEO: membedakan infrastruktur yang sudah terpasang
        di produksi dari tangkapan layar indeksasi Search Console yang masih menunggu unggahan tim.
      </p>
      <button
        type="button"
        onClick={() =>
          onOpenLightbox({
            title: 'Permintaan Lampiran Bukti Google Search Console',
            subtitle: 'Checklist Pengunggahan Bukti Teknis SEO oleh Blog & Analytics Lead',
            tier: 'pending',
            bodyParagraphs: [
              'Meskipun meta google-site-verification, sitemap.xml dinamis, prerendering HTML, dan JSON-LD sudah terverifikasi berjalan di repositori, presentasi sidang tetap membutuhkan tangkapan layar asli dari dashboard Google Search Console:',
              '1. Tab Sitemaps: menunjukkan sitemap.xml berhasil dibaca tanpa error.',
              '2. Tab Pages / Indexing: menunjukkan jumlah URL terindeks aktual.',
              '3. Tab Performance: menunjukkan query klik & impresi organik aktual selama periode proyek.',
            ],
          })
        }
        className="text-xs font-bold text-[#6B1F2B] underline underline-offset-4 cursor-pointer"
      >
        Lihat Detail Bukti GSC Tertunda →
      </button>
    </div>

    <div className="overflow-y-auto pf-scroll-subtle bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#6B1F2B]/15 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
            <th className="py-2.5 px-4 font-bold">Kriteria Technical SEO</th>
            <th className="py-2.5 px-4 font-bold">Implementasi Nyata di SobatBunda</th>
            <th className="py-2.5 px-4 font-bold">Status Verifikasi</th>
          </tr>
        </thead>
        <tbody>
          {TECHNICAL_AUDIT_ROWS.map((row) => (
            <tr
              key={row.item}
              className="border-b last:border-b-0 border-[#6B1F2B]/10"
            >
              <td className="py-2.5 px-4 font-bold text-[#052C65]">{row.item}</td>
              <td className="py-2.5 px-4 text-xs text-[#2B1B1B]/80">{row.impl}</td>
              <td className="py-2.5 px-4 whitespace-nowrap">
                {row.status === 'verified' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6E26]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1F2B]">
                    <Clock className="w-3.5 h-3.5" /> Menunggu Upload Tim
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const Slide14PaidMediaBlueprint: React.FC<SlideRenderProps> = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
    {/* Left: Planned Architecture */}
    <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#052C65]/15 rounded-2xl p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#052C65]">
          Arsitektur Kampanye Iklan Terencana (Planned Blueprint)
        </h3>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm">
        <div className="p-3 rounded-xl bg-[#EAF7FC] border border-[#052C65]/12">
          <p className="font-bold text-[#052C65]">
            Ad Group 01 · High-Intent Product Search (Google Search Ads)
          </p>
          <p className="text-[#052C65]/80 text-xs mt-1">
            Keyword target: &ldquo;kremesan bayi mpasi&rdquo;, &ldquo;abon bayi tanpa msg&rdquo;,
            &ldquo;taburan mpasi 6 bulan&rdquo;. Tujuan: mendarat langsung ke /shop atau SKU relevan.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#FFF7E8] border border-[#6B1F2B]/12">
          <p className="font-bold text-[#6B1F2B]">
            Ad Group 02 · Problem-Led Discovery (Google Search + TikTok Video Ads)
          </p>
          <p className="text-[#2B1B1B]/80 text-xs mt-1">
            Keyword target: &ldquo;anak gtm susah makan&rdquo;, &ldquo;bb booster mpasi&rdquo;.
            Tujuan: edukasi singkat lalu arahkan ke artikel &amp; Kalkulator Gizi.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#FFF0F0] border border-[#6B1F2B]/12">
          <p className="font-bold text-[#4E151E]">
            Ad Group 03 · Retargeting Bundling Hemat 15%
          </p>
          <p className="text-[#2B1B1B]/80 text-xs mt-1">
            Penawaran khusus Paket 3 Varian (Rp99rb–115rb) kejar gratis ongkir Rp120rb bagi
            pembaca blog &amp; pengunjung halaman produk.
          </p>
        </div>
      </div>

      <div className="pt-2.5 border-t border-[#052C65]/12 text-xs">
        <p className="font-bold text-[#052C65]">Standar Taksonomi UTM Wajib:</p>
        <p className="font-mono text-[11px] text-[#2B1B1B]/80 mt-1 break-all">
          ?utm_source=google|tiktok&amp;utm_medium=cpc|paid_social&amp;utm_campaign=mpasi_q1&amp;utm_content=bundling_8m
        </p>
      </div>
    </div>

    {/* Right: Honest Execution & Pending Evidence Box */}
    <div className="lg:col-span-5 bg-[#FFFDF8] border border-[#6B1F2B]/20 rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <EvidenceStatusText tier="pending" />
        <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#6B1F2B]">
          Status Eksekusi &amp; Pelaporan Biaya Iklan (Executed State)
        </h3>
        <p className="text-xs sm:text-sm text-[#2B1B1B]/80 leading-relaxed">
          Demi objektivitas akademik, data realisasi iklan berbayar tidak diisi angka estimasi
          sebelum ekspor resmi diunggah oleh Google Ads &amp; Analytics Lead:
        </p>
        <ul className="space-y-2 text-xs text-[#2B1B1B]/85 border-t border-[#6B1F2B]/12 pt-3">
          <li className="flex justify-between">
            <span>Total Realisasi Spend (Rp)</span>
            <span className="font-semibold text-[#6B1F2B]">Menunggu Invoice / Ekspor</span>
          </li>
          <li className="flex justify-between">
            <span>Impressions &amp; Clicks</span>
            <span className="font-semibold text-[#6B1F2B]">Menunggu CSV Ads Manager</span>
          </li>
          <li className="flex justify-between">
            <span>CTR (%) &amp; Avg. CPC</span>
            <span className="font-semibold text-[#6B1F2B]">Menunggu CSV Ads Manager</span>
          </li>
          <li className="flex justify-between">
            <span>Konversi / ROAS Teratribusi</span>
            <span className="font-semibold text-[#6B1F2B]">Menunggu GA4 + Ads Match</span>
          </li>
        </ul>
      </div>

      <p className="text-[11px] text-[#052C65]/80 bg-[#EAF7FC] rounded-xl p-3 leading-relaxed">
        Tip Sidang: Setelah saldo iklan diuji Rp50rb–100rb/hari, unggah tangkapan layar Google Ads
        &amp; TikTok Ads ke Slide 19 untuk mengganti status tertunda.
      </p>
    </div>
  </div>
);

export const Slide15TikTokLive: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <p className="text-xs sm:text-sm text-[#2B1B1B]/80 shrink-0">
      Alur siaran interaktif 60 menit untuk akun <span className="font-semibold">@sobatbunda.ofc</span>{' '}
      serta panduan jawaban cepat host terhadap keraguan umum orang tua.
    </p>
    <div className="flex-1 min-h-0">
      <Slide15LivePlaybook />
    </div>
  </div>
);

export const Slide16EcommerceExecution: React.FC<SlideRenderProps> = () => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full items-stretch">
    {[
      {
        icon: ShoppingBag,
        title: '01. SobatBunda Web Catalog',
        handle: 'sobatbunda.vercel.app/shop',
        status: 'verified' as const,
        bg: '#EAF7FC',
        accent: '#052C65',
        points: [
          'Katalog 12 varian (24 SKU) lengkap dengan tabel gizi per 10g & filter kategori.',
          'Alat bantu konversi: Bandingkan Gizi (/bandingkan), Kuis MPASI, & Kalkulator Gizi.',
          '6 Paket Bundling Hemat 15% dengan logika pengejaran gratis ongkir ≥ Rp120.000.',
        ],
      },
      {
        icon: Video,
        title: '02. TikTok Shop & Live',
        handle: '@sobatbunda.ofc',
        status: 'pending' as const,
        bg: '#FFF0F0',
        accent: '#6B1F2B',
        points: [
          'Etalase khusus 24 SKU kering bebas risiko pengiriman rantai dingin (temuan Mas Angga).',
          'Menerapkan kepatuhan Anti-Dumping MAP agar tidak mematikan harga resmi supplier.',
          'Bukti performa Seller Center (GMV, total pesanan, durasi live) menunggu ekspor tim.',
        ],
      },
      {
        icon: MessageCircle,
        title: '03. WhatsApp Bunda Care',
        handle: '+62 878-6809-9797',
        status: 'verified' as const,
        bg: '#FFF7E8',
        accent: '#4E151E',
        points: [
          'Jalur Dual Checkout langsung dari keranjang website ke pesan terstruktur WhatsApp.',
          'Melayani konsultasi alergi, pengajuan pesanan paket grosir/bundling, & repeat order.',
          'Jam layanan terverifikasi di siteConfig: Senin–Sabtu, 08.00–16.00 WIB.',
        ],
      },
    ].map((card) => {
      const Icon = card.icon;
      return (
        <div
          key={card.title}
          className="rounded-2xl border p-5 flex flex-col justify-between gap-4"
          style={{ backgroundColor: card.bg, borderColor: 'rgba(43,27,27,0.14)' }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Icon className="w-5 h-5" style={{ color: card.accent }} />
              <EvidenceStatusText tier={card.status} />
            </div>
            <div>
              <h3 className="portfolio-display text-lg sm:text-xl font-bold" style={{ color: card.accent }}>
                {card.title}
              </h3>
              <p className="text-xs font-mono opacity-75 mt-0.5">{card.handle}</p>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-[#2B1B1B]/85 leading-relaxed pt-2 border-t border-black/10">
              {card.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 mt-1 shrink-0 opacity-60" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] font-semibold opacity-75 pt-2 border-t border-black/10">
            Aturan Harga: 100% Patuh MAP di seluruh kanal
          </p>
        </div>
      );
    })}
  </div>
);
