import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained dist/index.html, so the game opens with a double-click.
// cssMinify stays off: the minifier turns "semi-condensed" in the font shorthand into 87.5%, which browsers refuse
export default defineConfig({ base: './', plugins: [viteSingleFile()], server: { port: 5199 }, build: { target: 'es2022', cssMinify: false } });
