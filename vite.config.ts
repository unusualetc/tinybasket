import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function googleVerificationPlugin(): Plugin {
  return {
    name: 'google-site-verification-meta',
    transformIndexHtml(html) {
      const token = (
        process.env.GOOGLE_SITE_VERIFICATION ||
        process.env.VITE_GOOGLE_SITE_VERIFICATION ||
        ''
      ).trim();
      if (!token || html.includes('name="google-site-verification"')) {
        return html;
      }
      const escaped = token.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      return html.replace(
        '</head>',
        `    <meta name="google-site-verification" content="${escaped}" />\n  </head>`
      );
    },
  };
}

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [react(), tailwindcss(), googleVerificationPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    ssr: isSsrBuild ? { noExternal: true } : undefined,
    build: isSsrBuild
      ? undefined
      : {
          rollupOptions: {
            output: {
              manualChunks(id) {
                if (
                  id.includes('node_modules/react-dom') ||
                  id.includes('node_modules/react/')
                ) {
                  return 'react-vendor';
                }
                if (id.includes('node_modules/motion')) {
                  return 'motion-vendor';
                }
                if (id.includes('node_modules/lucide-react')) {
                  return 'lucide-vendor';
                }
              },
            },
          },
        },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
