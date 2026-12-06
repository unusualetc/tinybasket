import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Sparkles, MessageCircle, ArrowRight, User, Loader2 } from 'lucide-react';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';
import { WhatsAppIcon } from './Icons';
import { Doodle } from './Doodle';

interface AiConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'bunda' | 'mama' | 'konselor';
  text: string;
  time: string;
}

const QUICK_PROMPTS = [
  'Varian apa yang paling bagus buat booster BB?',
  'Anak 8 bulan lagi GTM parah & melepeh, solusinya apa?',
  'Mulai MPASI 6 bulan pertama kali pilih varian apa?',
  'Kremesan apa yang paling tinggi zat besi & DHA otak?',
  'Bagaimana takaran saji & cara simpan kremesan?',
  'Apa bedanya Kremesan Bayi dan Abon Bayi SobatBunda?',
];

const getOfflineCounselorResponse = (query: string): string => {
  const lower = query.toLowerCase();

  const isAngryOrSwear =
    lower.includes('kontol') ||
    lower.includes('anjing') ||
    lower.includes('bangsat') ||
    lower.includes('bego') ||
    lower.includes('goblok') ||
    lower.includes('tai') ||
    lower.includes('kampret') ||
    lower.includes('pantek') ||
    lower.includes('marah') ||
    lower.includes('kesal') ||
    lower.includes('kecewa') ||
    lower.includes('stres') ||
    lower.includes('stress') ||
    lower.includes('frustasi') ||
    lower.includes('frustrasi') ||
    lower.includes('capek') ||
    lower.includes('lelah') ||
    lower.includes('komplain');

  if (isAngryOrSwear) {
    return `Bunda, tarik napas dulu pelan-pelan ya... Maaf sekali kalau ada yang bikin Bunda kesal, jengkel, atau kecewa hari ini. Mengurus si kecil dan segala rutinitas harian memang luar biasa melelahkan dan wajar banget jika emosi bisa terkuras habis.

Saya di sini siap mendengarkan dan mencari solusi bersama Bunda, bukan untuk berdebat. Jika ada keluhan terkait kendala pesanan produk atau si kecil sedang benar-benar sulit makan (GTM parah), silakan ceritakan langsung ya Bunda. Bunda juga bisa langsung terhubung dengan tim admin kami via WhatsApp jika membutuhkan respon cepat. Semangat ya Bunda, peluk hangat untuk Bunda.`;
  }

  if (
    lower.includes('gtm') ||
    lower.includes('tutup mulut') ||
    lower.includes('susah makan') ||
    lower.includes('diemut') ||
    lower.includes('lepeh')
  ) {
    return `Halo Bunda! Fase GTM dan melepeh makanan memang sering bikin hati cemas, tapi Bunda tidak sendirian ya. Bayi biasanya menolak makan karena bosan dengan aroma yang monoton atau butuh sensasi tekstur baru yang memicu rasa penasarannya.

Coba trik praktis ini ya Bunda:
1. Taburkan 1 sendok teh Kremesan Hati Ayam atau Kremesan Ayam Kampung di atas bubur hangat sesaat sebelum disuapkan. Aroma kaldu alami yang mengepul dan sensasi kriuk lumernya sering jadi pemantik si kecil mau membuka mulut kembali.
2. Jika si kecil baru belajar makan atau sedang tumbuh gigi, gunakan Abon Ayam Kampung atau Abon Ikan Lele yang teksturnya sehalus kapas dan tidak membuat seret di tenggorokan.
3. Terapkan responsive feeding: jaga suasana makan menyenangkan, hindari distraksi layar (gadget/TV), dan batasi durasi makan maksimal 30 menit ya Bunda. Semangat terus!`;
  }

  if (
    lower.includes('bb') ||
    lower.includes('berat badan') ||
    lower.includes('booster') ||
    lower.includes('gemuk') ||
    lower.includes('kurus') ||
    lower.includes('timbangan')
  ) {
    return `Halo Bunda! Untuk mengejar kenaikan berat badan (BB Booster), kunci utamanya adalah memperbanyak asupan protein hewani berkualitas dan asam lemak esensial padat kalori di setiap jadwal makan si kecil.

Dua varian SobatBunda yang paling kami rekomendasikan untuk booster BB:
1. Kremesan Daging Sapi & Kremesan Otak Sapi: Kaya akan kalori padat dari kaldu sumsum sapi asli serta asam lemak esensial yang sangat mendukung kenaikan berat badan sehat dan sel saraf si kecil.
2. Kremesan Hati Ayam: Sangat kaya zat besi heme alami tercepat serap, yang terbukti secara ilmiah membantu memulihkan nafsu makan anak yang sempat turun.

Saran penyajian: Cukup campurkan 1–2 sendok teh langsung ke mangkuk bubur atau nasi tim hangat si kecil setiap waktu makan utama ya Bunda.`;
  }

  if (
    lower.includes('6 bulan') ||
    lower.includes('awal') ||
    lower.includes('pemula') ||
    lower.includes('baru mulai')
  ) {
    return `Selamat memulai perjalanan MPASI si kecil ya Bunda! Ini adalah momen istimewa untuk mengenalkan rasa dan tekstur baru.

Untuk usia 6 bulan awal:
1. Rekomendasi Utama: Abon Bayi Ayam Kampung atau Abon Bayi Ikan Lele. Seratnya diproses khusus sehalus kapas, bebas serat kasar, dan langsung lumer begitu terkena air liur sehingga tidak ada risiko tersedak.
2. Jika ingin mengenalkan Kremesan: Bunda bisa meremukkan sedikit kremesan (misal Kremesan Ikan Kembung atau Ayam Kampung) lalu aduk rata ke dalam bubur saring hangat hingga melunak menjadi kuah kaldu kaya nutrisi.

Mulai dengan porsi kecil (1/2 hingga 1 sendok teh) per porsi makan untuk melihat respon dan penerimaan si kecil ya Bunda.`;
  }

  if (
    lower.includes('7 bulan') ||
    lower.includes('8 bulan') ||
    lower.includes('9 bulan') ||
    lower.includes('10 bulan') ||
    lower.includes('11 bulan') ||
    lower.includes('naik tekstur')
  ) {
    return `Halo Bunda! Di rentang usia 7–11 bulan, si kecil sedang giat melatih kemampuan oromotor (mengunyah dan memindahkan makanan di mulut) serta stimulasi sensorik rasa.

Saran varian dan penyajian tepat untuk Bunda:
1. Kremesan Ikan Kembung & Ikan Tenggiri: Sumber asam lemak Omega-3 & DHA tinggi untuk dukung kecerdasan otak si kecil yang sedang aktif mengeksplorasi sekitarnya.
2. Kremesan Teri Nasi: Kaya kalsium alami yang mudah dicerna untuk dukung pertumbuhan gigi pertama dan tulang kokoh.
3. Cara saji: Taburkan langsung 1 sendok teh kremesan di atas bubur kasar atau nasi tim hangat agar si kecil bisa merasakan tekstur kriuk renyah lembut yang lumer saat dikunyah.`;
  }

  if (
    lower.includes('1 tahun') ||
    lower.includes('batita') ||
    lower.includes('balita') ||
    lower.includes('menu keluarga')
  ) {
    return `Halo Bunda! Memasuki usia 1 tahun ke atas, si kecil biasanya mulai beralih ke menu keluarga dan sudah bisa menentukan preferensi makanannya sendiri.

Untuk usia 1 tahun ke atas:
1. Bunda bisa mengombinasikan Kremesan Daging Sapi, Bebek, atau Hati Ayam sebagai taburan lauk praktis di atas nasi hangat, mie sehat, telur dadar, maupun sup sayur si kecil.
2. Abon Ayam Kampung dan Abon Ikan Lele juga sangat praktis dijadikan isian bola-bola nasi (onigiri mini) atau roti bekal jalan-jalan.
3. Semua varian SobatBunda dibuat tanpa MSG sintetis dan rendah natrium, sehingga jauh lebih aman dibanding taburan makanan komersial biasa ya Bunda.`;
  }

  if (
    lower.includes('zat besi') ||
    lower.includes('anemia') ||
    lower.includes('hb') ||
    lower.includes('pucat') ||
    lower.includes('lemas')
  ) {
    return `Halo Bunda! Asupan zat besi sangat krusial bagi bayi sejak usia 6 bulan karena cadangan besi bawaan lahir mulai menipis drastis, sementara kebutuhan otaknya meningkat pesat.

Rekomendasi terbaik kami:
- Kremesan Hati Ayam: Hati ayam adalah juara sumber zat besi heme hewani yang daya serapnya jauh lebih tinggi dibanding sumber zat besi nabati. Zat besi yang cukup menjaga nafsu makan si kecil tetap tinggi dan mencegah anemia defisiensi besi.
- Kombinasikan dengan sayur atau buah kaya vitamin C saat makan untuk memaksimalkan penyerapan zat besinya ya Bunda.`;
  }

  if (
    lower.includes('dha') ||
    lower.includes('otak') ||
    lower.includes('pintar') ||
    lower.includes('cerdas') ||
    lower.includes('omega')
  ) {
    return `Halo Bunda! Periode 1000 hari pertama kehidupan adalah periode emas perkembangan sel otak dan saraf si kecil.

Pilihan terbaik untuk asupan otak & DHA:
1. Kremesan Ikan Kembung: Ikan kembung lokal Indonesia terbukti memiliki kandungan Omega-3 (DHA & EPA) yang setara atau bahkan melampaui salmon impor!
2. Kremesan Ikan Tenggiri: Daging ikannya gurih alami, kaya asam lemak tak jenuh ganda dan protein esensial.
3. Kremesan Otak Sapi: Mengandung lipid kompleks yang mendukung pembentukan mielin (selubung saraf) di otak si kecil.`;
  }

  if (
    lower.includes('tulang') ||
    lower.includes('gigi') ||
    lower.includes('kalsium') ||
    lower.includes('tinggi badan')
  ) {
    return `Halo Bunda! Untuk menunjang tinggi badan optimal dan kepadatan tulang serta pertumbuhan gigi yang kuat:

Rekomendasi nomor satu adalah Kremesan Teri Nasi SobatBunda:
- Ikan teri nasi dikeringkan dan dimasak utuh dengan tulangnya yang lembut, menghasilkan kalsium dan fosfor alami berkadar tinggi yang mudah diserap tubuh anak.
- Cukup taburkan 1–2 sendok teh setiap hari pada mangkuk nasi atau bubur si kecil untuk melengkapi kebutuhan kalsium hariannya ya Bunda.`;
  }

  if (
    lower.includes('sakit') ||
    lower.includes('sembuh') ||
    lower.includes('daya tahan') ||
    lower.includes('imun') ||
    lower.includes('albumin') ||
    lower.includes('luka')
  ) {
    return `Halo Bunda! Saat si kecil sedang dalam masa pemulihan pasca sakit, tubuhnya memerlukan protein spesifik untuk mempercepat regenerasi sel dan mengembalikan stamina.

Varian paling direkomendasikan:
- Kremesan Ikan Gabus: Ikan gabus terkenal sebagai sumber Albumin alami tertinggi di antara jenis ikan tawar. Albumin berfungsi mempercepat perbaikan jaringan sel yang rusak dan menjaga keseimbangan cairan tubuh.
- Taburkan 1 sendok teh pada bubur hangat atau sup kaldu si kecil agar selera makannya segera bangkit kembali ya Bunda.`;
  }

  if (
    lower.includes('alergi') ||
    lower.includes('sensitif') ||
    lower.includes('seafood') ||
    lower.includes('udang') ||
    lower.includes('ikan')
  ) {
    return `Halo Bunda! Jika si kecil memiliki riwayat alergi seafood atau ikan air laut:

Bunda tidak perlu khawatir, karena SobatBunda menyediakan banyak pilihan protein darat yang lezat dan aman:
1. Kremesan Ayam Kampung & Abon Ayam Kampung: Dibuat dari daging ayam kampung asli bebas hormon, sangat lembut dan minim risiko pemicu alergi.
2. Kremesan Daging Sapi & Kremesan Daging Bebek: Pilihan protein hewani alternatif yang gurih alami dan kaya kalori.

Jika ingin mencoba varian baru, terapkan aturan eliminasi 3 hari (beri satu varian baru berturut-turut selama 3 hari tanpa campuran lain untuk memantau respon tubuh si kecil) ya Bunda.`;
  }

  if (
    lower.includes('simpan') ||
    lower.includes('tahan') ||
    lower.includes('kadaluarsa') ||
    lower.includes('awet') ||
    lower.includes('kulkas')
  ) {
    return `Halo Bunda! Produk SobatBunda diproses dengan teknik pengeringan higienis dan penirisan minyak optimal (oil-spinner) tanpa pengawet sintetis.

Panduan penyimpanan praktis untuk Bunda:
1. Suhu Ruang: Setelah kemasan dibuka, pastikan ziplock atau toples tertutup rapat dan kedap udara. Simpan di tempat sejuk dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk terbaik.
2. Kulkas (Chiller): Bunda juga bisa menyimpannya di dalam kulkas tertutup rapat agar teksturnya tetap ekstra renyah hingga 2–3 bulan.
3. Selalu gunakan sendok bersih dan kering saat mengambil produk ya Bunda.`;
  }

  if (
    lower.includes('takaran') ||
    lower.includes('porsi') ||
    lower.includes('berapa sendok') ||
    lower.includes('cara saji') ||
    lower.includes('cara pakai')
  ) {
    return `Halo Bunda! Panduan takaran dan cara saji SobatBunda sangat mudah dan fleksibel:

Takaran anjuran per kali makan:
- Usia 6–8 bulan: 1/2 hingga 1 sendok teh (bisa diaduk ke bubur hangat agar melunak).
- Usia 9–11 bulan: 1 sendok teh tabur langsung di atas bubur kasar atau nasi tim.
- Usia 1 tahun ke atas: 1–2 sendok teh (atau sesuai selera makan anak).

Tips nikmat: Taburkan tepat sesaat sebelum mangkuk disuapkan ke si kecil. Hawa hangat dari nasi/bubur akan langsung memicu aroma wangi kaldu alami yang menggoda selera makan si kecil ya Bunda!`;
  }

  if (
    lower.includes('bedanya') ||
    lower.includes('perbedaan') ||
    lower.includes('kremesan dan abon') ||
    lower.includes('abon atau kremesan')
  ) {
    return `Halo Bunda! Pertanyaan bagus sekali. Perbedaan utama antara Kremesan Bayi dan Abon Bayi SobatBunda terletak pada tekstur dan peruntukan tahap makannya:

1. Abon Bayi (Ayam Kampung & Ikan Lele): Seratnya diproses ekstra halus seperti kapas, lembut, dan langsung lumer di mulut. Sangat ideal untuk pemula MPASI usia 6 bulan awal atau anak yang sensitif terhadap tekstur kasar.
2. Kremesan Bayi: Bertekstur kriuk renyah lembut yang lumer saat terkena kuah atau air liur. Sangat ampuh menstimulasi oromotor anak 7 bulan ke atas dan menjadi pemantik nafsu makan anak yang sedang GTM karena aroma kaldunya yang harum.

Keduanya saling melengkapi dan bisa dirotasi agar si kecil tidak mudah bosan ya Bunda!`;
  }

  if (
    lower.includes('paket') ||
    lower.includes('hemat') ||
    lower.includes('bundling') ||
    lower.includes('promo')
  ) {
    return `Halo Bunda! Untuk variasi menu yang lebih hemat dan lengkap, SobatBunda punya pilihan paket bundling favorit:

1. Paket 3 Varian Favorit (Kremesan Hati Ayam + Kremesan Ikan Kembung + Kremesan Sapi): Paling disukai Bunda karena mencakup solusi zat besi, booster BB, dan Omega-3 sekaligus.
2. Bundling Duo Juara (Kremesan + Abon): Kombinasi tekstur kriuk lumer dan serat abon selembut kapas untuk antisipasi anak yang cepat bosan.

Bunda bisa langsung cek menu "Paket Bundling" di katalog toko atau klik tombol WhatsApp di bawah untuk konsultasi pesanan hemat ya Bunda!`;
  }

  return `Halo Bunda! Senang sekali bisa menyapa Bunda hari ini. Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembang dan daya tahan tubuhnya.

Untuk mencukupi kebutuhan gizi harian si kecil, kami sangat menyarankan rotasi protein darat (seperti Kremesan Hati Ayam & Daging Sapi) dan protein air (seperti Kremesan Ikan Kembung & Teri Nasi).

Semua produk SobatBunda diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet buatan. Bunda juga bisa berdiskusi langsung dengan tim Bunda Care via tombol WhatsApp di bawah ya!`;
};

