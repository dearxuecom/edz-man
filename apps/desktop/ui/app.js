const paths = {
  open: 'M3 8V5a1 1 0 0 1 1-1h6l3 3h7v4M2 10h20l-3 10H4z',
  box: 'm12 2 10 5.5v10L12 23 2 17.5v-10z M2 7.5 12 13l10-5.5 M12 13v10M7 5l10 5.5',
  search: 'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  export: 'M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6',
  check: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1',
  image: 'M3 4h18v16H3zM3 17l6-6 4 4 2-2 6 6M15 8h2v2h-2z',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  fit: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M8 8h8v8H8z',
  minus: 'M5 12h14',
  plus: 'M5 12h14m-7-7v14',
  close: 'M6 6l12 12M6 18 18 6',
  invert: 'M3 3h7v7H3zM14 14h7v7h-7zM14 6l2 2 5-5M3 17l2 2 5-5',
  log: 'M3 4h18v16H3zM6 9l3 3-3 3m6 0h5',
  pause: 'M8 5v14m8-14v14',
  stop: 'M5 5h14v14H5z',
  resume: 'M6 4v16l14-8z',
}
function icon(name) {
  const s = svg('svg', {
    class: 'icon',
    viewBox: '0 0 24 24',
    stroke: 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'stroke-width': 1.8,
    fill: 'none',
    'aria-hidden': true,
  })
  s.append(svg('path', { d: paths[name] }))
  return s
}
document.querySelectorAll('[data-icon]').forEach((n) => n.prepend(icon(n.dataset.icon)))
function send(cmd, args = {}) {
  window.ipc.postMessage(JSON.stringify({ cmd, ...args }))
}
const fmt = (n) => n.toLocaleString('zh-CN')
const bytes = (n) =>
  n == null
    ? '缺失'
    : n < 1024
      ? n + ' B'
      : n < 1048576
        ? (n / 1024).toFixed(1) + ' KB'
        : (n / 1048576).toFixed(1) + ' MB'
let rows = [],
  filtered = [],
  checked = new Set(),
  active = -1,
  only = false,
  info,
  previewTimer,
  busy = false,
  exporting = false,
  paused = false,
  folder = '',
  format = 'ads',
  base = '',
  tab = 'about'
