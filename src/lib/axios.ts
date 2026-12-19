import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { toSnakeCase, toCamelCase } from './utils';
import { useScaStore, ScaChallenge, ScaErrorCode } from '@/store/scaStore';

interface ScaAuth {
  challengeId: string;
  pin: string;
  otp: string;
}

interface OriginalRequest {
  url?: string;
  method?: string;
  data?: unknown;
  params?: unknown;
}

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Second step of strong customer authentication (sent to the proxy, never as a browser header). */
    scaAuth?: ScaAuth;
    /** The request as written by the caller, before proxy wrapping (used to replay it). */
    __original?: OriginalRequest;
  }
}

const api = axios.create({
  baseURL: '/api/proxy', // Route all requests through proxy
  timeout: 15500,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    // Keep the caller's request so it can be replayed unchanged after SCA.
    config.__original = config.__original ?? {
      url: config.url,
      method: config.method,
      data: config.data,
      params: config.params,
    };

    let originalUrl = config.url || '';
    let method = config.method?.toUpperCase() || 'GET';

    // 1. Convert request parameters to snake_case
    if (config.params) {
      config.params = toSnakeCase(config.params);
    }

    // 2. Convert request body to snake_case
    if (config.data && !(config.data instanceof FormData)) {
      config.data = toSnakeCase(config.data);
    }

    // Append params to URL if they exist (for proxy compatibility)
    if (config.params) {
      const params = new URLSearchParams();
      Object.keys(config.params).forEach((key) => {
        if (config.params[key] !== undefined && config.params[key] !== null) {
          params.append(key, String(config.params[key]));
        }
      });
      const queryString = params.toString();
      if (queryString) {
        originalUrl += (originalUrl.includes('?') ? '&' : '?') + queryString;
      }
      config.params = undefined;
    }

    // Transform the request to proxy format
    config.method = 'POST';
    config.url = '';
    config.data = {
      endpoint: originalUrl,
      method: method,
      ...(method !== 'GET' && method !== 'HEAD' && config.data ? { body: config.data } : {}),
      headers: {},
      ...(config.scaAuth ? { sca: config.scaAuth } : {}),
    };

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    // 3. Convert response data recursively to camelCase
    if (response.data) {
      response.data = toCamelCase(response.data);
    }
    return response;
  },
  (error) => {
    // Convert error response payload keys to camelCase for client handling
    if (error.response?.data) {
      error.response.data = toCamelCase(error.response.data);
    }

    // Strong customer authentication: the payment is held until the user
    // confirms it with PIN + SMS code, then the same request is replayed.
    if (isScaRequired(error) && !error.config?.scaAuth && typeof window !== 'undefined') {
      return confirmAndReplay(error);
    }

    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        if (path !== '/login' && path !== '/get-started' && path !== '/forgot-password') {
          console.warn('Session expired. Redirecting to login...');
          localStorage.removeItem('account_type');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

const SCA_RETRYABLE: ScaErrorCode[] = ['SCA_INVALID_PIN', 'SCA_INVALID_CODE'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped API envelope
function scaCode(error: any): string | undefined {
  return error?.response?.data?.error?.code;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped API envelope
function isScaRequired(error: any): boolean {
  const code = scaCode(error);
  return error?.response?.status === 428 && (code === 'SCA_REQUIRED' || code === 'SCA_EXPIRED');
}

/**
 * Shows the confirmation dialog for a 428 answer and replays the original
 * request with the credentials. A wrong PIN or code keeps the dialog open on
 * the same challenge; an expired challenge comes back as a new 428 with a new
 * SMS. Cancelling rejects with ScaCancelledError (code SCA_CANCELLED).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Axios error
async function confirmAndReplay(error: any): Promise<AxiosResponse> {
  const original = (error.config as InternalAxiosRequestConfig).__original ?? {};
  const store = useScaStore.getState();
  let challenge: ScaChallenge = error.response.data.data;
  let lastError: ScaErrorCode = scaCode(error) === 'SCA_EXPIRED' ? 'SCA_EXPIRED' : null;

  for (;;) {
    const creds = await store.ask(challenge, lastError);
    try {
      const response = await api.request({
        url: original.url,
        method: original.method,
        data: original.data,
        params: original.params,
        scaAuth: { challengeId: challenge.challengeId, pin: creds.pin, otp: creds.otp },
      });
      useScaStore.getState().close();
      return response;
    } catch (retryError) {
      const e = retryError as AxiosError;
      const code = scaCode(e) as ScaErrorCode;
      if (isScaRequired(e)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped API envelope
        challenge = (e.response?.data as any).data;
        lastError = 'SCA_EXPIRED';
        continue;
      }
      if (SCA_RETRYABLE.includes(code)) {
        lastError = code;
        continue;
      }
      useScaStore.getState().close();
      throw retryError;
    }
  }
}

export default api;
