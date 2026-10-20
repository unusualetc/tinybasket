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
