import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { contentProvider } from './src/lib/notion';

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
  app.get('/api/notion/status', (_req, res) => {
    const hasKey = Boolean(process.env.NOTION_API_KEY && process.env.NOTION_API_KEY.trim());
    const hasDb = Boolean(process.env.NOTION_DATABASE_ID && process.env.NOTION_DATABASE_ID.trim());
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      connected: hasKey && hasDb,
      hasApiKey: hasKey,
      hasDatabaseId: hasDb,
    });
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

        const systemInstruction = `Kamu adalah Konselor Gizi & MPASI Teman Mama yang hangat, penuh empati, dan bersahabat. Sapa pengguna dengan panggilan "Mama" atau "Bunda".
Produk Teman Mama:
1. Kremesan Bayi (10 varian): Ikan Kembung (kaya Omega-3 & DHA), Hati Ayam (Zat Besi tinggi cegah anemia & booster nafsu makan), Daging Sapi (Booster BB & protein padat), Otak Sapi (lemak sehat untuk perkembangan saraf otak), Daging Bebek (gurih alami bebas amis), Teri Nasi (kalsium tinggi untuk gigi & tulang), Ikan Tenggiri (protein laut gurih), Ayam Kampung (lembut & gurih alami), Ikan Gabus (tinggi albumin mempercepat pemulihan & daya tahan), Ikan Lele (omega-3 & asam lemak esensial). Kemasan 80g & 125g.
2. Abon Bayi (2 varian): Abon Ayam Kampung & Abon Ikan Lele. Serat sehalus kapas, mudah lumer, tidak membuat seret, aman mulai 6M+.
Keunggulan: 0% MSG kimia sintetis, 0% Pengawet kimia, rendah natrium, lumer kena kuah/nasi hangat.
Aturan jawaban:
- Berikan saran edukatif gizi anak berbasis IDAI (misal: responsive feeding, variasi protein hewani ganda, tips santai saat anak GTM).
- Rekomendasikan 1 atau 2 varian produk Teman Mama yang paling cocok beserta saran praktis.
- Buat jawaban ringkas, terstruktur rapi (2-3 paragraf pendek atau poin praktis), dan menenangkan hati Mama.`;

        // Resilient model cascade: try fast & available models first
        const candidateModels = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash'];
        let geminiReply = '';

        for (const candidateModel of candidateModels) {
          try {
            const response = await Promise.race([
              ai.models.generateContent({
                model: candidateModel,
                contents: promptText,
                config: {
                  systemInstruction,
                  temperature: 0.7,
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('AI response timeout')), 7000)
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

    if (lower.includes('gtm') || lower.includes('tutup mulut') || lower.includes('susah makan')) {
      reply = `Halo Mama! Fase GTM memang sering bikin cemas, tapi Mama tidak sendirian ya. Bayi biasanya menolak makan karena bosan dengan aroma yang itu-itu saja atau butuh tekstur baru yang memicu rasa penasarannya.

Coba trik ini:
1. Taburkan 1 sdt **Kremesan Hati Ayam** atau **Kremesan Ayam Kampung** di atas bubur hangat sesaat sebelum disuapkan. Wangi kaldu alami dan sensasi 'kriuk lumer'-nya sering jadi pemantik si kecil mau buka mulut lagi!
2. Jika si kecil baru belajar makan, Mama bisa gunakan **Abon Ayam Kampung** atau **Abon Ikan Lele** yang teksturnya sehalus kapas.
3. Tetap terapkan *responsive feeding* tanpa memaksa ya Mama. Semangat terus!`;
    } else if (lower.includes('bb') || lower.includes('berat badan') || lower.includes('booster') || lower.includes('gemuk')) {
      reply = `Halo Mama! Untuk mengejar kenaikan berat badan (BB Booster), kunci utamanya adalah memperbanyak asupan protein hewani dan lemak sehat berkualitas tinggi.

Dua varian Teman Mama yang paling direkomendasikan untuk booster BB:
- **Kremesan Daging Sapi & Otak Sapi**: Mengandung kalori padat dari kaldu sumsum dan asam lemak esensial yang sangat mendukung pertumbuhan dan perkembangan sel saraf si kecil.
- **Kremesan Hati Ayam**: Sangat tinggi zat besi (Fe) heme yang cepat diserap tubuh, efektif mengembalikan nafsu makan dan mencegah anemia.

Cukup campurkan 1 sendok makan ke dalam menu karbohidrat si kecil setiap jadwal makan utama.`;
    } else if (lower.includes('simpan') || lower.includes('tahan') || lower.includes('kadaluarsa') || lower.includes('awet')) {
      reply = `Halo Mama! Produk Teman Mama diproses dengan pengeringan alami higienis dan penirisan minyak maksimal tanpa pengawet buatan.

Panduan penyimpanan:
1. **Setelah dibuka**: Tutup rapat kembali ziplock / toplesnya. Simpan di tempat sejuk, kering, dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk optimal.
2. Jika ingin lebih tahan lama dan tetap renyah, Mama juga bisa menyimpannya di dalam kulkas (chiller) dalam wadah kedap udara.
3. Jangan gunakan sendok basah saat mengambil taburan ya Mama.`;
    } else if (lower.includes('6 bulan') || lower.includes('awal') || lower.includes('tekstur') || lower.includes('baru mulai')) {
      reply = `Selamat memulai perjalanan MPASI si kecil ya Mama! Untuk usia 6 bulan yang baru mulai mengenal makanan padat:

- **Rekomendasi Utama**: **Abon Bayi Ayam Kampung** atau **Abon Ikan Lele**. Seratnya sehalus kapas dan langsung lumer di lidah tanpa risiko tersedak.
- **Jika ingin Kremesan**: Hancurkan sedikit kremesan dengan sendok atau aduk langsung ke bubur saring hangat agar melunak sempurna menjadi kuah kaldu kaya nutrisi. Varian **Kremesan Ikan Kembung** atau **Teri Nasi** sangat baik untuk pondasi awal Omega-3 dan Kalsium si kecil.`;
    } else {
      reply = `Halo Mama! Terima kasih sudah berkonsultasi dengan Teman Mama.

Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembangnya. Untuk mencukupi kebutuhan gizi harian, kami sarankan merotasi varian protein darat (seperti **Kremesan Hati Ayam** & **Daging Sapi**) dengan protein air (seperti **Kremesan Ikan Kembung** & **Teri Nasi**). 

Semua varian Teman Mama diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet. Ada kebutuhan khusus si kecil (seperti alergi atau target gizi) yang ingin Mama diskusikan lebih lanjut?`;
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