const renderFormattedMessage = (rawText: string, isUser: boolean) => {
  if (isUser) {
    return <span className="whitespace-pre-line text-white">{rawText}</span>;
  }

  // Split into paragraphs / lines
  const lines = rawText.split('\n');

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-[#4A2525]">
      {lines.map((line, lineIdx) => {
        let trimmed = line.trim();
        if (!trimmed || trimmed === '**' || trimmed === '*' || trimmed === '***') {
          return null;
        }

        // Auto-close any unclosed bold tag in a line
        const boldCount = (trimmed.match(/\*\*/g) || []).length;
        if (boldCount % 2 !== 0) {
          trimmed += '**';
        }

        // Check if line is a markdown header e.g. "### Judul" or "## Judul"
        const headerMatch = trimmed.match(/^#{1,4}\s+(.*)$/);

        // Check if line is a numbered item e.g. "1. " or "2) "
        const numMatch = !headerMatch ? trimmed.match(/^(\d+)[.)]\s*(.*)$/) : null;

        // Check if line is a bullet item e.g. "- " or "* " or "• "
        const bulletMatch = !headerMatch && !numMatch ? trimmed.match(/^[-*•]\s+(.*)$/) : null;

        const content = headerMatch
          ? headerMatch[1]
          : numMatch
          ? numMatch[2]
          : bulletMatch
          ? bulletMatch[1]
          : trimmed;

        // Parse inline **bold** and *italic*
        const parts: React.ReactNode[] = [];
        const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(content)) !== null) {
          if (match.index > lastIndex) {
            parts.push(content.substring(lastIndex, match.index));
          }
          if (match[2]) {
            // **bold**
            parts.push(
              <strong key={match.index} className="font-bold text-[#6B1F2B]">
                {match[2]}
              </strong>
            );
          } else if (match[3]) {
            // *italic*
            parts.push(
              <em key={match.index} className="italic text-[#4A2525]">
                {match[3]}
              </em>
            );
          }
          lastIndex = regex.lastIndex;
        }
        if (lastIndex < content.length) {
          parts.push(content.substring(lastIndex));
        }

        if (headerMatch) {
          return (
            <h4 key={lineIdx} className="font-display font-bold text-[#6B1F2B] text-xs sm:text-sm mt-2 mb-0.5">
              {parts}
            </h4>
          );
        }

        if (numMatch && numMatch[2].trim()) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 w-4.5 h-4.5 rounded-full bg-[#FCC4C4]/70 text-[#6B1F2B] text-[10px] font-bold flex items-center justify-center mt-0.5">
                {numMatch[1]}
              </span>
              <div className="flex-1">{parts}</div>
            </div>
          );
        }

        if (bulletMatch) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#D9008B] mt-2" />
              <div className="flex-1">{parts}</div>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="leading-relaxed">
            {parts}
          </p>
        );
      })}
    </div>
  );
};

