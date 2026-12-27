import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained dist/index.html, so the game opens with a double-click.
export default defineConfig({ base: './', plugins: [viteSingleFile()], server: { port: 5199 }, build: { target: 'es2022' } });
