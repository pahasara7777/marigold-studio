import { useCallback, useEffect, useRef, useState } from 'react';
import { parseError } from '../api/client.js';

/** Fetch helper with loading / error / data and race-safe reloads. */
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const seq = useRef(0);
  const run = useCallback(() => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return fn()
      .then((res) => { if (id === seq.current) setState({ data: res, loading: false, error: null }); })
      .catch((err) => { if (id === seq.current) setState({ data: null, loading: false, error: parseError(err) }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); return () => { seq.current++; }; }, [run]);
  return { ...state, reload: run };
}

/** Debounce a fast-changing value (search boxes). */
export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Run an async action with a busy flag. Errors are returned, not thrown. */
export function useAction(fn) {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (...args) => {
    setBusy(true);
    try { return { ok: true, data: await fn(...args) }; }
    catch (e) { return { ok: false, error: parseError(e) }; }
    finally { setBusy(false); }
  }, [fn]);
  return [run, busy];
}
