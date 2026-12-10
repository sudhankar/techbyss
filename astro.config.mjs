import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://techbyss.pages.dev',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
  },
});
