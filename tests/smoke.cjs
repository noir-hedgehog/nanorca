const { chromium } = require('playwright')
const http = require('node:http'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { execFile } = require('node:child_process')
const base = path.resolve(__dirname, '..'),
  tmp = fs.mkdtempSync('/tmp/nb-')
const ext = process.env.TEST_EXTENSION || path.join(base, 'extension')
const id = fs.readFileSync(base + '/host/id', 'utf8').trim(),
  real = process.argv.includes('--live-list')
const bin = '/Applications/Orca Slim.app/Contents/MacOS/Orca Slim'
const profile = tmp + '/profile',
  host = tmp + '/host',
  chat = 'a'.repeat(36)
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(
    '<title>示例文档 · nanorca</title><h1>海边的工作台</h1><main><p>这是一个隔离的网页，专门用来测试浏览器插件的快照、选区和临时协作。</p><button onclick="document.title=\'clicked\'">展开说明</button><input type=password><div style="height:2200px"></div>页尾</main>',
  )
})
function command(key, ...args) {
  return new Promise((resolve) =>
    execFile(
      host + '/tab',
      [key, ...args],
      { env: { HOME: tmp, ORCA_AGENT_SESSION_ID: chat, PATH: '/bin:/usr/bin' } },
      (e, o) => resolve(e ? 'blocked' : o.trim()),
    ),
  )
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  let ctx
  try {
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    fs.mkdirSync(profile + '/NativeMessagingHosts', { recursive: true })
    fs.cpSync(process.env.TEST_HOST || base + '/host', host, { recursive: true })
    if (!real) {
      fs.writeFileSync(
        host + '/run',
        fs
          .readFileSync(host + '/run', 'utf8')
          .replace('cd "$HOME"', 'export HOME="' + tmp + '"\ncd "$HOME"'),
      )
      fs.writeFileSync(
        host + '/cli.cjs',
        `
  const fs=require('fs'), args=JSON.parse(fs.readFileSync(0,'utf8'))
  let result
  if(args[1]==='list') result={bots:[{id:'b'.repeat(36),name:'Demo Bot',chats:{}},{id:'c'.repeat(36),server:'cloud',name:'Remote'}]}
  if(args[1]==='chats')result={bot:'Demo Bot',chats:[{id:'a'.repeat(36),home:true,homeOf:'owner'},{id:'b'.repeat(36),title:'临时工作区'},{id:'c'.repeat(36),closed:true}]}
  if(args[1]==='read')result={kind:'chat',orcaSessionId:args[3].split(':')[1],entries:[{kind:'message',role:'user',text:'我们上次说到哪里了？'},{kind:'message',role:'assistant',text:args[3].endsWith('a')?'正在整理浏览器侧栏的设计。可以继续检查页面，也可以直接接着聊。':'临时会话的回复'}]}
  if(args[1]==='send'){
   fs.writeFileSync(process.env.HOME+'/sent',JSON.stringify(args))
   result={status:'accepted',receipt:{delivery:'admitted_queued'}}
  }
  console.log(JSON.stringify({ok:true,result}))`,
      )
    }
    fs.writeFileSync(
      profile + '/NativeMessagingHosts/app.nanorca.browser.json',
      JSON.stringify({
        name: 'app.nanorca.browser',
        description: 'test',
        type: 'stdio',
        path: host + '/run',
        allowed_origins: ['chrome-extension://' + id + '/'],
      }),
    )
    ctx = await chromium.launchPersistentContext(profile, {
      executablePath: process.env.BROWSER_PATH,
      channel: 'chromium',
      headless: true,
      args: [
        '--enable-unsafe-extension-debugging',
        '--remote-debugging-port=0',
        '--disable-extensions-except=' + ext,
        '--load-extension=' + ext,
        '--disable-background-networking',
      ],
      viewport: { width: 1000, height: 800 },
    })
    ctx.setDefaultTimeout(4500)
    const page = ctx.pages()[0],
      worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'))
    assert.equal(worker.url(), 'chrome-extension://' + id + '/worker.js')
    await page.goto('http://127.0.0.1:' + server.address().port + '/demo?secret=omit#hidden')
    await pause(350)
    const cdp = await ctx.browser().newBrowserCDPSession()
    const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] })
    const { targetId } = targetInfos.find((t) => t.url.startsWith('http://127.0.0.1:'))
    await cdp.send('Extensions.triggerAction', { id, targetId })
    await pause(350)
    let p = await require('./panel.cjs')(worker, profile)
    await p.waitForSelector('#list button')
    if (real) {
      console.log('live list OK')
      return
    }
    assert.equal(await p.locator('#list button').count(), 2)
    await p.locator('#search').fill('临时')
    assert.equal(await p.locator('#list button').count(), 1)
    await p.click('#list button')
    await p.waitForSelector('.answer')
    assert.equal(await p.innerText('.answer'), '临时会话的回复')
    assert.equal(await p.innerText('#preview'), '')
    await p.locator('textarea').fill('继续')
    await p.click('#send')
    await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('已排队'))
    const sent = () => JSON.parse(fs.readFileSync(tmp + '/sent', 'utf8'))
    assert.equal(sent()[5], '继续')
    assert.equal(sent()[3], 'orca_session_id:' + 'b'.repeat(36))
    const win = await worker.evaluate(async () => (await chrome.windows.getCurrent()).id)
    await worker.evaluate((windowId) => chrome.sidePanel.close({ windowId }), win)
    await pause(300)
    await cdp.send('Extensions.triggerAction', { id, targetId })
    p = await require('./panel.cjs')(worker, profile)
    await p.waitForSelector('.answer')
    assert.equal(await p.innerText('.answer'), '临时会话的回复')
    await p.locator('textarea').fill('此草稿不应进入主会话')
    await p.click('#choose')
    await p.click('#list button')
    await p.waitForFunction(() => document.querySelector('.answer')?.textContent.includes('侧栏'))
    assert.equal(await p.evaluate('document.querySelector("textarea").value'), '')
    await p.locator('textarea').fill('请帮我看看这页。')
    if (process.env.CHAT_PREVIEW) await p.screenshot({ path: process.env.CHAT_PREVIEW })
    await p.click('#add')
    await p.click('[data-mode=page]')
    await p.waitForFunction(() => document.querySelector('#preview').textContent.includes('隔离'))
    assert.ok(!(await p.locator('#site').innerText()).includes('secret'))
    if (process.env.PREVIEW) await p.screenshot({ path: process.env.PREVIEW })
    await page.evaluate(() => getSelection().selectAllChildren(document.querySelector('p')))
    await p.click('[data-mode=selection]')
    await p.waitForFunction(() => document.querySelector('#preview').textContent.startsWith('这是一个'))
    await page.evaluate(() => (document.querySelector('input').value = 'dummy'))
    await p.click('[data-mode=shot]')
    await p.waitForFunction(() => document.querySelector('#notice').innerText.includes('密码框'))
    await page.evaluate(() => (document.querySelector('input').value = ''))
    await p.click('[data-mode=shot]')
    await p.waitForSelector('#image:visible')
    await p.click('#send')
    await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('已排队'))
    assert.ok(sent()[5].includes('.jpg') && !sent()[5].includes('secret') && !sent().includes('--now'))
    assert.equal(fs.readdirSync(tmp + '/.nanorca-browser/captures').length, 1)
    await p.click('[data-mode=element]')
    await pause(250)
    await page.click('button')
    await pause(450)

    await p.waitForFunction(() => document.querySelector('#preview').textContent.includes('展开说明'))
    assert.ok((await p.innerText('#preview')).includes('button'))
    assert.ok(!(await page.title()).includes('clicked'))
    await p.check('#control')
    await p.click('#send')
    await p.waitForSelector('#live:visible')
    const key = sent()[5].match(/tab" ([0-9a-f]{24}) read/)[1]
    await p.locator('textarea').fill('继续协作')
    await p.click('#send')
    await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('已排队'))
    assert.equal(sent()[5], '继续协作')
    const read = await command(key, 'read')
    const mismatch = await new Promise((r) =>
      execFile(
        host + '/tab',
        [key, 'read'],
        { env: { HOME: tmp, ORCA_AGENT_SESSION_ID: 'b'.repeat(36), PATH: '/bin:/usr/bin' } },
        (e) => r(!!e),
      ),
    )
    assert.ok(mismatch)
    assert.ok(read.includes('展开说明'), read)
    assert.equal(await command(key, 'eval'), 'blocked')
    const req = command(key, 'click', '1')
    await p.waitForSelector('#yes:visible')
    await p.click('#no')
    assert.match(await req, /拒绝/)
    assert.ok(!(await page.title()).includes('clicked'))
    const req2 = command(key, 'click', '1')
    await p.waitForSelector('#yes:visible')
    await p.click('#yes')
    assert.match(await req2, /clicked/)
    assert.equal(await page.title(), 'clicked')
    assert.ok(JSON.parse(await command(key, 'down')).scrollY > 0)
    await p.click('#stop')
    await pause(250)
    assert.equal(await command(key, 'read'), 'blocked')
    await p.click('[data-mode=page]')
    await p.waitForSelector('#send:enabled')
    await p.check('#control')
    await p.click('#send')
    await p.waitForSelector('#live:visible')
    const key2 = sent()[5].match(/tab" ([0-9a-f]{24}) read/)[1]
    await page.reload()
    await pause(250)
    assert.equal(await command(key2, 'read'), 'blocked')
    await pause(300)

    await p.click('[data-mode=page]')
    await p.waitForSelector('#send:enabled')
    await p.check('#control')
    await p.click('#send')
    await p.waitForSelector('#live:visible')
    const key3 = sent()[5].match(/tab" ([0-9a-f]{24}) read/)[1]
    await ctx.newPage()
    await pause(250)
    assert.equal(await command(key3, 'read'), 'blocked')
    await p.waitForFunction(() => document.querySelector('#live').hidden)
    await page.bringToFront()
    await p.click('[data-mode=page]')
    await p.waitForSelector('#attach:visible')
    await ctx.newPage()
    await p.waitForFunction(() => document.querySelector('#attach').hidden)
    assert.equal(await p.innerText('#chat'), '主会话')
    console.log('All checks passed')
  } finally {
    if (ctx) await ctx.close()
    server.close()
    fs.rmSync(tmp, { force: true, recursive: true })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
