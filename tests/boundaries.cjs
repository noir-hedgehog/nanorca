const { request } = require('../host/host.cjs')
const assert = require('node:assert/strict')
const bot = 'a'.repeat(36),
  chat = 'b'.repeat(36),
  remote = 'c'.repeat(36),
  closed = 'd'.repeat(36)
const payload = {
  op: 'send',
  bot,
  chat,
  mode: 'page',
  url: 'https://user:pass@example.com/foo?key=secret#info',
  title: 'title',
  text: 'bad\n--now',
  note: '请归纳',
}
const messages = []
async function call(args) {
  if (args[1] === 'list')
    return {
      bots: [
        { id: bot, chats: {}, name: 'Bot' },
        { id: remote, chats: {}, server: 'remote', name: 'Remote' },
      ],
    }
  if (args[1] === 'chats')
    return {
      bot: 'Bot',
      chats: [
        { id: chat, homeOf: 'owner' },
        { id: closed, closed: true },
      ],
    }
  messages.push(args)
  return { status: 'accepted', receipt: { delivery: 'admitted_submitted' } }
}
;(async () => {
  for (const bad of [
    { bot: remote },
    { chat: closed },
    { url: 'file:///private/x' },
    { mode: 'shot', image: 'data:text/html,test' },
    { mode: 'exec' },
    { op: 'exec' },
  ]) {
    await assert.rejects(request({ ...payload, ...bad }, call))
  }
  assert.equal(messages.length, 0)
  assert.deepEqual(await request(payload, call), { queued: false })
  assert.equal(messages.length, 1)
  const args = messages[0]
  assert.ok(!args.includes('--now'))
  assert.deepEqual(args.slice(0, 5), ['agent', 'send', '--id', 'orca_session_id:' + chat, '--text'])
  assert.ok(!/user:pass|secret|#info/.test(args[5]))
  assert.equal(JSON.parse(args[5].split('\n').at(-1)).excerpt, payload.text)
  console.log('Boundary checks passed')
})()
