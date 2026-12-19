import fs from 'fs';
import path from 'path';
import process from 'process';
import os from 'os';

const PLUGIN_ID = 'obsidian-simple-calendar';
const REQUIRED = ['main.js', 'manifest.json', 'styles.css'];

function resolveVault(arg) {
  if (arg) return path.resolve(arg);
  if (process.env.OBSIDIAN_VAULT) return path.resolve(process.env.OBSIDIAN_VAULT);
  const cfg = path.join(os.homedir(), '.obsidian', 'obsidian.json');
  if (fs.existsSync(cfg)) {
    try {
      const data = JSON.parse(fs.readFileSync(cfg, 'utf8'));
      const entries = Object.values(data.vaults ?? {});
      const open = entries.find((v) => v.open) ?? entries[0];
      if (open?.path) return path.resolve(open.path);
    } catch {
      /* fall through to usage message */
    }
  }
  return null;
}

const vault = resolveVault(process.argv[2]);
if (!vault) {
  console.error('Usage: npm run deploy -- /path/to/vault   (or set OBSIDIAN_VAULT)');
  process.exit(1);
}

const distDir = path.join(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  console.error('dist/ is missing — run `npm run build` first.');
  process.exit(1);
}

const missing = REQUIRED.filter((f) => !fs.existsSync(path.join(distDir, f)));
if (missing.length > 0) {
  console.error(`dist/ is incomplete (missing: ${missing.join(', ')}) — run \`npm run build\` first.`);
  process.exit(1);
}

const target = path.join(vault, '.obsidian', 'plugins', PLUGIN_ID);
fs.mkdirSync(target, { recursive: true });
for (const file of REQUIRED) {
  fs.copyFileSync(path.join(distDir, file), path.join(target, file));
}

console.log(`Deployed ${PLUGIN_ID} to ${target}`);
console.log('Reload Obsidian (or toggle the plugin off/on) to pick up the changes.');