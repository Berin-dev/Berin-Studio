import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function parseEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    const key = t.slice(0, i).trim();
    if (process.env[key] !== undefined) continue;
    let val = t.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

/** Load root .env when berin-mcp started without shell env (dev-mesh / Start-Process). */
export function loadProjectEnv(): void {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  parseEnvFile(path.join(root, '.env'));
  parseEnvFile(path.join(root, 'web', '.env.local'));
}
