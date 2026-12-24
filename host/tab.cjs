const net = require('node:net'),
  path = require('node:path'),
  os = require('node:os')
const [key, cmd, ref] = process.argv.slice(2)
const chat = process.env.ORCA_AGENT_SESSION_ID
if (!chat || !/^[a-f0-9]{24}$/.test(key) || !['read', 'up', 'down', 'click'].includes(cmd)) {
  console.error('需要原 nanorca 会话。用法：tab <授权编号> read|up|down|click [编号]')
  process.exit(1)
}
const s = net.connect(path.join(os.homedir(), '.nanorca-browser', key + '.sock'))
let replied = false
s.on('connect', () => s.write(JSON.stringify({ chat, cmd, ref: Number(ref) }) + '\n'))
s.on('data', (d) => {
  replied = true
  process.stdout.write(d)
})
s.on('error', () => s.destroy())
s.setTimeout(35000, () => s.destroy())
s.on('close', () => {
  if (!replied) {
    console.error('页面授权不可用、忙碌或已过期。')
    process.exitCode = 1
  }
})