function log(text) {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  const entries = $('entries')
  entries.append(el('div', '[' + time + ']  ' + text))
  if (entries.childElementCount > 300) entries.firstElementChild.remove()
  entries.scrollTop = entries.scrollHeight
}
function status(text, ratio, warn = false) {
  $('status').textContent = text
  $('status').title = text
  $('status').classList.toggle('warn', warn)
  if (ratio != null) $('bar').value = ratio * 100
}
function loading(value) {
  busy = value
  $('open').disabled = $('choose').disabled = value
  $('search').disabled = $('only').disabled = value || !rows.length
  $('pause').hidden = $('stop').hidden = !exporting
  controls()
}
function controls() {
  $('count').textContent = fmt(checked.size)
  $('export').disabled = busy || !checked.size
  $('all').disabled = $('invert').disabled = busy || !filtered.length
  $('only').setAttribute('aria-pressed', only)
  const visible = filtered.reduce((sum, i) => sum + Number(checked.has(i)), 0)
  $('all').checked = visible > 0 && visible === filtered.length
  $('all').indeterminate = visible > 0 && visible < filtered.length
  $('selection').textContent =
    checked.size > visible ? '含 ' + fmt(checked.size - visible) + ' 个已隐藏勾选项' : ''
}
function filter() {
  const words = $('search').value.toLowerCase().replaceAll('\\', '/').trim().split(/\s+/)
  filtered = []
  rows.forEach((r, i) => {
    if ((!only || checked.has(i)) && words.every((w) => r.index.includes(w))) filtered.push(i)
  })
  $('scroll').scrollTop = 0
  $('empty').hidden = !!rows.length
  $('noResults').hidden = !rows.length || !!filtered.length
  $('list').style.height = filtered.length * 40 + 'px'
  $('amount').textContent = fmt(filtered.length)
  $('range').textContent = rows.length
    ? '显示 ' + fmt(filtered.length) + ' / ' + fmt(rows.length) + ' 个部件'
    : '尚未打开文件'
  if (!filtered.includes(active)) focusRow(filtered[0] ?? -1)
  renderRows()
  controls()
}
function renderRows() {
  const area = $('scroll'),
    list = $('list'),
    batch = document.createDocumentFragment()
  const first = Math.max(0, Math.floor(area.scrollTop / 40) - 4)
  const end = Math.min(filtered.length, first + Math.ceil(area.clientHeight / 40) + 9)
  for (let k = first; k < end; k++) {
    const id = filtered[k],
      row = rows[id],
      n = el('div', null, 'record columns')
    n.setAttribute('role', 'option')
    n.setAttribute('aria-selected', active === id)
    n.style.top = k * 40 + 'px'
    n.classList.toggle('warn', !!row.warning || row.items.some((i) => i.size == null))
    const box = el('input')
    box.type = 'checkbox'
    box.checked = checked.has(id)
    box.disabled = busy
    box.setAttribute('aria-label', '勾选 ' + row.number)
    box.onclick = (e) => {
      e.stopPropagation()
      toggle(id)
    }
    n.append(box)
    for (const value of [row.number, row.model || row.order, row.brand, row.description]) {
      const cell = el('span', value || '—')
      cell.title = value || ''
      n.append(cell)
    }
    n.onclick = () => {
      if (!busy) {
        focusRow(id)
        area.focus({ preventScroll: true })
      }
    }
    batch.append(n)
  }
  list.replaceChildren(batch)
}
function focusRow(id) {
  active = id
  clearTimeout(previewTimer)
  info = null
  renderRows()
  meta()
  viewer.clear(id < 0 ? '选择部件后显示图形' : '正在解析宏…')
  if (id >= 0)
    previewTimer = setTimeout(() => {
      if (!busy) send('preview', { id })
    }, 100)
}
function toggle(id) {
  if (busy) return
  if (checked.has(id)) checked.delete(id)
  else checked.add(id)
  if (only) filter()
  else {
    renderRows()
    controls()
  }
}
function bulk(mode) {
  const add = filtered.some((i) => !checked.has(i))
  for (const i of filtered) {
    if (mode === 'invert' ? !checked.has(i) : add) checked.add(i)
    else checked.delete(i)
  }
  if (only) filter()
  else {
    renderRows()
    controls()
  }
}
function meta() {
  const row = rows[active],
    node = $('meta')
  node.replaceChildren()
  $('itemCount').textContent = row?.items.length || 0
  for (const id of ['about', 'resources']) $(id).setAttribute('aria-pressed', id === tab)
  if (!row) {
    node.append(el('small', '未选择部件'))
    return
  }
  if (row.warning) node.append(el('p', row.warning, 'warn'))
  if (tab === 'resources') {
    for (const file of row.items) {
      const n = el('div', null, 'file')
      const tag = el(
        'span',
        { macro: '宏文件', document: '文档', picture: '产品图', partxml: '部件数据' }[file.kind] || file.kind,
        file.kind,
      )
      const label = el('label', file.path.split(/[\\/]/).pop())
      label.append(el('small', file.path))
      label.title = file.path
      n.append(tag, label, el('em', bytes(file.size), file.size == null ? 'warn' : ''))
      node.append(n)
    }
    return
  }
  const dl = el('dl')
  const add = (k, v) => {
    if (v) dl.append(el('dt', k), el('dd', v))
  }
  add('部件号', row.number)
  add('型号', row.model)
  add('制造商', row.brand)
  add('描述', row.description)
  const dims = ['width', 'height', 'depth'].map((k) => info?.attributes.find((a) => a.key === k)?.value)
  if (dims.every(Boolean)) add('宽 × 高 × 深', dims.join(' × ') + ' mm')
  if (row.order !== row.model) add('订货号', row.order)
  add('部件变体', row.variants + ' 个')
  node.append(dl)
}
$('scroll').onscroll = renderRows
new ResizeObserver(renderRows).observe($('scroll'))
$('scroll').onkeydown = (e) => {
  if (busy || active < 0) return
  if (e.key === ' ' && e.target === $('scroll')) {
    e.preventDefault()
    toggle(active)
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const i = filtered.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1)
    if (filtered[i] != null) {
      focusRow(filtered[i])
      $('list').querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
    }
  }
}
$('about').onclick = $('resources').onclick = (e) => {
  tab = e.currentTarget.id
  meta()
}
$('search').oninput = filter
$('only').onclick = () => {
  only = !only
  filter()
}
$('resetFilter').onclick = () => {
  only = false
  $('search').value = ''
  filter()
}
$('all').onclick = () => bulk('all')
$('invert').onclick = () => bulk('invert')
$('open').onclick = $('choose').onclick = () => {
  if (!busy) send('open')
}
$('help').onclick = () => $('guide').showModal()
$('closeGuide').onclick = () => $('guide').close()
$('logToggle').onclick = () => {
  $('logs').hidden = !$('logs').hidden
  $('entries').scrollTop = $('entries').scrollHeight
}
$('clear').onclick = () => $('entries').replaceChildren()
window.onkeydown = (e) => {
  if (!e.ctrlKey || document.querySelector('dialog[open]')) return
  if (e.key === 'o') {
    e.preventDefault()
    $('open').click()
  }
  if (e.key === 'k') {
    e.preventDefault()
    $('search').focus()
  }
}

