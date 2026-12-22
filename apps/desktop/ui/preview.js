// All CAD geometry is in local millimetres. Build elements directly so no EDZ
// text, file path or XML can become markup, a URL, or executable script.
const $ = (id) => document.getElementById(id)
function el(tag, text, cls) {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  if (cls) node.className = cls
  return node
}
function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  return node
}
function vector(view, photo) {
  const root = svg('svg', {
    fill: 'none',
    stroke: '#244f84',
    'stroke-width': 0.26,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  })
  const { prims = [], pins = [] } = view.symbol || {}
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity
  function point({ x, y }) {
    x0 = Math.min(x, x0)
    x1 = Math.max(x, x1)
    y0 = Math.min(y, y0)
    y1 = Math.max(y, y1)
    return x + ',' + y
  }
  function text(pos, label, size = 1.7, anchor = 'Center', angle = 0, fill = '#193c67') {
    if (!label || !pos) return
    const { x, y } = pos
    const n = svg('text', {
      x,
      y,
      fill,
      stroke: 'none',
      'font-size': size,
      'text-anchor': { Left: 'start', Right: 'end' }[anchor] || 'middle',
      transform: 'rotate(' + -angle + ' ' + x + ' ' + y + ')',
      'dominant-baseline': 'central',
    })
    const lines = String(label).split(/\r?\n/)
    lines.forEach((line, i) => {
      const span = svg('tspan', { x, y: y + i * size * 1.18 })
      span.textContent = line
      n.append(span)
    })
    point(pos)
    root.append(n)
  }
  const functions = view.ema_functions || []
  const objects = new Map(functions.map((f) => [f.object, f]))
  const color = (p) =>
    p.color && p.color.join(',') !== '255,0,255' ? 'rgb(' + p.color.join(',') + ')' : '#244f84'
  for (const item of prims) {
    const [kind, p] = Object.entries(item)[0]
    const stroke = color(p)
    const pen = {
      stroke,
      fill: p.fill ? stroke : 'none',
      'stroke-width': p.width > 0 ? p.width : 0.26,
      'stroke-dasharray': p.dashed ? '1.8 1.2' : 'none',
    }
    if (kind === 'Line' || kind === 'Poly' || kind === 'Path') {
      const pts = kind === 'Line' ? [p.a, p.b] : p.pts
      root.append(svg(p.closed ? 'polygon' : 'polyline', { ...pen, points: pts.map(point).join(' ') }))
    } else if (kind === 'Circle') {
      point({ x: p.c.x - p.r, y: p.c.y - p.r })
      point({ x: p.c.x + p.r, y: p.c.y + p.r })
      root.append(svg('circle', { ...pen, cx: p.c.x, cy: p.c.y, r: p.r }))
    } else if (kind === 'Text') text(p.pos, p.text, p.size, p.anchor, p.angle, stroke)
    else if (kind === 'Field' && p.kind === 'Tag') {
      const owners = functions.filter(
        (f) =>
          f.tag_default?.pos &&
          Math.hypot(f.tag_default.pos.x - p.pos.x, f.tag_default.pos.y - p.pos.y) < 0.001,
      )
      if (owners.length === 1) {
        const hit = owners[0],
          frame = hit.plc_frame || hit.device_frame
        const anchor = frame && p.pos.x < frame.x ? 'Right' : p.anchor
        text(p.pos, hit.tag_default.mark + hit.tag_default.counter, p.size, anchor, p.angle)
      }
    } else if (kind === 'PartPicture' && photo) {
      p.corners.forEach(point)
      const xs = p.corners.map((c) => c.x),
        ys = p.corners.map((c) => c.y)
      root.append(
        svg('image', {
          href: photo,
          x: Math.min(...xs),
          y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys),
        }),
      )
    } else if ((kind === 'Image' || kind === 'PartPicture') && p.data) {
      const src = p.data.startsWith('iVBOR')
        ? 'data:image/png;base64,' + p.data
        : p.data.startsWith('/9j/')
          ? 'data:image/jpeg;base64,' + p.data
          : p.data
      if (!/^data:image\/(png|jpeg|bmp|gif);base64,/i.test(src)) continue
      const [a, b, , d] = p.corners
      p.corners.forEach(point)
      root.append(
        svg('image', {
          width: 1,
          height: 1,
          preserveAspectRatio: 'none',
          href: src,
          transform: 'matrix(' + [b.x - a.x, b.y - a.y, d.x - a.x, d.y - a.y, a.x, a.y].join(' ') + ')',
        }),
      )
    }
  }
  const visible = pins.filter((p) => !p.internal)
  for (const p of visible) point(p.pos)
  const bounds = [x0, y0, x1, y1]
  const printed = new Set(prims.filter((p) => p.Text).map((p) => p.Text.text))
  for (const p of visible) {
    const owner = objects.get(p.source_object)
    const label = [owner?.plug, p.label].filter(Boolean).join('.')
    const { x, y } = p.pos
    const contact = svg('circle', {
      cx: x,
      cy: y,
      r: 0.58,
      fill: '#fff',
      stroke: '#087964',
      'stroke-width': 0.3,
    })
    const title = svg('title', {})
    title.textContent = [label, p.description].filter(Boolean).join('   ')
    contact.append(title)
    root.append(contact)
    const near = [x - bounds[0], y - bounds[1], bounds[2] - x, bounds[3] - y]
    const side = near.indexOf(Math.min(...near))
    const marking = [label, p.description].filter((s) => s && !printed.has(s)).join('  ')
    if (!marking) continue
    const horizontal = side % 2 === 0
    const sign = side < 2 ? -1 : 1
    const offset = 1.2 + Math.min(13, marking.length * 0.5)
    const at = horizontal ? { x: x + sign * offset, y } : { x, y: y + sign * offset }
    text(at, marking, 1.65, 'Center', horizontal ? 0 : 90, '#006c62')
  }
  if (!Number.isFinite(x0)) return null
  // Include outlying labels and rotation in the zoom-to-fit rectangle.
  const measure = svg('svg', { width: 0, height: 0 })
  measure.style.position = 'fixed'
  document.body.append(measure)
  measure.append(root)
  const b = root.getBBox()
  measure.remove()
  const pad = Math.max(1, Math.max(b.width, b.height) * 0.035)
  root.setAttribute('viewBox', [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].join(' '))
  return root
}

