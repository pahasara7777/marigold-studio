import axios from 'axios';

// Access token lives in memory only (never localStorage) so XSS cannot read it.
// The refresh token is an HttpOnly cookie managed by the server.
let accessToken = null;
let onAuthLost = () => {};
export const setAccessToken = (t) => { accessToken = t; };
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

export const http = axios.create({ baseURL: '/api/v1', withCredentials: true, timeout: 15000 });

http.interceptors.request.use((cfg) => {
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
  return cfg;
});

let refreshing = null; // single-flight: concurrent 401s share one refresh call

export async function refreshSession() {
  refreshing ??= axios
    .post('/api/v1/auth/refresh', null, { withCredentials: true, timeout: 15000 })
    .then((r) => { accessToken = r.data.data.accessToken; return r.data.data; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

const SAFE = new Set(['get', 'head']);
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

http.interceptors.response.use(
  (r) => r,
  async (error) => {
    const cfg = error.config;
    // 1) Expired access token: refresh once, then replay the request.
    if (error.response?.status === 401 && cfg && !cfg._retried && !NO_REFRESH.some((p) => cfg.url?.includes(p))) {
      cfg._retried = true;
      try {
        await refreshSession();
        return http(cfg);
      } catch {
        accessToken = null;
        onAuthLost();
      }
    }
    // 2) Network failure / timeout: retry safe (idempotent) requests with backoff.
    if (!error.response && cfg && SAFE.has((cfg.method || 'get').toLowerCase())) {
      cfg._net = (cfg._net || 0) + 1;
      if (cfg._net <= 2) {
        await new Promise((r) => setTimeout(r, 400 * 2 ** cfg._net));
        return http(cfg);
      }
    }
    return Promise.reject(error);
  }
);

/** Normalises any thrown value into { message, code, fields }. */
export function parseError(err) {
  if (!err.response) {
    return { message: err.code === 'ECONNABORTED' ? 'The request timed out. Please try again.' : 'Cannot reach the server. Check your connection.', code: 'NETWORK', fields: {} };
  }
  const d = err.response.data || {};
  const fields = Object.fromEntries((d.details || []).map((x) => [x.field, x.message]));
  return { message: d.message || 'Something went wrong', code: d.errorCode, fields, status: err.response.status };
}

export const unwrap = (p) => p.then((r) => r.data);
