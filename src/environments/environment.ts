import { envApiUrl, envFirebase } from './env-values';

export const environment = {
  production: false,
  /** Relative by default: the Angular dev server proxies /api to the FastAPI backend (proxy.conf.json). */
  apiUrl: envApiUrl,
  appName: 'Qanoon AI',
  firebase: envFirebase,
};