// OpenECraft exports a Z-up triangle mesh. Use an orthographic depth buffer,
// flat face normals and a fixed light. Retain one GL context across parts.
function renderer() {
  const canvas = el('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()
  const shader = (kind, source) => {
    const s = gl.createShader(kind)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
    layout(location=0) in vec3 vertex;
    uniform vec2 rotation; uniform vec2 scale;
    out vec3 p;
    void main(){
      vec2 c=cos(rotation),s=sin(rotation);
      float side=vertex.x*c.x-vertex.y*s.x;
      float front=vertex.x*s.x+vertex.y*c.x;
      p=vec3(side,vertex.z*c.y-front*s.y,front*c.y+vertex.z*s.y);
      gl_Position=vec4(p.xy*scale,-p.z,1.);
    }`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    in vec3 p;
    out vec4 c;
    void main(){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float light=.24+.52*max(0.,dot(n,normalize(vec3(-.55,.85,.72))))+.2*abs(n.z);
      c=vec4(mix(vec3(.05,.14,.22),vec3(.85,.93,.97),light),1.);
    }`,
  )
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  const angle = gl.getUniformLocation(program, 'rotation'),
    scale = gl.getUniformLocation(program, 'scale')
  let count = 0
  return {
    canvas,
    load(mesh) {
      const lo = [Infinity, Infinity, Infinity],
        hi = lo.map((v) => -v)
      for (const v of mesh.vertices)
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], v[i])
          hi[i] = Math.max(hi[i], v[i])
        }
      const diameter = Math.hypot(...hi.map((v, i) => v - lo[i])) || 1
      const points = new Float32Array(mesh.vertices.length * 3)
      mesh.vertices.forEach((v, j) => {
        for (let i = 0; i < 3; i++) points[3 * j + i] = (2 * v[i] - hi[i] - lo[i]) / diameter
      })
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
      const indices = Uint32Array.from(mesh.triangles.flat())
      count = indices.length
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    },
    draw(yaw, pitch, zoom) {
      const w = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio))
      const h = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform2f(angle, yaw, pitch)
      gl.uniform2f(scale, zoom * Math.min(1, h / w), zoom * Math.min(1, w / h))
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0)
    },
  }
}

