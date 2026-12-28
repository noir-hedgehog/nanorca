const HOST = 'app.nanorca.browser'
const db = chrome.storage.session
let lease = null,
  sending = false
const fail = (message) => {
  throw new Error(message)
}
const call = async (data) => {
  const reply = await chrome.runtime
    .sendNativeMessage(HOST, data)
    .catch(() => fail('未连接，请检查本机桥接和 Orca Slim。'))
  if (!reply?.ok) fail(reply?.error || '本机桥接未响应')
  return reply
}
const badge = (text) => {
  chrome.action.setBadgeBackgroundColor({ color: '#c74223' })
  chrome.action.setBadgeText({ text })
}
function stop(current = lease) {
  if (!current || current !== lease) return
  lease = null
  current.port.disconnect()
  clearTimeout(current.timer)
  clearTimeout(current.pending?.timer)
  chrome.alarms.clear('lease')
  badge('')
  chrome.runtime.sendMessage({ event: 'refresh' }).catch(() => {})
}
chrome.tabs.onActivated.addListener(({ tabId }) => {
  if (lease && lease.tab !== tabId) stop()
})
chrome.tabs.onUpdated.addListener((id, change) => {
  if (id === lease?.tab && (change.status === 'loading' || change.url)) stop()
})
chrome.tabs.onRemoved.addListener((id) => {
  if (lease?.tab === id) stop()
  clearPick(id)
})
chrome.windows.onFocusChanged.addListener((id) => {
  if (lease && id !== chrome.windows.WINDOW_ID_NONE && lease.window !== id) stop()
})
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'lease' && Date.now() >= lease?.expires) stop()
  if (a.name === 'pick') clearPick()
})
async function active(id) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
  if (!tab || tab.id !== id) fail('请切回刚才的标签页，重新打开插件。')
  return tab
}
async function run(tab, doc, func, args = [], guard) {
  await active(tab)
  if (guard && guard !== lease) fail('授权已结束。')
  const [r] = await chrome.scripting.executeScript({
    target: doc ? { tabId: tab, documentIds: [doc] } : { tabId: tab },
    func,
    args,
  })
  if (!r || r.frameId !== 0 || r.result == null || r.result.error)
    fail(r?.result?.error || '页面已变化，请重新打开插件。')
  return r
}
// The injected functions run in an isolated world, only in the top frame.
function extract(mode) {
  if (!/^https?:$/.test(location.protocol) || document.visibilityState !== 'visible')
    return { error: '请打开普通 HTTP(S) 网页。' }
  let text = ''
  if (mode === 'page') {
    const root = document.querySelector('article,main,[role=main]') || document.body
    text = root?.innerText || ''
  }
  if (mode === 'selection') {
    if (document.activeElement?.matches('input,textarea,[contenteditable]'))
      return { error: '不读取输入框，请选择网页正文。' }
    text = window.getSelection()?.toString() || ''
    if (!text.trim()) return { error: '请先在网页上选择文字。' }
  }
  if (
    mode === 'shot' &&
    [...document.querySelectorAll('input[type=password]')].some(
      (e) => e.value && e.getClientRects().length,
    )
  )
    return { error: '当前页存在已填写的密码框，已取消截图。' }
  return {
    url: location.origin + location.pathname,
    title: document.title.slice(0, 300),
    text: text.trim().slice(0, 12000),
    cut: text.length > 12000,
  }
}
function picker() {
  globalThis.__nanoCancel?.()
  const box = document.createElement('div')
  box.style.cssText =
    'all:initial;position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #db4827;background:#ef59221c;box-sizing:border-box;border-radius:4px'
  const tip = document.createElement('div')
  tip.style.cssText =
    'all:initial;position:fixed;pointer-events:none;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:10px 16px;background:#1b1b19;color:white;font:14px system-ui;border-radius:12px'
  tip.textContent = '点击选取元素 · Esc 取消'
  document.documentElement.append(box, tip)
  const events = new AbortController(),
    opts = { capture: true, signal: events.signal }
  const timer = setTimeout(cancel, 30000)
  function cancel() {
    events.abort()
    box.remove()
    tip.remove()
    clearTimeout(timer)
    delete globalThis.__nanoCancel
  }
  globalThis.__nanoCancel = cancel
  function block(e) {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        block(e)
        cancel()
      }
    },
    opts,
  )
  window.addEventListener(
    'pointermove',
    (e) => {
      const { x, y, width, height } = e.target.getBoundingClientRect()
      Object.assign(box.style, {
        left: x + 'px',
        top: y + 'px',
        width: width + 'px',
        height: height + 'px',
      })
    },
    opts,
  )
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'pointerup'])
    window.addEventListener(type, block, opts)
  window.addEventListener(
    'click',
    (e) => {
      block(e)
      if (!e.isTrusted || !(e.target instanceof Element)) return
      const el = e.target
      if (el.closest('input,textarea,select,[contenteditable]')) {
        tip.textContent = '请避开输入区域'
        return
      }
      cancel()
      const rect = el.getBoundingClientRect()
      const text = [
        el.localName,
        Math.round(rect.width) + ' × ' + Math.round(rect.height) + ' px',
        el.getAttribute('aria-label') || el.getAttribute('alt') || '',
        el.innerText || '',
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 12000)
      chrome.runtime.sendMessage({ op: 'picked', text }).catch(() => {})
    },
    opts,
  )
  return true
}
async function clearPick(tab) {
  const { pick } = await db.get('pick')
  if (pick && (tab === undefined || tab === pick.tab)) {
    await db.remove('pick')
    if (!lease) badge('')
  }
}
function openPanel(tab) {
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {
    if (!lease) badge('!')
  })
}
chrome.action.onClicked.addListener(openPanel)
async function intent(tab, mode) {
  await db.set({ intent: { tab: tab.id, window: tab.windowId, mode, at: Date.now() } })
  chrome.runtime.sendMessage({ event: 'intent' }).catch(() => {})
}
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    for (const [id, title, context] of [
      ['page', '将网页发给 nanorca', 'page'],
      ['selection', '将选中文字发给 nanorca', 'selection'],
    ])
      chrome.contextMenus.create({
        id,
        title,
        contexts: [context],
        documentUrlPatterns: ['https://*/*', 'http://*/*'],
      })
  })
})
chrome.contextMenus.onClicked.addListener((info, tab) => {
  openPanel(tab)
  void intent(tab, info.menuItemId)
})
async function capture(m) {
  const r = await run(m.tab, m.doc, extract, [m.mode])
  const p = { ...r.result, doc: r.documentId, mode: m.mode, tab: m.tab }
  if (m.mode === 'element') {
    const { pick } = await db.get('pick')
    if (!pick || pick.tab !== m.tab || pick.doc !== p.doc || Date.now() - pick.at > 90000)
      fail('请重新选取元素。')
    p.text = pick.text
    await clearPick(m.tab)
  }
  if (m.mode === 'shot') {
    const t = await active(m.tab)
    p.image = await chrome.tabs.captureVisibleTab(t.windowId, { format: 'jpeg', quality: 82 })
    if (p.image.length > 8000000) fail('截图过大，请缩小窗口。')
    await run(m.tab, p.doc, extract, ['shot'])
  }
  return p
}
function interact(cmd, ref, deadline) {
  if (document.visibilityState !== 'visible' || Date.now() >= deadline)
    return { error: '授权已结束或页面不可见。' }
  if (cmd === 'read') {
    const items = [...document.querySelectorAll('a[href],button,[role=button],summary')]
      .filter((e) => {
        const r = e.getBoundingClientRect()
        return (
          e.matches(':enabled,a,summary,[role=button]') &&
          !e.closest('[disabled],[aria-disabled=true],[contenteditable],form') &&
          r.width > 0 &&
          r.height > 0 &&
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          r.left >= 0 &&
          r.right <= innerWidth
        )
      })
      .slice(0, 60)
    const label = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 100)
    globalThis.__nanoRefs = items.map((e) => ({ e, label: label(e), href: e.href }))
    return {
      text: (document.body.innerText || '').slice(0, 10000),
      items: items.map((e, i) => [i + 1, e.tagName, label(e)]),
    }
  }
  if (cmd === 'up' || cmd === 'down') {
    window.scrollBy({ top: innerHeight * 0.8 * (cmd === 'up' ? -1 : 1), behavior: 'instant' })
    return { scrollY }
  }
  const item = globalThis.__nanoRefs?.[ref - 1],
    e = item?.e
  if (
    !e?.isConnected ||
    !item.label ||
    item.label !== (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 100) ||
    item.href !== e.href ||
    e.closest('form,[contenteditable],[disabled],[aria-disabled=true]') ||
    (e.href && !/^https?:/.test(e.href))
  )
    return { error: '目标已变化或不可点击，请重新 read。' }
  const r = e.getBoundingClientRect()
  if (!e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
    return { error: '目标未显示。' }
  if (cmd === 'inspect') return { label: item.label }
  if (cmd === 'click') {
    globalThis.__nanoRefs = []
    e.click()
    return { clicked: true }
  }
  return { error: '操作无效' }
}
async function operate(l, q, approved = false) {
  const reply = (result) => {
    if (l === lease) l.port.postMessage({ op: 'result', seq: q.seq, result })
  }
  try {
    if (l !== lease || l.expires <= Date.now() || !l.ready || l.pending) fail('未授权。')
    if (q.cmd === 'click' && !approved) {
      const { result } = await run(l.tab, l.doc, interact, ['inspect', q.ref, l.expires], l)
      if (l !== lease) return
      l.pending = {
        q,
        label: result.label,
        timer: setTimeout(() => {
          if (l.pending?.q === q) {
            l.pending = null
            reply({ error: '确认超时' })
            badge('ON')
            chrome.runtime.sendMessage({ event: 'refresh' }).catch(() => {})
          }
        }, 25000),
      }
      badge('?')
      chrome.runtime.sendMessage({ event: 'refresh' }).catch(() => {})
      return
    }
    const { result } = await run(l.tab, l.doc, interact, [q.cmd, q.ref, l.expires], l)
    reply(result)
  } catch (e) {
    reply({ error: e.message })
  }
}
async function send(m) {
  if (
    sending ||
    (lease && (m.payload || m.control || !lease.ready || m.bot !== lease.bot || m.chat !== lease.chat))
  )
    fail('请先结束当前操作。')
  sending = true
  try {
    const p = m.payload
    if (!p && !m.control)
      return await call({ op: 'send', mode: 'chat', chat: m.chat, bot: m.bot, note: m.note })
    const v = await run(p.tab, p.doc, extract, ['verify'])
    if (v.result.url !== p.url) fail('页面地址已变化。')
    const msg = { ...p, op: 'send', chat: m.chat, bot: m.bot, note: m.note, control: m.control }
    if (!m.control) return await call(msg)
    const t = await active(p.tab)
    const port = chrome.runtime.connectNative(HOST)
    const l = (lease = {
      port,
      tab: p.tab,
      window: t.windowId,
      doc: p.doc,
      name: m.name,
      bot: m.bot,
      chat: m.chat,
      expires: Date.now() + 300000,
    })
    return await new Promise((resolve, reject) => {
      l.timer = setTimeout(() => stop(l), 300000)
      chrome.alarms.create('lease', { when: l.expires })
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError
        stop(l)
        reject(new Error('连接已断开，请检查会话。'))
      })
      port.onMessage.addListener((r) => {
        if (r.op === 'action') return operate(l, r)
        if (!r.ok) {
          reject(new Error(r.error))
          stop(l)
          return
        }
        if (l !== lease) return
        l.ready = true
        badge('ON')
        resolve({ queued: r.queued })
      })
      port.postMessage(msg)
    })
  } finally {
    sending = false
    chrome.runtime.sendMessage({ event: 'refresh' }).catch(() => {})
  }
}
async function handle(m, s) {
  if (m.op === 'picked' && s.tab && s.frameId === 0 && s.documentId) {
    await active(s.tab.id)
    await db.set({ pick: { text: m.text, tab: s.tab.id, doc: s.documentId, at: Date.now() } })
    chrome.alarms.create('pick', { when: Date.now() + 90000 })
    await intent(s.tab, 'element')
    return
  }
  if (s.url !== chrome.runtime.getURL('sidebar.html')) fail('只接受扩展面板请求。')
  if (m.op === 'bots') return call({ op: 'bots' })
  if (m.op === 'chats') return call({ op: 'chats', bot: m.bot })
  if (m.op === 'history') return call({ op: 'history', bot: m.bot, chat: m.chat })
  if (m.op === 'capture') {
    if (m.mode !== 'element') await clearPick()
    return capture(m)
  }
  if (m.op === 'pick') {
    await run(m.tab, m.doc, picker)
    return
  }
  if (m.op === 'status')
    return {
      sending,
      lease: lease && {
        name: lease.name,
        bot: lease.bot,
        chat: lease.chat,
        ready: !!lease.ready,
        expires: lease.expires,
        label: lease.pending?.label,
        seq: lease.pending?.q.seq,
      },
    }
  if (m.op === 'stop') {
    stop()
    return
  }
  if (m.op === 'confirm') {
    const l = lease,
      p = l?.pending
    if (!p || p.q.seq !== m.seq) fail('请求已过期。')
    clearTimeout(p.timer)
    l.pending = null
    badge('ON')
    if (m.yes) await operate(l, p.q, true)
    else l.port.postMessage({ op: 'result', seq: p.q.seq, result: { error: '用户拒绝点击。' } })
    return
  }
  if (m.op === 'send') {
    const data = await send(m)
    if (m.payload) await clearPick()
    return data
  }
  fail('未知操作。')
}
chrome.runtime.onMessage.addListener((m, s, respond) => {
  if (m.event) return
  handle(m, s).then(
    (data) => respond({ data }),
    (e) => respond({ error: e.message }),
  )
  return true
})
