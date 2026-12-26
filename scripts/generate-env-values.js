/**
 * Generates src/environments/env-values.ts from the repo-root .env.
 * Only PUBLIC client configuration belongs here (Firebase web config, API URL).
 * Secrets such as GROQ_API_KEY are used by the backend only and are never shipped to the browser.
 */
const fs = require('fs');
const path = require('path');

const envPath = path.resolve(__dirname, '..', '.env');
const outputPath = path.resolve(__dirname, '..', 'src', 'environments', 'env-values.ts');

function parseDotEnv(content) {
  const vars = {};
  for (const line of content.split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    vars[key] = line.slice(index + 1).trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  }
  return vars;
}

const vars = fs.existsSync(envPath) ? parseDotEnv(fs.readFileSync(envPath, 'utf8')) : {};
if (!fs.existsSync(envPath)) {
  console.warn('[generate-env-values] .env not found — Firebase disabled, app runs in guest mode.');
}
const v = (key, fallback = '') => JSON.stringify(vars[key] || fallback);

const output = `/* Generated from .env by scripts/generate-env-values.js — do not edit or commit. */

export const envFirebase = {
  apiKey: ${v('FIREBASE_API_KEY')},
  authDomain: ${v('FIREBASE_AUTH_DOMAIN')},
  projectId: ${v('FIREBASE_PROJECT_ID')},
  storageBucket: ${v('FIREBASE_STORAGE_BUCKET')},
  messagingSenderId: ${v('FIREBASE_MESSAGING_SENDER_ID')},
  appId: ${v('FIREBASE_APP_ID')},
  measurementId: ${v('FIREBASE_MEASUREMENT_ID')},
};

export const envApiUrl = ${v('API_URL', '/api')};
`;

fs.writeFileSync(outputPath, output, 'utf8');
console.log(`[generate-env-values] Wrote ${path.relative(process.cwd(), outputPath)}`);
