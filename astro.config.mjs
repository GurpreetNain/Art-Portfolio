import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import site from './site.config.mjs';

export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('/og/') })],
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  image: {
    // Paintings are delicate: keep quality high when generating web versions.
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
  vite: {
    server: { fs: { allow: ['.'] } },
  },
});
