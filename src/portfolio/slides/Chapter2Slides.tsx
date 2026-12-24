import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { KEYNOTE_ASSETS } from '../portfolioData';
import { EvidenceStatusText, type SlideRenderProps } from './EditorialShared';
export { Slide08FloatingShelf as Slide05ProductCatalog } from './Slide08FloatingShelf';
export { Slide09BuyerPersona as Slide06AudiencePersona } from './Slide09BuyerPersona';

const JOURNEY_STAGES = [
  {
    code: '01 · TOFU',
    title: 'Discovery',
    short: 'Google & TikTok',
    question: '“Bayiku GTM dan berat badan seret, harus mulai dari menu apa?”',
    mechanism: 'Artikel blog berbasis IDAI/WHO + video pendek suasana meja makan yang tenang.',
    channels: ['Google Organic Search', 'TikTok Short Video (@sobatbunda.ofc)', 'TikTok Ads (Rencana)'],
    metric: 'Organic Clicks, Hook Retention, UTM Source',
  },
  {
    code: '02 · MOFU',
    title: 'Trust & Proof',
    short: 'Interactive Hub',
    question: '“Apakah produk ini 0% MSG, aman natriumnya, dan cocok untuk usia bayiku?”',
    mechanism: 'Bandingkan Nutrisi 10g (/bandingkan), Kuis MPASI, Kalkulator Gizi, & SKU link.',
    channels: ['Internal Link Blog ke SKU', 'Kalkulator Gizi Web', 'Kuis Pencocokkan'],
    metric: 'select_item, matchmaker_click, nutrition_calculator_click',
  },
  {
    code: '03 · BOFU',
    title: 'Bundle Conversion',
    short: 'Web / Live / WA',
    question: '“Bagaimana cara stok 3 rasa sekalian agar hemat tanpa melanggar MAP?”',
    mechanism: '6 Paket Bundling Hemat 14–15% (Rp99rb–Rp162rb) menuju gratis ongkir ≥ Rp120.000.',
    channels: ['TikTok Live Keranjang Kuning', 'SobatBunda Web Shop', 'Dual Checkout WhatsApp'],
    metric: 'Checkout Intent CTA, Live CVR, Target AOV ≥ Rp100k',
  },
  {
    code: '04 · Retention',
    title: '30-Day Loop',
    short: 'WhatsApp Care',
    question: '“Supaya si kecil tidak cepat bosan minggu depan, varian apa selanjutnya?”',
    mechanism: 'Rotasi lintas 10 rasa Kremesan & 2 Abon + pengingat resep melalui WhatsApp Care.',
    channels: ['WhatsApp Bunda Care', 'Panduan Simpan Ziplock', 'Rotasi Protein Mingguan'],
    metric: 'Repeat Order 30 Hari & Referral Ibu Muda',
  },
] as const;

/**
 * SLIDE 07 — Omnichannel Funnel (Curved Path Trace Interactive Composition on Pink)
 */
