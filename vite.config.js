import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import pkg from './package.json' with { type: 'json' };

const RAW_BASE = 'https://raw.githubusercontent.com/NemoKing1210/flicksbar-plus/main';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'terser',
    terserOptions: {
      compress: { passes: 2, pure_getters: true },
      mangle: true,
      format: { comments: false },
    },
    cssMinify: true,
    target: 'es2020',
    reportCompressedSize: true,
  },
  esbuild: {
    legalComments: 'none',
  },
  plugins: [
    monkey({
      entry: 'src/main.js',
      userscript: {
        name: 'Flicksbar Plus',
        namespace: 'https://github.com/NemoKing1210/flicksbar-plus',
        version: pkg.version,
        description: {
          '': 'Adds a mirror link to Kinopoisk film, series and cartoon pages',
          ru: 'Добавляет ссылку на зеркало на страницы фильмов, сериалов и мультфильмов Кинопоиска',
        },
        author: 'NemoKing1210',
        tag: ['kinopoisk', 'userscript', 'kinokino', 'flicksbar'],
        homepageURL: 'https://github.com/NemoKing1210/flicksbar-plus',
        supportURL: 'https://github.com/NemoKing1210/flicksbar-plus/issues',
        updateURL: `${RAW_BASE}/flicksbar-plus.user.js`,
        downloadURL: `${RAW_BASE}/flicksbar-plus.user.js`,
        license: 'MIT',
        icon: `${RAW_BASE}/assets/icon.svg`,
        match: ['https://www.kinopoisk.ru/*', 'https://kinopoisk.ru/*'],
        grant: ['GM_getValue', 'GM_setValue', 'GM_registerMenuCommand'],
        'run-at': 'document-start',
        noframes: true,
      },
      server: {
        prefix: 'dev:',
      },
      build: {
        fileName: 'flicksbar-plus.user.js',
        metaFileName: true,
        // The default injector references GM_addStyle, which would add an
        // extra grant; build the style node instead. This function is
        // stringified into the bundle, so it must stay self-contained. A
        // manager can inject before <html> exists: defer the append to
        // DOMContentLoaded instead of dereferencing a null root.
        cssSideEffects: () => (css) => {
          const style = document.createElement('style');
          style.setAttribute('data-fp-ui', '');
          style.textContent = css;
          const root = document.head || document.documentElement;
          if (root) {
            root.append(style);
            return;
          }
          document.addEventListener('DOMContentLoaded', () => {
            (document.head || document.documentElement).append(style);
          }, { once: true });
        },
      },
    }),
  ],
});
