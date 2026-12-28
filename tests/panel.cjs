// Chromium exposes extension side panels as targets outside Playwright's tab collection.
const fs = require('node:fs')
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
module.exports = async function panel(worker, profile) {
  const port = Number(fs.readFileSync(profile + '/DevToolsActivePort', 'utf8').split('\n')[0])
  const find = async () =>
    (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((t) =>
      t.url.endsWith('sidebar.html'),
    )
  for (let n = 0; n < 30 && !(await find()); n++) await pause(100)
  await pause(250)
  const target = await find()
  if (!target) throw Error('Missing sidebar')
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.onopen = res
    ws.onerror = rej
  })
  let id = 0
  const promises = new Map()
  ws.onmessage = (e) => {
    let r = JSON.parse(e.data)
    promises.get(r.id)?.(r.result)
    promises.delete(r.id)
  }
  ws.onclose = () => {
    for (const res of promises.values()) res({})
  }
  function call(method, params = {}) {
    return new Promise((res) => {
      promises.set(++id, res)
      ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async function evaluate(expression) {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true })
    if (r?.exceptionDetails) throw Error(r.exceptionDetails.exception?.description)
    return r?.result?.value
  }
  const el = (s) => 'document.querySelector(' + JSON.stringify(s) + ')'
  const wait = async (expr) => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expr)) return
      await pause(80)
    }
    throw Error('Timed out ' + expr + ' ' + (await evaluate(el('#notice') + '.innerText')))
  }
  const click = async (s) => {
    await wait(el(s) + ' && !' + el(s) + '.disabled')
    await evaluate(el(s) + '.click()')
  }
  return {
    evaluate,
    locator: (s) => ({
      innerText: () => evaluate(el(s) + '.innerText'),
      count: () => evaluate('document.querySelectorAll(' + JSON.stringify(s) + ').length'),
      fill: (v) =>
        evaluate(
          el(s) + '.value=' + JSON.stringify(v) + ';' + el(s) + '.dispatchEvent(new Event("input"))',
        ),
    }),
    waitForFunction: (f) => wait('(' + f + ')()'),
    click,
    check: click,
    innerText: (s) => evaluate(el(s) + '.innerText'),
    waitForSelector: (s) => wait(el(s.replace(':visible', '')) + '?.getClientRects().length>0'),
    screenshot: async ({ path }) => {
      await pause(400)
      const r = await call('Page.captureScreenshot')
      if (r?.data) fs.writeFileSync(path, Buffer.from(r.data, 'base64'))
    },
  }
}
