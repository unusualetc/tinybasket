import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, ShoppingBag, TrendingUp } from 'lucide-react';
import { ACADEMIC_METADATA, AGENCY_ROLES, getVerifiedArticlePortfolio } from '../portfolioData';
import { sectionImages } from '../../data/sectionImages';
import { Doodle } from '../../components/ui/Doodle';
import {
  AnimatedCounter,
  AnimatedSvgPath,
  ClipImageReveal,
  MaskedHeadline,
  NarrativeStage,
} from '../motion/MotionPrimitives';
import { EvidenceStatusText, LittleSpoonMotifSvg, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 01 — Cinematic Magazine Cover
 * Asymmetric editorial composition, layered photography, SobatBunda branding & doodles,
 * sequential reveal across headline, photography, and 9 SKS course identity.
 */
export const Slide01Cover: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onNextSlide,
  onGoToSlide,
  liveArticles,
}) => {
  const showVisualLayer = revealAll || narrativeStep >= 1;
  const showAcademicStrip = revealAll || narrativeStep >= 2;
  const articleCount = getVerifiedArticlePortfolio(liveArticles).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 h-full items-center">
      {/* Left Editorial Typography & 9 SKS Identity */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-5 min-w-0">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#6B1F2B]">
            <span>{ACADEMIC_METADATA.institution}</span>
            <span aria-hidden="true">·</span>
            <span>{ACADEMIC_METADATA.academicYear}</span>
            <span aria-hidden="true">·</span>
            <span>{ACADEMIC_METADATA.program}</span>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <img
              src="/images/brand/logo.svg"
              alt="Logo SobatBunda"
              className="h-9 sm:h-11 w-auto"
              referrerPolicy="no-referrer"
            />
            <span className="h-5 w-px bg-[#6B1F2B]/25" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wide text-[#052C65]">
              Studi Kasus: Momacy MPASI → SobatBunda
            </span>
          </div>

          <MaskedHeadline
            as="h1"
            className="portfolio-display text-4xl sm:text-5xl xl:text-[56px] font-bold text-[#2B1B1B] leading-[1.03]"
          >
            From a little spoon to a{' '}
            <span className="text-[#6B1F2B] underline decoration-[#FCC4C4] decoration-4 underline-offset-8">
              bigger story.
            </span>
          </MaskedHeadline>

          <p className="text-sm sm:text-base text-[#2B1B1B]/80 max-w-2xl leading-relaxed">
            Portofolio Digital Terintegrasi Semester 5 (9 SKS) yang mendokumentasikan transformasi
            dropship produk kering <strong>Momacy MPASI</strong> (24 SKU) menjadi ekosistem merek
            empatik <strong>SobatBunda</strong> lintas E-Commerce, Content Marketing Blog, dan
            Google Ads &amp; Analytics.
          </p>
        </div>

        {/* Hairline 3-Course Ledger (Stage 2) */}
        <NarrativeStage visible={showAcademicStrip} className="space-y-4">
          <div className="border-t border-b border-[#6B1F2B]/20 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            {ACADEMIC_METADATA.courses.map((course) => (
              <div key={course.name} className="space-y-0.5">
                <p className="font-bold text-[#052C65]">
                  {course.name} ({course.sks} SKS)
                </p>
                <p className="text-[#2B1B1B]/75">{course.lecturer}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#2B1B1B]/72 space-y-0.5">
              <p className="font-semibold text-[#4E151E]">
                Tim Penyusun (5 Peran Agensi): [Menunggu Isian Nama &amp; NIM Mahasiswa]
              </p>
              <p>
                Jadwal Sidang: [Tanggal Sidang / Januari 2027] ·{' '}
                <span className="italic">{ACADEMIC_METADATA.tagline}</span>
              </p>
            </div>

            <div className="flex items-center gap-2.5" data-interactive="true">
              <button
                type="button"
                onClick={() => onGoToSlide(23)}
                className="px-4 py-2.5 text-xs font-semibold text-[#6B1F2B] border border-[#6B1F2B]/30 hover:bg-[#FFF0F0] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                Lembar Pengesahan
              </button>
              <button
                type="button"
                onClick={onNextSlide}
                className="px-5 py-2.5 text-xs sm:text-sm font-bold bg-[#6B1F2B] text-white hover:bg-[#4E151E] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <span>Mulai Presentasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </NarrativeStage>
      </div>

      {/* Right Layered Editorial Photography Stage (Stage 1) */}
      <NarrativeStage
        visible={showVisualLayer}
        direction="left"
        className="lg:col-span-5 relative flex flex-col justify-center min-h-[260px]"
      >
        <div className="relative pr-3 pb-6 sm:pr-6 sm:pb-8">
          <Doodle
            name="spoon"
            size={46}
            className="hidden sm:block absolute -top-5 -left-5 z-20 -rotate-12"
          />
          <Doodle
            name="star"
            size={38}
            className="hidden sm:block absolute top-3 -right-2 z-20 rotate-12"
          />

          {/* Dominant Foreground Image */}
          <ClipImageReveal
            src={sectionImages.heroBaby}
            alt="Ibu menyuapi MPASI penuh kehangatan di meja makan"
            className="w-full aspect-[4/3] bg-[#BCE4F4]"
            delay={0.08}
          />

          {/* Layered Secondary Dining Inset */}
          <div className="hidden sm:block absolute -bottom-2 right-0 w-44 md:w-48 bg-[#FFFDF8] p-1.5 border border-[#6B1F2B]/20 z-10">
            <img
              src={sectionImages.momenKecil[0]}
              alt="Suasana makan bayi ceria"
              referrerPolicy="no-referrer"
              className="w-full aspect-[16/10] object-cover"
            />
            <p className="text-[10px] font-semibold text-[#6B1F2B] pt-1 px-1 flex justify-between portfolio-tabular">
              <span>24 SKU Kering</span>
              <span>{articleCount} Artikel</span>
            </p>
          </div>
        </div>
      </NarrativeStage>
    </div>
  );
};

/**
 * SLIDE 02 — Executive Summary & 9 SKS Interlocking Nexus
 * Custom animated triangle connection SVG uniting all 3 academic courses.
 */
export const Slide02ExecSummary: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  liveArticles,
}) => {
  const articleCount = getVerifiedArticlePortfolio(liveArticles).length;
  const pillars = [
    {
      id: 'ecom' as const,
      icon: ShoppingBag,
      course: 'E-Commerce (3 SKS)',
      lecturer: 'Aditya Liliyan, S.M.B., M.M.',
      kpi: 'Katalog 24 SKU patuh Anti-Dumping MAP + 6 Paket Bundling AOV Booster + TikTok Live',
      status: 'Katalog & Bundling terverifikasi di /shop; ekspor Seller Center menunggu unggahan.',
    },
    {
      id: 'blog' as const,
      icon: BookOpen,
      course: 'Content Marketing: Blog (3 SKS)',
      lecturer: 'Satria Veriansyah Wiguna, S.Sn., M.M.',
      kpi: `${articleCount} artikel MPASI aktif, riset kata kunci intent, Schema BlogPosting & tautan internal SKU`,
      status: 'Terverifikasi aktif di /artikel/* beserta arsitektur editorial otomatis Notion + Gemini.',
    },
    {
      id: 'ads' as const,
      icon: TrendingUp,
      course: 'Google Ads & Analytics (3 SKS)',
      lecturer: 'Gilang Habib Azky Pratama H. P., S.Pd., M.M.',
      kpi: 'Event layer GA4, taksonomi UTM lintas kanal, Ad Group Search Blueprint & kalkulator ROAS',
      status: 'Kode tracking terpasang; tangkapan layar GSC, properti GA4 & spend iklan menunggu unggahan.',
    },
  ];

  const [activePillar, setActivePillar] = useState<'ecom' | 'blog' | 'ads'>('ecom');
  const current = pillars.find((p) => p.id === activePillar) || pillars[0];
  const showDetail = revealAll || narrativeStep >= 1;

  return (
    <div className="flex flex-col justify-between gap-6 h-full min-h-0">
      {/* Top Thesis + Animated Spoon-to-Story Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-[#6B1F2B]/14 pb-5">
        <div className="lg:col-span-7 space-y-2.5">
          <EvidenceStatusText tier="verified" />
          <MaskedHeadline className="portfolio-display text-2xl sm:text-4xl font-bold text-[#2B1B1B] leading-[1.1]">
            Tiga mata kuliah bekerja sebagai satu mesin pertumbuhan yang terukur.
          </MaskedHeadline>
          <p className="text-sm text-[#2B1B1B]/80 leading-relaxed max-w-2xl">
            Agensi mahasiswa menolak pengerjaan tugas yang terpisah-pisah: konten blog edukatif
            mengundang pencarian Bunda, analitik mengikat atribusi UTM &amp; event, lalu etalase web
            serta TikTok Live mengonversi kebutuhan gizi harian menjadi paket bundling tinggi AOV.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col items-end gap-2">
          <LittleSpoonMotifSvg className="w-full max-w-md h-auto" articleCount={articleCount} />
          <div className="flex items-center gap-6 text-xs portfolio-tabular text-[#052C65] font-semibold">
            <span>
              <AnimatedCounter value={24} /> SKU Kering
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <AnimatedCounter value={articleCount} /> Artikel Terbit
            </span>
            <span aria-hidden="true">·</span>
            <span>6 Paket Hemat 15%</span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive 3-Pillar Open Spread (Stage 1) */}
      <NarrativeStage
        visible={showDetail}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1 min-h-0"
      >
        <div className="lg:col-span-5 divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/15">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            const selected = pillar.id === activePillar;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActivePillar(pillar.id)}
                className={`w-full text-left py-3.5 px-3 transition-colors flex items-center gap-3.5 cursor-pointer ${
                  selected ? 'bg-[#6B1F2B] text-white' : 'hover:bg-[#FFF7E8] text-[#2B1B1B]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="portfolio-display text-base font-bold">{pillar.course}</p>
                  <p className={`text-xs ${selected ? 'text-[#FCC4C4]' : 'text-[#2B1B1B]/65'}`}>
                    {pillar.lecturer}
                  </p>
                </div>
                <ArrowRight
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    selected ? 'translate-x-0.5 text-[#FCC4C4]' : 'opacity-30'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-4 bg-[#EAF7FC]/65 p-5 sm:p-6 border-t-2 border-[#052C65]">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-[#052C65]">
              Fokus Integrasi — {current.course}
            </p>
            <h3 className="portfolio-display text-xl sm:text-2xl font-bold text-[#052C65] leading-snug">
              {current.kpi}
            </h3>
          </div>
          <div className="pt-3 border-t border-[#052C65]/15 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#052C65]/85">
            <p>
              <strong>Kesiapan Audit:</strong> {current.status}
            </p>
          </div>
        </div>
      </NarrativeStage>
    </div>
  );
};

/**
 * SLIDE 03 — Creative Agency Team Structure
 * Editorial interactive roster bands with full 5-role academic matrix toggle
 * (zero invented names/NIMs).
 */
export const Slide03TeamGovernance: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [showFullMatrix, setShowFullMatrix] = useState<boolean>(false);
  const activeRole = AGENCY_ROLES[selectedIdx] || AGENCY_ROLES[0];

  const isRoleVisible = (idx: number) => {
    if (revealAll) return true;
    if (idx <= 1) return true;
    if (idx <= 3) return narrativeStep >= 1;
    return narrativeStep >= 2;
  };

  return (
    <div className="flex flex-col justify-between gap-4 h-full min-h-0">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#6B1F2B]/15 pb-3 shrink-0">
        <div>
          <MaskedHeadline className="portfolio-display text-2xl sm:text-3xl font-bold text-[#2B1B1B]">
            Lima Peran Inti Agensi &amp; Tata Kelola Operasional
          </MaskedHeadline>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/72 mt-0.5">
            Pilih tiap peran untuk melihat akuntabilitas lintas mata kuliah atau buka matriks ringkas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <EvidenceStatusText tier="pending" />
          <button
            type="button"
            onClick={() => setShowFullMatrix((prev) => !prev)}
            className="px-3 py-1.5 text-xs font-semibold border border-[#6B1F2B]/25 text-[#6B1F2B] hover:bg-[#FFFDF8] transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
          >
            {showFullMatrix ? 'Tampilan Spotlight Agensi' : 'Lihat Matriks Lengkap (5 Peran)'}
          </button>
        </div>
      </div>

      {showFullMatrix ? (
        <div className="overflow-y-auto pf-scroll-subtle border-t border-b border-[#6B1F2B]/20 flex-1 min-h-0">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#6B1F2B]/20 text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
                <th className="py-2.5 px-3 w-12">No</th>
                <th className="py-2.5 px-3">Peran &amp; Slot Resmi Mahasiswa</th>
                <th className="py-2.5 px-3 hidden md:table-cell">Cakupan Tanggung Jawab</th>
                <th className="py-2.5 px-3 hidden lg:table-cell">Ritme Mingguan</th>
              </tr>
            </thead>
            <tbody>
              {AGENCY_ROLES.map((slot) => (
                <tr key={slot.no} className="border-b last:border-b-0 border-[#6B1F2B]/12 align-top">
                  <td className="py-3 px-3 font-bold portfolio-tabular text-[#6B1F2B]">{slot.no}</td>
                  <td className="py-3 px-3">
                    <p className="portfolio-display font-bold text-[#052C65] text-sm">{slot.role}</p>
                    <p className="text-[11px] text-[#6B1F2B] font-medium mt-0.5">
                      {slot.memberNamePlaceholder} · {slot.nimPlaceholder}
                    </p>
                    <p className="text-[11px] text-[#2B1B1B]/65">{slot.primaryCourses}</p>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell">
                    <ul className="space-y-0.5 text-xs text-[#2B1B1B]/85">
                      {slot.deliverables.map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-3 px-3 hidden lg:table-cell text-xs text-[#2B1B1B]/75">
                    {slot.weeklyRhythm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
          {/* Interactive Agency Roster Strip */}
          <div className="lg:col-span-6 divide-y divide-[#6B1F2B]/15 border-t border-b border-[#6B1F2B]/15 overflow-y-auto pf-scroll-subtle">
            {AGENCY_ROLES.map((slot, idx) => {
              const selected = idx === selectedIdx;
              const unlocked = isRoleVisible(idx);
              return (
                <button
                  key={slot.no}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full text-left py-3 px-3.5 transition-all flex items-baseline gap-4 cursor-pointer ${
                    !unlocked ? 'opacity-30' : 'opacity-100'
                  } ${
                    selected
                      ? 'bg-[#6B1F2B] text-white'
                      : 'hover:bg-[#FFFDF8] text-[#2B1B1B]'
                  }`}
                >
                  <span
                    className={`portfolio-display text-2xl font-bold portfolio-tabular shrink-0 ${
                      selected ? 'text-[#FCC4C4]' : 'text-[#6B1F2B]/70'
                    }`}
                  >
                    {slot.no}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="portfolio-display text-base sm:text-lg font-bold truncate">
                      {slot.role}
                    </p>
                    <p
                      className={`text-xs truncate ${
                        selected ? 'text-[#FFFDF8]/80' : 'text-[#2B1B1B]/65'
                      }`}
                    >
                      {slot.primaryCourses} · {slot.memberNamePlaceholder}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Open Editorial Spotlight for Selected Role */}
          <div className="lg:col-span-6 bg-[#FFFDF8] p-5 sm:p-6 border-t-2 border-[#052C65] flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="portfolio-display text-4xl font-bold text-[#6B1F2B] portfolio-tabular">
                  {activeRole.no}
                </span>
                <span className="text-xs font-semibold text-[#052C65]">
                  {activeRole.primaryCourses}
                </span>
              </div>

              <div>
                <h3 className="portfolio-display text-2xl font-bold text-[#052C65]">
                  {activeRole.role}
                </h3>
                <p className="text-xs font-medium text-[#6B1F2B] mt-0.5">
                  {activeRole.memberNamePlaceholder} · {activeRole.nimPlaceholder}
                </p>
              </div>

              <div className="pt-3 border-t border-[#6B1F2B]/14 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B1F2B]">
                  Keluaran Utama Peran
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-[#2B1B1B]/85 leading-relaxed">
                  {activeRole.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-[#6B1F2B] mt-1 shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-[#052C65]/15 text-xs text-[#052C65]">
              <strong>Ritme Operasional:</strong> {activeRole.weeklyRhythm}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * SLIDE 04 — Brand Audit & Legal Compliance
 * Broadsheet editorial split contrasting Mas Angga's field audit pivot against ruled compliance ledger.
 */
export const Slide04BrandAudit: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onOpenLightbox,
}) => {
  const showCompliance = revealAll || narrativeStep >= 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 h-full items-stretch">
      {/* Left: Strategic Operational Decision */}
      <div className="lg:col-span-6 flex flex-col justify-between gap-4 border-t-2 border-[#6B1F2B] pt-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B1F2B]">
              Audit Mitra Produsen · Momacy MPASI (UMKM)
            </span>
            <EvidenceStatusText tier="verified" />
          </div>

          <MaskedHeadline className="portfolio-display text-2xl sm:text-3xl font-bold text-[#2B1B1B] leading-tight">
            Wawancara Mas Angga mengubah arah katalog dari frozen ke 24 SKU kering.
          </MaskedHeadline>

          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Kerja sama memakai model <strong>Dropship Direct-Fulfillment</strong> langsung dari dapur
            produsen Momacy. Namun temuan lapangan membuktikan produk MPASI beku ditolak sistem
            etalase TikTok Shop karena risiko kerusakan rantai dingin selama ekspedisi reguler.
          </p>
        </div>

        {/* Contrast Visual Split Strip */}
        <div className="grid grid-cols-2 border-t border-b border-[#6B1F2B]/18 divide-x divide-[#6B1F2B]/18">
          <div className="py-3.5 pr-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C22B2B]">
              Dieliminasi
            </p>
            <p className="portfolio-display text-lg font-bold text-[#2B1B1B] mt-0.5">
              Kategori Frozen
            </p>
            <p className="text-xs text-[#2B1B1B]/72 mt-1">
              Terbentur aturan TikTok Shop &amp; risiko pembusukan pengiriman luar kota.
            </p>
          </div>
          <div className="py-3.5 pl-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D6E26]">
              Fokus Ekosistem
            </p>
            <p className="portfolio-display text-lg font-bold text-[#052C65] mt-0.5">
              24 SKU Kering
            </p>
            <p className="text-xs text-[#2B1B1B]/72 mt-1">
              10 Kremesan (20 SKU) + 2 Abon (4 SKU) stabil suhu ruang ke seluruh Indonesia.
            </p>
          </div>
        </div>
      </div>

      {/* Right: Ruled Compliance Ledger (Stage 1) */}
      <NarrativeStage
        visible={showCompliance}
        direction="left"
        className="lg:col-span-6 divide-y divide-[#6B1F2B]/16 border-t-2 border-[#052C65] flex flex-col justify-between"
      >
        <div className="py-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="portfolio-display text-lg font-bold text-[#052C65]">
              01. Kepatuhan Anti-Dumping MAP Supplier
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6E26]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Harga eceran website &amp; TikTok Shop wajib <strong>&ge; harga resmi Momacy</strong>{' '}
            (contoh Kremesan 80g Rp25rb–27rb dijual Rp37rb–43rb). Insentif hemat hanya diberikan via
            bundling 3 varian agar tidak membunuh harga produsen.
          </p>
        </div>

        <div className="py-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="portfolio-display text-lg font-bold text-[#4E151E]">
              02. Legalitas P-IRT &amp; Halal Momacy
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1F2B]">
              <Clock className="w-3.5 h-3.5" /> Menunggu Lampiran
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Brief mitra mencatat kepemilikan izin P-IRT &amp; Halal UMKM. Nomor registrasi dan foto
            sertifikat kemasan tidak dicantumkan sebelum bukti visual asli diunggah tim.
          </p>
        </div>

        <div className="py-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="portfolio-display text-lg font-bold text-[#6B1F2B]">
              03. Skrining Merek PDKI Kelas 29 &amp; 30
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1F2B]">
              <Clock className="w-3.5 h-3.5" /> Belum Terdaftar
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Identitas SobatBunda masih berada pada tahap penelusuran awal PDKI dan{' '}
            <strong>belum berstatus merek terdaftar resmi</strong>.
          </p>
          <button
            type="button"
            onClick={() =>
              onOpenLightbox({
                title: 'Checklist Kelengkapan Bukti Kepatuhan Sidang',
                subtitle: 'Dokumen yang Wajib Dilampirkan Sebelum Uji Publik',
                tier: 'pending',
                bodyParagraphs: [
                  '1. Tangkapan layar pencarian "SobatBunda" di portal resmi pdki-indonesia.dgip.go.id untuk Kelas 29 dan Kelas 30.',
                  '2. Foto belakang kemasan asli Momacy yang memperlihatkan nomor izin edar P-IRT dan logo Halal.',
                  '3. Daftar harga resmi dari Mas Angga (Momacy) sebagai acuan batas bawah Anti-Dumping MAP.',
                ],
              })
            }
            className="text-xs font-bold text-[#6B1F2B] underline underline-offset-4 hover:text-[#052C65] cursor-pointer"
          >
            Buka Daftar Kelengkapan Lampiran →
          </button>
        </div>
      </NarrativeStage>
    </div>
  );
};
