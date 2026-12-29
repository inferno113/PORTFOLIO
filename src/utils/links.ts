/**
 * Only https:, mailto: and same-site relative links are allowed through, so a
 * bad value in the data files can never become a javascript: URL.
 */
export function safeHref(url: string): string | undefined {
  if (url.startsWith('./')) return url;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'mailto:' ? url : undefined;
  } catch {
    return undefined;
  }
}

export const isExternal = (url: string): boolean => url.startsWith('https:');
