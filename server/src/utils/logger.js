/**
 * Minimal console logger with timestamps and levels. Kept dependency-free on
 * purpose; can be swapped for pino/winston later without touching callers.
 */
const silent = process.env.NODE_ENV === 'test';

const write = (level, stream) => (message) => {
  if (silent) return;
  stream(`[${new Date().toISOString()}] ${level.padEnd(5)} ${message}`);
};

export const logger = {
  info: write('INFO', console.log),
  warn: write('WARN', console.warn),
  error: write('ERROR', console.error),
};
