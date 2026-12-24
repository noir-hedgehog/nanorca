const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  crypto = require('node:crypto')
const support = path.join(os.homedir(), 'Library/Application Support'),
  dest = path.join(support, 'nanorca Browser')
const name = 'app.nanorca.browser',
  id = fs.readFileSync('host/id', 'utf8').trim()
const manifest = require('./extension/manifest.json')
const actual = crypto
  .createHash('sha256')
  .update(Buffer.from(manifest.key, 'base64'))
  .digest('hex')
  .slice(0, 32)
  .replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)))
if (actual !== id) throw Error('扩展 ID 校验失败。')
const config = {
  name,
  description: 'nanorca Browser · local bridge',
  path: path.join(dest, 'host/run'),
  type: 'stdio',
  allowed_origins: ['chrome-extension://' + id + '/'],
}
const files = ['Google/Chrome', 'Microsoft Edge'].map((b) =>
  path.join(support, b, 'NativeMessagingHosts', name + '.json'),
)
const marker = path.join(dest, '.nanorca-browser')
if (
  fs.existsSync(dest) &&
  (fs.lstatSync(dest).isSymbolicLink() || !fs.existsSync(marker) || fs.readFileSync(marker, 'utf8') !== id)
)
  throw Error('目标目录已存在，未更改。')
for (const file of files)
  if (
    fs.existsSync(file) &&
    (fs.lstatSync(file).isSymbolicLink() || fs.readFileSync(file, 'utf8') !== JSON.stringify(config))
  )
    throw Error('已有其他同名桥接，未更改。')
if (process.argv[2] === '--remove') {
  for (const file of files) if (fs.existsSync(file)) fs.unlinkSync(file)
  if (fs.existsSync(marker)) {
    for (const folder of ['host', 'extension'])
      fs.rmSync(path.join(dest, folder), { recursive: true, force: true })
    fs.unlinkSync(marker)
    if (!fs.readdirSync(dest).length) fs.rmdirSync(dest)
  }
  console.log('已移除本机桥接及安装副本。请在浏览器移除扩展。已有截图会保留。')
} else {
  fs.mkdirSync(dest, { recursive: true, mode: 0o700 })
  fs.writeFileSync(marker, id, { mode: 0o600 })
  for (const folder of ['host', 'extension']) {
    const out = path.join(dest, folder)
    fs.mkdirSync(out, { recursive: true, mode: 0o700 })
    if (fs.lstatSync(out).isSymbolicLink()) throw Error('请检查安装目录。')
    for (const f of fs.readdirSync(folder)) {
      if (f.startsWith('.')) continue
      const file = path.join(out, f),
        src = path.join(folder, f)
      if (!fs.lstatSync(src).isFile()) throw Error('安装文件异常。')
      const tmp = file + '.' + crypto.randomUUID()
      fs.copyFileSync(src, tmp, fs.constants.COPYFILE_EXCL)
      fs.chmodSync(tmp, ['tab', 'run'].includes(f) ? 0o700 : 0o600)
      fs.renameSync(tmp, file)
    }
  }
  for (const file of files) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(config), { flag: 'wx', mode: 0o600 })
  }
  console.log(
    '已注册本机桥接。请在 Chrome 或 Edge 的扩展管理页加载以下文件夹：\n' + path.join(dest, 'extension'),
  )
}
