import { isPlatformBrowser } from '@angular/common';

const isNode = typeof window === 'undefined';
const windowObj: any = isNode ? { localStorage: new Map() } : window;
const storage = windowObj.localStorage;

export const toSnakeCase = (str: string) => {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
};

export const getAppParamValue = (
  paramName: string,
  options: { defaultValue?: string; removeFromUrl?: boolean } = {}
): string | null => {
  if (isNode) {
    return options.defaultValue || null;
  }
  
  // TODO: Consider renaming this storage key prefix for your own app identity
  const storageKey = `myapp_${toSnakeCase(paramName)}`;
  const urlParams = new URLSearchParams(window.location.search);
  const searchParam = urlParams.get(paramName);
  
  if (options.removeFromUrl) {
    urlParams.delete(paramName);
    const newUrl = `${window.location.pathname}${
      urlParams.toString() ? `?${urlParams.toString()}` : ''
    }${window.location.hash}`;
    window.history.replaceState({}, document.title, newUrl);
  }
  
  if (searchParam) {
    storage.setItem(storageKey, searchParam);
    return searchParam;
  }
  
  if (options.defaultValue) {
    storage.setItem(storageKey, options.defaultValue);
    return options.defaultValue;
  }
  
  const storedValue = storage.getItem(storageKey);
  if (storedValue) {
    return storedValue;
  }
  return null;
};

const getAppParams = () => {
  if (getAppParamValue('clear_access_token') === 'true') {
    storage.removeItem('app_access_token');
    storage.removeItem('token');
  }
  
  return {
    appId: getAppParamValue('app_id', { defaultValue: 'your_app_id' }),
    token: getAppParamValue('access_token', { removeFromUrl: true }),
    fromUrl: getAppParamValue('from_url', { defaultValue: !isNode ? window.location.href : '' }),
    appBaseUrl: getAppParamValue('app_base_url', { defaultValue: 'http://localhost:3000' }),
    // TODO: Add your application configuration variables here instead.
  };
};

export const appParams = {
  ...getAppParams()
};