const viewer = (() => {
  const art = $('art'),
    strip = $('strip'),
    stage = $('stage'),
    gallery = $('gallery')
  let pages = [],
    current = -1,
    zoom,
    x,
    y,
    yaw,
    pitch,
    drag,
    model,
    number
  function update() {
    $('fit').textContent = Math.round(zoom * 100) + '%'
    if (pages[current]?.mesh && model) model.draw(yaw, pitch, zoom)
    else art.style.transform = `translate(${x}px,${y}px) scale(${zoom})`
  }
  function reset() {
    x = y = 0
    zoom = 1
    yaw = 0.57
    pitch = 0.39
    art.style.transform = ''
    update()
  }
  function scale(amount) {
    zoom = Math.max(0.15, Math.min(20, zoom * amount))
    update()
  }
  function image(src) {
    const img = el('img')
    img.src = src
    img.alt = ''
    return img
  }
  function select(i) {
    const page = pages[i]
    if (!page) return
    current = i
    Array.from(strip.children).forEach((n, k) => n.setAttribute('aria-pressed', k === i))
    strip.children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    $('notice').textContent = ''
    $('pages').textContent = i + 1 + ' / ' + pages.length
    $('details').textContent = [page.name, page.detail, page.file].filter(Boolean).join('  ·  ')
    $('details').title = $('details').textContent
    art.replaceChildren()
    if (page.mesh) {
      try {
        model ||= renderer()
      } catch {
        model = null
      }
      if (model) {
        model.load(page.mesh)
        art.append(model.canvas)
      } else if (page.src) {
        art.append(image(page.src))
        $('details').textContent = 'WebGL 不可用 · 已显示内嵌预览图'
      } else $('notice').textContent = '该设备无法使用 WebGL 2'
    } else art.append(page.node ? page.node.cloneNode(true) : image(page.src))
    reset()
  }
  function clear(message) {
    pages = []
    current = -1
    art.replaceChildren()
    strip.replaceChildren()
    $('notice').textContent = message
    $('pages').textContent = ''
    $('expand').disabled = true
    strip.hidden = document.querySelector('.float').hidden = $('details').hidden = true
  }
  function load(data, key) {
    clear('')
    number = key
    for (const a of data.photos) pages.push({ ...a, name: '产品图' })
    const thumb = data.embedded.find((e) => e.type === '10')
    if (data.mesh?.triangles?.length)
      pages.push({
        name: '3D 模型',
        mesh: data.mesh,
        src: thumb?.src,
        detail: data.mesh.triangles.length.toLocaleString() + ' 个三角面 · 拖动旋转',
      })
    const types = {
      1: '多线原理图',
      2: '单线图',
      3: '关联参考',
      4: '总览图',
      5: '图形页',
      6: '布局图',
      7: '管仪图',
      8: '流体图',
      9: '拓扑图',
      10: '3D 预览',
    }
    for (const v of data.variants) {
      const node = vector(v, data.photos[0]?.src)
      if (!node) continue
      const name = (types[v.function_type] || '图形') + ' ' + String.fromCharCode(65 + v.variant_id)
      const detail =
        (v.symbol.prims || []).length +
        ' 个图元 · ' +
        (v.symbol.pins || []).filter((p) => !p.internal).length +
        ' 个连接点' +
        (v.unresolved ? ' · ' + v.unresolved + ' 个未解析引用' : '')
      pages.push({ node, name, detail, file: v.file })
    }
    for (const a of data.embedded)
      pages.push({
        ...a,
        name: (types[a.type] || '内嵌图') + ' ' + String.fromCharCode(65 + Number(a.variant)),
        detail: '内嵌位图',
      })
    if (!pages.length) {
      clear('该部件没有可预览的图片或宏')
      return
    }
    pages.forEach((p, i) => {
      const button = el('button'),
        thumb = el('div', null, 'thumb')
      if (p.src) thumb.append(image(p.src))
      else if (p.node) thumb.append(p.node)
      else thumb.append(icon('box'))
      button.append(thumb, el('span', p.name))
      button.title = [p.file, p.detail].filter(Boolean).join(' · ')
      button.onclick = () => select(i)
      strip.append(button)
    })
    strip.hidden = document.querySelector('.float').hidden = $('expand').disabled = false
    $('details').hidden = false
    select(0)
  }
  function toggle() {
    if ($('full').open) {
      $('full').close()
      return
    }
    if (!pages.length) return
    $('expanded').append(gallery)
    $('previewTitle').textContent = number
    $('expand').replaceChildren(icon('close'), '关闭')
    $('full').showModal()
    reset()
  }
  $('full').onclose = () => {
    document.querySelector('aside').prepend(gallery)
    $('previewTitle').textContent = '图片与 EMA 图形'
    $('expand').replaceChildren(icon('expand'), '放大查看')
    reset()
  }
  $('full').onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      select((current + (e.key === 'ArrowLeft' ? -1 : 1) + pages.length) % pages.length)
    }
  }
  $('expand').onclick = toggle
  stage.ondblclick = (e) => {
    if (!e.target.closest('button')) toggle()
  }
  $('fit').onclick = $('home').onclick = reset
  $('more').onclick = () => scale(1.25)
  $('less').onclick = () => scale(0.8)
  stage.onwheel = (e) => {
    e.preventDefault()
    scale(e.deltaY < 0 ? 1.14 : 1 / 1.14)
  }
  strip.onwheel = (e) => {
    if (e.deltaY) {
      strip.scrollLeft += e.deltaY
      e.preventDefault()
    }
  }
  stage.onpointerdown = (e) => {
    if (e.target.closest('button') || !pages.length) return
    stage.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  stage.onpointermove = (e) => {
    if (!drag) return
    const dx = e.clientX - drag[0],
      dy = e.clientY - drag[1]
    drag = [e.clientX, e.clientY]
    if (model && pages[current]?.mesh) {
      yaw += dx * 0.012
      pitch = Math.max(-1.56, Math.min(1.56, pitch + dy * 0.012))
    } else {
      x += dx
      y += dy
    }
    update()
  }
  stage.onlostpointercapture = () => (drag = null)
  new ResizeObserver(() => {
    if (model && pages[current]?.mesh) update()
  }).observe(stage)
  return { clear, load }
})()
