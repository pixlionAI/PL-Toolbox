/**
 * PixLion · 控件对齐修复 (Widget Align Fix)  —  v4 (面板切换也不失效版)
 *
 * 目标：下拉列表 / 输入框 / DOM 预览等控件的宽度被写窄后与节点对不齐。
 *      安装插件、点一次开启后，无论切换工作流、切 tab、切换面板、缩放、重绘都不再失效。
 *
 * v4 修复「切换面板后失效」（v3 只覆盖了切工作流 / 切 tab）：
 *   - 根因 A：graph._nodes 在新前端里可能是 {id: node} 对象形态，
 *             fixAll/restoreAll 的 for...of 会抛错并被 catch 静默吞掉 → 全部兜底失效。
 *             （node_styler.js 早就用 toArr() 处理过，本文件漏了同步）
 *   - 根因 B：切换侧边栏/底部面板时 Vue 会重建整批 DOM widget 元素或 widget 对象，
 *             既不触发 addWidget 也不触发 onNodeCreated → 钩子没装、新 element 没入保护。
 *             现由 childList MutationObserver + 交互/尺寸变化节流重扫兜住。
 *
 * 机制来源：Yusu-WhatDreamsCost-ComfyUI 的 bindDomWidgetWidthToNode
 *   （defineProperty 劫持 widget.width，get 返回 node.size[0]）。
 *
 * 为什么之前的版本在「切换工作流」后仍会失效：
 *   - 切换工作流 = 旧节点被销毁、新节点（带全新 widget 对象）被创建。
 *   - 旧版只在「点击修复」时扫一遍 graph._nodes；但新建 widget 在加载那一刻
 *     element 可能尚未挂载，且新版前端 DomWidget 的宽度由响应式 widget.width
 *     逐次重算并写回内联 style，钩子一旦没装上就被窄宽度覆盖。
 *
 * 本版三层兜底（任一失效其余仍能保证 100%）：
 *   ① 劫持 widget.width：get 始终返回节点真实宽度 node.size[0]（前端算宽度时即满宽）。
 *   ② 劫持 widget.element setter：element 被赋值时立即套 width:100%。
 *   ③ 切换/加载工作流后自动 fixAll（patch app.loadGraphData + onNodeAdded）。
 *   ④ 全局 MutationObserver：任何已对齐控件元素的 style.width 被写成非 100%，
 *      立即纠正——彻底压住逐帧 draw / 响应式重算的写回。
 *
 * 自检：浏览器控制台执行 PixLion.widgetAlignFix.diagnose()
 */

import { app } from "../../scripts/app.js";

const BRAND = "PixLion";
const EXT_NAME = "PixLion.WidgetAlignFix";
const SETTING_ID = "PixLion.WidgetAlignFix.Enabled";
const NODE_NAME = "PixLion_WidgetAlignFix";

const patched = new WeakSet();       // 已劫持 width 的 widget
const originals = new WeakMap();     // widget -> 原始 width 描述符
const elementHooks = new WeakSet();  // 已装 element setter 钩子的 widget
const alignedElements = new WeakSet(); // 已套 100% 样式、纳入 MO 保护的 element
const observedW = new WeakSet();     // 已装 width 钩子的 widget（用于还原）

/* ------------------------------------------------------------------ */
/* 设置读写（兼容新旧两种前端 API）                                    */
/* ------------------------------------------------------------------ */

function readSetting() {
  try {
    const v = app.extensionManager?.setting?.get?.(SETTING_ID);
    if (v !== undefined && v !== null) return v !== false;
  } catch (e) {}
  try {
    const v = app.ui?.settings?.getSettingValue?.(SETTING_ID);
    if (v !== undefined && v !== null) return v !== false;
  } catch (e) {}
  return true; // 读不到时默认启用
}

