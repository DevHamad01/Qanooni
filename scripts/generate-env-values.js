const fs = require('fs');
const path = require('path');

const envPath = path.resolve(__dirname, '..', '.env');
const outputPath = path.resolve(__dirname, '..', 'src', 'environments', 'env-values.ts');

function parseDotEnv(content) {
  return content
    .split(/\r?\n/)
    .filter((line) => line && !line.trim().startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      if (index === -1) return null;
      const key = line.slice(0, index).trim();
      const rawValue = line.slice(index + 1).trim();
      const value = rawValue.replace(/^"(.*)"$/, '$1').replace(/^\'(.*)\'$/, '$1');
      return { key, value };
    })
    .filter(Boolean)
    .reduce((acc, entry) => {
      acc[entry.key] = entry.value;
      return acc;
    }, {});
}

function getEnvValue(vars, key, fallback) {
  return vars[key] || fallback;
}

function buildOutput(vars) {
  return `/* This file is generated from .env. Do not commit sensitive values. */

export const envFirebase = {
  apiKey: '${getEnvValue(vars, 'FIREBASE_API_KEY', 'YOUR_FIREBASE_API_KEY')}',
  authDomain: '${getEnvValue(vars, 'FIREBASE_AUTH_DOMAIN', 'YOUR_FIREBASE_AUTH_DOMAIN')}',
  projectId: '${getEnvValue(vars, 'FIREBASE_PROJECT_ID', 'YOUR_FIREBASE_PROJECT_ID')}',
  storageBucket: '${getEnvValue(vars, 'FIREBASE_STORAGE_BUCKET', 'YOUR_FIREBASE_STORAGE_BUCKET')}',
  messagingSenderId: '${getEnvValue(vars, 'FIREBASE_MESSAGING_SENDER_ID', 'YOUR_FIREBASE_MESSAGING_SENDER_ID')}',
  appId: '${getEnvValue(vars, 'FIREBASE_APP_ID', 'YOUR_FIREBASE_APP_ID')}',
  measurementId: '${getEnvValue(vars, 'FIREBASE_MEASUREMENT_ID', 'YOUR_FIREBASE_MEASUREMENT_ID')}',
};

export const envGroqApiKey = '${getEnvValue(vars, 'GROQ_API_KEY', 'your_groq_api_key_here')}';
`;
}

function main() {
  let envVars = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    envVars = parseDotEnv(content);
  } else {
    console.warn('[generate-env-values] .env file not found. Using placeholder values.');
  }

  const output = buildOutput(envVars);
  fs.writeFileSync(outputPath, output, 'utf8');
  console.log(`[generate-env-values] Wrote ${outputPath}`);
}

main();
