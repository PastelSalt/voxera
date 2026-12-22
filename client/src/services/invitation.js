// Invitations are written for the creator's own email app. Voxera sends none of them.
const EMAIL = /^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/

export function emailFrom(identifier) {
  const value = String(identifier ?? '').trim()
  return EMAIL.test(value) ? value : ''
}

export function invitationMail({ to = '', title, url, code, needsCode = false }) {
  const lines = ['Hello,', '', 'You are invited to answer “' + title + '”.', '', 'Open: ' + url]
  if (code) lines.push('Your code: ' + code, '', 'The code works until you send your answers. Please do not forward it.')
  else if (needsCode) lines.push('You will also need the code sent to you.')
  const query = 'subject=' + encodeURIComponent('Invitation: ' + title) + '&body=' + encodeURIComponent(lines.join('\r\n'))
  return 'mailto:' + encodeURIComponent(to).replace('%40', '@') + '?' + query
}
