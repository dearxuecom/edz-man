import type { ConvertResult, EdzImportExtension, EmaTopology, XY } from 'ads-mapper';

type View = NonNullable<EdzImportExtension['emaConnections']>[number];
type End = EmaTopology['candidates'][number][number];
type Choice = { name: string; wireId?: string; view: View; ends: [End, End]; segments: number[]; shared?: Set<number>; stops?: number[] };

const element = (tag: string, text: string) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};

function terminal(view: View, end: End, long = false): string {
  if ('junction' in end) return `节点 ${end.junction}`;
  const p = view.pins[end.pin];
  const id = `${p.object} · 槽 ${p.slot}`;
  const row = p.featureRowId == null ? '' : ` · 材料行 ${p.featureRowId}`;
  if (!long) return p.label || id;
  const link = view.windowPins?.find(l => l.pin === end.pin);
  const ads = link?.adsPinId == null ? '' : ` · ADS ${link.graphId} 引脚 ${link.adsPinId}`;
  return `${p.label || '无代号'}　${id}${row}${ads}`;
}

function draw(container: HTMLElement, choice: Choice) {
  const { view, ends, segments, stops } = choice;
  const { candidates, blocked } = view.topology!;
  const junctions = (view.connections?.junctions ?? []) as { pos: XY }[];
  const pos = (e: End) => 'pin' in e ? view.pins[e.pin].pos : junctions[e.junction].pos;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-label', '候选连接段和所选端点的相对位置');
  const path = (d: string, color: string, width: number, dashed = false) => {
    const el = document.createElementNS(svg.namespaceURI, 'path');
    el.setAttribute('d', d);
    el.setAttribute('stroke', color);
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke-linecap', 'round');
    el.setAttribute('stroke-width', String(width));
    el.setAttribute('vector-effect', 'non-scaling-stroke');
    if (dashed) el.setAttribute('stroke-dasharray', '5 6');
    svg.append(el);
  };
  const line = ([a,b]: End[]) => `M${pos(a).x} ${pos(a).y}L${pos(b).x} ${pos(b).y}`;
  path(candidates.map(line).join(' '), '#8699b5', 2);
  path(blocked.map(([a,b]) => line([a,b])).join(' '), '#b24d25', 2, true);
  const color = stops ? '#b6401d' : '#006b62';
  path(stops ? line(ends) : segments.map(i => line(candidates[i])).join(' '), color, 4, !!stops);
  const shared = segments.filter(i => choice.shared?.has(i));
  if (shared.length) path(shared.map(i => line(candidates[i])).join(' '), '#8751bb', 5);
  const dot = ({x,y}: XY) => `M${x} ${y}h0`;
  path(junctions.map(j => dot(j.pos)).join(' '), '#536681', 5);
  path(ends.map(e => dot(pos(e))).join(' '), '#fff', 15);
  path(ends.map(e => dot(pos(e))).join(' '), color, 10);
  if (stops) path(stops.map(i => dot(view.markers![i].position)).join(' '), '#b6401d', 8);
  const title = element('strong', stops ? '断点已阻止' : choice.wireId ? '实验性导线 ' + choice.wireId : '候选路径');
  const left = element('div', terminal(view, ends[0], true));
  const right = element('div', terminal(view, ends[1], true));
  const note = element('div', stops
    ? '阻断对象　' + stops.map(i => view.markers![i].object).join('、')
    : '候选段索引　' + segments.join(' → '));
  const detail = element('div', '');
  detail.append(title, left, right, note);
  if (shared.length) detail.append(element('div', '紫色共用段　' + shared.join('、')));
  const crossed = new Set(segments.flatMap(i => candidates[i].flatMap(e => 'junction' in e ? [e.junction] : [])));
  for (const j of crossed) {
    const target = view.nativeJunctions?.find(n => n.junction === j);
    const turns = view.topology!.junctionLinks[j].map(pair => pair.join(' ↔ ')).join('、');
    const label = target ? `${target.graphId} · ${target.symbolName} ${target.variant}` : `节点 ${j}`;
    detail.append(element('div', label + '　' + turns));
  }
  container.replaceChildren(svg, detail);
  const box = svg.getBBox();
  const pad = Math.max(1, box.width, box.height) * 0.065;
  svg.setAttribute('viewBox', [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].join(' '));
}

