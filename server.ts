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

        // Resilient model cascade using Google GenAI SDK
        const candidateModels = [
          'gemini-3.5-flash',
          'gemini-3.5-flash-lite',
          'gemini-flash-latest',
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
                  temperature: 0.85,
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('AI response timeout')), 12000)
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
      lower.includes('motor');

    if (isOot) {
      reply = `Halo Mama! Maaf ya, saat ini saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di Teman Mama.

Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Mama punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Mama. Saya dengan senang hati siap membantu!`;
    } else if (lower.includes('gtm') || lower.includes('tutup mulut') || lower.includes('susah makan')) {
      reply = `Halo Mama! Fase GTM memang sering bikin hati cemas, tapi Mama tidak sendirian ya. Bayi biasanya menolak makan karena bosan dengan aroma yang itu-itu saja atau butuh sensasi tekstur baru yang memicu rasa penasarannya.

Coba trik praktis ini ya Mama:
1. Taburkan 1 sendok teh Kremesan Hati Ayam atau Kremesan Ayam Kampung di atas bubur hangat sesaat sebelum disuapkan. Wangi kaldu alami dan sensasi kriuk lumernya sering jadi pemantik si kecil mau membuka mulut kembali.
2. Jika si kecil baru belajar makan, Mama bisa gunakan Abon Ayam Kampung atau Abon Ikan Lele yang teksturnya sehalus kapas dan tidak membuat seret di tenggorokan.
3. Tetap terapkan responsive feeding tanpa memaksa ya Mama. Semangat terus!`;
    } else if (lower.includes('bb') || lower.includes('berat badan') || lower.includes('booster') || lower.includes('gemuk')) {
      reply = `Halo Mama! Untuk mengejar kenaikan berat badan (BB Booster), kunci utamanya adalah memperbanyak asupan protein hewani dan lemak sehat berkualitas tinggi di setiap jadwal makan si kecil.

Dua varian Teman Mama yang paling direkomendasikan untuk booster BB:
- Kremesan Daging Sapi & Otak Sapi: Mengandung kalori padat dari kaldu sumsum dan asam lemak esensial yang sangat mendukung pertumbuhan serta perkembangan sel saraf si kecil.
- Kremesan Hati Ayam: Sangat tinggi zat besi heme yang cepat diserap tubuh, efektif mengembalikan nafsu makan dan mencegah anemia.

Cukup campurkan 1 sendok makan ke dalam menu karbohidrat si kecil setiap jadwal makan utama ya Mama.`;
    } else if (lower.includes('simpan') || lower.includes('tahan') || lower.includes('kadaluarsa') || lower.includes('awet')) {
      reply = `Halo Mama! Produk Teman Mama diproses dengan pengeringan alami higienis dan penirisan minyak maksimal tanpa pengawet buatan.

Panduan penyimpanan praktis untuk Mama:
1. Setelah dibuka: Tutup rapat kembali ziplock atau toplesnya. Simpan di tempat sejuk, kering, dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk optimal.
2. Jika ingin lebih tahan lama dan tetap renyah, Mama juga bisa menyimpannya di dalam kulkas (chiller) dalam wadah kedap udara.
3. Jangan gunakan sendok basah saat mengambil taburan ya Mama.`;
    } else if (lower.includes('6 bulan') || lower.includes('awal') || lower.includes('tekstur') || lower.includes('baru mulai')) {
      reply = `Selamat memulai perjalanan MPASI si kecil ya Mama! Untuk usia 6 bulan yang baru mulai mengenal makanan padat:

- Rekomendasi Utama: Abon Bayi Ayam Kampung atau Abon Ikan Lele. Seratnya sehalus kapas dan langsung lumer di lidah tanpa risiko tersedak.
- Jika ingin Kremesan: Hancurkan sedikit kremesan dengan sendok atau aduk langsung ke bubur saring hangat agar melunak sempurna menjadi kuah kaldu kaya nutrisi. Varian Kremesan Ikan Kembung atau Teri Nasi sangat baik untuk pondasi awal Omega-3 dan Kalsium si kecil.`;
    } else {
      reply = `Halo Mama! Terima kasih sudah menyapa Teman Mama hari ini.

Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembangnya. Untuk mencukupi kebutuhan gizi harian, kami sarankan merotasi varian protein darat (seperti Kremesan Hati Ayam & Daging Sapi) dengan protein air (seperti Kremesan Ikan Kembung & Teri Nasi).

Semua varian Teman Mama diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet buatan. Ada hal khusus seputar jadwal makan atau kebutuhan gizi si kecil yang ingin Mama diskusikan lebih lanjut?`;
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
