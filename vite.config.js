import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// npm run build: the website in dist/, where the menu comes first and voices and music follow.
// npm run build:one: everything in one dist-one/index.html, which opens with a double-click.
// cssMinify stays off: the minifier turns "semi-condensed" in the font shorthand into 87.5%, which browsers refuse
const early = { // the models are fetched together with the code, not after it
  name: 'early', transformIndexHtml: { order: 'post', handler: (html, { bundle }) => Object.keys(bundle || {}).filter((n) => /pack-.*\.js$/.test(n)).map((n) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${n}` }, injectTo: 'head' })) },
};
export default defineConfig(({ mode }) => ({ base: './', plugins: mode === 'one' ? [viteSingleFile()] : [early], server: { port: 5199 }, build: { outDir: mode === 'one' ? 'dist-one' : 'dist', target: 'es2022', cssMinify: false, chunkSizeWarningLimit: 9000 } }));