export const AiConsultationModal: React.FC<AiConsultationModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'konselor',
      text: 'Halo Bunda! Saya Konselor Nutrisi & MPASI SobatBunda. Ada yang sedang membingungkan seputar selera makan si kecil, kenaikan berat badan, atau pilihan varian MPASI hari ini?',
      time: 'Baru saja',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const savedScrollYRef = useRef<number>(0);
  const viewportSyncTimerRef = useRef<number | null>(null);
  const [viewportRect, setViewportRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    isKeyboardOpen: boolean;
    isManualZoom: boolean;
  } | null>(null);

  const scrollToBottom = useCallback(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, scrollToBottom]);

  // Visual Viewport tracking, background scroll lock, orientation & keyboard recovery
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    savedScrollYRef.current = window.scrollY || window.pageYOffset || 0;

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevHtmlOverscroll = htmlEl.style.overscrollBehavior;
    const prevBodyOverscroll = bodyEl.style.overscrollBehavior;

    htmlEl.style.overflow = 'hidden';
    bodyEl.style.overflow = 'hidden';
    htmlEl.style.overscrollBehavior = 'none';
    bodyEl.style.overscrollBehavior = 'none';

    const syncViewport = () => {
      const vv = window.visualViewport;
      const layoutWidth = window.innerWidth || document.documentElement.clientWidth;
      const layoutHeight = window.innerHeight || document.documentElement.clientHeight;

      if (!vv) {
        setViewportRect({
          top: 0,
          left: 0,
          width: layoutWidth,
          height: layoutHeight,
          isKeyboardOpen: false,
          isManualZoom: false,
        });
        return;
      }

      const isManualZoom = vv.scale > 1.05;
      const isKeyboardOpen =
        !isManualZoom &&
        vv.height < layoutHeight * 0.78 &&
        layoutHeight - vv.height > 120;

      setViewportRect({
        top: isManualZoom ? 0 : Math.max(0, vv.offsetTop),
        left: isManualZoom ? 0 : Math.max(0, vv.offsetLeft),
        width: isManualZoom ? layoutWidth : vv.width,
        height: isManualZoom ? layoutHeight : vv.height,
        isKeyboardOpen,
        isManualZoom,
      });

      if (isKeyboardOpen) {
        window.requestAnimationFrame(() => {
          scrollToBottom();
        });
      }
    };

    let orientationTimer: number | null = null;
    const handleOrientationChange = () => {
      syncViewport();
      if (orientationTimer !== null) {
        window.clearTimeout(orientationTimer);
      }
      orientationTimer = window.setTimeout(() => {
        syncViewport();
        orientationTimer = null;
      }, 200);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    syncViewport();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (orientationTimer !== null) {
        window.clearTimeout(orientationTimer);
      }
      if (viewportSyncTimerRef.current !== null) {
        window.clearTimeout(viewportSyncTimerRef.current);
        viewportSyncTimerRef.current = null;
      }

      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('keydown', handleKeyDown);

      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
      htmlEl.style.overscrollBehavior = prevHtmlOverscroll;
      bodyEl.style.overscrollBehavior = prevBodyOverscroll;

      setViewportRect(null);

      if (Math.abs((window.scrollY || 0) - savedScrollYRef.current) > 2) {
        window.scrollTo({
          top: savedScrollYRef.current,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    };
  }, [isOpen, onClose, scrollToBottom]);

  const scheduleKeyboardViewportRecovery = useCallback((delayMs: number, shouldRestoreScroll: boolean) => {
    if (typeof window === 'undefined') return;
    if (viewportSyncTimerRef.current !== null) {
      window.clearTimeout(viewportSyncTimerRef.current);
    }
    viewportSyncTimerRef.current = window.setTimeout(() => {
      viewportSyncTimerRef.current = null;
      const vv = window.visualViewport;
      const layoutWidth = window.innerWidth || document.documentElement.clientWidth;
      const layoutHeight = window.innerHeight || document.documentElement.clientHeight;
      if (vv) {
        const isManualZoom = vv.scale > 1.05;
        const isKeyboardOpen =
          !isManualZoom &&
          vv.height < layoutHeight * 0.78 &&
          layoutHeight - vv.height > 120;

        setViewportRect({
          top: isManualZoom ? 0 : Math.max(0, vv.offsetTop),
          left: isManualZoom ? 0 : Math.max(0, vv.offsetLeft),
          width: isManualZoom ? layoutWidth : vv.width,
          height: isManualZoom ? layoutHeight : vv.height,
          isKeyboardOpen,
          isManualZoom,
        });

        if (shouldRestoreScroll && !isKeyboardOpen && Math.abs((window.scrollY || 0) - savedScrollYRef.current) > 2) {
          window.scrollTo({
            top: savedScrollYRef.current,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      }
    }, delayMs);
  }, []);

  if (!isOpen) return null;

  const isKeyboardOpen = Boolean(viewportRect?.isKeyboardOpen);
  const useVisualViewportFrame = Boolean(viewportRect && !viewportRect.isManualZoom);

  const handleSend = async (messageToSend?: string) => {
    const text = (messageToSend || inputText).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'bunda',
      text,
      time: 'Baru saja',
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!messageToSend) {
      setInputText('');
    }
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch('/api/consultation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error('Gagal menghubungi konselor');
      }

      const data = await res.json();
      const replyText = data.reply || getOfflineCounselorResponse(text);

      setMessages((prev) => [
        ...prev,
        {
          id: `reply-${Date.now()}`,
          sender: 'konselor',
          text: replyText,
          time: 'Baru saja',
        },
      ]);
    } catch {
      clearTimeout(timeoutId);
      const fallbackText = getOfflineCounselorResponse(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `reply-${Date.now()}`,
          sender: 'konselor',
          text: fallbackText,
          time: 'Baru saja',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const whatsappConsultationUrl = getWhatsAppCheckoutUrl(
    encodeURIComponent('Halo Bunda Care SobatBunda, saya ingin konsultasi seputar MPASI si kecil...')
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konsultasi MPASI Cerdas SobatBunda"
      style={
        useVisualViewportFrame && viewportRect
          ? {
              top: `${viewportRect.top}px`,
              left: `${viewportRect.left}px`,
              width: `${viewportRect.width}px`,
              height: `${viewportRect.height}px`,
              paddingTop: isKeyboardOpen ? '8px' : 'max(10px, env(safe-area-inset-top))',
              paddingBottom: isKeyboardOpen ? '8px' : 'max(10px, env(safe-area-inset-bottom))',
            }
          : undefined
      }
      className={`fixed z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-center justify-center px-2.5 sm:px-4 overflow-hidden overscroll-none ${
        useVisualViewportFrame ? '' : 'inset-0 h-dvh py-3 sm:py-4'
      }`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FFFDF8] rounded-3xl shadow-2xl border-2 border-[#6B1F2B]/15 overflow-hidden flex flex-col min-h-0 h-[min(600px,100%)] max-h-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`bg-[#FFF7E8] px-4 sm:px-5 border-b border-[#4A2525]/10 flex items-center justify-between gap-2 shrink-0 ${
            isKeyboardOpen ? 'py-2.5' : 'py-3.5 sm:py-4'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-full bg-[#FCC4C4] border-2 border-[#D9008B] flex items-center justify-center text-[#D9008B]">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] rounded-full border-2 border-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-bold text-[#6B1F2B] leading-tight truncate">
                  Konselor MPASI SobatBunda
                </h2>
                <span className="text-[10px] bg-[#D9008B] text-white px-1.5 py-0.2 rounded font-bold shrink-0">
                  AI + IDAI
                </span>
              </div>
              <p className="text-[11px] text-[#2E7D32] font-semibold truncate">
                Online · Siap Temani Perjalanan Makan Si Kecil
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup konsultasi"
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Log */}
        <div
          ref={messagesContainerRef}
          className="flex-1 min-h-0 p-3.5 sm:p-5 overflow-y-auto overscroll-contain space-y-3.5 bg-[#FFFDF8]"
        >
          {messages.map((m) => {
            const isUser = m.sender === 'bunda' || m.sender === 'mama';
            return (
              <div
                key={m.id}
                className={`flex items-start gap-2.5 ${
                  isUser ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-[#FFD84D] text-[#4A2525]'
                      : 'bg-[#FCC4C4] text-[#D9008B]'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>
                <div
                  className={`min-w-0 max-w-[85%] break-words rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#6B1F2B] text-white rounded-tr-xs'
                      : 'bg-[#FFF7E8] text-[#4A2525] border border-[#4A2525]/10 rounded-tl-xs shadow-xs'
                  }`}
                >
                  {renderFormattedMessage(m.text, isUser)}
                  {m.sender === 'konselor' && m.id !== 'welcome-1' && (
                    <div className="mt-2.5 pt-2 border-t border-[#4A2525]/10 flex flex-wrap items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate('/shop');
                        }}
                        className="inline-flex items-center gap-1 font-bold text-[#6B1F2B] bg-white px-2.5 py-1 rounded-full border border-[#4A2525]/15 hover:bg-[#FFD84D]/30 transition-colors cursor-pointer"
                      >
                        <span>Lihat Katalog Produk</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate('/bandingkan');
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#4A2525] hover:text-[#6B1F2B] px-2 py-1 transition-colors cursor-pointer"
                      >
                        <span>Bandingkan Gizi</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-[#4A2525]/70 py-2">
              <div className="w-7 h-7 rounded-full bg-[#FCC4C4] text-[#D9008B] flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span className="italic">Konselor sedang mengetik jawaban untuk Bunda...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div
          className={`shrink-0 w-full min-w-0 px-3.5 sm:px-4 bg-[#FFF7E8]/70 border-t border-[#4A2525]/8 overflow-x-auto whitespace-nowrap no-scrollbar flex gap-2 ${
            isKeyboardOpen ? 'py-1.5' : 'py-2'
          }`}
        >
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="text-[11px] font-semibold bg-white hover:bg-[#FFD84D]/40 text-[#4A2525] px-3 py-1.5 rounded-full border border-[#4A2525]/12 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div
          className={`bg-white border-t border-[#4A2525]/10 shrink-0 ${
            isKeyboardOpen ? 'px-3 py-2' : 'p-3 sm:p-4'
          }`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 min-w-0"
          >
            <input
              type="text"
              enterKeyHint="send"
              autoComplete="off"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onFocus={() => {
                scheduleKeyboardViewportRecovery(240, false);
                window.requestAnimationFrame(() => scrollToBottom());
              }}
              onBlur={() => {
                scheduleKeyboardViewportRecovery(160, true);
              }}
              placeholder="Tulis pertanyaan seputar MPASI / varian..."
              disabled={loading}
              className="flex-1 min-w-0 py-2 px-3.5 sm:px-4 bg-[#FFF7E8] border border-[#4A2525]/15 rounded-2xl text-[16px] leading-snug text-[#4A2525] placeholder:text-[#4A2525]/50 focus:outline-[#D9008B]"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              aria-label="Kirim pertanyaan"
              className="w-10 h-10 rounded-2xl bg-[#D9008B] hover:bg-[#b50074] text-white flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Fallback to WhatsApp link */}
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#4A2525]/75">
            <span className="truncate">Ingin bicara dengan tim admin manusia?</span>
            <a
              href={whatsappConsultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#25D366] hover:underline shrink-0"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>WhatsApp Bunda Care</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
