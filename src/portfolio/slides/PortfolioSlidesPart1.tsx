import React, { useState } from 'react';
import { ArrowRight, BookOpen, ShieldCheck, ShoppingBag, TrendingUp } from 'lucide-react';
import {
  ACADEMIC_METADATA,
  AGENCY_ROLES,
} from '../portfolioData';
import { sectionImages } from '../../data/sectionImages';
import {
  EvidenceStatusText,
  LittleSpoonMotifSvg,
  Slide05CatalogExplorer,
  Slide07FunnelInteractive,
  type LightboxPayload,
} from './SlideVisuals';
import { Doodle } from '../../components/ui/Doodle';

export interface SlideRenderProps {
  onNextSlide: () => void;
  onGoToSlide: (slideNumber: number) => void;
  onOpenLightbox: (payload: LightboxPayload) => void;
}

export const Slide01Cover: React.FC<SlideRenderProps> = ({ onNextSlide, onGoToSlide }) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-center">
    {/* Left Editorial Column */}
    <div className="lg:col-span-7 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#6B1F2B]">
          <span>{ACADEMIC_METADATA.institution}</span>
          <span aria-hidden="true">·</span>
          <span>{ACADEMIC_METADATA.academicYear}</span>
          <span aria-hidden="true">·</span>
          <span>{ACADEMIC_METADATA.program}</span>
        </div>

        <div className="flex items-center gap-3.5">
          <img
            src="/images/brand/logo.svg"
            alt="Logo SobatBunda"
            className="h-9 sm:h-11 w-auto"
            referrerPolicy="no-referrer"
          />
          <span className="text-xs font-medium text-[#2B1B1B]/65 border-l border-[#6B1F2B]/25 pl-3">
            Case Study: Momacy MPASI
          </span>
        </div>

        <h1 className="portfolio-display text-3xl sm:text-5xl font-bold text-[#2B1B1B] leading-[1.06]">
          From a little spoon to a{' '}
          <span className="text-[#6B1F2B] underline decoration-[#FCC4C4] decoration-4 underline-offset-4">
            bigger story.
          </span>
        </h1>

        <p className="text-sm sm:text-base text-[#2B1B1B]/80 max-w-2xl leading-relaxed">
          Portofolio Digital Terintegrasi Semester 5 (9 SKS) yang mendokumentasikan transformasi
          strategi dropship produk kering <strong>Momacy MPASI</strong> (24 SKU) menjadi ekosistem
          merek empatik <strong>SobatBunda</strong> lintas E-Commerce, Content Marketing Blog, dan
          Google Ads &amp; Analytics.
        </p>
      </div>

      {/* 3 Integrated Courses Table Strip */}
      <div className="border-t border-b border-[#6B1F2B]/15 py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        {ACADEMIC_METADATA.courses.map((course) => (
          <div key={course.name} className="space-y-0.5">
            <p className="font-bold text-[#052C65]">
              {course.name} ({course.sks} SKS)
            </p>
            <p className="text-[#2B1B1B]/75">{course.lecturer}</p>
          </div>
        ))}
      </div>

      {/* Footer / Team Placeholders + Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#2B1B1B]/70 space-y-0.5">
          <p className="font-semibold text-[#4E151E]">
            Tim Penyusun (5 Peran Agensi): [Menunggu Isian Nama &amp; NIM Mahasiswa]
          </p>
          <p>
            Jadwal Presentasi: [Tanggal Sidang / Januari 2027] ·{' '}
            <span className="italic">{ACADEMIC_METADATA.tagline}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onGoToSlide(23)}
            className="px-3.5 py-2 text-xs font-semibold text-[#6B1F2B] border border-[#6B1F2B]/25 rounded-lg hover:bg-[#FFF0F0] transition-colors cursor-pointer whitespace-nowrap"
          >
            Lembar Pengesahan
          </button>
          <button
            type="button"
            onClick={onNextSlide}
            className="px-5 py-2.5 text-xs sm:text-sm font-bold bg-[#6B1F2B] text-white rounded-xl hover:bg-[#4E151E] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Mulai Presentasi</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    {/* Right Editorial Visual Plate */}
    <div className="lg:col-span-5 relative h-full min-h-[260px] flex flex-col justify-center">
      <div className="relative bg-[#BCE4F4] rounded-[28px] p-4 sm:p-5 border border-[#052C65]/15">
        <Doodle
          name="spoon"
          size={44}
          className="hidden sm:block absolute -top-5 -left-5 -rotate-12"
        />
        <Doodle
          name="star"
          size={40}
          className="hidden sm:block absolute -bottom-4 -right-4 rotate-12"
        />
        <div className="overflow-hidden rounded-2xl border border-[#052C65]/12 bg-[#FFFDF8]">
          <img
            src={sectionImages.heroBaby}
            alt="Ibu menyuapi MPASI penuh kehangatan di meja makan"
            referrerPolicy="no-referrer"
            className="w-full aspect-[4/3] object-cover"
          />
        </div>
        <div className="mt-3.5 flex items-center justify-between text-xs text-[#052C65] font-semibold">
          <span>23-Slide Academic Keynote</span>
          <span className="portfolio-tabular">24 SKU · 22 Artikel · 3 Kanal</span>
        </div>
      </div>
    </div>
  </div>
);