function writeSetting(value) {
  try {
    if (app.extensionManager?.setting?.set) {
      app.extensionManager.setting.set(SETTING_ID, value);
      return;
    }
  } catch (e) {}
  try {
    app.ui?.settings?.setSettingValue?.(SETTING_ID, value);
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/* 核心：styleElement + element setter 钩子 + width 劫持 + MO 保护      */
/* ------------------------------------------------------------------ */

function isAligned(target) {
  return alignedElements.has(target);
}

function styleElement(element) {
  if (!element?.style) return false;
  try {
    element.style.width = "100%";
    element.style.minWidth = "0";
    element.style.maxWidth = "100%";
    element.style.boxSizing = "border-box";
    element.dataset.pixlionAligned = "1"; // #pixlion 标记
    alignedElements.add(element);
    return true;
  } catch (e) {
    return false;
  }
}

function markAligned(target) {
  if (target && target.style) alignedElements.add(target);
}

/* ------------------------------------------------------------------ */
/* 兼容：graph._nodes 可能是数组，也可能是 {id: node} 对象形态          */
/*   （新版前端切换工作流/面板后常变成对象形态，直接 for...of 会静默    */
/*    抛错被 catch 吞掉 → fixAll/restoreAll 全部失效。与 node_styler.js */
/*    的 toArr() 保持同一范式）                                         */
/* ------------------------------------------------------------------ */
function toArray(x) {
  if (!x) return [];
  if (Array.isArray(x)) return x;
  if (typeof x === "string") return [];
  if (typeof x.length === "number") return Array.from(x);
  if (typeof x === "object") return Object.values(x);
  return [];
}

/* ------------------------------------------------------------------ */
/* 面板/视图切换自愈：结构变化或交互后重新扫描（v4 新增）               */
/*   为什么需要：切换侧边栏面板 / 底部面板 / 工作流 tab 时，Vue 前端会   */
/*   重建 DOM widget 元素或整批 widget 对象，而这些不会触发 addWidget /  */
/*   onNodeCreated，导致钩子没装上、新 element 也没进 alignedElements。  */
/*   做法：任何 DOM 结构变化或用户交互后节流重扫一次，缺什么补什么。     */
/* ------------------------------------------------------------------ */
let _rescanTimer = null;
let _rescanScheduled = false;

/** 轻量体检：是否存在未劫持的 widget 或没套 100% 的 element */
function hasUnfixed() {
  try {
    for (const node of toArray(app.graph?._nodes)) {
      for (const w of node?.widgets || []) {
        if (!w) continue;
        if (!patched.has(w)) return true;
        const el = w.element;
        if (el && el.style && el.style.width !== "100%") return true;
      }
    }
  } catch (e) {}
  return false;
}

function scheduleRescan(delay = 200) {
  if (_rescanScheduled) return;
  _rescanScheduled = true;
  clearTimeout(_rescanTimer);
  _rescanTimer = setTimeout(() => {
    _rescanScheduled = false;
    try {
      if (!readSetting()) return;
      if (hasUnfixed()) fixAll();
    } catch (e) {}
  }, delay);
}

// 全局 MutationObserver：纠正任何被写成非 100% 的已对齐控件宽度
let _mo = null;
let _moScheduled = false;
const _moQueue = new Set();

function ensureMutationObserver() {
  if (_mo || typeof MutationObserver === "undefined") return;
  try {
    _mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const t = m.target;
        if (t && t.style && alignedElements.has(t)) _moQueue.add(t);
        // 结构变化（面板/视图切换会重建整批 DOM）→ 安排一次重扫
        if (m.type === "childList" && m.addedNodes && m.addedNodes.length) {
          scheduleRescan();
        }
      }
      if (_moQueue.size && !_moScheduled) {
        _moScheduled = true;
        const run = () => {
          _moScheduled = false;
          const batch = new Set(_moQueue);
          _moQueue.clear();
          if (!readSetting()) return;
          for (const el of batch) {
            try {
              if (el.style && el.style.width !== "100%") {
                el.style.width = "100%";
              }
            } catch (e) {}
          }
        };
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
        else setTimeout(run, 0);
      }
    });
    _mo.observe(document.documentElement, {
      subtree: true,
      childList: true, // ← v4：监听结构变化，覆盖面板切换导致的 DOM 重建
      attributes: true,
      attributeFilter: ["style"],
    });
  } catch (e) {}
}

/**
 * 劫持 widget.element 的 setter：element 被赋值时立即套 100%，
 * 并把 element 纳入 MO 保护。与 LiteGraph/前端的赋值同帧生效。
 */
