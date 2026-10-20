import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { contentProvider } from './src/lib/notion.ts';

let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const SITEMAP_PRODUCT_SLUGS = [
  'kremesan-ikan-kembung',
  'kremesan-hati-ayam',
  'kremesan-daging-sapi',
  'kremesan-otak-sapi',
  'kremesan-bebek',
  'kremesan-teri-nasi',
  'kremesan-ikan-tenggiri',
  'kremesan-ayam-kampung',
  'kremesan-ikan-gabus',
  'kremesan-ikan-lele',
  'abon-ayam',
  'abon-ikan-lele',
];

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use('/images', express.static(path.join(__dirname, 'public/images')));
  app.use('/src/assets', (req, res, next) => {
    if ('import' in req.query || 'url' in req.query || 'raw' in req.query || 'inline' in req.query) {
      next();
      return;
    }
    express.static(path.join(__dirname, 'src/assets'))(req, res, next);
  });

  // Server-side Notion CMS Articles Endpoint (Never exposes NOTION_API_KEY to browser)
  app.get('/api/articles', async (_req, res) => {
    try {
      const articles = await contentProvider.getArticles();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ articles });
    } catch (error) {
      console.error('[Server] Error in /api/articles:', error);
      res.status(200).json({ articles: [] });
    }
  });

  app.get('/api/articles/:slug', async (req, res) => {
    try {
      const article = await contentProvider.getArticleBySlug(req.params.slug);
      if (!article) {
        res.status(404).json({ error: 'Artikel tidak ditemukan' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({ article });
    } catch (error) {
      console.error('[Server] Error in /api/articles/:slug:', error);
      res.status(500).json({ error: 'Gagal memuat artikel' });
    }
  });

  // Server-side Notion Connection Status Endpoint
  app.get('/api/notion/status', async (_req, res) => {
    try {
      const status = await contentProvider.getStatus();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json(status);
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/status:', err);
      res.status(500).json({
        connected: false,
        hasApiKey: Boolean(process.env.NOTION_API_KEY),
        hasDatabaseId: Boolean(process.env.NOTION_DATABASE_ID),
        message: err?.message || 'Error checking Notion status',
      });
    }
  });

  // Server-side Refresh Notion Articles Cache
  app.post('/api/notion/refresh', async (_req, res) => {
    try {
      contentProvider.clearCache();
      const articles = await contentProvider.getArticles();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json({
        success: true,
        articlesCount: articles.length,
        message: 'Cache artikel Notion berhasil diperbarui.',
        articles,
      });
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/refresh:', err);
      res.status(500).json({ success: false, error: err?.message || 'Gagal memperbarui artikel' });
    }
  });

  // Server-side Sync / Push Built-in Articles to Notion
  app.post('/api/notion/sync', async (_req, res) => {
    try {
      const result = await contentProvider.syncArticlesToNotion();
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.json(result);
    } catch (err: any) {
      console.error('[Server] Error in /api/notion/sync:', err);
      res.status(500).json({
        success: false,
        created: 0,
        skipped: 0,
        message: err?.message || 'Gagal sinkronisasi ke Notion',
        errors: [err?.message || String(err)],
      });
    }
  });

  // Server-side Gemini AI MPASI Consultation Endpoint
  app.post('/api/consultation', async (req, res) => {
    const { message, childAge, concern, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Pesan konsultasi tidak boleh kosong' });
      return;
    }

    const ai = getGenAI();

    if (ai) {
      try {
        const systemInstruction = `Kamu adalah Konselor Nutrisi & MPASI Teman Mama (juga dikenal sebagai SobatBunda) yang hangat, ramah, penuh empati, dan berwawasan sains nutrisi anak (berbasis pedoman IDAI dan WHO).

PEDOMAN UTAMA KONSULTASI:
1. PANGGILAN WAJIB: Selalu sapa dan panggil pengguna HANYA dengan sebutan "Mama" (contoh: "Halo Mama!", "Semangat terus ya Mama", "Mama bisa coba tips ini..."). DILARANG KERAS memanggil "Bunda", "Ibu", "Kakak", atau "Sista".

2. LOGIKA GIZI & SOLUSI RELEVAN:
- Berikan saran yang praktis, ilmiah, dan menenangkan hati orang tua.
- Jadwal Makan (Feeding Rules IDAI): Durasi makan maksimal 30 menit, suasana menyenangkan tanpa paksaan/marah, tanpa distraksi gawai/layar, jeda 2-3 jam sebelum waktu makan berikutnya agar anak punya sinyal lapar alami.
- Tekstur Berdasarkan Usia:
  * 6 bulan: Bubur saring lumat halus (puree). Mulai kenalkan protein hewani sejak hari ke-1 (misal Abon Bayi Ayam Kampung atau Abon Ikan Lele yang berserat sehalus kapas dan lumer di mulut tanpa risiko tersedak, atau Kremesan yang diaduk melunak di bubur hangat).
  * 7-8 bulan: Naik tekstur bertahap (saring kasar / cincang halus) untuk stimulasi oromotor. Taburan kremesan mulai diperkenalkan.
  * 9-11 bulan: Nasi tim lembek, finger food lembut, taburan kremesan renyah lumer.
  * 12 bulan ke atas: Menu keluarga, lauk berkuah, nasi hangat dengan taburan kremesan/abon.

3. REKOMENDASI PRODUK TEMAN MAMA SESUAI KEBUTUHAN GIZI:
Kaitkan anjuran dengan varian produk Teman Mama secara alami dan tepat:
- BB Booster & Berat Badan Seret: Kremesan Daging Sapi & Kremesan Otak Sapi (kaya kalori padat dari kaldu sumsum sapi asli dan asam lemak esensial).
- GTM (Gerakan Tutup Mulut) & Nafsu Makan Turun: Kremesan Hati Ayam (kaya zat besi heme alami tercepat serap untuk pulihkan nafsu makan) dan Kremesan Ayam Kampung / Kremesan Bebek (aroma gurih kaldu alami memikat indra penciuman bayi).
- Kecerdasan Otak & Daya Ingat (Omega-3 DHA): Kremesan Ikan Kembung (omega-3 tinggi setara salmon) dan Kremesan Ikan Tenggiri.
- Kepadatan Tulang & Pertumbuhan Gigi: Kremesan Teri Nasi (kalsium & fosfor alami dari teri utuh bertekstur empuk lumer).
- Pemulihan Pasca Sakit & Daya Tahan Tubuh: Kremesan Ikan Gabus (tinggi albumin alami untuk regenerasi sel dan stamina).
- Pemula MPASI 6 Bulan / Tekstur Halus Tanpa Khawatir Tersedak: Abon Bayi Ayam Kampung & Abon Bayi Ikan Lele (serat halus lumer selembut kapas).
Semua produk: 0% MSG sintetis, tanpa pengawet buatan, rendah natrium (ramah ginjal bayi), dan berizin edar resmi.

4. PENANGANAN PERTANYAAN DI LUAR TOPIK (OOT):
Jika pertanyaan pengguna SAMA SEKALI TIDAK RELEVAN dengan MPASI, anak, nutrisi, resep makan, atau produk Teman Mama (misalnya menanyakan kripto, saham, politik, koding software, teknologi umum, ramalan cuaca, dll), tolaklah dengan SANGAT SOPAN dan RAMAH:
"Halo Mama! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di Teman Mama. Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Mama punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Mama. Saya dengan senang hati siap membantu!"

5. FORMAT & PANJANG JAWABAN:
- Bahasa Indonesia yang mengalir luwes, hangat, dan solutif.
- Maksimal 2-3 paragraf ringkas atau gunakan poin 1, 2, 3 agar mudah dibaca cepat oleh Mama yang sibuk.
- Hindari kalimat berulang atau basa-basi kepanjangan.`;

        // Build conversational transcript with context if history exists
        let promptText = '';
        if (Array.isArray(history) && history.length > 0) {
          promptText += 'Riwayat Percakapan Sebelumnya:\n';
          for (const item of history.slice(-4)) {
            const speaker = (item.sender === 'mama' || item.role === 'user') ? 'Mama' : 'Konselor';
            promptText += `${speaker}: "${String(item.text).replace(/\n+/g, ' ')}"\n`;
          }
          promptText += '\nPertanyaan Baru Sekarang:\n';
        }
        promptText += `Pesan dari Mama: "${message}"\n${
          childAge ? `Usia si kecil: ${childAge}\n` : ''
        }${concern ? `Fokus/Tantangan: ${concern}\n` : ''}`;

        const response = await Promise.race([
          ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: promptText,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              temperature: 0.7,
              maxOutputTokens: 600,
            },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('AI response timeout')), 10000)
          ),
        ]);

        const geminiReply = response?.text?.trim();

        if (geminiReply) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.json({ reply: geminiReply });
          return;
        }
      } catch (err: any) {
        console.warn('[Server] Gemini consultation error, using contextual fallback:', err?.message || err);
      }
    }

    // High-quality contextual fallback when GEMINI_API_KEY is not set or network fails
    const lower = message.toLowerCase();
    let reply = '';

    // Check OOT keywords in fallback mode
    const isOot =
      lower.includes('bitcoin') ||
      lower.includes('crypto') ||
      lower.includes('koding') ||
      lower.includes('programming') ||
      lower.includes('politik') ||
      lower.includes('presiden') ||
      lower.includes('saham') ||
      lower.includes('cuaca besok') ||
      lower.includes('mobil') ||
      lower.includes('motor') ||
      lower.includes('gadget');

    if (isOot) {
      reply = `Halo Mama! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di Teman Mama.

Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Mama punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Mama. Saya dengan senang hati siap membantu!`;
    } else if (lower.includes('gtm') || lower.includes('tutup mulut') || lower.includes('susah makan') || lower.includes('diemut') || lower.includes('lepeh')) {
      reply = `Halo Mama! Fase GTM dan melepeh makanan memang sering bikin hati cemas, tapi Mama tidak sendirian ya. Bayi biasanya menolak makan karena bosan dengan aroma yang monoton atau butuh sensasi tekstur baru yang memicu rasa penasarannya.

Coba trik praktis ini ya Mama:
1. Taburkan 1 sendok teh Kremesan Hati Ayam atau Kremesan Ayam Kampung di atas bubur hangat sesaat sebelum disuapkan. Aroma kaldu alami yang mengepul dan sensasi kriuk lumernya sering jadi pemantik si kecil mau membuka mulut kembali.
2. Jika si kecil baru belajar makan atau sedang tumbuh gigi, gunakan Abon Ayam Kampung atau Abon Ikan Lele yang teksturnya sehalus kapas dan tidak membuat seret di tenggorokan.
3. Terapkan responsive feeding: jaga suasana makan menyenangkan, hindari distraksi layar (gadget/TV), dan batasi durasi makan maksimal 30 menit ya Mama. Semangat terus!`;
    } else if (lower.includes('bb') || lower.includes('berat badan') || lower.includes('booster') || lower.includes('gemuk') || lower.includes('kurus') || lower.includes('timbangan')) {
      reply = `Halo Mama! Untuk mengejar kenaikan berat badan (BB Booster), kunci utamanya adalah memperbanyak asupan protein hewani berkualitas dan asam lemak esensial padat kalori di setiap jadwal makan si kecil.

Dua varian Teman Mama yang paling kami rekomendasikan untuk booster BB:
1. Kremesan Daging Sapi & Kremesan Otak Sapi: Kaya akan kalori padat dari kaldu sumsum sapi asli serta asam lemak esensial yang sangat mendukung kenaikan berat badan sehat dan sel saraf si kecil.
2. Kremesan Hati Ayam: Sangat kaya zat besi heme alami tercepat serap, yang terbukti secara ilmiah membantu memulihkan nafsu makan anak yang sempat turun.

Saran penyajian: Cukup campurkan 1–2 sendok teh langsung ke mangkuk bubur atau nasi tim hangat si kecil setiap waktu makan utama ya Mama.`;
    } else if (lower.includes('6 bulan') || lower.includes('awal') || lower.includes('pemula') || lower.includes('baru mulai')) {
      reply = `Selamat memulai perjalanan MPASI si kecil ya Mama! Ini adalah momen istimewa untuk mengenalkan rasa dan tekstur baru.

Untuk usia 6 bulan awal:
1. Rekomendasi Utama: Abon Bayi Ayam Kampung atau Abon Bayi Ikan Lele. Seratnya diproses khusus sehalus kapas, bebas serat kasar, dan langsung lumer begitu terkena air liur sehingga tidak ada risiko tersedak.
2. Jika ingin mengenalkan Kremesan: Mama bisa meremukkan sedikit kremesan (misal Kremesan Ikan Kembung atau Ayam Kampung) lalu aduk rata ke dalam bubur saring hangat hingga melunak menjadi kuah kaldu kaya nutrisi.

Mulai dengan porsi kecil (1/2 hingga 1 sendok teh) per porsi makan untuk melihat respon dan penerimaan si kecil ya Mama.`;
    } else if (lower.includes('7 bulan') || lower.includes('8 bulan') || lower.includes('9 bulan') || lower.includes('10 bulan') || lower.includes('11 bulan') || lower.includes('naik tekstur')) {
      reply = `Halo Mama! Di rentang usia 7–11 bulan, si kecil sedang giat melatih kemampuan oromotor (mengunyah dan memindahkan makanan di mulut) serta stimulasi sensorik rasa.

Saran varian dan penyajian tepat untuk Mama:
1. Kremesan Ikan Kembung & Ikan Tenggiri: Sumber asam lemak Omega-3 & DHA tinggi untuk dukung kecerdasan otak si kecil yang sedang aktif mengeksplorasi sekitarnya.
2. Kremesan Teri Nasi: Kaya kalsium alami yang mudah dicerna untuk dukung pertumbuhan gigi pertama dan tulang kokoh.
3. Cara saji: Taburkan langsung 1 sendok teh kremesan di atas bubur kasar atau nasi tim hangat agar si kecil bisa merasakan tekstur kriuk renyah lembut yang lumer saat dikunyah.`;
    } else if (lower.includes('1 tahun') || lower.includes('batita') || lower.includes('balita') || lower.includes('menu keluarga')) {
      reply = `Halo Mama! Memasuki usia 1 tahun ke atas, si kecil biasanya mulai beralih ke menu keluarga dan sudah bisa menentukan preferensi makanannya sendiri.

Untuk usia 1 tahun ke atas:
1. Mama bisa mengombinasikan Kremesan Daging Sapi, Bebek, atau Hati Ayam sebagai taburan lauk praktis di atas nasi hangat, mie sehat, telur dadar, maupun sup sayur si kecil.
2. Abon Ayam Kampung dan Abon Ikan Lele juga sangat praktis dijadikan isian bola-bola nasi (onigiri mini) atau roti bekal jalan-jalan.
3. Semua varian Teman Mama dibuat tanpa MSG sintetis dan rendah natrium, sehingga jauh lebih aman dibanding taburan makanan instan komersial biasa ya Mama.`;
    } else if (lower.includes('zat besi') || lower.includes('anemia') || lower.includes('hb') || lower.includes('pucat') || lower.includes('lemas')) {
      reply = `Halo Mama! Asupan zat besi sangat krusial bagi bayi sejak usia 6 bulan karena cadangan besi bawaan lahir mulai menipis drastis, sementara kebutuhan otaknya meningkat pesat.

Rekomendasi terbaik kami:
- Kremesan Hati Ayam: Hati ayam adalah juara sumber zat besi heme hewani yang daya serapnya jauh lebih tinggi dibanding sumber zat besi nabati. Zat besi yang cukup menjaga nafsu makan si kecil tetap tinggi dan mencegah anemia defisiensi besi.
- Kombinasikan dengan sayur atau buah kaya vitamin C saat makan untuk memaksimalkan penyerapan zat besinya ya Mama.`;
    } else if (lower.includes('dha') || lower.includes('otak') || lower.includes('pintar') || lower.includes('cerdas') || lower.includes('omega')) {
      reply = `Halo Mama! Periode 1000 hari pertama kehidupan adalah periode emas perkembangan sel otak dan saraf si kecil.

Pilihan terbaik untuk asupan otak & DHA:
1. Kremesan Ikan Kembung: Ikan kembung lokal Indonesia terbukti memiliki kandungan Omega-3 (DHA & EPA) yang setara atau bahkan melampaui salmon impor!
2. Kremesan Ikan Tenggiri: Daging ikannya gurih alami, kaya asam lemak tak jenuh ganda dan protein esensial.
3. Kremesan Otak Sapi: Mengandung lipid kompleks yang mendukung pembentukan mielin (selubung saraf) di otak si kecil.`;
    } else if (lower.includes('tulang') || lower.includes('gigi') || lower.includes('kalsium') || lower.includes('tinggi badan')) {
      reply = `Halo Mama! Untuk menunjang tinggi badan optimal dan kepadatan tulang serta pertumbuhan gigi yang kuat:

Rekomendasi nomor satu adalah Kremesan Teri Nasi Teman Mama:
- Ikan teri nasi dikeringkan dan dimasak utuh dengan tulangnya yang lembut, menghasilkan kalsium dan fosfor alami berkadar tinggi yang mudah diserap tubuh anak.
- Cukup taburkan 1–2 sendok teh setiap hari pada mangkuk nasi atau bubur si kecil untuk melengkapi kebutuhan kalsium hariannya ya Mama.`;
    } else if (lower.includes('sakit') || lower.includes('sembuh') || lower.includes('daya tahan') || lower.includes('imun') || lower.includes('albumin') || lower.includes('luka')) {
      reply = `Halo Mama! Saat si kecil sedang dalam masa pemulihan pasca sakit, tubuhnya memerlukan protein spesifik untuk mempercepat regenerasi sel dan mengembalikan stamina.

Varian paling direkomendasikan:
- Kremesan Ikan Gabus: Ikan gabus terkenal sebagai sumber Albumin alami tertinggi di antara jenis ikan tawar. Albumin berfungsi mempercepat perbaikan jaringan sel yang rusak dan menjaga keseimbangan cairan tubuh.
- Taburkan 1 sendok teh pada bubur hangat atau sup kaldu si kecil agar selera makannya segera bangkit kembali ya Mama.`;
    } else if (lower.includes('alergi') || lower.includes('sensitif') || lower.includes('seafood') || lower.includes('udang') || lower.includes('ikan')) {
      reply = `Halo Mama! Jika si kecil memiliki riwayat alergi seafood atau ikan air laut:

Mama tidak perlu khawatir, karena Teman Mama menyediakan banyak pilihan protein darat yang lezat dan aman:
1. Kremesan Ayam Kampung & Abon Ayam Kampung: Dibuat dari daging ayam kampung asli bebas hormon, sangat lembut dan minim risiko pemicu alergi.
2. Kremesan Daging Sapi & Kremesan Daging Bebek: Pilihan protein hewani alternatif yang gurih alami dan kaya kalori.

Jika ingin mencoba varian baru, terapkan aturan eliminasi 3 hari (beri satu varian baru berturut-turut selama 3 hari tanpa campuran lain untuk memantau respon tubuh si kecil) ya Mama.`;
    } else if (lower.includes('beda') && (lower.includes('kremesan') || lower.includes('abon'))) {
      reply = `Halo Mama! Perbedaan utama Kremesan Bayi dan Abon Bayi Teman Mama terletak pada tekstur dan fungsinya:

1. Abon Bayi Teman Mama (Ayam Kampung & Ikan Lele):
- Tekstur: Selembut kapas, bebas serat kasar, langsung lumer begitu terkena air liur.
- Paling Pas Untuk: Pemula MPASI 6 bulan yang baru belajar menelan, bayi yang sedang tumbuh gigi, atau anak yang mudah tersedak makanan berserat.

2. Kremesan Bayi Teman Mama (10 Varian Pilihan):
- Tekstur: Renyah lembut (kriuk lumer) yang hancur saat dikunyah.
- Paling Pas Untuk: Usia 7 bulan ke atas untuk stimulasi oromotor (melatih mengunyah), pemantik nafsu makan anak yang sedang GTM karena aroma kaldu gurih alaminya yang kuat, serta variasi nutrisi spesifik (Zat Besi dari Hati Ayam, Booster BB dari Daging & Otak Sapi, Omega-3 dari Ikan Kembung, Kalsium dari Teri Nasi).

Keduanya dibuat 0% MSG sintetis, tanpa pengawet, dan rendah natrium ya Mama!`;
    } else if (lower.includes('abon') && (lower.includes('cara') || lower.includes('makan') || lower.includes('saji') || lower.includes('konsumsi'))) {
      reply = `Halo Mama! Cara menyajikan Abon Bayi Teman Mama sangat mudah dan praktis:

1. Untuk Bayi 6–8 Bulan: Ambil 1/2 hingga 1 sendok teh, taburkan langsung di atas bubur saring hangat. Serat abon Teman Mama diproses sehalus kapas dan langsung lumer ketika terkena air liur atau uap hangat bubur, sehingga aman dari risiko tersedak atau seret.
2. Untuk Bayi 9–11 Bulan: Taburkan 1 sendok teh di atas nasi tim lembek si kecil sebagai lauk protein pendamping.
3. Untuk 1 Tahun ke Atas: Sangat nikmat dijadikan isian bola-bola nasi (onigiri mini), taburan sup, atau isian roti gandum lembut.

Abon Bayi Teman Mama tersedia dalam 2 varian unggulan: Ayam Kampung & Ikan Lele ya Mama!`;
    } else if (
      lower.includes('takaran') ||
      lower.includes('porsi') ||
      lower.includes('berapa sendok') ||
      lower.includes('cara saji') ||
      lower.includes('cara pakai') ||
      lower.includes('cara makan') ||
      lower.includes('gimana makannya') ||
      lower.includes('cara konsumsi') ||
      lower.includes('cara memberi')
    ) {
      reply = `Halo Mama! Panduan takaran dan cara saji Teman Mama sangat mudah dan fleksibel:

Takaran anjuran per kali makan:
- Usia 6–8 bulan: 1/2 hingga 1 sendok teh (bisa diaduk ke bubur hangat agar melunak).
- Usia 9–11 bulan: 1 sendok teh tabur langsung di atas bubur kasar atau nasi tim.
- Usia 1 tahun ke atas: 1–2 sendok teh (atau sesuai selera makan anak).

Tips nikmat: Taburkan tepat sesaat sebelum mangkuk disuapkan ke si kecil. Hawa hangat dari nasi/bubur akan langsung memicu aroma wangi kaldu alami yang menggoda selera makan si kecil ya Mama!`;
    } else if (lower.includes('simpan') || lower.includes('tahan') || lower.includes('kadaluarsa') || lower.includes('awet') || lower.includes('kulkas')) {
      reply = `Halo Mama! Produk Teman Mama diproses dengan teknik pengeringan higienis dan penirisan minyak optimal (oil-spinner) tanpa pengawet sintetis.

Panduan penyimpanan praktis untuk Mama:
1. Suhu Ruang: Setelah kemasan dibuka, pastikan ziplock atau toples tertutup rapat dan kedap udara. Simpan di tempat sejuk dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk terbaik.
2. Kulkas (Chiller): Mama juga bisa menyimpannya di dalam kulkas tertutup rapat agar teksturnya tetap ekstra renyah hingga 2–3 bulan.
3. Selalu gunakan sendok bersih dan kering saat mengambil produk ya Mama.`;
    } else if (lower.includes('pengawet') || lower.includes('msg') || lower.includes('garam') || lower.includes('gula') || lower.includes('aman') || lower.includes('bahan')) {
      reply = `Halo Mama! Keamanan dan kesehatan si kecil adalah prioritas utama Teman Mama:

1. 0% MSG Sintetis & Pengawet: Kami tidak menambahkan MSG buatan, pewarna sintetik, maupun zat pengawet kimiawi.
2. Rendah Natrium Alami: Rasa gurih murni berasal dari sari kaldu daging dan bumbu rempah dapur alami Indonesia (bawang putih, daun salam, ketumbar halus).
3. Aman Dikonsumsi Harian: Diformulasikan khusus dengan takaran yang ramah bagi ginjal dan sistem pencernaan bayi sejak usia 6 bulan ya Mama.`;
    } else if (lower.includes('paket') || lower.includes('hemat') || lower.includes('bundling') || lower.includes('promo')) {
      reply = `Halo Mama! Untuk variasi menu yang lebih hemat dan lengkap, Teman Mama punya pilihan paket bundling favorit:

1. Paket 3 Varian Favorit (Kremesan Hati Ayam + Kremesan Ikan Kembung + Kremesan Sapi): Paling disukai Bunda karena mencakup solusi zat besi, booster BB, dan Omega-3 sekaligus.
2. Bundling Duo Juara (Kremesan + Abon): Kombinasi tekstur kriuk lumer dan serat abon selembut kapas untuk antisipasi anak yang cepat bosan.

Mama bisa langsung cek menu "Paket Bundling" di katalog toko atau klik tombol WhatsApp di bawah untuk konsultasi pesanan hemat ya Mama!`;
    } else {
      reply = `Halo Mama! Senang sekali bisa menyapa Mama hari ini. Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembang dan daya tahan tubuhnya.

Untuk mencukupi kebutuhan gizi harian si kecil, kami sangat menyarankan rotasi protein darat (seperti Kremesan Hati Ayam & Daging Sapi) dan protein air (seperti Kremesan Ikan Kembung & Teri Nasi).

Semua produk Teman Mama diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet buatan. Apakah ada keluhan makan spesifik atau usia si kecil yang ingin Mama diskusikan lebih lanjut hari ini?`;
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ reply });
  });

  // Dynamic SEO Sitemap including all 12 products and Notion CMS articles
  app.get('/sitemap.xml', async (_req, res) => {
    const baseUrl = (process.env.PUBLIC_SITE_URL || 'https://sobatbunda.id').replace(/\/$/, '');
    const staticRoutes = [
      '/',
      '/shop',
      '/shop/kremesan',
      '/shop/abon',
      '/shop/paket',
      '/shop/best-seller',
      '/bandingkan',
      '/artikel',
      '/tentang-kami',
      '/filosofi',
      '/standar-kualitas',
      '/faq',
      '/kontak',
      '/kebijakan-privasi',
      '/syarat-ketentuan',
    ];

    const articles = await contentProvider.getArticles();

    const urls = [
      ...staticRoutes.map((route) => `${baseUrl}${route}`),
      ...SITEMAP_PRODUCT_SLUGS.map((slug) => `${baseUrl}/product/${slug}`),
      ...articles.map((a) => `${baseUrl}/artikel/${a.slug}`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${url}</loc>
    <changefreq>weekly</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml');
    res.send(xml);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Teman Mama server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