const PILLARS_EXPERIENCE = [
  {
    id: 'ecom',
    icon: ShoppingBag,
    course: 'E-Commerce (3 SKS)',
    lecturer: 'Aditya Liliyan, S.M.B., M.M.',
    kpi: 'Katalog 24 SKU patuh Anti-Dumping MAP + 6 Paket Bundling AOV Booster + TikTok Live',
    status: 'Katalog & Bundling terverifikasi di /shop; ekspor Seller Center menunggu unggahan.',
  },
  {
    id: 'blog',
    icon: BookOpen,
    course: 'Content Marketing: Blog (3 SKS)',
    lecturer: 'Satria Veriansyah Wiguna, S.Sn., M.M.',
    kpi: '22+ artikel MPASI aktif, riset kata kunci intent, Schema BlogPosting & tautan internal SKU',
    status: 'Terverifikasi aktif di /artikel/* beserta arsitektur editorial otomatis Notion + Gemini.',
  },
  {
    id: 'ads',
    icon: TrendingUp,
    course: 'Google Ads & Analytics (3 SKS)',
    lecturer: 'Gilang Habib Azky Pratama H. P., S.Pd., M.M.',
    kpi: 'Event layer GA4, taksonomi UTM lintas kanal, Ad Group Search Blueprint & kalkulator ROAS',
    status: 'Kode tracking terpasang; tangkapan layar GSC, properti GA4 & spend iklan menunggu unggahan.',
  },
] as const;

