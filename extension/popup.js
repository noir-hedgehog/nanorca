const $ = (s) => document.querySelector(s),
  bot = $('#bot'),
  chat = $('#chat'),
  db = chrome.storage.session
let tab,
  doc,
  payload,
  busy = false,
  version = 0,
  revision = 0,
  live
async function rpc(op, params = {}) {
  const { data, error } = await chrome.runtime.sendMessage({ op, ...params })
  if (error) throw new Error(error)
  return data
}
function notice(text = '', error = false) {
  $('#notice').classList.toggle('error', error)
  $('#notice').textContent = text
}
function problem(e) {
  notice(e.message || '连接失败', true)
}
function ready() {
  $('#send').disabled = busy || !bot.value || !chat.value || !payload || !!live
}
function choose(sel, rows, prior, prompt) {
  sel.replaceChildren(...rows.map((r) => new Option(r.title || r.name, r.id)))
  if (rows.some((r) => r.id === prior)) sel.value = prior
  else if (prompt) sel.prepend(new Option(prompt, '', true, true))
}
async function sessions(prior) {
  const n = ++revision
  chat.replaceChildren()
  ready()
  if (!bot.value) return
  const { chats } = await rpc('chats', { bot: bot.value })
  if (revision !== n) return
  choose(chat, chats, prior, prior && !chats.some((c) => c.id === prior) ? '重新选择会话' : undefined)
  if (!chats.length) notice('此 Bot 没有可用的本机会话。', true)
  ready()
}
async function connect() {
  const btn = $('#connect')
  btn.disabled = true
  btn.classList.remove('online')
  btn.querySelector('span').textContent = '连接中'
  chat.replaceChildren()
  bot.replaceChildren()
  revision++
  ready()
  try {
    const { bots } = await rpc('bots')
    const { dest } = await chrome.storage.local.get('dest')
    btn.querySelector('span').textContent = '已连接本机'
    btn.classList.add('online')
    choose(bot, bots, dest?.bot, '选择 Bot')
    await sessions(dest?.chat)
  } catch (e) {
    btn.querySelector('span').textContent = '重试连接'
    problem(e)
  } finally {
    btn.disabled = false
  }
}
async function preview(mode, picked = false) {
  const n = ++version
  payload = null
  ready()
  notice()
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode))
  $('#title').textContent = '正在读取…'
  $('#image').hidden = true
  for (const sel of ['#preview', '#size', '#site']) $(sel).textContent = ''
  try {
    if (mode === 'element' && !picked) {
      await rpc('pick', { tab, doc })
      window.close()
      return
    }
    const p = await rpc('capture', { tab, mode, doc })
    if (n !== version) return
    payload = p
    doc = p.doc
    $('#title').textContent = p.title || '未命名页面'
    $('#site').textContent = p.url
    $('#size').textContent = p.image ? '可见区域' : p.text.length + ' 字' + (p.cut ? ' · 已截取' : '')
    $('#preview').textContent = p.text || (!p.image ? '无可读正文，仅发送标题和地址。' : '')
    $('#image').hidden = !p.image
    if (p.image) $('#image').src = p.image
    $('#privacy').textContent = p.image
      ? '截图将保存在本机并发送路径，请检查敏感内容。'
      : '仅发送预览内容、标题和地址路径。请先核对隐私信息。'
    ready()
  } catch (e) {
    if (n === version)
      $('#title').textContent = /^请|^当前|^截图/.test(e.message)
        ? e.message
        : '无法读取此页，请打开普通网页后重试。'
  }
}
async function status() {
  const s = await rpc('status')
  live = s.lease
  $('#connect').hidden = !!live
  $('#live').hidden = !live
  $('main').hidden = !!live
  if (live) {
    $('#who').textContent = live.name
    $('#pending').hidden = !live.seq
    $('#target').textContent = live.label || ''
    tick()
  }
  ready()
  return s
}
function tick() {
  if (!live) return
  const n = Math.max(0, Math.ceil((live.expires - Date.now()) / 1000))
  $('time').textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
  if (!n) status().catch(problem)
}
setInterval(tick, 1000)
$('#stop').onclick = async () => {
  await rpc('stop')
  location.reload()
}
for (const id of ['no', 'yes'])
  $('#' + id).onclick = async () => {
    try {
      await rpc('confirm', { yes: id === 'yes', seq: live.seq })
      await status()
    } catch (e) {
      problem(e)
    }
  }
chrome.runtime.onMessage.addListener((m) => {
  if (m.event === 'refresh') {
    const prev = live
    status()
      .then((s) => {
        if (prev && !s.lease) location.reload()
      })
      .catch(problem)
  }
})
$('#connect').onclick = () => {
  notice()
  connect()
}
bot.onchange = () => {
  notice()
  sessions().catch(problem)
}
chat.onchange = ready
document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => preview(b.dataset.mode)))
$('#send').onclick = async () => {
  if ($('#send').disabled) return
  const dest = { bot: bot.value, chat: chat.value }
  const name =
    bot.selectedOptions[0].text + ' · ' + chat.selectedOptions[0].text + ' · ' + new URL(payload.url).hostname
  busy = true
  ready()
  notice('发送中…')
  const controls = document.querySelectorAll('main button:not(#send),select,textarea,input,#connect')
  controls.forEach((c) => (c.disabled = true))
  try {
    const r = await rpc('send', {
      ...dest,
      name,
      payload,
      note: $('textarea').value,
      control: $('#control').checked,
    })
    payload = null
    await chrome.storage.local.set({ dest })
    await status()
    notice(r.queued ? '已排队，当前任务结束后处理。' : '会话已接收。')
    $('textarea').value = ''
    $('#control').checked = false
  } catch (e) {
    problem(e)
  } finally {
    controls.forEach((c) => (c.disabled = false))
    busy = false
    ready()
  }
}
async function init() {
  const s = await status()
  if (s.lease) return
  if (s.sending) {
    notice('上一条仍在发送，请稍后再打开。')
    return
  }
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
  tab = t.id
  const { intent, pick } = await db.get(['intent', 'pick'])
  await db.remove('intent')
  const mode =
    intent?.tab === tab && Date.now() - intent.at < 15000
      ? intent.mode
      : pick?.tab === tab && Date.now() - pick.at < 90000
        ? 'element'
        : 'page'
  if (mode === 'element') doc = pick.doc
  await Promise.all([connect(), preview(mode, true)])
}
init().catch(problem)
