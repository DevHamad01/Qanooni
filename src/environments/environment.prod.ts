import { envFirebase, envGroqApiKey } from './env-values';

export const environment = {
  production: true,
  apiUrl: 'https://api.lawyer.ai/api',
  appName: 'Lawyer.ai',
  appVersion: '1.0.0',
  firebase: envFirebase,
  groq: {
    apiKey: envGroqApiKey
  }
};
