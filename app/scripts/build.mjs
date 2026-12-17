// Builds the app's web folder (www) from the game in ../beta, so the game
// runs from inside the app (offline, fast), and bundles the purchase bridge.
// Run with: npm run build   (then: npx cap sync ios)
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..'), repo = join(app, '..'), www = join(app, 'www');
// The game uses addresses under /space-game/ (its website path), so the files
// keep that layout inside the app.
const site = join(www, 'space-game');
rmSync(www, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
for (const part of ['beta', 'assets', 'manifest.webmanifest']) {
  if (existsSync(join(repo, part))) cpSync(join(repo, part), join(site, part), { recursive: true });
}
// The game opens straight into the campaign.
writeFileSync(join(www, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0;background:#000}</style><script>location.replace('/space-game/beta/index.html?campaign')</script>`);
// The purchase bridge, as one plain script loaded before the game.
await build({ entryPoints: [join(app, 'src/bridge.js')], bundle: true, format: 'iife', minify: true, outfile: join(site, 'beta/app-bridge.js'), target: 'safari15' });
const page = join(site, 'beta/index.html');
let html = readFileSync(page, 'utf8');
if (!html.includes('app-bridge.js')) html = html.replace('<script type="module"', '<script src="beta/app-bridge.js"></script>\n        <script type="module"');
writeFileSync(page, html);
console.log('Built www/ for the app.');
