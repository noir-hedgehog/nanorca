const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const icon = (s) =>
  '<svg class="ic ' + s + '" aria-hidden="true"><use href="assets/icons.svg#' + s + '"></use></svg>'
let en = false,
  bot = 0,
  platform = 'mac',
  stage = [1, 1, 1]
const t = (a, b) => (en ? b : a)
const labels = all('[data-en]').map((el) => [el, el.textContent])
function examples() {
  return [
    {
      agent: 'Codex',
      logo: 'codex',
      topic: t('优化首页加载速度', 'Speed up the homepage'),
      ask: t(
        '检查首页加载慢的原因，先给我一个优化方案。',
        'Find out why the homepage loads slowly and suggest a fix.',
      ),
      steps: t(
        ['分析资源加载', '优化首屏图片', '验证构建结果'],
        ['Analyze requests', 'Optimize the hero image', 'Verify the build'],
      ),
      answers: t(
        [
          '首屏大图和下方的图库同时加载，抢占了带宽。建议先加载首屏图，把图库推迟到即将进入视口时再加载。',
          '已将首屏图转换为 WebP，并为图库开启懒加载。接下来可以检查页面构建和图片路径。',
          '构建通过，首屏图片可以正常显示。图库现在只在接近视口时加载。',
        ],
        [
          'The hero image competes with the entire gallery for bandwidth. I suggest loading it first and deferring the gallery.',
          'The hero is now a WebP and the gallery uses lazy loading. Next, we can verify the build and image paths.',
          'The build passed. The hero loads immediately and the gallery waits until it approaches the viewport.',
        ],
      ),
      actions: t(['应用优化', '运行构建'], ['Apply changes', 'Run build']),
      files: ['index.html', 'gallery.ts'],
    },
    {
      agent: 'Cursor',
      logo: 'cursor',
      topic: t('完善移动端导航', 'Refine mobile navigation'),
      ask: t(
        '小屏幕上导航栏会换行，帮我调整一下。',
        'The navigation wraps on small screens. Can you fix it?',
      ),
      steps: t(
        ['定位布局问题', '加入折叠菜单', '检查键盘操作'],
        ['Inspect the layout', 'Collapse the navigation', 'Test keyboard access'],
      ),
      answers: t(
        [
          '在窄屏上，导航链接的总宽度超过了容器。建议保留品牌和主按钮，将其他入口收进菜单。',
          '窄屏导航已折叠。接下来检查用键盘打开、关闭菜单时的焦点位置。',
          '已验证 Enter 能打开菜单，Esc 关闭后焦点会回到菜单按钮。',
        ],
        [
          'The links take up more space than the header allows. Keep the brand and main action visible and collapse the other links.',
          'The menu now collapses on small screens. Next, check focus when opening and closing with a keyboard.',
          'Enter opens the menu and Escape returns focus to the trigger.',
        ],
      ),
      actions: t(['调整导航', '检查键盘操作'], ['Update navigation', 'Test keyboard access']),
      files: ['Nav.tsx', 'nav.css'],
    },
    {
      agent: 'DeepSeek Harness',
      logo: 'deepseek',
      topic: t('审查表单校验', 'Review form validation'),
      ask: t('帮我审查订阅表单，看看有没有遗漏的边界情况。', 'Review the signup form for missed edge cases.'),
      steps: t(
        ['检查输入规则', '补充测试用例', '运行测试'],
        ['Inspect input rules', 'Add test cases', 'Run tests'],
      ),
      answers: t(
        [
          '目前只检查了空字符串，纯空格仍能通过。另外，快速连点可能重复提交。建议为这两种情况补充测试。',
          '已增加纯空格输入和重复点击的测试，并在请求完成前禁用提交按钮。',
          '两项测试都已通过。纯空格输入会显示提示，连续点击只会发送一次请求。',
        ],
        [
          'The form accepts whitespace and rapid clicks may submit twice. I suggest adding tests for both cases.',
          'I added both tests, trimmed the input, and disabled the button while a request is pending.',
          'Both tests passed. Whitespace triggers a warning and repeated clicks send just one request.',
        ],
      ),
      actions: t(['补充测试并修复', '运行测试'], ['Add tests and fix', 'Run tests']),
      files: ['form.ts', 'form.test.ts'],
    },
  ]
}
function demo() {
  const data = examples(),
    d = data[bot],
    n = stage[bot]
  $('.history').innerHTML = data
    .map((x, i) => '<button data-bot="' + i + '">' + icon('message-square') + x.topic + '</button>')
    .join('')
  all('[data-bot]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.bot) === bot))
  $('#topic').textContent = d.topic
  $('.turn').innerHTML =
    '<div class="bubble">' +
    d.ask +
    '</div><div class="speaker"><i>' +
    icon(d.logo) +
    '</i>' +
    d.agent +
    '</div><p>' +
    d.answers[n - 1] +
    '</p>'
  $('#step').innerHTML =
    (d.actions[n - 1] || t('重新体验', 'Replay')) + icon(n === 3 ? 'refresh-cw' : 'arrow-right')
  $('#count').textContent = n + ' / 3'
  $('.meter i').style.width = (n / 3) * 100 + '%'
  $('.tasks').innerHTML = d.steps
    .map(
      (a, i) =>
        '<li class="' +
        (i === n ? 'active' : '') +
        '">' +
        icon(i < n ? 'circle-check' : 'circle') +
        a +
        '</li>',
    )
    .join('')
  $('.files').innerHTML =
    '<b>' +
    t('相关文件', 'Related files') +
    '</b>' +
    d.files
      .map(
        (f, i) =>
          '<div>' + icon('file-code') + f + (n > 1 ? '<em>+' + (i ? 12 : 6) + '</em>' : '') + '</div>',
      )
      .join('')
}
$('.workspace').onclick = (e) => {
  const b = e.target.closest('[data-bot]')
  if (b) {
    bot = Number(b.dataset.bot)
    demo()
    if (b.parentNode !== $('.bots')) $('.history [aria-pressed=true]').focus({ preventScroll: true })
  }
}
$('#step').onclick = () => {
  stage[bot] = (stage[bot] % 3) + 1
  demo()
}
$('#reset').onclick = () => {
  stage = [1, 1, 1]
  bot = 0
  demo()
}
let timer
function resetCopy() {
  $('#copy').innerHTML = icon('copy') + t('复制', 'Copy')
}
function build() {
  const mac = platform === 'mac'
  all('[data-platform]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.platform === platform))
  $('#requires').textContent = mac
    ? t(
        '使用搭载 Apple 芯片的 Mac，准备 Node.js 24、pnpm 12.18.0、Xcode 命令行工具、Swift 和 Rust（含 Cargo）。',
        'Use an Apple silicon Mac with Node.js 24, pnpm 12.18.0, Xcode command line tools, Swift, and Rust with Cargo.',
      )
    : t(
        '在 Linux 主机上准备 Node.js 24、pnpm 12.18.0、C/C++ 工具链、Python 和 Rust（含 Cargo）。无需安装桌面环境。',
        'On Linux, install Node.js 24, pnpm 12.18.0, a C/C++ toolchain, Python, and Rust with Cargo. No desktop required.',
      )
  const ref = 'main'
  $('#doc').href =
    'https://github.com/noir-hedgehog/nanorca/blob/' + ref + '/docs/nanorca-' + (mac ? 'mac' : 'server') + '.md'
  $('#cmd').textContent = [
    'git clone --depth 1 --branch ' + ref + ' https://github.com/noir-hedgehog/nanorca.git',
    'cd nanorca',
    'pnpm install --frozen-lockfile --ignore-scripts',
    mac
      ? 'pnpm run build:nanorca:mac'
      : 'pnpm run build:nanorca:server',
  ].join('\n')
  $('#output').textContent = mac
    ? t('构建完成后，脚本会自动验证应用签名。', 'The build script verifies the app signature.')
    : t(
        '部署时请一并保留 out/orcad 和 out/runtimes',
        'Keep out/orcad and out/runtimes together when deploying.',
      )
  resetCopy()
}
all('[data-platform]').forEach(
  (b) =>
    (b.onclick = () => {
      platform = b.dataset.platform
      build()
    }),
)
$('#copy').onclick = async () => {
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText($('#cmd').textContent)
    $('#copy').innerHTML = icon('check') + t('已复制', 'Copied')
  } catch {
    const range = document.createRange()
    range.selectNodeContents($('#cmd'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#copy').textContent = t('请手动复制', 'Copy selection')
  }
  timer = setTimeout(resetCopy, 2200)
}
function language() {
  document.documentElement.lang = en ? 'en' : 'zh-CN'
  document.title = t(
    'nanorca — Mac 上的多智能体 AI 编程工作台',
    'nanorca — AI coding workspace for Apple silicon Macs',
  )
  $('#browser-guide').href = t('browser/', 'en/browser/')
  $('#lang span').textContent = t('EN', '中文')
  labels.forEach(([el, cn]) => (el.textContent = t(cn, el.dataset.en)))
  build()
  demo()
}
$('#lang').onclick = () => {
  en = !en
  language()
  try {
    localStorage.setItem('nanorca.language', en ? 'en' : 'zh')
  } catch {}
}
try {
  en = localStorage.getItem('nanorca.language') === 'en'
} catch {}
language()
function menu(open) {
  $('#nav').classList.toggle('open', open)
  $('#menu').setAttribute('aria-expanded', open)
  $('#menu').innerHTML = icon(open ? 'x' : 'menu')
}
$('#menu').onclick = (e) => {
  const open = !$('#nav').classList.contains('open')
  menu(open)
  if (open && e.detail === 0) $('#nav a').focus()
}
document.addEventListener('click', (e) => {
  if ($('#nav').classList.contains('open') && !e.composedPath().includes($('#menu'))) menu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    menu(false)
    $('#menu').focus()
  }
})
const header = $('header')
const sections = all('#nav a').map((link) => ({ link, target: $(link.hash) }))
function active() {
  const threshold = header.offsetHeight + 24
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const current = atEnd ? sections.at(-1) : sections.findLast(({ target }) => target.getBoundingClientRect().top <= threshold)
  for (const section of sections) {
    const selected = section === current
    section.link.classList.toggle('current', selected)
    if (selected) section.link.setAttribute('aria-current', 'location')
    else section.link.removeAttribute('aria-current')
  }
}
addEventListener('scroll', active, { passive: true })
addEventListener('resize', active)
active()
