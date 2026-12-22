// What a chat or social app shows when a link to Voxera is shared. Added to index.html at build time.
const TITLE = 'Voxera — Every voice matters.'
const DESCRIPTION = 'Ask your group for feedback without putting names on the answers.'

export function linkTags(siteUrl) {
  const site = (siteUrl || '').replace(/\/+$/, '')
  const meta = (key, value, content) => ({ tag: 'meta', attrs: { [key]: value, content }, injectTo: 'head' })
  return [
    meta('name', 'description', DESCRIPTION),
    meta('name', 'theme-color', '#17204D'),
    meta('property', 'og:title', TITLE),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:description', DESCRIPTION),
    meta('property', 'og:image', site + '/social.png'),
    meta('property', 'og:image:alt', 'Voxera: a question on a ballot, with a stub saying who is asking.'),
    ...(site ? [meta('property', 'og:url', site + '/')] : []),
  ]
}
