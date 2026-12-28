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
  for (const bad of [{ chat: closed }, { bot: remote }])
    await assert.rejects(request({ op: 'history', bot, chat, ...bad }, call))
  await assert.rejects(
    request({ op: 'send', mode: 'chat', bot, chat, note: 'test', control: true }, call),
  )
  assert.equal(messages.length, 1)
  const read = (id) => async (a) =>
    a[1] === 'read'
      ? {
          kind: 'chat',
          orcaSessionId: id,
          state: 'working',
          entries: [
            { kind: 'tool', text: 'private' },
            { kind: 'message', role: 'system', text: 'private' },
            { kind: 'message', role: 'user', text: args[5] },
            { kind: 'message', role: 'assistant', text: '<img src=x>' },
          ],
        }
      : call(a)
  await assert.rejects(request({ op: 'history', bot, chat }, read(remote)))
  const history = await request({ op: 'history', bot, chat }, read(chat))
  assert.equal(history.working, true)
  assert.deepEqual(history.messages, [
    { role: 'user', text: '请归纳\n〔附网页资料〕' },
    { role: 'assistant', text: '<img src=x>' },
  ])
  await request({ ...payload, mode: 'chat' }, call)
  assert.equal(messages.at(-1)[5], payload.note)
  console.log('Boundary checks passed')
})()