function hookElementSetter(widget) {
  if (!widget || elementHooks.has(widget)) return;
  try {
    const existing = Object.getOwnPropertyDescriptor(widget, "element");
    if (existing?.set && /#pixlion/.test(existing.set.toString())) return;
    const box = { current: widget.element };
    Object.defineProperty(widget, "element", {
      configurable: true,
      enumerable: true,
      get() {
        return box.current;
      },
      set(v) {
        box.current = v;
        if (v && v.style && readSetting()) {
          styleElement(v);
        }
      },
    });
    elementHooks.add(widget);
  } catch (e) {
    /* element 不可配置，忽略 */
  }
}

function applyWidthFix(widget, node) {
  if (!widget || !node) return false;

  // 1) 劫持 width：get 返回节点真实宽度（节点未定型时回退原值，避免被写 0）
  if (!patched.has(widget)) {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(widget, "width");
      if (!descriptor || descriptor.configurable) {
        if (!originals.has(widget)) originals.set(widget, descriptor);
        const originalWidth = descriptor && "value" in descriptor ? descriptor.value : undefined;
        Object.defineProperty(widget, "width", {
          configurable: true,
          enumerable: true,
          get() {
            const w = Number(node?.size?.[0]);
            if (Number.isFinite(w) && w > 1) return w;
            return Number.isFinite(originalWidth) ? originalWidth : 220;
          },
          set() {
            /* 吞掉窄宽度写入 */
          },
        });
        patched.add(widget);
        observedW.add(widget);
      }
    } catch (e) {}
  }

  // 2) 装 element setter 钩子（每次赋值都触发）
  hookElementSetter(widget);

  // 3) 立即套当前 element 样式（兜底）
  if (widget.element) styleElement(widget.element);
  return true;
}

function fixNode(node) {
  if (!node?.widgets) return 0;
  let n = 0;
  for (const w of node.widgets) if (applyWidthFix(w, node)) n++;
  return n;
}

function fixAll() {
  if (!readSetting()) return 0;
  let n = 0;
  try {
    for (const node of toArray(app.graph?._nodes)) n += fixNode(node);
  } catch (e) {}
  return n;
}

function restoreWidthFix(widget) {
  if (!widget || !patched.has(widget)) return false;
  try {
    const original = originals.get(widget);
    if (original) {
      Object.defineProperty(widget, "width", original);
    } else {
      delete widget.width;
    }
  } catch (e) {}
  patched.delete(widget);
  originals.delete(widget);
  observedW.delete(widget);
  return true;
}

function restoreAll() {
  let n = 0;
  try {
    for (const node of toArray(app.graph?._nodes)) {
      for (const w of node.widgets || []) {
      if (restoreWidthFix(w)) n++;
      if (w.element?.style && w.element.dataset?.pixlionAligned === "1") {
        // 先从对齐集合移除，再清宽度——否则清宽度的瞬间 MO 会误判"已对齐"又纠正回 100%
        alignedElements.delete(w.element);
        try {
          w.element.style.width = "";
          w.element.style.minWidth = "";
          w.element.style.maxWidth = "";
          w.element.style.boxSizing = "";
          delete w.element.dataset.pixlionAligned;
        } catch (e) {}
      }
      }
    }
  } catch (e) {}
  return n;
}

