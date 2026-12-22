import assert from 'node:assert/strict'
import test from 'node:test'
import { emailFrom, invitationMail } from '../src/services/invitation.js'

const read = (link) => {
  const [address, query] = link.slice('mailto:'.length).split('?')
  return { address, ...Object.fromEntries(query.split('&').map((part) => part.split('=').map(decodeURIComponent))) }
}
const invite = { title: 'Course Review', url: 'https://voxera.test/a/course' }

test('an identifier that is an email address becomes the recipient', () => {
  assert.equal(emailFrom(' ana@example.edu '), 'ana@example.edu')
  assert.equal(emailFrom('student-01'), '')
  assert.equal(emailFrom(undefined), '')
  // Nothing typed as an identifier may add headers of its own.
  assert.equal(emailFrom('a@example.edu?bcc=x@evil.test'), '')
  assert.equal(emailFrom('a@example.edu,b@example.edu'), '')
})

test('the message carries the link and the code, addressed to one person', () => {
  const mail = read(invitationMail({ ...invite, to: 'ana@example.edu', code: 'abc&123', needsCode: true }))
  assert.equal(mail.address, 'ana@example.edu')
  assert.equal(mail.subject, 'Invitation: Course Review')
  assert.match(mail.body, /answer “Course Review”/)
  assert.match(mail.body, /Open: https:\/\/voxera\.test\/a\/course/)
  assert.match(mail.body, /Your code: abc&123/)
  assert.match(mail.body, /do not forward/i)
})

test('without a code it says whether one is still needed', () => {
  const open = read(invitationMail(invite))
  assert.equal(open.address, '')
  assert.doesNotMatch(open.body, /code/i)
  assert.match(read(invitationMail({ ...invite, needsCode: true })).body, /You will also need the code sent to you/)
})
