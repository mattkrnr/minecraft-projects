// Locks and unlocks the password-protected project.
//   VAULT_PASSWORD=... node scripts/vault.mjs unlock   writes its source files to private/ (never committed)
//   VAULT_PASSWORD=... node scripts/vault.mjs lock     builds private/ back into vault.json
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { seal, open } from '../vault.js';
const password = process.env.VAULT_PASSWORD, dir = new URL('../private/', import.meta.url), file = new URL('../vault.json', import.meta.url);
if (!password) throw new Error('Set VAULT_PASSWORD');
if (process.argv[2] === 'unlock') {
  const { files } = await open(JSON.parse(await readFile(file, 'utf8')), password); await mkdir(dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) if (/^[\w-]+\.m?js$/.test(name)) await writeFile(new URL(name, dir), text);
  console.log('Wrote', Object.keys(files).join(', '));
} else if (process.argv[2] === 'lock') {
  const { project, tabs } = await import(new URL('info.js', dir)), { buildBomb } = await import(new URL('bomb.js', dir));
  const files = {}; for (const n of await readdir(dir)) files[n] = await readFile(new URL(n, dir), 'utf8');
  await writeFile(file, JSON.stringify(await seal({ project, tabs, model: buildBomb().toJSON(), files }, password)) + '\n'); console.log('Wrote vault.json');
} else throw new Error('Use lock or unlock');
