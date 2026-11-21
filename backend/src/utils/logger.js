// Structured JSON logger. Never log secrets, passwords or tokens.
const REDACT = /pass|token|secret|authorization|cookie/i;

const clean = (meta) =>
  Object.fromEntries(Object.entries(meta ?? {}).map(([k, v]) => [k, REDACT.test(k) ? '[redacted]' : v]));

const write = (level, message, meta) => {
  if (process.env.NODE_ENV === 'test' && level !== 'error') return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...clean(meta) });
  (level === 'error' ? process.stderr : process.stdout).write(line + '\n');
};

export const logger = {
  info: (m, meta) => write('info', m, meta),
  warn: (m, meta) => write('warn', m, meta),
  error: (m, meta) => write('error', m, meta),
};
