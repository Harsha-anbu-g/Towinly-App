const PUBLIC = new Set([
  '(auth)',
  'index',
  'how-it-works',
  'guide',
  'feedback',
  'game',
  'language',
  'privacy',
  'terms',
  'support',
  'delete-account',
  '+not-found',
  '_sitemap',
]);

/** Whether a page can be read without an account, from expo-router's segments. */
export function isPublicRoute(segments) {
  return !segments?.length || PUBLIC.has(segments[0]);
}
