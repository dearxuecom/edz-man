import { convertToAdsResult, resolvePlcAttribute, unpackAds } from "../../packages/ads-mapper/dist/index.js";

const expect = (ok, why) => {
  if (!ok) throw new Error(why);
};
export function generate(source, target, key) {
  const { attrs, models } = target;
  const candidate = resolvePlcAttribute(attrs.length ? attrs : undefined, models);
  expect(candidate, "未找到可核对的 PLC 地址属性。");
  const pkg = structuredClone(source);
  pkg.parts[0].part_number = key;
  const result = convertToAdsResult(pkg, { rootFolder: key, wireModels: models, plcAttributes: [candidate] });
  const c = result.report.summary.coverage;
  expect(result.validation.valid && c.plcNativeBoxes === 3 && c.plcNativeAddresses === 2 && c.plcAdaptedBases === 2, "测试包的盒子或原生地址校验失败。");
  const doc = unpackAds(result.bytes);
  const macro = doc.resources.macros[0];
  const rows = macro.variants.map((v) => JSON.parse(v.content));
  const pin = (name) => models.find((m) => m.name === name)?.content?.pins?.[0]?.id;
  const expected = { key: key, macro: macro.name, code: candidate.code, up: pin("A"), down: pin("C") };
  expect(expected.up && expected.down && rows.some((r) => r.wires.length === 1), "PLCCP 的 A、C 引脚方向、编号或偏移不匹配，无法生成真实接线。");
  verify(rows, expected);
  return { expected, bytes: result.bytes, doc };
}

// Compare physical terminals and their owners. Eleace may reassign graph IDs.
export function verify(rows, e) {
  const sym = (g, n) => g?.symbolInfo?.symbolName === n;
  const boxes = (r) => r.graphs.filter((g) => sym(g, "PLCC"));
  expect(Array.isArray(rows) && rows.length === 2, "窗口宏的视图数量不符。");
  const multi = rows.find((r) => boxes(r).length === 2);
  const single = rows.find((r) => boxes(r).length === 1);
  expect(multi && single, "应有两个多线盒子和一个单线盒子。");
  expect([multi, single].every((r, i) => r.graphs.filter((g) => g.symbolInfo?.symbolName).length === [6, 2][i]), "测试图中出现缺失或额外符号。");
  const checked = [];
  function point(row, plug, no, kind, signal, address) {
    const matches = row.graphs.filter((g) => sym(g, kind) && String(g.attributeRecord?.[3301]) === plug && String(g.attributeRecord?.[3003] ?? "") === no);
    const label = plug + (no ? "." + no : "");
    expect(matches.length === 1, label + " 的端点符号或代号不符。");
    const g = matches[0], rec = g.attributeRecord;
    expect(g.id != null && boxes(row).some((b) => b.id != null && String(b.id) === String(g.boxGraph)), label + " 没有归属盒子。");
    expect(rec[3004] === signal, label + " 信号说明不符。");
    if (address) expect(rec[e.code] === address && rec[4000] !== address, label + " 的原生地址不符。");
    else expect(!rec[e.code], label + " 出现了意外地址。");
    checked.push({ terminal: label, symbol: kind, signal, address: rec[e.code] ?? null });
    return g;
  }
  for (const row of rows) {
    const ids = row.graphs.map((g) => String(g.id));
    expect(ids.length === new Set(ids).size, "图元 ID 重复。");
    for (const box of boxes(row)) expect(Number(box.width) === 24 && Number(box.height) === 16, "PLC 盒子尺寸变化，预期 24 \xD7 16 mm。");
  }
  const l = point(multi, "X1", "1", "DCP", "L+"), q = point(multi, "X1", "2", "PLCCP", "DQ", "%Q0.3");
  const i = point(multi, "X2", "1", "PLCCP", "DI", "%I4.0"), m = point(multi, "X2", "2", "DCP", "M");
  point(single, "X3", "", "DCP", "PROFINET");
  expect(String(l.boxGraph) === String(q.boxGraph) && String(i.boxGraph) === String(m.boxGraph) && String(q.boxGraph) !== String(i.boxGraph), "端点的盒子归属不符。");
  expect(multi.wires?.length === 1 && !single.wires?.length, "预期多线图一条导线，单线图无导线。");
  const w = multi.wires[0];
  const end = (side, g, pin) => String(w[side + "Symbol"]) === String(g.id) && Number(w[side + "Pin"]) === pin;
  expect(end("from", q, e.down) && end("to", i, e.up) || end("to", q, e.down) && end("from", i, e.up), "导线没有连接 X1.2 与 X2.1 的目标引脚。");
  return { boxes: 3, terminals: checked, wire: "X1.2 ↔ X2.1", addressCount: 2 };
}
