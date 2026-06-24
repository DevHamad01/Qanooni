import { envFirebase, envGroqApiKey } from './env-values';

export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  appName: 'Lawyer.ai',
  appVersion: '1.0.0',
  firebase: envFirebase,
  groq: {
    apiKey: envGroqApiKey
  }
};