function refreshCanvas() {
  try {
    app.graph?.setDirtyCanvas?.(true, true);
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/* 全局钩子：LGraphNode.addWidget + app.loadGraphData + onNodeAdded    */
/* ------------------------------------------------------------------ */

let _lgraphHooked = false;

function hookLGraphAddWidget() {
  if (_lgraphHooked) return;
  try {
    const LG = window.LiteGraph;
    if (!LG?.LGraphNode?.prototype?.addWidget) return;
    const original = LG.LGraphNode.prototype.addWidget;
    if (original._pixlionHooked) return;
    LG.LGraphNode.prototype.addWidget = function () {
      const w = original.apply(this, arguments);
      try {
        applyWidthFix(w, this);
      } catch (e) {}
      return w;
    };
    LG.LGraphNode.prototype.addWidget._pixlionHooked = true;
    _lgraphHooked = true;
  } catch (e) {}
}

// 切换/加载工作流后自动重装钩子——这是「切工作流失效」的关键修复环
let _loadHooked = false;
function hookLoadGraphData() {
  if (_loadHooked) return;
  try {
    if (app.loadGraphData && !app.loadGraphData._pixlionHooked) {
      const orig = app.loadGraphData.bind(app);
      app.loadGraphData = function (...args) {
        const r = orig(...args);
        // 等节点真正创建、onNodeCreated 跑完后再扫一遍
        setTimeout(() => fixAll(), 0);
        setTimeout(() => fixAll(), 60);
        return r;
      };
      app.loadGraphData._pixlionHooked = true;
      _loadHooked = true;
    }
  } catch (e) {}
  try {
    if (app.loadApiJson && !app.loadApiJson._pixlionHooked) {
      const orig = app.loadApiJson.bind(app);
      app.loadApiJson = function (...args) {
        const r = orig(...args);
        setTimeout(() => fixAll(), 0);
        setTimeout(() => fixAll(), 60);
        return r;
      };
      app.loadApiJson._pixlionHooked = true;
    }
  } catch (e) {}
}

function hookGraphNodeAdded() {
  try {
    const g = app.graph;
    if (g && g.onNodeAdded && !g.onNodeAdded._pixlionHooked) {
      const orig = g.onNodeAdded.bind(g);
      g.onNodeAdded = function (node) {
        const r = orig(node);
        try { fixNode(node); } catch (e) {}
        return r;
      };
      g.onNodeAdded._pixlionHooked = true;
    }
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/* 自检诊断                                                            */
/* ------------------------------------------------------------------ */

function collectStats() {
  const nodes = toArray(app.graph?._nodes);
  let widgets = 0, fixed = 0, domWidgets = 0, styled = 0, mismatched = [];
  const sample = [];
  for (const node of nodes) {
    const nodeWidth = Number(node?.size?.[0]);
    for (const w of node.widgets ?? []) {
      widgets++;
      const isFixed = patched.has(w);
      if (isFixed) fixed++;
      if (w.element) {
        domWidgets++;
        if (w.element.style?.width === "100%") styled++;
        if (sample.length < 8) sample.push({ node: node.title || node.type, w: w.name, ew: w.element.style?.width || "" });
      }
      if (isFixed && Number.isFinite(nodeWidth) && nodeWidth > 0 && w.width !== nodeWidth) {
        mismatched.push({ node: node.title || node.type, widget: w.name, got: w.width, expected: nodeWidth });
      }
    }
  }
  return {
    enabled: readSetting(),
    nodes: nodes.length,
    widgets, fixed, notFixed: widgets - fixed,
    domWidgets, styled,
    mismatched: mismatched.length,
    samples: mismatched.slice(0, 5),
    lgraphHooked: _lgraphHooked,
    loadHooked: _loadHooked,
    moActive: !!_mo,
  };
}

function formatStats(s) {
  return [
    `${BRAND} · 控件对齐修复 — 自检结果`,
    ``,
    `修复开关        : ${s.enabled ? "开启" : "关闭"}`,
    `LGraph 钩子     : ${s.lgraphHooked ? "已装" : "未装"}`,
    `加载工作流钩子  : ${s.loadHooked ? "已装" : "未装"}`,
    `MutationObserver: ${s.moActive ? "运行中" : "未运行"}`,
    `节点数          : ${s.nodes}`,
    `widget 总数     : ${s.widgets}`,
    `已劫持 width    : ${s.fixed}`,
    `未劫持          : ${s.notFixed}`,
    `DOM 控件        : ${s.domWidgets}（已套样式 ${s.styled}）`,
    `宽度不一致      : ${s.mismatched}`,
    ``,
    s.mismatched > 0
      ? `⚠ 有 ${s.mismatched} 个 widget 宽度仍与节点不符（见控制台明细）`
      : `✅ 已修复的 widget 宽度与节点完全一致`,
  ].join("\n");
}

function showInfo(text) {
  try {
    if (app.extensionManager?.toast?.add) {
      app.extensionManager.toast.add({ severity: "info", summary: `${BRAND} · 控件对齐修复`, detail: text, life: 12000 });
      return;
    }
  } catch (e) {}
  try {
    if (app.ui?.dialog?.show) {
      app.ui.dialog.show({ title: `${BRAND} · 控件对齐修复`, message: text });
      return;
    }
  } catch (e) {}
  console.log(`[${BRAND}]`, text);
}

function diagnose(showDialog = true) {
  const s = collectStats();
  const text = formatStats(s);
  console.log(`[${BRAND}] 控件对齐修复自检：`, s);
  if (s.samples?.length) console.table(s.samples);
  if (showDialog) showInfo(text);
  return s;
}

try {
  window.PixLion = window.PixLion || {};
  window.PixLion.widgetAlignFix = {
    diagnose, stats: collectStats, fixAll, restoreAll,
    isEnabled: readSetting, applyWidthFix, restoreWidthFix,
    hookLGraphAddWidget, hookLoadGraphData, hookGraphNodeAdded,
    scheduleRescan, hasUnfixed, // v4：可手动触发重扫 / 体检
  };
} catch (e) {}

/* ------------------------------------------------------------------ */
/* 扩展注册                                                            */
/* ------------------------------------------------------------------ */

app.registerExtension({
  name: EXT_NAME,

  settings: [
    {
      id: SETTING_ID,
      name: "PixLion：修复控件对齐（下拉/输入框）",
      type: "boolean",
      defaultValue: true,
      onChange: (value) => {
        if (value) fixAll();
        else restoreAll();
        refreshCanvas();
      },
    },
  ],

  async beforeRegisterNodeDef(nodeType, nodeData, _app) {
    if (nodeData?.name === NODE_NAME) {
      const onNodeCreated = nodeType.prototype.onNodeCreated;
      nodeType.prototype.onNodeCreated = function () {
        const r = onNodeCreated?.apply(this, arguments);
        try {
          const node = this;
          const w = node.widgets?.find((x) => x.name === "enable");
          if (w) {
            const baseCallback = w.callback;
            w.callback = function (value) {
              try { baseCallback?.apply(this, arguments); } catch (e) {}
              writeSetting(value);
              if (value) fixAll();
              else restoreAll();
              refreshCanvas();
            };
          }
          if (typeof node.addWidget === "function") {
            node.addWidget("button", "🔍 自检诊断", null, () => diagnose(true));
          }
        } catch (e) {}
        return r;
      };
    }

    // —— 通用：所有节点创建/反序列化时即装钩子 ——
    const onNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      const r = onNodeCreated?.apply(this, arguments);
      try { fixNode(this); } catch (e) {}
      return r;
    };

    const onConfigure = nodeType.prototype.onConfigure;
    nodeType.prototype.onConfigure = function () {
      const r = onConfigure?.apply(this, arguments);
      try { fixNode(this); } catch (e) {}
      return r;
    };
  },

  async setup() {
    ensureMutationObserver();
    hookLGraphAddWidget();
    hookLoadGraphData();
    hookGraphNodeAdded();
    if (!_lgraphHooked) {
      setTimeout(hookLGraphAddWidget, 100);
      setTimeout(hookLGraphAddWidget, 500);
      setTimeout(hookLGraphAddWidget, 1500);
    }
    if (!_loadHooked) {
      setTimeout(hookLoadGraphData, 100);
      setTimeout(hookLoadGraphData, 500);
    }
    setTimeout(fixAll, 1000);
    setTimeout(() => {
      fixAll();
      hookGraphNodeAdded();
      console.log(`[${BRAND}] 控件对齐修复已就绪（v4：切面板也不失效），执行 PixLion.widgetAlignFix.diagnose() 可自检`);
    }, 3000);

    document.addEventListener?.("visibilitychange", () => { if (!document.hidden) fixAll(); });
    window.addEventListener?.("focus", () => fixAll());

    // v4：任意交互（点侧边栏 / 切面板 / 切 tab）与窗口尺寸变化后重扫，
    //     覆盖“切换面板后 Vue 重建 DOM widget”这一 v3 未覆盖的场景。
    document.addEventListener?.("pointerdown", () => scheduleRescan(150), true);
    window.addEventListener?.("resize", () => scheduleRescan(200));
  },
});
