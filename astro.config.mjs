import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Site estático: o Cloudflare Pages roda `npm run build` e publica a pasta dist.
// As funções em /functions (eventos) rodam na própria Cloudflare.
export default defineConfig({
  // Endereço usado no Google e nas prévias de link. Na Cloudflare, a prévia usa o próprio endereço .pages.dev.
  site: process.env.SITE_URL || process.env.CF_PAGES_URL || 'https://oticakairos.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: p => !/\/(admin|favoritos|404)\//.test(p) })],
});
