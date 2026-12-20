import { generate, verify } from "./logic.mjs";

const $ = (id) => document.getElementById(id);
const note = (s, bad = false) => {
  $("message").textContent = s;
  $("message").className = bad ? "bad" : "";
};
let pending, tab, sessionKey, expected, report;
const show = () => {
  $("key").textContent = expected?.key ?? "待生成";
  $("open").disabled = $("save").disabled = !pending;
  $("check").disabled = !expected;
  $("report").disabled = !report;
  $("make").disabled = false;
};
const download = (name, blob) => {
  const href = URL.createObjectURL(blob), a = document.createElement("a");
  a.download = name;
  a.href = href;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 20000);
};

// Runs in the active design page. Keep authentication in that page and return only test metadata.
async function targetTask(action, arg) {
  try {
    if (location.origin !== "https://www.eleace.cn" || !/^\/design(?:\/|$)/.test(location.pathname)) return { issue: "请在 Eleace 设计页使用。" };
    const visible = () => {
      const el = document.querySelector(".adz-import-modal");
      return !!(el?.getBoundingClientRect().width && el.getBoundingClientRect().height && getComputedStyle(el).visibility !== "hidden");
    };
    if (action === "dialog") {
      if (visible()) return { issue: "请先关闭已打开的导入弹窗。" };
      if (!window.AICmd?.run) return { issue: "请先登录并等设计编辑器加载完成。" };
      const value = await window.AICmd.run("importAds", arg);
      for (let j = 0; j < 30 && !visible(); j++) await new Promise((r) => setTimeout(r, 200));
      if (!visible() || Number(value?.materialCount) !== 1) return { issue: "未核实测试物料及导入弹窗，请查看设计页的错误提示。" };
      return { ok: true };
    }
    const post = async (path, body) => {
      const auth = localStorage.getItem("Authorization");
      if (!auth) throw new Error("尚未登录，请在设计页完成登录。");
      const r = await fetch("/cad/api/" + path, { method: "POST", redirect: "error", headers: { "Content-Type": "application/json", "x-requested-with": "XMLHttpRequest", Authorization: auth }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(path + " HTTP " + r.status);
      const json = await r.json();
      if (json.code !== 200) throw new Error(path + " 返回 " + Number(json.code));
      return json.data;
    };
    const obj = (s) => typeof s === "string" ? JSON.parse(s) : s;
    if (action === "models") {
      const a = await post("attribute/list-attribute-info", {});
      const list = await post("symbol/list-variant-content", { symbolIds: [310] });
      const attrs = a.filter((v) => /^(?:plc(?:连接点|connectionpoint)?)?(?:地址|address)$/i.test(String(v?.name).replace(/\s+/g, ""))).map(({ code, name, sourceObjectName, categoryName, readOnly, isReadOnly, readonly }) => ({ code, name, sourceObjectName, categoryName, readOnly, isReadOnly, readonly }));
      const models = list.filter((v) => v.symbolId === 310 && /^[ABCD]$/.test(v.name)).map((v) => {
        const { pins = [], attributeTextGroups = [] } = obj(v.content);
        return { symbolId: 310, name: v.name, content: { pins: pins.map(({ id, direction, offset }) => ({ id, direction, offset })), attributeTextGroups: attributeTextGroups.map((g) => ({ texts: (g.texts ?? []).map(({ code, name, readOnly, isReadOnly, readonly }) => ({ code, name, readOnly, isReadOnly, readonly })) })) } };
      });
      return { attrs, models };
    }
    if (action !== "read" || !/^EDOX-QA-[0-9A-F]{10}$/.test(arg.key)) return { issue: "缺少本次测试编号。" };
    const tree = await post("common-folder/list-common-folder-tree", { source: "window_macro" });
    const ids = new Set(), parents = new Set();
    function visit(v, inScope = false) {
      if (Array.isArray(v)) return v.forEach((child) => visit(child, inScope));
      if (!v || typeof v !== "object") return;
      const node = v.folderDTO ?? v.commonFolderDTO ?? v;
      const name = node.name ?? node.folderName ?? node.title;
      const id = Number(node.id ?? node.folderId);
      const here = name === arg.key;
      const child = inScope && name === "独立窗口宏";
      if ((here || child) && Number.isSafeInteger(id) && id > 0) {
        ids.add(id);
        if (here) parents.add(id);
      }
      for (const k of ["children", "childList", "childrenList", "subFolders", "folders", "list", "data", "folderList", "treeList"]) visit(v[k], here);
    }
    visit(tree);
    if (parents.size === 1 && Array.isArray(tree)) {
      for (const item of tree) {
        const node = item?.folderDTO ?? item?.commonFolderDTO ?? item;
        const parent = Number(node?.parentId ?? node?.parentFolderId);
        const id = Number(node?.id ?? node?.folderId);
        if (parents.has(parent) && (node?.name ?? node?.folderName) === "独立窗口宏" && Number.isSafeInteger(id) && id > 0) ids.add(id);
      }
    }
    if (parents.size !== 1 || ids.size > 2) return { issue: "未找到唯一的测试目录。请确认已完成入库，并检查窗口宏库中的测试编号。" };
    const list = await post("macro/list-macro-info", { folderIds: [...ids], category: "WINDOW_MACRO", belong: "ENTERPRISE" });
    const found = list.filter((m) => m.macroDTO?.name === arg.macro);
    if (found.length !== 1) return { issue: "未在测试目录中找到唯一的同名窗口宏。请核对入库选择和宏名称。" };
    const item = found[0];
    const vs = item.macroVariants;
    if (!Array.isArray(vs) || vs.length !== 2) return { issue: "已保存的宏未返回预期的两种视图。" };
    const rows = [];
    for (const v of vs) {
      if (!Number.isSafeInteger(v.id) || v.id <= 0) return { issue: "宏变体编号无法核实。" };
      const variant = await post("macro/query-variant", { id: v.id });
      if (variant.macroId != null && String(variant.macroId) !== String(item.macroDTO.id)) return { issue: "变体与测试宏的归属不一致。" };
      const c = obj(variant.content);
      const graphs = c.graphs.filter((g) => g.symbolInfo?.symbolName).map((g) => ({
        id: g.id,
        width: g.width,
        height: g.height,
        boxGraph: g.boxGraph,
        symbolInfo: { symbolName: g.symbolInfo.symbolName },
        attributeRecord: Object.fromEntries([3003, 3004, 3301, 4000, arg.code].map((k) => [k, g.attributeRecord?.[k]]))
      }));
      const wires = (c.wires ?? []).map(({ fromSymbol, toSymbol, fromPin, toPin }) => ({ fromSymbol, toSymbol, fromPin, toPin }));
      rows.push({ graphs, wires });
    }
    return { rows };
  } catch (error) {
    const reason = String(error?.message);
    return { issue: /^(?:尚未登录|[a-z-]+\/[a-z-]+ (?:HTTP |返回 )\d+$)/.test(reason) ? reason : "目标页面未返回可核对的数据。请检查登录、页面版本和测试目录。" };
  }
}

async function live(action, arg) {
  const [out] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: "MAIN", func: targetTask, args: [action, arg ?? null] });
  if (!out?.result || out.result.issue) throw new Error(out?.result?.issue ?? "设计页没有返回结果。");
  return out.result;
}
async function record(result) {
  report = { time: new Date().toISOString(), test: expected, ...result };
  await chrome.storage.session.set({ [sessionKey]: { expected, report } });
}
const act = (id, fn) => $(id).onclick = async () => {
  document.querySelectorAll("button").forEach((b) => b.disabled = true);
  try {
    await fn();
  } catch (err) {
    note(err?.message ?? "操作失败，请检查设计页。", true);
  } finally {
    show();
  }
};
async function init() {
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!t?.id || !/^https:\/\/www\.eleace\.cn\/design(?:[/?#]|$)/.test(t.url ?? "")) {
    document.querySelectorAll("button").forEach((b) => b.disabled = true);
    return note("请在 www.eleace.cn/design/ 登录，再从该页打开本工具。", true);
  }
  tab = t;
  sessionKey = "qa-" + tab.id;
  const previous = (await chrome.storage.session.get(sessionKey))[sessionKey];
  if (previous) {
    ({ expected, report } = previous);
    note("已恢复本次测试编号。已手动确认入库时可直接回读。");
  }
  show();
  act("make", async () => {
    pending = undefined;
    note("正在核对 Eleace 属性字典与 PLCCP 模型…");
    const target = await live("models");
    const run = "EDOX-QA-" + crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
    const data = generate(__PLC_SOURCE__, target, run);
    expected = data.expected;
    await record({ stage: "generated", readbackVerified: false });
    pending = data;
    note("已生成测试包。PLC 属性码 " + expected.code + "，引脚 A / C 分别为 " + expected.up + " / " + expected.down + "。尚未导入。");
  });
  act("open", async () => {
    note("正在等待导入弹窗…");
    await live("dialog", JSON.stringify(pending.doc));
    await record({ stage: "dialog", readbackVerified: false });
    pending = undefined;
    note("已显示测试物料的导入弹窗。请核对测试编号和目标库，手动确认入库后再回读。");
  });
  act("check", async () => {
    note("正在从 Eleace 读取已保存的测试宏…");
    try {
      const { rows } = await live("read", expected);
      const result = verify(rows, expected);
      await record({ stage: "readback", readbackVerified: true, result });
      note("已回读并核对 3 个 PLC 盒子、5 个端点、2 个原生地址及 1 条导线。请在编辑器中复核显示与拖动效果。");
    } catch (err) {
      await record({ stage: "readback", readbackVerified: false, reason: err.message });
      throw err;
    }
  });
  $("save").onclick = () => download(expected.key + ".ads", new Blob([pending.bytes], { type: "application/octet-stream" }));
  $("report").onclick = () => download(expected.key + ".json", new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
}
init().catch(() => note("无法加载测试会话，请回到 Eleace 设计页重试。", true));
