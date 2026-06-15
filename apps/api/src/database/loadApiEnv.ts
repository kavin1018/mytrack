import path from 'path';
import fs from 'fs';

let apiDotenvLoaded = false;

/**
 * Load `apps/api/.env` with `override: true` so DB passwords and other values
 * are not left in a truncated/wrong form from an earlier parser (e.g. Next
 * `loadEnvConfig` from repo root, or `$` / `#` edge cases).
 *
 * Call once before reading `process.env` for Knex (safe to call multiple times).
 */
export function loadApiDotenv(): void {
  if (apiDotenvLoaded) return;
  apiDotenvLoaded = true;

  const candidates = [
    path.resolve(process.cwd(), 'apps/api/.env'),
    path.resolve(process.cwd(), '.env'),
    // apps/api/src/database -> ../../.env
    path.resolve(__dirname, '../../.env'),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      require('dotenv').config({ path: p, override: true });
      break;
    }
  }
}

/** Strip wrapping quotes from .env values: `'user'` → `user` */
export function envUnquote(s: string | undefined | null): string {
  const t = String(s ?? '').trim();
  if (t.length >= 2) {
    const q = t[0];
    if ((q === "'" || q === '"') && t[t.length - 1] === q) {
      return t.slice(1, -1).trim();
    }
  }
  return t;
}