export const Slide02ExecSummary: React.FC<SlideRenderProps> = () => {
  const [activePillar, setActivePillar] = useState<'ecom' | 'blog' | 'ads'>('ecom');
  const current = PILLARS_EXPERIENCE.find((p) => p.id === activePillar) || PILLARS_EXPERIENCE[0];

  return (
    <div className="flex flex-col justify-between gap-5 h-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <EvidenceStatusText tier="verified" />
          <h2 className="portfolio-display text-2xl sm:text-4xl font-bold text-[#2B1B1B] leading-tight">
            Tiga mata kuliah bekerja sebagai satu mesin pertumbuhan yang terukur.
          </h2>
          <p className="text-sm sm:text-base text-[#2B1B1B]/80 leading-relaxed">
            Alih-alih mengerjakan proyek terpisah per mata kuliah, agensi mahasiswa merancang satu
            ekosistem terpadu: artikel edukatif menarik trafik organik Bunda, analitik melacak niat
            dan sumber atribusi, lalu katalog web dan TikTok Live mengonversi kebutuhan gizi harian
            menjadi pesanan bernilai lebih tinggi melalui paket bundling.
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-2xl p-4">
          <LittleSpoonMotifSvg className="w-full h-auto" />
        </div>
      </div>

      {/* Interactive 9 SKS Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 flex flex-col gap-2">
          {PILLARS_EXPERIENCE.map((pillar) => {
            const Icon = pillar.icon;
            const selected = pillar.id === activePillar;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActivePillar(pillar.id)}
                className={`text-left p-3.5 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                  selected
                    ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                    : 'bg-[#FFF7E8] text-[#2B1B1B] border-[#6B1F2B]/15 hover:bg-[#FFF0F0]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <p className="portfolio-display text-sm sm:text-base font-bold">{pillar.course}</p>
                  <p className={`text-xs ${selected ? 'text-[#FCC4C4]' : 'text-[#2B1B1B]/65'}`}>
                    {pillar.lecturer}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-[#EAF7FC] border border-[#052C65]/15 rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#052C65]">
              Fokus Pengiriman &amp; Bukti — {current.course}
            </p>
            <h3 className="portfolio-display text-lg sm:text-xl font-bold text-[#052C65] mt-1.5">
              {current.kpi}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#052C65]/85 border-t border-[#052C65]/15 pt-3 leading-relaxed">
            <strong>Kesiapan Audit:</strong> {current.status}
          </p>
        </div>
      </div>
    </div>
  );
};

export const Slide03TeamGovernance: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col justify-between gap-4 h-full min-h-0">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#6B1F2B]/15 pb-3 shrink-0">
      <div>
        <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#2B1B1B]">
          Struktur Agensi 5 Peran &amp; Tata Kelola Mingguan
        </h2>
        <p className="text-xs sm:text-sm text-[#2B1B1B]/75 mt-0.5">
          Setiap anggota agensi memegang akuntabilitas lintas produksi konten, live selling, teknis
          SEO, analitik, hingga rekonsiliasi margin.
        </p>
      </div>
      <EvidenceStatusText tier="pending" />
    </div>

    <div className="overflow-y-auto pf-scroll-subtle bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#6B1F2B]/20 text-[11px] uppercase tracking-wider text-[#6B1F2B]">
            <th className="py-2.5 px-3 font-bold w-12">No</th>
            <th className="py-2.5 px-3 font-bold">Peran &amp; Anggota (Slot Resmi)</th>
            <th className="py-2.5 px-3 font-bold hidden md:table-cell">Cakupan Kerja Utama</th>
            <th className="py-2.5 px-3 font-bold hidden lg:table-cell">Ritme Operasional</th>
          </tr>
        </thead>
        <tbody>
          {AGENCY_ROLES.map((slot) => (
            <tr
              key={slot.no}
              className="border-b last:border-b-0 border-[#6B1F2B]/10 align-top"
            >
              <td className="py-2.5 px-3 font-bold portfolio-tabular text-[#6B1F2B]">{slot.no}</td>
              <td className="py-2.5 px-3">
                <p className="portfolio-display font-bold text-[#052C65] text-sm">{slot.role}</p>
                <p className="text-[11px] text-[#6B1F2B] font-medium mt-0.5">
                  {slot.memberNamePlaceholder} · {slot.nimPlaceholder}
                </p>
                <p className="text-[11px] text-[#2B1B1B]/65">{slot.primaryCourses}</p>
              </td>
              <td className="py-2.5 px-3 hidden md:table-cell">
                <ul className="space-y-0.5 text-xs text-[#2B1B1B]/85">
                  {slot.deliverables.map((d) => (
                    <li key={d}>• {d}</li>
                  ))}
                </ul>
              </td>
              <td className="py-2.5 px-3 hidden lg:table-cell text-xs text-[#2B1B1B]/75">
                {slot.weeklyRhythm}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const Slide04BrandAudit: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
    {/* Left: Momacy Supplier & Owner Finding */}
    <div className="lg:col-span-6 bg-[#FFF7E8] border border-[#6B1F2B]/15 rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6B1F2B]">
            Audit Mitra Produsen
          </span>
          <EvidenceStatusText tier="verified" />
        </div>
        <h2 className="portfolio-display text-2xl font-bold text-[#2B1B1B]">
          Momacy MPASI (Home Industry UMKM) &amp; Temuan Lapangan Mas Angga
        </h2>
        <p className="text-xs sm:text-sm text-[#2B1B1B]/85 leading-relaxed">
          Skema kerja sama menggunakan <strong>Dropship Direct-Fulfillment</strong> langsung dari
          dapur produsen Momacy tanpa perlu tim menimbun stok awal. Namun wawancara dengan pemilik
          merek (<strong>Mas Angga</strong>) mengungkap batasan operasional krusial pada kanal
          sosial commerce.
        </p>

        <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-xl p-3.5 space-y-2">
          <p className="text-xs font-bold text-[#6B1F2B]">
            Keputusan Strategis: Eliminasi Frozen Food → Fokus 24 SKU Kering
          </p>
          <p className="text-xs text-[#2B1B1B]/80 leading-relaxed">
            Produk MPASI beku ditolak di etalase TikTok Shop karena risiko kerusakan rantai dingin
            selama pengiriman reguler. Agensi memutuskan memfokuskan 100% katalog pada{' '}
            <strong>10 varian Kremesan (20 SKU)</strong> dan <strong>2 varian Abon (4 SKU)</strong>{' '}
            yang stabil di suhu ruang.
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[#6B1F2B]/12 text-xs text-[#2B1B1B]/75 flex items-center justify-between gap-2">
        <span>Cakupan Pengiriman Nasional (Jawa &amp; Luar Jawa)</span>
        <span className="font-bold text-[#052C65] portfolio-tabular">24 Dry SKUs Aktif</span>
      </div>
    </div>

    {/* Right: Compliance Matrix (MAP, P-IRT/Halal, PDKI) */}
    <div className="lg:col-span-6 flex flex-col justify-between gap-3">
      <div className="bg-[#EAF7FC] border border-[#052C65]/15 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <p className="portfolio-display text-base font-bold text-[#052C65]">
            1. Kepatuhan Anti-Dumping MAP Supplier
          </p>
          <EvidenceStatusText tier="verified" />
        </div>
        <p className="text-xs sm:text-sm text-[#052C65]/85 leading-relaxed">
          Harga jual eceran di website maupun TikTok Shop wajib <strong>&ge; harga resmi Momacy</strong>{' '}
          (misal Kremesan 80g minimal Rp25rb–27rb → dijual Rp37rb–43rb). Promosi hemat hanya
          diterapkan melalui paket bundling 3 varian atau voucher margin tim.
        </p>
      </div>

      <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <p className="portfolio-display text-base font-bold text-[#4E151E]">
            2. Legalitas P-IRT &amp; Sertifikasi Halal Momacy
          </p>
          <EvidenceStatusText tier="pending" />
        </div>
        <p className="text-xs sm:text-sm text-[#2B1B1B]/80 leading-relaxed">
          Brief supplier Momacy mencantumkan kepemilikan izin P-IRT dan Halal sebagai jaminan
          keamanan pangan UMKM. Untuk integritas presentasi sidang, nomor registrasi &amp; foto
          sertifikat kemasan tidak dikarang sebelum diunggah tim.
        </p>
      </div>

      <div className="bg-[#FFF0F0] border border-[#6B1F2B]/15 rounded-2xl p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <p className="portfolio-display text-base font-bold text-[#6B1F2B]">
            3. Penelusuran Merek PDKI Kelas 29/30 (SobatBunda)
          </p>
          <EvidenceStatusText tier="pending" />
        </div>
        <p className="text-xs text-[#2B1B1B]/80 leading-relaxed">
          Rebranding SobatBunda masih berada pada tahap skrining awal PDKI (Kelas 29 daging/ikan
          olahan &amp; Kelas 30 bahan taburan) dan <strong>belum berstatus terdaftar resmi</strong>.
        </p>
        <button
          type="button"
          onClick={() =>
            onOpenLightbox({
              title: 'Daftar Bukti Audit Kepatuhan yang Perlu Dilampirkan',
              subtitle: 'Checklist Kelengkapan Legalitas Sidang STIE Surakarta',
              tier: 'pending',
              bodyParagraphs: [
                '1. Tangkapan layar pencarian merek "SobatBunda" di portal resmi pdki-indonesia.dgip.go.id untuk Kelas 29 dan Kelas 30.',
                '2. Foto belakang kemasan asli Momacy yang memperlihatkan nomor izin edar P-IRT dan logo Halal.',
                '3. Surat perjanjian / tangkapan layar daftar harga resmi dari Mas Angga (Momacy) sebagai bukti batas bawah MAP.',
              ],
            })
          }
          className="self-start text-xs font-bold text-[#6B1F2B] underline underline-offset-4 cursor-pointer"
        >
          Lihat Daftar Kelengkapan Lampiran →
        </button>
      </div>
    </div>
  </div>
);

export const Slide05ProductCatalog: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="flex flex-col h-full min-h-0 gap-2.5">
    <div className="flex flex-wrap items-end justify-between gap-2 shrink-0">
      <p className="text-xs sm:text-sm text-[#052C65]/80">
        Klik produk apa pun untuk meninjau selisih harga resmi Momacy vs SobatBunda (100% patuh MAP)
        serta klaim nutrisi per 10g takaran saji.
      </p>
      <EvidenceStatusText tier="verified" />
    </div>
    <div className="flex-1 min-h-0">
      <Slide05CatalogExplorer onOpenLightbox={onOpenLightbox} />
    </div>
  </div>
);

export const Slide06AudiencePersona: React.FC<SlideRenderProps> = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
    {/* Persona 1: New Mom 6M */}
    <div className="lg:col-span-6 bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start gap-4">
        <img
          src={sectionImages.momenKecil[1]}
          alt="Ilustrasi keluarga mendampingi makan perdana 6 bulan"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-[#6B1F2B]/15"
        />
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
            Segmen Primer · Bayi 6–8 Bulan
          </span>
          <h3 className="portfolio-display text-xl font-bold text-[#2B1B1B] mt-0.5">
            Bunda Pemula (First-Time MPASI)
          </h3>
          <p className="text-xs text-[#2B1B1B]/70 mt-1">
            Fokus utama: keamanan tekstur lumat, pencegahan anemia dini &amp; bebas risiko tersedak.
          </p>
        </div>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm border-t border-[#6B1F2B]/10 pt-3">
        <div>
          <p className="font-bold text-[#052C65]">Kecemasan Utama (Pain Points):</p>
          <p className="text-[#2B1B1B]/80 mt-0.5 leading-relaxed">
            Takut salah memilih taburan yang bertekstur keras, mengandung MSG dewasa, atau kadar
            garam tinggi yang membebani ginjal bayi 6 bulan.
          </p>
        </div>
        <div>
          <p className="font-bold text-[#6B1F2B]">Solusi Produk &amp; Konten Pemikat:</p>
          <p className="text-[#2B1B1B]/80 mt-0.5 leading-relaxed">
            <strong>Abon Ayam Kampung &amp; Abon Ikan Lele (50g/100g)</strong> berserat kapas yang
            lumer terkena air liur, dipadukan artikel panduan tanda siap MPASI &amp; jadwal IDAI.
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-[#6B1F2B]/10 flex items-center justify-between text-xs font-semibold text-[#6B1F2B]">
        <span>Pintu Masuk Produk: Abon 6M+</span>
        <span>Anggaran Awal: Rp38.000 – Rp68.000</span>
      </div>
    </div>

    {/* Persona 2: Working Mom / Pejuang GTM */}
    <div className="lg:col-span-6 bg-[#EAF7FC] border border-[#052C65]/15 rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start gap-4">
        <img
          src={sectionImages.bikinWaktuMakanSeru}
          alt="Ilustrasi anak lahap menikmati taburan MPASI"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-[#052C65]/15"
        />
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
            Segmen Inti · Bayi 8–24 Bulan+
          </span>
          <h3 className="portfolio-display text-xl font-bold text-[#052C65] mt-0.5">
            Working Mom &amp; Pejuang GTM / Kejar BB
          </h3>
          <p className="text-xs text-[#052C65]/75 mt-1">
            Fokus utama: mengatasi gerakan tutup mulut (GTM), variasi cepat, dan booster berat badan.
          </p>
        </div>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm border-t border-[#052C65]/12 pt-3">
        <div>
          <p className="font-bold text-[#052C65]">Kecemasan Utama (Pain Points):</p>
          <p className="text-[#052C65]/85 mt-0.5 leading-relaxed">
            Anak bosan menu yang sama setiap hari, grafik KMS mendatar, sementara ibu bekerja tidak
            punya waktu memasak kaldu atau hati ayam setiap pagi.
          </p>
        </div>
        <div>
          <p className="font-bold text-[#6B1F2B]">Solusi Produk &amp; Konten Pemikat:</p>
          <p className="text-[#052C65]/85 mt-0.5 leading-relaxed">
            <strong>Kremesan Otak Sapi, Daging Sapi, Hati Ayam &amp; Ikan Kembung (80g/125g)</strong>{' '}
            dalam Paket Bundling 3 Varian (hemat 15%, kejar gratis ongkir Rp120rb).
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-[#052C65]/12 flex items-center justify-between text-xs font-semibold text-[#052C65]">
        <span>Pintu Masuk Produk: Paket Bundling 8M+</span>
        <span>Target AOV: Rp99.000 – Rp162.000</span>
      </div>
    </div>
  </div>
);

export const Slide07OmnichannelFunnel: React.FC<SlideRenderProps> = () => (
  <div className="flex flex-col h-full min-h-0 gap-3">
    <p className="text-xs sm:text-sm text-[#2B1B1B]/80 shrink-0">
      Pilih tiap tahapan corong pemasaran (Funnel) untuk melihat bagaimana trafik blog &amp; media
      sosial dialirkan ke alat bantu interaktif hingga checkout bernilai tinggi.
    </p>
    <div className="flex-1 min-h-0">
      <Slide07FunnelInteractive />
    </div>
  </div>
);

export const Slide08VisualConcept: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
    <div className="lg:col-span-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <EvidenceStatusText tier="verified" />
        <blockquote className="portfolio-display text-2xl sm:text-3xl font-bold text-[#6B1F2B] leading-snug">
          &ldquo;Meja makan yang hangat lebih berharga daripada piring kosong yang didapat lewat
          paksaan.&rdquo;
        </blockquote>
        <p className="text-xs sm:text-sm text-[#2B1B1B]/80 leading-relaxed">
          Prinsip komunikasi SobatBunda menolak pola promosi menakut-nakuti orang tua. Setiap pesan
          disampaikan dengan panggilan konsisten <strong>&ldquo;Bunda&rdquo;</strong>, berlandaskan
          pedoman IDAI/WHO, tanpa menghakimi ibu bekerja maupun ibu rumah tangga.
        </p>
      </div>

      {/* Tone Comparison Table */}
      <div className="bg-[#FFFDF8] border border-[#6B1F2B]/15 rounded-xl p-3.5 text-xs space-y-2">
        <p className="font-bold text-[#052C65] uppercase tracking-wider text-[11px]">
          Transformasi Suara Merek (Copywriting)
        </p>
        <div className="grid grid-cols-2 gap-2 border-t border-[#6B1F2B]/10 pt-2">
          <div>
            <p className="font-semibold text-[#6B1F2B]/70">Pola Pasar Konvensional</p>
            <p className="text-[#2B1B1B]/70 mt-0.5 italic">
              &ldquo;Anak kurus? Wajib beli promo serbu sekarang sebelum kehabisan!!&rdquo;
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#2D6E26]">Suara SobatBunda</p>
            <p className="text-[#2B1B1B] mt-0.5">
              &ldquo;Bantu jaga asupan protein harian si kecil secara lembut tanpa drama GTM.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>

    {/* Editorial Photo Grid */}
    <div className="lg:col-span-7 grid grid-cols-2 gap-3 h-full">
      {[
        { src: sectionImages.momenKecil[0], cap: 'Momen sarapan hangat keluarga' },
        { src: sectionImages.editorialKitchen, cap: 'Standar dapur & bahan alami' },
        { src: sectionImages.momenKecil[2], cap: 'Eksplorasi tekstur lembut 8M+' },
        { src: sectionImages.paketBundlingShowcase, cap: 'Kurasi paket rotasi protein' },
      ].map((photo) => (
        <button
          key={photo.cap}
          type="button"
          onClick={() =>
            onOpenLightbox({
              title: photo.cap,
              subtitle: 'Aset Fotografi Editorial Terverifikasi — SobatBunda',
              tier: 'verified',
              image: photo.src,
              bodyParagraphs: [
                'Aset visual ini digunakan langsung pada halaman utama dan halaman filosofi SobatBunda untuk membangun kedekatan emosional sebelum Bunda melihat harga.',
              ],
            })
          }
          className="relative group overflow-hidden rounded-2xl border border-[#6B1F2B]/15 bg-[#FFFDF8] text-left cursor-pointer"
        >
          <img
            src={photo.src}
            alt={photo.cap}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover min-h-[120px] transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-3">
            <p className="text-xs font-semibold text-white">{photo.cap}</p>
          </div>
        </button>
      ))}
    </div>
  </div>
);