/** Only plot the actual ADS extension. With remarks off we still have counts. */
export function renderRoutes(root: HTMLElement, result: ConvertResult) {
  root.replaceChildren();
  const s = result.report.summary;
  if (!s.candidateSegments && !s.blockedSegments && !s.windowPins) return;
  root.append(element('div', 'EMA 端点和路径核对'));
  root.firstElementChild!.className = 'section-title';
  if (s.windowPins) root.append(element('p',
    `窗口宏端点 ${s.windowPins}　唯一匹配材料行 ${s.windowPinsWithUniqueRow ?? 0}`));
  if (s.dualPoints || s.foldedPoints) root.append(element('p',
    `双端连接点 DCP2 ${s.dualPoints ?? 0}　按断点折叠为 DCP ${s.foldedPoints ?? 0}`));
  if (!s.candidateSegments && !s.blockedSegments) {
    root.append(element('p', '当前没有可追踪的内部候选连接段。'));
    return;
  }
  root.append(element('p', `候选段 ${s.candidateSegments ?? 0}　端点间路径 ${s.candidateRoutes ?? 0}　共用段 ${s.sharedSegments ?? 0}　断点阻止 ${s.blockedSegments ?? 0}　未成路径 ${s.untracedSegments ?? 0}`));
  root.append(element('p', s.nativeWires ? `已写入 ${s.nativeWires} 条实验性导线，含 ${s.nativeJunctions ?? 0} 个转向节点。请在目标平台核对引脚。` : '未生成物理导线。'));
  const issues = new Set(result.report.parts.flatMap(p => p.facts.wireIssues ?? []));
  if (issues.size) {
    const details = document.createElement('details');
    details.className = 'wire-models';
    details.append(element('summary', `查看接线条件和缺少的引脚模型（${issues.size} 项）`));
    for (const issue of issues) details.append(element('p', issue));
    root.append(details);
  }
  const choices: Choice[] = [];
  for (const m of result.ads.materials) {
    const ext: EdzImportExtension | undefined = JSON.parse(m.otherAttributes || '{}').edzImport;
    for (const view of ext?.emaConnections ?? []) {
      if (!view.topology) continue;
      const type = view.functionType === 1 ? '多线' : view.functionType === 2 ? '单线' : '总览';
      const name = `${m.materialNo}　${type} ${String.fromCharCode(65 + view.variantId)}`;
      const wires = new Map(view.nativeWires?.map(w => [w.segment ?? view.topology!.routes![w.route].segments[0], w.wireId]));
      const seen = new Set<number>(), shared = new Set<number>();
      for (const route of view.topology.routes ?? []) for (const i of route.segments) {
        if (seen.has(i)) shared.add(i);
        seen.add(i);
      }
      for (const { from, to, segments } of view.topology.routes ?? []) {
        const wireId = segments.every(i => wires.has(i)) ? segments.map(i => wires.get(i)).join(' → ') : undefined;
        choices.push({ name, view, wireId, shared, ends: [{pin: from}, {pin: to}], segments });
      }
      for (const [a,b,stops] of view.topology.blocked) {
        choices.push({ name, view, ends: [a,b], stops, segments: [] });
      }
    }
  }
  if (!choices.length) {
    root.append(element('p', '图示需要扩展备注中保存的完整路径或阻断记录。'));
    return;
  }
  const select = document.createElement('select');
  select.setAttribute('aria-label', '选择候选路径或阻断记录');
  for (const [i, { name, view, ends, stops, wireId }] of choices.entries()) {
    const description = ends.map(end => terminal(view, end)).join(' ↔ ');
    select.add(new Option(`${i + 1}　${name}　${stops ? '阻断　' : wireId ? wireId + '　' : ''}${description}`, String(i)));
  }
  const panel = element('div', '');
  panel.className = 'route-panel';
  root.append(select, panel, element('p', '示意图只显示连接段。绿色为所选路径，红色虚线表示断点阻止的连接。'));
  select.onchange = () => draw(panel, choices[select.selectedIndex]);
  draw(panel, choices[0]);
}
