import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pageTitle } from '../src/services/pageTitle.js'
import { linkTags } from '../scripts/link-tags.mjs'

test('a page title names the page, then what it is about, then the app', () => {
  assert.equal(pageTitle('Results', 'Seminar day feedback'), 'Results, Seminar day feedback, Voxera')
})

test('missing parts are left out, and no parts gives the front page title', () => {
  assert.equal(pageTitle('Share', undefined), 'Share, Voxera')
  assert.equal(pageTitle(), 'Voxera — Every voice matters.')
})

const content = (tags, key) => tags.find((tag) => (tag.attrs.property || tag.attrs.name) === key)?.attrs.content

test('a shared link has a title, a description and a described image', () => {
  const tags = linkTags('https://voxera.example/')
  for (const key of ['description', 'theme-color', 'og:title', 'og:type', 'og:description', 'og:image:alt']) assert.ok(content(tags, key), key)
  assert.equal(content(tags, 'og:url'), 'https://voxera.example/')
  assert.equal(content(tags, 'og:image'), 'https://voxera.example/social.png')
})

test('without a site address, no address is invented', () => {
  const tags = linkTags('')
  assert.equal(content(tags, 'og:url'), undefined)
  assert.equal(content(tags, 'og:image'), '/social.png')
})
