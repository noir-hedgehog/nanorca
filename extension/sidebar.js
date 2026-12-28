const $ = (s) => document.querySelector(s),
  input = $('textarea'),
  dialog = $('dialog'),
  thread = $('#thread')
let dest,
  payload,
  live,
  busy = false,
  capturing = false,
  captureId = 0,
  directoryId = 0,
  generation = 0,
  timer,
  windowId
let consumedIntent
let rows = [],
  loading = 0,
  failures = 0,
  stamp = '',
  awaiting = 0
const drafts = new Map()
// Only the chosen IDs survive closing the panel; contents stay in this window.
async function rpc(op, params = {}) {
  const { data, error } = await chrome.runtime.sendMessage({ op, ...params })
  if (error) throw new Error(error)
  return data
}
function notice(text = '', error = false) {
  $('#notice').textContent = text
  $('#notice').classList.toggle('error', error)
}
function problem(e) {
  notice(e.message || '连接失败，请重试。', true)
}
function ready() {
  const blocked = live && (!live.ready || live.bot !== dest?.bot || live.chat !== dest?.chat || payload)
  $('#send').disabled = busy || capturing || !!blocked || !dest || (!payload && !input.value.trim())
  $('#choose').disabled = $('#start').disabled = $('#connect').disabled = busy || !!live
  $('#add').disabled = busy || capturing || !!live
  input.disabled = $('#control').disabled = $('#remove').disabled = busy
  $('#intro').hidden = !!dest || !!live
  $('#state').textContent = busy ? '发送中…' : capturing ? '正在读取…' : ''
}
function node(tag, text, cls) {
  const e = document.createElement(tag)
  e.textContent = text
  if (cls) e.className = cls
  return e
}
function renderList() {
  const q = $('#search').value.toLowerCase().trim().split(/\s+/)
  const hits = rows.filter((r) => q.every((s) => (r.name + ' ' + r.title).toLowerCase().includes(s)))
  hits.sort((a, b) => b.last - a.last)
  $('#list').replaceChildren(
    ...hits.map((r) => {
      const button = node('button', ''),
        span = node('span', '')
      span.append(node('b', r.title), node('small', r.name))
      button.append(span)
      button.title = r.name + ' · ' + r.title
      button.setAttribute('aria-current', String(dest?.chat === r.chat && dest?.bot === r.bot))
      button.onclick = () => choose(r)
      return button
    }),
  )
  $('#hint').textContent = loading
    ? '正在查找本机会话…'
    : failures
      ? '部分 Bot 无法读取，请刷新重试。'
      : hits.length
        ? ''
        : rows.length
          ? '没有匹配的会话'
          : '没有可用的本机会话'
}
function openList() {
  if (busy || live) return
  clearTimeout(timer)
  generation++
  $('#search').value = ''
  dialog.showModal()
  $('#search').focus()
  populate().catch(problem)
}
async function populate() {
  const id = ++directoryId
  rows = []
  loading = 1
  failures = 0
  renderList()
  try {
    const { bots } = await rpc('bots')
    if (id !== directoryId) return
    $('#connect').classList.add('online')
    async function load() {
      while (id === directoryId && bots.length) {
        const bot = bots.shift()
        try {
          const { chats } = await rpc('chats', { bot: bot.id })
          if (id !== directoryId) return
          rows.push(
            ...chats.map((c) => ({
              bot: bot.id,
              name: bot.name,
              chat: c.id,
              title: c.title,
              last: c.last || 0,
            })),
          )
          renderList()
        } catch {
          if (id === directoryId) failures++
        }
      }
    }
    await Promise.all([load(), load()])
  } catch (e) {
    if (id === directoryId) {
      failures++
      $('#connect').classList.remove('online')
      problem(e)
    }
  } finally {
    if (id === directoryId) {
      loading = 0
      renderList()
    }
  }
}
function resize() {
  input.style.height = 'auto'
  input.style.height = input.scrollHeight + 'px'
  ready()
}
function choose(next) {
  if (busy || (live && next && (next.bot !== live.bot || next.chat !== live.chat))) return
  dialog.close()
  if (dest?.chat !== next?.chat || dest?.bot !== next?.bot) {
    if (dest) {
      if (input.value) drafts.set(dest.chat, input.value)
      else drafts.delete(dest.chat)
      detach()
      input.value = drafts.get(next?.chat) || ''
    }
    $('#messages').replaceChildren()
    stamp = ''
    awaiting = 0
  }
  dest = next
  $('#bot').textContent = dest?.name || 'nanorca'
  $('#chat').textContent = dest?.title || '选择会话'
  ++generation
  clearTimeout(timer)
  notice()
  resize()
  if (!dest) return
  chrome.storage.local.set({ dest: { bot: dest.bot, chat: dest.chat } }).catch(problem)
  input.focus()
  refresh()
}
async function reconnect() {
  if (busy) return
  const id = ++generation
  clearTimeout(timer)
  notice('正在连接本机…')
  try {
    const saved = live || dest || (await chrome.storage.local.get('dest')).dest
    if (id !== generation) return
    if (!saved) {
      notice()
      return openList()
    }
    const { bots } = await rpc('bots')
    const b = bots.find((v) => v.id === saved.bot)
    const c = b && (await rpc('chats', { bot: b.id })).chats.find((v) => v.id === saved.chat)
    if (id !== generation) return
    $('#connect').classList.add('online')
    if (!c) {
      choose(null)
      notice('上次的会话已不可用，请重新选择。', true)
      return openList()
    }
    choose({ bot: b.id, name: b.name, chat: c.id, title: c.title })
  } catch (e) {
    if (id === generation) {
      $('#connect').classList.remove('online')
      problem(e)
    }
  }
}
function renderHistory(r) {
  const signature = JSON.stringify(r)
  if (stamp === signature) return
  const bottom = !stamp || thread.scrollHeight - thread.scrollTop - thread.clientHeight < 64
  stamp = signature
  const feed = $('#messages')
  feed.replaceChildren()
  if (r.limited) feed.append(node('small', '最近消息 · 完整记录请在桌面端查看'))
  for (const m of r.messages) {
    const el = node('div', m.text, m.role === 'user' ? 'question' : 'answer')
    if (m.role === 'assistant') el.dataset.name = dest.name
    feed.append(el)
  }
  if (r.working) feed.append(node('small', '正在处理…'))
  else if (!r.messages.length) feed.append(node('small', '暂无可显示的消息，可以直接提问。'))
  if (bottom) thread.scrollTop = thread.scrollHeight
}
async function refresh() {
  clearTimeout(timer)
  if (!dest || document.hidden || dialog.open || busy) return
  const id = ++generation
  try {
    const r = await rpc('history', { bot: dest.bot, chat: dest.chat })
    if (id !== generation) return
    $('#connect').classList.add('online')
    if (stamp && r.messages.at(-1)?.role === 'assistant' && !r.working && stamp !== JSON.stringify(r)) {
      awaiting = 0
      if (!$('#notice').classList.contains('error')) notice()
    }
    renderHistory(r)
    timer = setTimeout(refresh, r.working || Date.now() < awaiting ? 3200 : 30000)
  } catch (e) {
    if (id !== generation) return
    $('#connect').classList.remove('online')
    if (/会话已变更|Bot 不可用|不匹配/.test(e.message)) choose(null)
    problem(e)
  }
}
$('#choose').onclick = $('#start').onclick = openList
$('#search').oninput = renderList
$('#search').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.isComposing) $('#list button')?.click()
}
$('#close').onclick = () => dialog.close()
dialog.onclose = () => {
  directoryId++
  clearTimeout(timer)
  if (dest) timer = setTimeout(refresh, 2000)
}
$('#connect').onclick = reconnect
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh()
  else clearTimeout(timer)
})
function menu(show) {
  $('#menu').hidden = !show
  $('#add').setAttribute('aria-expanded', String(show))
}
$('#add').onclick = () => menu($('#menu').hidden)
document.addEventListener('click', (e) => {
  if (!e.target.closest('#add,#menu')) menu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false)
})
function detach() {
  captureId++
  payload = null
  capturing = false
  $('#control').checked = false
  $('#attach').hidden = true
  $('#image').removeAttribute('src')
  $('#preview').textContent = $('#site').textContent = $('#title').textContent = ''
  ready()
}
$('#remove').onclick = () => {
  detach()
  notice()
}
async function preview(mode, picked = false, expected) {
  if (busy || live) return
  menu(false)
  detach()
  notice()
  const id = captureId
  capturing = true
  ready()
  try {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!t || (expected && expected !== t.id) || id !== captureId) return
    if (mode === 'element' && !picked) {
      await rpc('pick', { tab: t.id })
      if (id === captureId) notice('在网页上点击一个元素，Esc 取消。')
      return
    }
    const p = await rpc('capture', { tab: t.id, mode })
    if (id !== captureId) return
    payload = p
    $('#attach').hidden = false
    $('#title').textContent = p.title || '未命名页面'
    $('#site').textContent = p.url
    $('#size').textContent = p.image ? '截图' : p.text.length + ' 字' + (p.cut ? ' · 已截取' : '')
    $('#preview').textContent = p.text || (!p.image ? '仅发送标题和地址。' : '')
    $('#image').hidden = !p.image
    if (p.image) $('#image').src = p.image
    $('#privacy').textContent = p.image
      ? '截图将保存在本机并发送路径。'
      : '请检查标题、地址和正文中的隐私。'
  } catch (e) {
    if (id === captureId)
      notice(
        /^请|^当前|^截图|^不读取/.test(e.message)
          ? e.message
          : '请在普通网页点击工具栏的 nanorca 图标授权，再添加资料。',
        true,
      )
  } finally {
    if (id === captureId) {
      capturing = false
      ready()
    }
  }
}
document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => preview(b.dataset.mode)))
function invalidate() {
  if (!payload && !capturing) return
  detach()
  if (!busy) notice('页面已变化，已移除网页资料。')
}
chrome.tabs.onActivated.addListener((t) => {
  if (t.windowId === windowId) invalidate()
})
chrome.tabs.onUpdated.addListener((id, c, t) => {
  if (t.windowId === windowId && t.active && (c.status === 'loading' || c.url)) invalidate()
})
async function intent() {
  const { intent: m } = await chrome.storage.session.get('intent')
  if (!m || m.window !== windowId || m.at === consumedIntent) return
  consumedIntent = m.at
  await chrome.storage.session.remove('intent')
  if (Date.now() - m.at < 15000) await preview(m.mode, true, m.tab)
}
async function status() {
  const s = await rpc('status')
  live = s.lease
  $('#live').hidden = !live
  if (live) {
    $('#who').textContent = live.name
    $('#pending').hidden = !live.seq
    $('#target').textContent = live.label || ''
    tick()
  }
  ready()
}
function tick() {
  if (!live) return
  const n = Math.max(0, Math.ceil((live.expires - Date.now()) / 1000))
  $('time').textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
  if (!n) status().catch(problem)
}
setInterval(tick, 1000)
$('#stop').onclick = async () => {
  try {
    await rpc('stop')
    await status()
    if (!dest) reconnect()
  } catch (e) {
    problem(e)
  }
}
for (const id of ['yes', 'no'])
  $('#' + id).onclick = async () => {
    try {
      await rpc('confirm', { seq: live.seq, yes: id === 'yes' })
      await status()
    } catch (e) {
      problem(e)
    }
  }