export const Slide07OmnichannelFunnel: React.FC<SlideRenderProps> = () => {
  const [idx, setIdx] = useState(0);
  const current = JOURNEY_STAGES[idx] || JOURNEY_STAGES[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">02C / Omnichannel architecture</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">How Parents Discover SobatBunda</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Klik setiap fase perjalanan Bunda dari pencarian pertama hingga rotasi protein berulang.
          </p>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-6">
        {/* Interactive Stage Track */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          {JOURNEY_STAGES.map((st, i) => {
            const active = i === idx;
            return (
              <button
                key={st.code}
                type="button"
                onClick={() => setIdx(i)}
                className={`text-left border-t-2 pt-3 pb-2 px-3 transition-all ${
                  active
                    ? 'bg-[#052C65] text-[#FFF7E8] border-[#052C65]'
                    : 'bg-[#FFF7E8]/70 text-[#6B1F2B] border-[#6B1F2B]/35 hover:bg-[#FFF7E8]'
                }`}
              >
                <span className={`kicker ${active ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'}`}>
                  {st.code}
                </span>
                <p className="portfolio-display text-lg sm:text-xl font-bold mt-1">{st.title}</p>
                <p className={`text-[11px] font-semibold mt-0.5 ${active ? 'text-white/75' : 'text-[#2B1B1B]/65'}`}>
                  {st.short}
                </p>
              </button>
            );
          })}
        </div>

        {/* Open Two-Column Narrative */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-t border-[#6B1F2B]/20 pt-5">
          <div className="lg:col-span-7 space-y-3">
            <span className="kicker text-[#052C65]">Pertanyaan Inti Orang Tua</span>
            <h3 className="portfolio-display text-2xl sm:text-4xl font-bold text-[#052C65] leading-[1.08]">
              {current.question}
            </h3>
            <p className="text-sm sm:text-base text-[#2B1B1B]/88 leading-relaxed">
              <strong>Jawaban Ekosistem:</strong> {current.mechanism}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-4 border-l-0 lg:border-l lg:border-[#6B1F2B]/20 lg:pl-6">
            <div>
              <p className="kicker text-[#6B1F2B]">Titik Sentuh Kanal</p>
              <ul className="mt-2 space-y-1.5 text-xs sm:text-sm font-semibold text-[#2B1B1B]">
                {current.channels.map((ch) => (
                  <li key={ch} className="flex items-center gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-[#052C65] shrink-0" />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-[#6B1F2B]/15 pt-2.5 text-xs text-[#052C65] font-bold">
              Metrik GA4 / KPI: <span className="text-[#2B1B1B] font-semibold">{current.metric}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 08 — Brand Voice & Storytelling (Full-bleed Burgundy Atmospheric Mask)
 */
export const Slide08VisualConcept: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const [toneMode, setToneMode] = useState<'sobat' | 'market'>('sobat');

  return (
    <div className="sb-s08 w-full h-full">
      <div className="sb-s08-bg">
        <img
          src={KEYNOTE_ASSETS.momenKecil[0]}
          alt="Momen sarapan hangat keluarga SobatBunda"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="sb-stage" data-interactive="true">
        <div className="sb-stage-head border-b border-[#FCC4C4]/25 pb-4">
          <div>
            <div className="kicker text-[#FCC4C4]">02D / Brand voice &amp; storytelling</div>
            <h2 className="sb-stage-title text-[#FFF7E8]">Warmth over pressure.</h2>
          </div>
          <EvidenceStatusText tier="verified" dark />
        </div>

        <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1 min-h-0">
          <div className="lg:col-span-7 space-y-5">
            <blockquote className="portfolio-display text-2xl sm:text-4xl lg:text-5xl font-bold text-[#FFF7E8] leading-[1.08]">
              &ldquo;Meja makan yang hangat lebih berharga daripada piring kosong yang didapat lewat paksaan.&rdquo;
            </blockquote>
            <p className="text-sm sm:text-base text-[#BCE4F4] max-w-2xl leading-relaxed">
              Seluruh komunikasi SobatBunda menggunakan sapaan empatik <strong>&ldquo;Bunda&rdquo;</strong> berbasis rujukan IDAI/WHO tanpa bahasa menakut-nakuti maupun membandingkan tumbuh kembang anak.
            </p>
          </div>

          <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-[#FCC4C4]/30 pt-4 lg:pt-0 lg:pl-7">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setToneMode('sobat')}
                className={`sb-quiet-action ${toneMode === 'sobat' ? 'filled-pink' : 'text-[#FFF7E8]'}`}
              >
                Suara SobatBunda
              </button>
              <button
                type="button"
                onClick={() => setToneMode('market')}
                className={`sb-quiet-action ${toneMode === 'market' ? 'filled-pink' : 'text-[#FFF7E8]'}`}
              >
                Pola Pasar Konvensional
              </button>
            </div>

            <div className="py-3 border-b border-[#FCC4C4]/25">
              {toneMode === 'sobat' ? (
                <>
                  <p className="kicker text-[#BCE4F4]">Empatik &amp; Edukatif</p>
                  <p className="portfolio-display text-xl sm:text-2xl text-[#FFF7E8] mt-2 leading-snug">
                    &ldquo;Bantu jaga asupan protein harian si kecil secara lembut tanpa drama GTM.&rdquo;
                  </p>
                </>
              ) : (
                <>
                  <p className="kicker text-[#FCC4C4]">Fear-Marketing (Ditolak)</p>
                  <p className="portfolio-display text-xl sm:text-2xl text-[#FFF7E8]/75 italic mt-2 leading-snug">
                    &ldquo;Anak kurus? Wajib beli promo serbu sekarang sebelum kehabisan!!&rdquo;
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              {[
                { src: KEYNOTE_ASSETS.editorialKitchen, title: 'Standar Dapur 0% MSG' },
                { src: KEYNOTE_ASSETS.momenKecil[2], title: 'Eksplorasi Tekstur 8M+' },
                { src: KEYNOTE_ASSETS.paketBundlingShowcase, title: 'Kurasi Bundling Protein' },
              ].map((img) => (
                <button
                  key={img.title}
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      title: img.title,
                      subtitle: 'Fotografi Editorial Terverifikasi — SobatBunda',
                      tier: 'verified',
                      image: img.src,
                      bodyParagraphs: [
                        'Digunakan pada storefront dan halaman filosofi SobatBunda untuk membangun kepercayaan orang tua.',
                      ],
                    })
                  }
                  className="relative w-20 h-14 overflow-hidden border border-[#FFF7E8]/40 hover:scale-105 transition-transform"
                  aria-label={`Perbesar foto ${img.title}`}
                >
                  <img src={img.src} alt={img.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
              <span className="text-[11px] font-bold text-[#FCC4C4]">Klik foto ↗</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
