import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { contentProvider } from './src/lib/notion.ts';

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
    const { message, childAge, concern } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Pesan konsultasi tidak boleh kosong' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const promptText = `Pesan dari Mama: "${message}"\n${
          childAge ? `Usia si kecil: ${childAge}\n` : ''
        }${concern ? `Fokus/Tantangan: ${concern}\n` : ''}`;

        const systemInstruction = `Kamu adalah Konselor Gizi & MPASI Teman Mama yang hangat, penuh empati, dan bersahabat.

ATURAN UTAMA (SANGAT PENTING):
1. PANGGILAN WAJIB: Selalu sapa dan panggil pengguna HANYA dengan sebutan "Mama" (misal: "Halo Mama!", "Semangat terus ya Mama", "Mama bisa coba...").
DILARANG KERAS memanggil dengan sebutan "Bunda", "Ibu", "Kakak", atau sebutan lainnya. Panggilan wajib tunggal adalah "Mama".

2. LOGIKA ASLI, DINAMIS & TIDAK TEMPLATE:
Jawablah setiap pertanyaan secara dinamis, cerdas, dan kontekstual menggunakan logika gizi anak dan sains MPASI (berbasis panduan IDAI & WHO). DILARANG menggunakan template jawaban kaku. Setiap kali ditanya (bahkan dengan pertanyaan serupa), gunakan variasi sudut pandang penjelasan, tips praktis, dan gaya bertutur yang segar dan unik.

3. PENANGANAN PERTANYAAN OOT (OUT OF TOPIC):
Jika pertanyaan pengguna SAMA SEKALI TIDAK RELEVAN dengan MPASI, anak, bayi, pola makan, gizi keluarga, atau produk Teman Mama (misalnya menanyakan soal politik, pemrograman koding, investasi saham/kripto, ramalan cuaca, gosip, atau topik dewasa lainnya), tolaklah dengan SANGAT SOPAN, HANGAT, dan SANTUN:
Katakan dengan ramah bahwa kamu adalah Konselor Khusus MPASI & Nutrisi Si Kecil di Teman Mama, lalu ajak Mama untuk bertanya seputar perjalanan makan, tekstur MPASI, penanganan GTM, atau kebutuhan gizi si kecil.

4. REKOMENDASI PRODUK SECARA LANGSUNG:
Kaitkan saranmu secara langsung dan alami dengan merekomendasikan varian produk Teman Mama yang paling cocok beserta alasan gizinya:
- Booster BB & Tambah Berat Badan: Kremesan Daging Sapi & Otak Sapi (kaya kalori padat dari kaldu sumsum sapi & asam lemak esensial).
- Anemia, Kurang Darah & Nafsu Makan Turun/GTM: Kremesan Hati Ayam (sumber zat besi heme alami tercepat diserap tubuh).
- Kecerdasan Otak, Daya Ingat & DHA: Kremesan Ikan Kembung & Ikan Tenggiri (omega-3 tinggi setara salmon).
- Kepadatan Tulang & Gigi: Kremesan Teri Nasi (kalsium alami tinggi).
- Pemulihan Pasca Sakit & Daya Tahan: Kremesan Ikan Gabus (tinggi albumin alami).
- Pemula MPASI 6 Bulan / Tekstur Halus Tanpa Seret: Abon Bayi Ayam Kampung & Abon Bayi Ikan Lele (serat halus lumer selembut kapas).
- Rasa Gurih Alami Lembut: Kremesan Ayam Kampung & Kremesan Daging Bebek.
Sertakan tips praktis cara menyajikannya (misal: taburkan 1 sendok teh langsung di atas bubur/nasi hangat sesaat sebelum disuapkan agar aromanya keluar).

5. FORMAT JAWABAN:
- Gunakan bahasa Indonesia yang luwes, santun, dan menenangkan seperti berdialog dengan sesama ibu.
- HINDARI penggunaan tanda bintang ganda (**) berlebihan.
- Buat struktur jawaban rapi dalam 2-3 paragraf ringkas atau poin bernomor (1, 2, 3) yang mudah dipahami cepat.`;

        // Direct model candidates with fast generation
        const candidateModels = [
          'gemini-3.5-flash-lite',
          'gemini-3.8-flash',
        ];
        let geminiReply = '';

        for (const candidateModel of candidateModels) {
          try {
            const response = await Promise.race([
              ai.models.generateContent({
                model: candidateModel,
                contents: promptText,
                config: {
                  systemInstruction,
                  temperature: 0.8,
                  maxOutputTokens: 600,
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('AI response timeout')), 22000)
              ),
            ]);

            if (response && response.text) {
              geminiReply = response.text.trim();
              break;
            }
          } catch (modelErr: any) {
            console.warn(`[Server] Model ${candidateModel} unavailable or timed out:`, modelErr?.message || modelErr);
          }
        }

        if (geminiReply) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.json({ reply: geminiReply });
          return;
        }
      } catch (err) {
        console.error('[Server] Gemini consultation error, serving curated response:', err);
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
    } else if (lower.includes('takaran') || lower.includes('porsi') || lower.includes('berapa sendok') || lower.includes('cara saji') || lower.includes('cara pakai')) {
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