chrome.runtime.onMessage.addListener((m) => {
  if (m.event === 'refresh') status().catch(problem)
  if (m.event === 'intent') intent().catch(problem)
})
input.oninput = resize
input.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault()
    if (!dest) openList()
    else $('#send').click()
  }
}
$('#send').onclick = async () => {
  if ($('#send').disabled) return
  const name = dest.name + ' · ' + dest.title + (payload ? ' · ' + new URL(payload.url).hostname : '')
  busy = true
  generation++
  clearTimeout(timer)
  ready()
  notice('发送中…')
  try {
    const r = await rpc('send', {
      bot: dest.bot,
      chat: dest.chat,
      name,
      payload,
      note: input.value.trim(),
      control: !!payload && $('#control').checked,
    })
    detach()
    input.value = ''
    drafts.delete(dest.chat)
    awaiting = Date.now() + 25000
    stamp = ''
    notice(r.queued ? '已排队，当前任务完成后处理。' : '会话已接收。')
    await status()
  } catch (e) {
    problem(e)
  } finally {
    busy = false
    resize()
    input.focus()
    refresh()
  }
}
async function init() {
  ready()
  windowId = (await chrome.windows.getCurrent()).id
  await status()
  await Promise.all([reconnect(), intent()])
}
init().catch(problem)