function configure() {
  const split = $('settings').elements.split.value === 'yes'
  $('ads').setAttribute('aria-pressed', format === 'ads')
  $('edz').setAttribute('aria-pressed', format === 'edz')
  $('nameRow').hidden = split
  $('parallel').hidden = !split
  $('suffix').textContent = '.' + format
  $('formatHint').textContent =
    format === 'ads'
      ? '转换为 Eleace 物料包，包含可用的图片、符号和 2D 宏。'
      : '重建部件清单，保留引用文件并去重共享资源。'
  $('start').disabled = !folder || (!split && !$('saveName').value.trim())
  $('destination').title = folder
  $('destination').textContent = folder || '请选择文件夹'
}
function switchFormat(value) {
  format = value
  const max = Math.min(navigator.hardwareConcurrency || 2, format === 'ads' ? 2 : 8, checked.size)
  $('workers').replaceChildren(...[1, 2, 4, 6, 8].filter((n) => n <= max).map((n) => new Option(n, n)))
  $('workers').value = max >= 4 ? '4' : String(max > 1 ? 2 : 1)
  configure()
}
$('export').onclick = () => {
  $('num').textContent = fmt(checked.size)
  $('saveName').value = checked.size === 1 ? rows[Array.from(checked)[0]].number : base + '_选中部件'
  switchFormat(format)
  $('options').showModal()
}
$('settings').oninput = configure
$('ads').onclick = () => switchFormat('ads')
$('edz').onclick = () => switchFormat('edz')
$('folder').onclick = () => send('folder')
$('cancel').onclick = () => $('options').close()
function showPause() {
  $('pause').replaceChildren(icon(paused ? 'resume' : 'pause'), paused ? '继续' : '暂停')
}
$('settings').onsubmit = (e) => {
  e.preventDefault()
  if (busy || $('start').disabled) return
  const split = $('settings').elements.split.value === 'yes'
  const options = {
    split,
    name: $('saveName')
      .value.trim()
      .replace(/\.(edz|ads)$/i, ''),
    format,
    ids: Array.from(checked).sort((a, b) => a - b),
    verify: $('verify').checked,
    workers: Number($('workers').value),
  }
  $('options').close()
  exporting = true
  paused = false
  showPause()
  $('pause').disabled = $('stop').disabled = false
  loading(true)
  renderRows()
  log('导出 ' + checked.size + ' 个部件 · ' + format.toUpperCase() + ' · ' + folder)
  status('准备导出…', 0)
  send('export', { options })
}
$('pause').onclick = () => {
  paused = !paused
  send(paused ? 'pause' : 'resume')
  showPause()
  status(paused ? '已请求暂停 · 等待当前操作结束' : '继续导出…')
}
$('stop').onclick = () => {
  send('stop')
  $('pause').disabled = $('stop').disabled = true
  status('正在停止，已完成的文件将保留…')
}
$('reveal').onclick = () => send('reveal')
$('closeResult').onclick = () => $('summary').close()

window.receive = (m) => {
  switch (m.event) {
    case 'opening':
      loading(true)
      break
    case 'cancel':
      loading(false)
      renderRows()
      if (!info && active >= 0) focusRow(active)
      break
    case 'loading':
      if ($('full').open) $('full').close()
      if ($('options').open) $('options').close()
      loading(true)
      status('正在读取部件清单…', m.done / m.total)
      break
    case 'catalog':
      if ($('summary').open) $('summary').close()
      base = m.name.replace(/\.edz$/i, '')
      rows = m.rows
      active = -1
      checked.clear()
      only = false
      $('search').value = ''
      for (const r of rows) {
        r.items = Array.from(new Map(r.items.map((i) => [i.path, i])).values())
        r.index = [r.number, r.model, r.order, r.description, r.brand, ...r.items.map((i) => i.path)]
          .join(' ')
          .replaceAll('\\', '/')
          .toLowerCase()
      }
      $('file').textContent = m.name
      $('file').title = m.name
      $('filesize').textContent = bytes(m.size)
      loading(false)
      filter()
      status(
        '已加载 ' +
          fmt(rows.length) +
          ' 个部件 · ' +
          fmt(m.entries) +
          ' 个条目 · 解压大小 ' +
          bytes(m.expanded),
        1,
      )
      log(m.name + ' · ' + $('status').textContent)
      break
    case 'preview':
      if (m.data.id !== active) break
      info = m.data
      meta()
      viewer.load(info, rows[active].number)
      break
    case 'folder':
      folder = m.path || ''
      configure()
      break
    case 'progress': {
      const { done, total, message } = m.data
      if (message) log(message)
      if (!paused && !$('stop').disabled) status('正在导出 ' + done + ' / ' + total + ' 个文件', done / total)
      break
    }
    case 'complete': {
      const r = m.report
      exporting = false
      loading(false)
      renderRows()
      const title = r.stopped ? '导出已停止' : r.errors.length ? '导出存在错误' : '导出完成'
      const msg =
        '已保存 ' +
        r.files.length +
        ' 个文件 · ' +
        r.errors.length +
        ' 个失败 · ' +
        r.warnings.length +
        ' 条校验提示'
      $('summaryTitle').textContent = title
      $('message').textContent = msg
      $('logResult').textContent = [...r.errors, ...r.warnings, ...r.files].join('\n')
      $('summary').showModal()
      status(title + ' · ' + msg, r.stopped ? null : 1, !!r.errors.length)
      log(title + ' · ' + msg)
      if (!info && active >= 0) focusRow(active)
      break
    }
    case 'error':
      if (m.id != null) {
        if (m.id !== active) break
        viewer.clear(m.message)
      } else {
        exporting = false
        loading(false)
        renderRows()
        status(m.message, 0, true)
      }
      log(m.message)
      break
  }
}
viewer.clear('选择部件后显示图形')
meta()
if (window.ipc) send('ready')
