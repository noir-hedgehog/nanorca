import { expect, it } from 'vitest'
import { decodePins } from './home-pins'

it('restores existing message pins and distinct file locations without accepting malformed paths', () => {
  const message = {
    kind: 'message',
    sessionId: 'chat',
    messageId: 'reply',
    title: 'Release checklist'
  }
  const file = { kind: 'chatFile', path: '/docs/计划.md' }
  const position = { ...file, line: 12, column: 4 }
  const windows = { kind: 'chatFile', path: 'C:\\docs\\Plan.md', line: 20 }
  const local = { kind: 'file', path: '/docs/Plan.md' }
  const link = { kind: 'link', url: 'https://example.org/', title: 'Docs' }
  const stored = JSON.stringify([
    message,
    local,
    link,
    file,
    position,
    position,
    windows,
    { kind: 'chatFile', path: '../Plan.md' },
    { kind: 'chatFile', path: 'https://example.com/Plan.md' },
    { ...file, line: -1 },
    { ...file, column: 2 }
  ])
  expect(decodePins(stored)).toEqual([message, local, link, file, position, windows])
})
