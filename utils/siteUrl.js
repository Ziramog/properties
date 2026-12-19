export const DEFAULT_SITE_URL = 'https://www.roggeroyroma.com';

const BARE_CANONICAL_HOSTS = new Map([
  ['roggeroyroma.com', 'https://www.roggeroyroma.com'],
]);

function isTemporaryHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app')
  );
}

/**
 * Normaliza un origen/URL al dominio oficial canónico.
 * Descarta hosts temporales (*.vercel.app, localhost, 127.0.0.1) para evitar
 * que se filtren en enlaces para compartir, sitemap, robots, canonical o JSON-LD.
 */
export function normalizeSiteUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (isTemporaryHost(host)) return '';
    if (BARE_CANONICAL_HOSTS.has(host)) {
      return BARE_CANONICAL_HOSTS.get(host);
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

export const SITE_URL =
  normalizeSiteUrl(process.env.NEXT_PUBLIC_DOMAIN) || DEFAULT_SITE_URL;

export function getCanonicalOrigin(candidateOrigin) {
  return normalizeSiteUrl(candidateOrigin) || SITE_URL;
}
