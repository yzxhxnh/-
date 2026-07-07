/* ============================================================
   概率统计期末急救舱 v2 · 状态机
   ------------------------------------------------------------
   核心抽象：
   - Scenario（场景）：4 张卡（A 急救 / B 抢救 / C 补强 / D 巩固）
   - Task（任务）：每个场景下推一个有序任务队列，每步只露 1 卡
   - Resource（资源）：9 章 + 公式 + 模板 + 练习题，按章节索引
   - Recall（召回）：错题标记后跨场景滚动召回
   ============================================================ */

"use strict";

/* ---------- 资源：9 章节 ---------- */
/** @typedef {{ id: string, title: string, pageStart: number, pages: string, types: string, goal: string, keywords: string[], hotTags: string[] }} ChapterMeta */

const chapters = [
  {
    id: "event-one",
    title: "事件概率（一）",
    pageStart: 2,
    pages: "PDF 2-10 页",
    types: "2 种题型",
    goal: "加法、减法、乘法、条件概率。",
    keywords: ["至少一个", "恰好一个", "已知", "互不相容", "独立"],
    hotTags: ["并集", "条件概率"]
  },
  {
    id: "event-two",
    title: "事件概率（二）",
    pageStart: 11,
    pages: "PDF 11-18 页",
    types: "2 种题型",
    goal: "全概率、贝叶斯、独立性。",
    keywords: ["完备事件组", "原因", "反推", "条件独立"],
    hotTags: ["贝叶斯", "全概率"]
  },
  {
    id: "variable-one",
    title: "一维随机变量（一）",
    pageStart: 19,
    pages: "PDF 19-27 页",
    types: "3 种题型",
    goal: "分布律、密度、分布函数互转。",
    keywords: ["离散", "连续", "概率加到 1", "F(x)", "P(a<X≤b)"],
    hotTags: ["分布函数", "密度"]
  },
  {
    id: "variable-two",
    title: "一维随机变量（二）",
    pageStart: 28,
    pages: "PDF 28-36 页",
    types: "3 种题型",
    goal: "二项、泊松、正态。",
    keywords: ["n 重伯努利", "单位时间", "标准化", "Φ"],
    hotTags: ["正态", "二项", "泊松"]
  },
  {
    id: "two-dimensional",
    title: "二维随机变量",
    pageStart: 37,
    pages: "PDF 37-53 页",
    types: "4 种题型",
    goal: "边缘、条件、独立、区域积分。",
    keywords: ["联合分布", "边缘", "条件", "独立", "区域"],
    hotTags: ["联合分布", "独立性"]
  },
  {
    id: "features",
    title: "数字特征",
    pageStart: 54,
    pages: "PDF 54-60 页",
    types: "4 种题型",
    goal: "期望、方差、协方差、相关系数。",
    keywords: ["E(X)", "E(X²)", "D(X)", "Cov", "ρ"],
    hotTags: ["方差", "协方差"]
  },
  {
    id: "clt",
    title: "中心极限定理",
    pageStart: 61,
    pages: "PDF 61-67 页",
    types: "2 种题型",
    goal: "标准化近似、样本均值/方差。",
    keywords: ["和", "均值", "近似正态", "Xbar"],
    hotTags: ["中心极限定理"]
  },
  {
    id: "estimation",
    title: "参数估计",
    pageStart: 68,
    pages: "PDF 68-76 页",
    types: "3 种题型",
    goal: "矩估计、MLE、区间估计。",
    keywords: ["E(X)", "Xbar", "L(θ)", "lnL"],
    hotTags: ["矩估计", "MLE"]
  },
  {
    id: "test",
    title: "假设检验",
    pageStart: 77,
    pages: "PDF 77-81 页",
    types: "2 种题型",
    goal: "H0/H1、统计量、拒绝域、结论。",
    keywords: ["H0", "H1", "Z/t/χ²", "拒绝域"],
    hotTags: ["假设检验"]
  }
];

const chapterById = Object.fromEntries(chapters.map(c => [c.id, c]));

/* ---------- 资源：公式（按章节分组） ---------- */
const formulas = [
  { id: "f-add", chapter: "event-one", name: "加法公式", body: "P(A∪B) = P(A) + P(B) − P(AB)", note: "看到「至少一个」先写并集" },
  { id: "f-cond", chapter: "event-one", name: "条件概率", body: "P(A|B) = P(AB) / P(B)", note: "看到「已知」「在...下」就写" },
  { id: "f-ind", chapter: "event-one", name: "独立", body: "P(AB) = P(A)·P(B)", note: "与互斥不同，独立可以同时发生" },

  { id: "f-full", chapter: "event-two", name: "全概率", body: "P(A) = Σ P(Bᵢ)·P(A|Bᵢ)", note: "分情况→加权和" },
  { id: "f-bayes", chapter: "event-two", name: "贝叶斯", body: "P(Bⱼ|A) = P(Bⱼ)P(A|Bⱼ) / Σ P(Bᵢ)P(A|Bᵢ)", note: "原因反推→分子=目标原因" },

  { id: "f-dist", chapter: "variable-one", name: "分布函数", body: "F(x) = P(X ≤ x) = ∫_{-∞}^{x} f(t) dt", note: "连续型：F' = f" },
  { id: "f-norm-area", chapter: "variable-one", name: "区间概率", body: "P(a < X ≤ b) = F(b) − F(a)", note: "左开右闭" },

  { id: "f-z", chapter: "variable-two", name: "正态标准化", body: "Z = (X − μ) / σ  ~  N(0,1)", note: "X 转 Z，面积查 Φ" },
  { id: "f-bin", chapter: "variable-two", name: "二项分布", body: "X ~ B(n, p), E=np, D=np(1−p)", note: "n 重独立伯努利" },
  { id: "f-pois", chapter: "variable-two", name: "泊松分布", body: "X ~ P(λ), E=λ, D=λ", note: "单位时间/面积次数" },

  { id: "f-margin", chapter: "two-dimensional", name: "边缘密度", body: "f_X(x) = ∫ f(x,y) dy", note: "消掉另一个变量" },
  { id: "f-ind-2d", chapter: "two-dimensional", name: "二维独立", body: "f(x,y) = f_X(x)·f_Y(y)", note: "联合 = 边缘相乘" },

  { id: "f-var", chapter: "features", name: "方差", body: "D(X) = E(X²) − E²(X)", note: "永远先用这个" },
  { id: "f-cov", chapter: "features", name: "协方差", body: "Cov(X,Y) = E(XY) − E(X)E(Y)", note: "独立 ⇒ Cov=0" },

  { id: "f-clt-sum", chapter: "clt", name: "和的 CLT", body: "(ΣXᵢ − nμ) / (σ√n)  ~  N(0,1)", note: "n 大时近似正态" },
  { id: "f-clt-mean", chapter: "clt", name: "均值的 CLT", body: "(X̄ − μ) / (σ/√n)  ~  N(0,1)", note: "记得除 √n" },

  { id: "f-mom", chapter: "estimation", name: "矩估计", body: "用 X̄ 替换 E(X)", note: "换一阶矩" },
  { id: "f-mle", chapter: "estimation", name: "MLE", body: "L(θ) → lnL → ∂/∂θ = 0 → θ̂", note: "对数似然求导" },

  { id: "f-test-z", chapter: "test", name: "Z 检验（σ 已知）", body: "Z = (X̄ − μ₀) / (σ/√n)", note: "正态总体方差已知" },
  { id: "f-test-t", chapter: "test", name: "t 检验（σ 未知）", body: "T = (X̄ − μ₀) / (S/√n)", note: "样本方差替换" }
];

/* ---------- 资源：考场模板（不会也别空着） ---------- */
const templates = [
  {
    id: "t-bayes",
    title: "贝叶斯题模板",
    chapter: "event-two",
    steps: [
      "找完备事件组 B₁...Bₙ（覆盖所有原因）",
      "列 P(Bᵢ) 先验概率",
      "列 P(A|Bᵢ) 各情况下的条件概率",
      "用全概率求 P(A)",
      "代贝叶斯公式求 P(Bⱼ|A)"
    ]
  },
  {
    id: "t-norm",
    title: "正态标准化模板",
    chapter: "variable-two",
    steps: [
      "写出 X ~ N(μ, σ²) 或等价描述",
      "做代换 Z = (X − μ) / σ",
      "把区间概率写成 P(a < Z < b)",
      "查 Φ 表并写出 Φ(b) − Φ(a)"
    ]
  },
  {
    id: "t-var",
    title: "数字特征模板",
    chapter: "features",
    steps: [
      "先列 X 的分布（律 / 密度）",
      "算 E(X) = Σ xᵢpᵢ 或 ∫ xf(x)dx",
      "算 E(X²) 同理",
      "D(X) = E(X²) − E²(X)"
    ]
  },
  {
    id: "t-clt",
    title: "中心极限定理模板",
    chapter: "clt",
    steps: [
      "判断 X 是「和」还是「均值」",
      "和：(ΣXᵢ − nμ) / (σ√n)  ~  N(0,1)",
      "均值：(X̄ − μ) / (σ/√n)  ~  N(0,1)",
      "把区间化为 Z 区间，查 Φ"
    ]
  },
  {
    id: "t-mle",
    title: "MLE 模板",
    chapter: "estimation",
    steps: [
      "写似然函数 L(θ) = ∏ P(xᵢ; θ)",
      "取对数 ln L = Σ ln P",
      "求 ∂(lnL)/∂θ = 0",
      "解出 θ̂ 并写明估计量"
    ]
  },
  {
    id: "t-test",
    title: "假设检验五步模板",
    chapter: "test",
    steps: [
      "写 H₀: θ = θ₀  vs  H₁: θ ≠ θ₀",
      "选检验统计量 Z / T / χ²",
      "写显著性 α 下拒绝域",
      "代样本值算统计量",
      "比较并下结论（保留步骤分）"
    ]
  }
];

/* ---------- 题型套路（"看到 XX → 写 YY" · 60 分专用） ----------
   思路：大学概率期末 60 分 = 套路题的步骤分 + 概念分
        不要理解推导，只要会套
*/
const tihuoList = [
  { id: "th-1", name: "古典概型（盒子里取球）", see: "盒子里 n 球, 取 m 个 / 顺序 / 颜色",
    write: "1) 分母 = 总取法 C/n^m  2) 分子 = 满足条件取法  3) 相除",
    trap: "放回 vs 不放回不一样；不放回注意分子分母都减" },
  { id: "th-2", name: "加法 / 减法公式", see: "A 或 B / 至少一个 / 恰好",
    write: "P(A∪B) = P(A)+P(B)−P(AB)；A,B 互斥 → P(AB)=0",
    trap: "用减法前一定先看是否互斥" },
  { id: "th-3", name: "条件概率", see: "已知 / 在 B 发生下 / A发生的概率",
    write: "P(A|B) = P(AB) / P(B)，分子分母别写反",
    trap: "P(A|B) ≠ P(B|A)；混了就是贝叶斯题" },
  { id: "th-4", name: "全概率公式", see: "二阶段 / 多个原因 / 求结果概率",
    write: "列完备事件组 B₁..Bₙ；P(A) = Σ P(Bᵢ)·P(A|Bᵢ)",
    trap: "Bᵢ 必须互斥且覆盖全部原因" },
  { id: "th-5", name: "贝叶斯公式", see: "已知结果 / 反推原因 / 求原因概率",
    write: "P(Bⱼ|A) = P(Bⱼ)P(A|Bⱼ) / P(A) ，P(A) 用全概率算",
    trap: "分子「目标原因」单独写，别忘了分母是全概率" },
  { id: "th-6", name: "二项分布", see: "n 次独立重复 / 每次成功概率 p",
    write: "X ~ B(n,p)；P(X=k) = Cₙᵏ pᵏ(1−p)ⁿ⁻ᵏ；E=np, D=np(1−p)",
    trap: "「每次独立」是前提, 抽样没放回不适用" },
  { id: "th-7", name: "泊松分布", see: "单位时间 / 单位面积 / 稀有事件次数",
    write: "X ~ P(λ)；P(X=k) = λᵏe⁻λ/k! ；E=λ,D=λ",
    trap: "λ 是「单位时间内平均次数」，看清楚时间窗口" },
  { id: "th-8", name: "正态分布（含标准化）", see: "测量误差 / 平均值 / N(μ,σ²) / 查 Φ 表",
    write: "1) 写 X~N(μ,σ²)  2) Z=(X−μ)/σ ~ N(0,1)  3) P(a<X<b)=Φ(...)−Φ(...)",
    trap: "Φ(−x)=1−Φ(x)；区间写左开右闭别错" },
  { id: "th-9", name: "期望 / 方差", see: "求 E(X) / D(X) / 数字特征",
    write: "1) 列分布律  2) E(X)=Σ xᵢpᵢ  3) E(X²)=Σ xᵢ²pᵢ  4) D(X)=E(X²)−E²(X)",
    trap: "永远先用 D(X)=E(X²)−E²(X)；别背错 E(aX+b)=aE(X)+b, D(aX+b)=a²D(X)" },
  { id: "th-10", name: "二维联合 / 边缘 / 独立", see: "二维表 / 联合密度 / 求边缘",
    write: "1) 写 f(x,y) 或 P表  2) f_X=∫f(x,y)dy  3) 独立 ⇔ f(x,y)=f_X·f_Y",
    trap: "独立 ⇒ 不相关 ⇒ Cov=0，反过来不成立" },
  { id: "th-11", name: "中心极限定理", see: "n 很大 / 求和或均值的概率 / 近似正态",
    write: "1) 判「和」还是「均值」  2) 和的: (ΣXᵢ−nμ)/(σ√n)  3) 均值的: (X̄−μ)/(σ/√n)  4) 查表",
    trap: "除 √n 是给「均值」的；「和」不除 √n 是除 σ√n" },
  { id: "th-12", name: "参数估计（矩估计 + MLE）", see: "估计 θ / 估计 μ / 估计 σ²",
    write: "矩估计: 用 X̄ 替 E(X)；MLE: L(θ) → 取对数 lnL → ∂/∂θ=0 → θ̂",
    trap: "MLE 一定要取对数, 不然求导很乱" }
];

/* ---------- 反例警示（最易混淆的 5 个） ---------- */
const trapList = [
  { id: "tr-1", wrong: "互斥 = 独立", right: "互斥：P(AB)=0；独立：P(AB)=P(A)P(B)。一般既不互斥也不独立，二者没关系" },
  { id: "tr-2", wrong: "无放回抽样当二项算", right: "无放回 = 超几何；有放回才用二项 B(n,p)" },
  { id: "tr-3", wrong: "Cov=0 ⇒ 独立", right: "Cov=0 只说明不相关，独立是更强条件，二维正态才等价" },
  { id: "tr-4", wrong: "参数估计不写明估计量", right: "一定要写 Ĥ = X̄ 或 Ĥ = ... ；常忘写就扣步骤分" },
  { id: "tr-5", wrong: "假设检验不写拒绝域", right: "H₀/H₁ → 写统计量 → 给定 α → 写「拒绝域 W = { |Z| > Z_{α/2} }」 → 比较" }
];

/* ---------- 场景卡（4 张） ---------- */
const scenarios = [
  {
    id: "A",
    level: "A",
    title: "考前 6 小时冲刺",
    duration: "≈ 6 小时",
    summary: "刷保命 20 题、回头看错题、把每章的高频题型默写一遍。",
    cta: "进入冲刺"
  },
  {
    id: "B",
    level: "B",
    title: "考前 30 分钟抢救",
    duration: "30 分钟",
    summary: "只露能拿分的内容：公式 + 模板 + 错题。不教新东西。",
    cta: "进入抢救"
  },
  {
    id: "C",
    level: "C",
    title: "0 基础入门",
    duration: "1-2 小时 / 章",
    summary: "白话概念 → 关键词 → 慢速例题 → 章后练习。一章一章吃透。",
    cta: "开始入门"
  },
  {
    id: "D",
    level: "D",
    title: "巩固练习",
    duration: "自由",
    summary: "完整 81 页讲义 + 全部题库 + 模拟测验。想练多久练多久。",
    cta: "进入练习"
  }
];

/* ---------- 状态机 ---------- */
const STORAGE_KEY = "probability-cram-v2";

/** @type {{ view: "landing"|"scenario", scenarioId: string|null, taskIndex: number, errors: Record<string, number>, typeErrors: Record<string, number>, lastSeen: Record<string, number>, completed: Record<string, boolean> }} */
let state = {
  view: "landing",
  scenarioId: null,
  taskIndex: 0,
  errors: {},      // chapterId -> error count
  typeErrors: {},  // tihuoId -> error count（按题型聚合）
  lastSeen: {},    // chapterId -> last seen timestamp
  completed: {}    // taskId -> done
};

/* ---------- 持久化 ---------- */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state = { ...state, ...data, view: "landing", scenarioId: null, taskIndex: 0 };
  } catch (e) {
    // 清空数据
    localStorage.removeItem(STORAGE_KEY);
  }
}

function saveState() {
  // 不持久化临时视图态
  const persistable = {
    errors: state.errors,
    typeErrors: state.typeErrors,
    lastSeen: state.lastSeen,
    completed: state.completed
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
}

/* ---------- 工具 ---------- */
function escapeHtml(value) {
  if (value === undefined || value === null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function $(selector) {
  return document.querySelector(selector);
}

function $$(selector) {
  return Array.from(document.querySelectorAll(selector));
}

/* ---------- 视图切换 ---------- */
function showLanding() {
  document.body.dataset.view = "landing";
  $("#triageView").hidden = false;
  $("#appShell").hidden = true;
  state.view = "landing";
  state.scenarioId = null;
  state.taskIndex = 0;
}

function showScenario(scenarioId) {
  document.body.dataset.view = "scenario";
  $("#triageView").hidden = true;
  $("#appShell").hidden = false;
  state.view = "scenario";
  state.scenarioId = scenarioId;
  state.taskIndex = 0;
  renderTopbar();
  renderRadar();
  renderCurrentTask();
}

/* ---------- 分诊台渲染 ---------- */
function renderTriage() {
  const grid = $("#triageGrid");
  grid.innerHTML = scenarios.map(s => `
    <button class="scenario-card" data-scenario="${s.id}" data-level="${s.level}" type="button">
      <span class="level">LEVEL ${s.level}</span>
      <h2>${escapeHtml(s.title)}</h2>
      <p>${escapeHtml(s.summary)}</p>
      <div class="duration">
        <span>预计时长</span>
        <strong>${escapeHtml(s.duration)}</strong>
      </div>
    </button>
  `).join("");

  $$(".scenario-card").forEach(card => {
    card.addEventListener("click", () => {
      const id = card.dataset.scenario;
      showScenario(id);
    });
  });
}

/* ---------- 顶部条 ---------- */
function renderTopbar() {
  const scenario = scenarios.find(s => s.id === state.scenarioId);
  if (!scenario) return;
  $("#scenarioTag").textContent = `${scenario.level} · ${scenario.title}`;
}

/* ---------- 雷达侧栏 ---------- */
function getChapterState(chapterId) {
  const errCount = state.errors[chapterId] || 0;
  if (errCount >= 3) return "hot";
  if (errCount >= 1) return "warm";
  return "ok";
}

function renderRadar() {
  const radar = $("#chapterRadar");
  const hotCount = chapters.filter(c => getChapterState(c.id) === "hot").length;
  $("#hotCount").textContent = String(hotCount);

  radar.innerHTML = chapters.map(c => {
    const s = getChapterState(c.id);
    const label = state.completed[`chapter:${c.id}`] ? `✓ ${c.title}` : c.title;
    return `
      <div class="radar-row" data-chapter="${c.id}" data-state="${s}" tabindex="0">
        <span class="dot"></span>
        <span class="label">${escapeHtml(label)}</span>
        <span class="count">${state.errors[c.id] || 0}</span>
      </div>
    `;
  }).join("");

  $$(".radar-row").forEach(row => {
    row.addEventListener("click", () => {
      const chId = row.dataset.chapter;
      // 进入 D 场景自由模式时，跳到该章练习
      if (state.scenarioId === "D") {
        jumpToChapterDrill(chId);
      } else {
        // 其它场景：弹窗提示
        showRecall(`「${chapterById[chId].title}」有 ${state.errors[chId] || 0} 个错题，建议进入 D 场景巩固。`);
      }
    });
  });
}

/* ---------- 任务流引擎 ---------- */
/**
 * 每个场景返回一个 task 列表。task 形如：
 *   { id, kind: "info"|"checklist"|"question"|"formula"|"template"|"drill"|"recap"|"mistakeForm",
 *     title, lead, ... }
 */
function buildScenarioTasks(scenarioId) {
  switch (scenarioId) {
    case "A": return buildRescue6h();
    case "B": return buildRescue30min();
    case "C": return buildBeginner();
    case "D": return buildPractice();
    case "Q-cheatsheet": return buildCheatsheetScene();
    case "Q-mistakes": return buildMistakesScene();
    default: return [];
  }
}

/* --- 快捷场景：60 分必背 --- */
function buildCheatsheetScene() {
  return [{
    id: "q-cheatsheet",
    kind: "cheatsheet",
    eyebrow: "60 分必背",
    title: "12 套路 + 5 反例，一屏看完",
    lead: "看到不会的题型就点开。点「又不会」自动入错题本。",
    nextLabel: "返回分诊台"
  }];
}

/* --- 快捷场景：错题本 --- */
function buildMistakesScene() {
  return [{
    id: "q-mistakes",
    kind: "mistakeForm",
    eyebrow: "错题本",
    title: "记录新错题 + 看错题分布",
    lead: "记录完会自动加入错题队列，下一场景自动召回。",
    nextLabel: "返回分诊台"
  }];
}

/* --- 场景 A：考前 6 小时冲刺 --- */
function buildRescue6h() {
  const tasks = [];

  // 任务 1：薄弱章节诊断
  tasks.push({
    id: "a-diagnose",
    kind: "info",
    eyebrow: "Step 1 / 6",
    title: "先看雷达，找到 3 个最薄弱章节",
    lead: "左侧 9 章节按错题数染色。红的越多，本章考前越危险。",
    body: () => `
      <p class="lead">当前薄弱章节数：<strong style="color:var(--red)">${$("#hotCount").textContent}</strong> 章。</p>
      <p class="lead">建议策略：先攻红章，再刷绿章。</p>
    `,
    nextLabel: "我看到了，下一步"
  });

  // 任务 2：必背公式速览
  tasks.push({
    id: "a-formulas",
    kind: "formula",
    eyebrow: "Step 2 / 6",
    title: "必背公式速览",
    lead: "不需要背完整推导，能认出题目类型 + 写出公式头部即可。",
    formulas: formulas.slice(0, 8),
    nextLabel: "下一步：60 分必背"
  });

  // 任务 2.5（新增）：60 分必背 — 12 套路 + 5 反例
  tasks.push({
    id: "a-cheatsheet",
    kind: "cheatsheet",
    eyebrow: "Step 3 / 6",
    title: "60 分必背清单",
    lead: "12 个套路 + 5 个反例。不用理解推导，会套就能拿分。",
    nextLabel: "下一步：错题召回"
  });

  // 任务 3：错题召回（核心闭环）
  tasks.push({
    id: "a-recall",
    kind: "recap",
    eyebrow: "Step 4 / 6",
    title: "错题召回：30 秒写思路",
    lead: "看错题只问一件事：下次先写什么？不要重新读题。",
    errors: getTopErrors(5),
    nextLabel: "下一步：模板默写"
  });

  // 任务 4：模板默写
  tasks.push({
    id: "a-templates",
    kind: "template",
    eyebrow: "Step 5 / 6",
    title: "模板默写：6 个高频题型",
    lead: "考场不会做也要写步骤。这些模板保证步骤分。",
    templates: templates,
    nextLabel: "下一步：模拟测验"
  });

  // 任务 5：模拟测验
  tasks.push({
    id: "a-mock",
    kind: "info",
    eyebrow: "Step 6 / 6",
    title: "模拟测验：限时 25 分钟，10 题",
    lead: "按薄弱章节加权抽题，答错的自动入错题本。",
    body: () => `
      <div class="question-box">点击下方按钮开始 25 分钟限时测验。开始前请确认不会被中断。</div>
      <div class="actions">
        <button class="primary-btn" id="startMockBtn" type="button">开始测验</button>
        <button class="ghost-btn" id="skipMockBtn" type="button">跳过，先回分诊台</button>
      </div>
    `,
    nextLabel: "完成"
  });

  return tasks;
}

/* --- 场景 B：考前 30 分钟抢救 --- */
function buildRescue30min() {
  const tasks = [];

  tasks.push({
    id: "b-timeline",
    kind: "info",
    eyebrow: "0-5 分钟",
    title: "扫一眼必背公式",
    lead: "不需要默写。眼睛扫过，知道考场上有这些工具。",
    body: () => `
      <div class="formula-list">
        ${formulas.slice(0, 6).map(f => `
          <div class="formula-item">
            <h4>${escapeHtml(f.name)}</h4>
            <p><code>${escapeHtml(f.body)}</code> — ${escapeHtml(f.note)}</p>
          </div>
        `).join("")}
      </div>
    `,
    nextLabel: "下一步"
  });

  tasks.push({
    id: "b-templates",
    kind: "template",
    eyebrow: "5-12 分钟",
    title: "考场模板：会套不会推",
    lead: "6 个模板够覆盖 80% 大题。不会做也按步骤写。",
    templates: templates,
    nextLabel: "下一步"
  });

  tasks.push({
    id: "b-recall",
    kind: "recap",
    eyebrow: "12-25 分钟",
    title: "错题：只改「下次先写什么」",
    lead: "不要重读题。看一眼错因，写一句改进。",
    errors: getTopErrors(3),
    nextLabel: "下一步"
  });

  tasks.push({
    id: "b-final",
    kind: "info",
    eyebrow: "25-30 分钟",
    title: "深呼吸，进场",
    lead: "不要做新题。合上电脑，默背一遍模板标题。",
    body: () => `
      <div class="question-box" data-type="recap">
        <strong>考前 5 分钟默念</strong><br>
        1. 看到「至少一个」→ 并集 / 减法<br>
        2. 看到「已知」「原因反推」→ 贝叶斯<br>
        3. 看到正态 → 先标准化 Z<br>
        4. 看到均值 → 想中心极限定理<br>
        5. 看到「估计 θ」→ 矩估计 or MLE<br>
        6. 看到「检验」→ H₀/H₁ → 统计量 → 拒绝域 → 结论
      </div>
      <div class="actions">
        <button class="primary-btn" data-tone="green" id="finishBtn" type="button">回到分诊台</button>
      </div>
    `,
    nextLabel: "完成"
  });

  return tasks;
}

/* --- 场景 C：0 基础入门 --- */
function buildBeginner() {
  const tasks = [];
  // 9 章概念入门：每章 1 个"白话 + 关键词 + 1 题"
  chapters.forEach((c, idx) => {
    tasks.push({
      id: `c-${c.id}`,
      kind: "chapter-intro",
      eyebrow: `第 ${idx + 1} / ${chapters.length} 章`,
      title: c.title,
      lead: c.goal,
      chapter: c,
      nextLabel: idx < chapters.length - 1 ? "下一章" : "完成入门"
    });
  });
  return tasks;
}

/* --- 场景 D：巩固练习 --- */
function buildPractice() {
  const tasks = [];
  tasks.push({
    id: "d-formulas",
    kind: "formula",
    eyebrow: "公式库",
    title: "公式检索",
    lead: "搜索关键字，或按章节翻看。",
    formulas: formulas,
    nextLabel: "返回分诊台"
  });

  // 9 章练习
  chapters.forEach((c, idx) => {
    tasks.push({
      id: `d-${c.id}`,
      kind: "drill",
      eyebrow: `练习 / ${chapters.length}`,
      title: `${c.title} · 章节速刷`,
      lead: c.goal,
      chapter: c,
      nextLabel: idx < chapters.length - 1 ? "下一章" : "返回分诊台"
    });
  });

  // 模拟测验
  tasks.push({
    id: "d-mock",
    kind: "info",
    eyebrow: "模拟测验",
    title: "完整模拟测验",
    lead: "随机抽 15 题，限时 25 分钟。",
    body: () => `
      <div class="question-box">准备好 25 分钟不被中断。</div>
      <div class="actions">
        <button class="primary-btn" id="startMockBtn" type="button">开始测验</button>
      </div>
    `,
    nextLabel: "完成"
  });

  // 错题表
  tasks.push({
    id: "d-mistakes",
    kind: "mistakeForm",
    eyebrow: "错题表",
    title: "记录新错题",
    lead: "记录完会自动加入错题队列，下一场景自动召回。",
    nextLabel: "返回分诊台"
  });

  return tasks;
}

/* ---------- 取错题列表 ---------- */
function getTopErrors(limit) {
  return chapters
    .filter(c => state.errors[c.id])
    .sort((a, b) => (state.errors[b.id] || 0) - (state.errors[a.id] || 0))
    .slice(0, limit)
    .map(c => ({
      chapter: c,
      count: state.errors[c.id]
    }));
}

/* ---------- 按题型聚合的错题 ---------- */
function markTypeError(typeId) {
  state.typeErrors[typeId] = (state.typeErrors[typeId] || 0) + 1;
  saveState();
}

function getTopTypeErrors(limit) {
  return tihuoList
    .map(t => ({ type: t, count: state.typeErrors[t.id] || 0 }))
    .filter(x => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/* ---------- 主任务渲染 ---------- */
function renderCurrentTask() {
  const tasks = buildScenarioTasks(state.scenarioId);
  if (!tasks.length) return;
  const idx = Math.min(state.taskIndex, tasks.length - 1);
  const task = tasks[idx];

  $("#taskProgress").textContent = `${idx + 1} / ${tasks.length}`;
  $("#taskCard").innerHTML = `
    <p class="eyebrow">${escapeHtml(task.eyebrow)}</p>
    <h2>${escapeHtml(task.title)}</h2>
    <p class="lead">${escapeHtml(task.lead)}</p>
    ${renderTaskBody(task)}
    <div class="actions">
      ${idx > 0 ? '<button class="ghost-btn" id="prevTaskInner" type="button">← 上一步</button>' : ""}
      ${idx < tasks.length - 1 ? `<button class="primary-btn" id="nextTaskInner" type="button">${escapeHtml(task.nextLabel || "下一步")}</button>` : `<button class="primary-btn" data-tone="green" id="finishScenario" type="button">完成场景，返回分诊台</button>`}
    </div>
  `;

  bindTaskBody(task);
  bindTaskNav();
}

/* ---------- 各 kind 渲染 ---------- */
function renderTaskBody(task) {
  switch (task.kind) {
    case "info":
      return task.body ? task.body() : "";
    case "formula":
      return `
        <div class="formula-list">
          ${task.formulas.map(f => `
            <div class="formula-item">
              <h4>${escapeHtml(f.name)}</h4>
              <p><code>${escapeHtml(f.body)}</code><br><span style="color:var(--muted)">${escapeHtml(f.note)}</span></p>
            </div>
          `).join("")}
        </div>
      `;
    case "template":
      return `
        <div class="card-grid">
          ${task.templates.map(t => `
            <div class="template-card">
              <h4>${escapeHtml(t.title)}</h4>
              <ol>${t.steps.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
            </div>
          `).join("")}
        </div>
      `;
    case "recap":
      if (!task.errors.length) {
        return `<div class="question-box" data-type="answer">当前没有错题。保持手感，直接进入下一步。</div>`;
      }
      return task.errors.map(e => `
        <div class="question-box" data-type="recap">
          <strong>${escapeHtml(e.chapter.title)}</strong> · 错 ${e.count} 次<br>
          <span style="color:var(--muted)">高频题型：${escapeHtml(e.chapter.hotTags.join("、"))}</span><br>
          <span style="color:var(--ink)">下次先写：</span><strong>${escapeHtml(e.chapter.hotTags[0])} 公式</strong>
        </div>
      `).join("");
    case "chapter-intro": {
      const c = task.chapter;
      return `
        <div class="question-box">
          <strong>本章目标</strong><br>${escapeHtml(c.goal)}
        </div>
        <div class="field">
          <label>关键词（看到这些词要立刻反应）</label>
          <div class="pill-row">
            ${c.keywords.map(k => `<span class="pill">${escapeHtml(k)}</span>`).join("")}
          </div>
        </div>
        <div class="field">
          <label>必背公式</label>
          ${formulas.filter(f => f.chapter === c.id).map(f => `
            <div class="formula-item">
              <h4>${escapeHtml(f.name)}</h4>
              <p><code>${escapeHtml(f.body)}</code><br>${escapeHtml(f.note)}</p>
            </div>
          `).join("")}
        </div>
      `;
    }
    case "drill":
      return renderDrill(task.chapter);
    case "mistakeForm":
      return renderMistakeForm();
    case "cheatsheet":
      return renderCheatsheet();
    case "tihuo":
      return renderTihuoBrowser(task.search || "");
    default:
      return "";
  }
}

function renderDrill(chapter) {
  return `
    <div class="question-box" id="drillQuestion">
      <strong>题型</strong> ${escapeHtml(chapter.types)}<br>
      <span style="color:var(--muted)">${escapeHtml(chapter.goal)}</span>
    </div>
    <div class="actions">
      <button class="primary-btn" id="drillStart" type="button">开始本章速刷</button>
      <button class="ghost-btn" id="drillMarkHard" type="button">本章标记为薄弱</button>
    </div>
    <div id="drillStage"></div>
  `;
}

function renderMistakeForm() {
  return `
    <form id="mistakeForm" class="task-card" style="padding:0;box-shadow:none">
      <div class="field">
        <label>题型（看到不会的题型就写下）</label>
        <input id="mfType" type="text" placeholder="例如：贝叶斯 / 正态 / 古典概型" list="mfTypeList" required>
        <datalist id="mfTypeList">
          ${tihuoList.map(t => `<option value="${escapeHtml(t.name.split("（")[0])}">`).join("")}
        </datalist>
      </div>
      <div class="field">
        <label>卡在哪里</label>
        <select id="mfReason">
          <option>看不懂符号</option>
          <option>不会选公式</option>
          <option>代入算错</option>
          <option>积分不会</option>
          <option>统计步骤漏写</option>
        </select>
      </div>
      <div class="field">
        <label>下次先写什么</label>
        <input id="mfNext" type="text" placeholder="例如：先写 P(A|B) 公式" required>
      </div>
      <div class="actions">
        <button class="primary-btn" type="submit">加入错题本</button>
      </div>
    </form>
    <div id="mistakeListView" style="margin-top:20px"></div>
  `;
}

/* ---------- 60 分必背：一屏可打印的 12 套路 + 5 反例 ---------- */
function renderCheatsheet() {
  const tihuoCards = tihuoList.map((t, i) => {
    const errCount = state.typeErrors[t.id] || 0;
    return `
      <details class="tihuo-card" ${errCount >= 2 ? "open" : ""}>
        <summary>
          <span class="tihuo-num">${i + 1}</span>
          <strong>${escapeHtml(t.name)}</strong>
          ${errCount ? `<span class="tihuo-count">错 ${errCount}</span>` : ""}
        </summary>
        <div class="tihuo-body">
          <div class="tihuo-row see"><span class="tihuo-tag tag-see">看到</span>${escapeHtml(t.see)}</div>
          <div class="tihuo-row write"><span class="tihuo-tag tag-write">写</span>${escapeHtml(t.write)}</div>
          <div class="tihuo-row trap"><span class="tihuo-tag tag-trap">陷阱</span>${escapeHtml(t.trap)}</div>
          <div class="actions" style="margin-top:10px">
            <button class="ghost-btn js-mark-tihuo" data-type="${t.id}" type="button">标记又不会了</button>
            <button class="ghost-btn js-mark-tihuo-ok" data-type="${t.id}" type="button">这次会了</button>
          </div>
        </div>
      </details>
    `;
  }).join("");

  const trapCards = trapList.map((t, i) => `
    <div class="trap-row">
      <div class="trap-wrong">❌ ${escapeHtml(t.wrong)}</div>
      <div class="trap-right">✅ ${escapeHtml(t.right)}</div>
    </div>
  `).join("");

  return `
    <div class="cheatsheet-head">
      <p style="margin:0 0 10px;color:var(--muted);font-size:14px">
        60 分策略：<strong style="color:var(--red)">概念分全拿</strong> + <strong style="color:var(--amber)">套路题做对一半</strong>。
        下面 12 个套路 + 5 个反例 = 必背清单。
      </p>
    </div>

    <h3 class="section-title">12 个题型套路（看到 → 写）</h3>
    <div class="tihuo-list">${tihuoCards}</div>

    <h3 class="section-title" style="margin-top:24px">5 个反例警示（最容易混淆）</h3>
    <div class="trap-list">${trapCards}</div>

    <div class="actions" style="margin-top:24px">
      <button class="primary-btn" id="csPrint" type="button">打印 / 截图带走</button>
    </div>
  `;
}

/* ---------- 独立套路检索（triage 直接进） ---------- */
function renderTihuoBrowser(initial) {
  let q = (initial || "").toLowerCase();
  const list = tihuoList.filter(t => !q || (t.name + t.see + t.write).toLowerCase().includes(q));
  return `
    <div class="field">
      <label>搜索关键词 / 公式 / 题型</label>
      <input id="tbSearch" type="search" placeholder="例如：贝叶斯 / 正态 / 古典" value="${escapeHtml(initial || "")}" autocomplete="off">
    </div>
    <p class="tihuo-filter-tip" style="color:var(--muted);font-size:13px;margin:4px 0 14px">
      共 ${list.length} / ${tihuoList.length} 条套路
    </p>
    <div class="tihuo-list">${list.map((t, i) => {
      const errCount = state.typeErrors[t.id] || 0;
      return `
        <details class="tihuo-card" ${errCount >= 2 ? "open" : ""}>
          <summary>
            <span class="tihuo-num">${tihuoList.indexOf(t) + 1}</span>
            <strong>${escapeHtml(t.name)}</strong>
            ${errCount ? `<span class="tihuo-count">错 ${errCount}</span>` : ""}
          </summary>
          <div class="tihuo-body">
            <div class="tihuo-row see"><span class="tihuo-tag tag-see">看到</span>${escapeHtml(t.see)}</div>
            <div class="tihuo-row write"><span class="tihuo-tag tag-write">写</span>${escapeHtml(t.write)}</div>
            <div class="tihuo-row trap"><span class="tihuo-tag tag-trap">陷阱</span>${escapeHtml(t.trap)}</div>
            <div class="actions" style="margin-top:10px">
              <button class="ghost-btn js-mark-tihuo" data-type="${t.id}" type="button">标记又不会了</button>
              <button class="ghost-btn js-mark-tihuo-ok" data-type="${t.id}" type="button">这次会了</button>
            </div>
          </div>
        </details>
      `;
    }).join("")}</div>
  `;
}

/* ---------- 任务交互绑定 ---------- */
function bindTaskBody(task) {
  // 通用：上一步/下一步
  const prev = $("#prevTaskInner");
  const next = $("#nextTaskInner");
  if (prev) prev.addEventListener("click", () => {
    state.taskIndex = Math.max(0, state.taskIndex - 1);
    renderCurrentTask();
  });
  if (next) next.addEventListener("click", () => {
    state.taskIndex = Math.min(buildScenarioTasks(state.scenarioId).length - 1, state.taskIndex + 1);
    renderCurrentTask();
  });
  const finish = $("#finishScenario");
  if (finish) finish.addEventListener("click", showLanding);

  // 错题表单
  const form = $("#mistakeForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $("#mfType").value;
      // 先按章节匹配
      const chapter = chapters.find(c => input.includes(c.title.split("（")[0])) || chapters[0];
      state.errors[chapter.id] = (state.errors[chapter.id] || 0) + 1;
      state.lastSeen[chapter.id] = Date.now();
      // 再按 12 个套路匹配
      const matchedType = tihuoList.find(t => input.includes(t.name.split("（")[0]) || t.name.includes(input.split(/[（(]/)[0]));
      if (matchedType) markTypeError(matchedType.id);
      saveState();
      $("#mfType").value = "";
      $("#mfNext").value = "";
      renderRadar();
      renderMistakeList();
      showRecall(matchedType
        ? `已加入错题本：「${chapter.title}」+ 题型「${matchedType.name}」`
        : `已加入错题本：「${chapter.title}」共 ${state.errors[chapter.id]} 次`);
    });
    renderMistakeList();
  }

  // 开始测验
  const startMock = $("#startMockBtn");
  if (startMock) startMock.addEventListener("click", startMockTest);
  const skipMock = $("#skipMockBtn");
  if (skipMock) skipMock.addEventListener("click", showLanding);
  const finishBtn = $("#finishBtn");
  if (finishBtn) finishBtn.addEventListener("click", showLanding);

  // 章节速刷
  const drillStart = $("#drillStart");
  if (drillStart) drillStart.addEventListener("click", () => launchDrill(task.chapter));
  const drillMark = $("#drillMarkHard");
  if (drillMark) drillMark.addEventListener("click", () => {
    state.errors[task.chapter.id] = (state.errors[task.chapter.id] || 0) + 2;
    saveState();
    renderRadar();
    showRecall(`「${task.chapter.title}」已标记为薄弱。下次进入 A 场景会优先召回。`);
  });
}

function renderMistakeList() {
  const view = $("#mistakeListView");
  if (!view) return;
  const errors = getTopErrors(20);
  const typeErrs = getTopTypeErrors(20);
  if (!errors.length && !typeErrs.length) {
    view.innerHTML = `<p style="color:var(--muted);text-align:center">还没有错题。</p>`;
    return;
  }
  // 按题型分桶：方便主人看「哪类题不会」
  const typeHtml = typeErrs.length ? `
    <h3 style="font-family:var(--font-display);color:var(--red);margin:18px 0 8px">按题型分桶（重点）</h3>
    ${typeErrs.map(e => `
      <div class="question-box" data-type="recap">
        <strong>${escapeHtml(e.type.name)}</strong> · 错 ${e.count} 次
        <div style="color:var(--muted);font-size:14px;margin-top:6px">
          <strong style="color:var(--ink)">看到</strong>「${escapeHtml(e.type.see)}」 →
          <strong style="color:var(--green)">写</strong>「${escapeHtml(e.type.write)}」
        </div>
      </div>
    `).join("")}
  ` : "";
  view.innerHTML = typeHtml + errors.map(e => `
    <div class="question-box" data-type="recap">
      <strong>${escapeHtml(e.chapter.title)}</strong> · 错 ${e.count} 次
    </div>
  `).join("");
}

function bindTaskNav() {
  $("#prevTaskBtn").onclick = () => {
    state.taskIndex = Math.max(0, state.taskIndex - 1);
    renderCurrentTask();
  };
  $("#nextTaskBtn").onclick = () => {
    const tasks = buildScenarioTasks(state.scenarioId);
    state.taskIndex = Math.min(tasks.length - 1, state.taskIndex + 1);
    renderCurrentTask();
  };
}

/* ---------- 章节速刷 ---------- */
const drillIndex = {};
function launchDrill(chapter) {
  const stage = $("#drillStage");
  if (!stage) return;
  // 用章节关键词 + 公式生成 5 道模拟题
  const drills = generateDrills(chapter);
  drillIndex[chapter.id] = 0;
  stage.innerHTML = renderDrillCard(chapter, drills, 0);
  bindDrill(chapter, drills);
}

function generateDrills(chapter) {
  const chFormulas = formulas.filter(f => f.chapter === chapter.id);
  return chapter.keywords.map((kw, i) => {
    const f = chFormulas[i % chFormulas.length];
    return {
      q: `看到题目里出现「${kw}」，第一步应该写什么？写出 ${f ? f.name : "对应公式"} 的符号。`,
      hint: f ? `关键词 → ${f.name}（${f.note}）` : "找到对应公式头部",
      answer: f ? `${f.name}：${f.body}` : ""
    };
  });
}

function renderDrillCard(chapter, drills, idx) {
  const d = drills[idx];
  return `
    <p class="eyebrow">题 ${idx + 1} / ${drills.length} · ${escapeHtml(chapter.title)}</p>
    <div class="question-box">${escapeHtml(d.q)}</div>
    <div class="actions">
      <button class="ghost-btn" id="drillShowHint" type="button">显示提示</button>
      <button class="primary-btn" id="drillGotIt" type="button">我会了，下一题</button>
      <button class="danger-btn" id="drillDont" type="button">还不会</button>
    </div>
    <div class="question-box" data-type="hint" id="drillHint" hidden>${escapeHtml(d.hint)}</div>
    <div class="question-box" data-type="answer" id="drillAnswer" hidden>${escapeHtml(d.answer)}</div>
  `;
}

function bindDrill(chapter, drills) {
  const showHint = $("#drillShowHint");
  if (showHint) showHint.onclick = () => { $("#drillHint").hidden = false; };

  const gotIt = $("#drillGotIt");
  if (gotIt) gotIt.onclick = () => advanceDrill(chapter, drills);

  const dont = $("#drillDont");
  if (dont) dont.onclick = () => {
    state.errors[chapter.id] = (state.errors[chapter.id] || 0) + 1;
    saveState();
    renderRadar();
    advanceDrill(chapter, drills);
  };
}

function advanceDrill(chapter, drills) {
  drillIndex[chapter.id] = (drillIndex[chapter.id] || 0) + 1;
  if (drillIndex[chapter.id] >= drills.length) {
    $("#drillStage").innerHTML = `
      <div class="question-box" data-type="answer">
        本章速刷完成${state.errors[chapter.id] ? `，本章标记 ${state.errors[chapter.id]} 次错` : ""}。
      </div>
      <div class="actions">
        <button class="primary-btn" data-tone="green" id="drillNextStep" type="button">进入下一步</button>
      </div>
    `;
    $("#drillNextStep").onclick = () => {
      state.taskIndex = Math.min(buildScenarioTasks(state.scenarioId).length - 1, state.taskIndex + 1);
      renderCurrentTask();
    };
    renderRadar();
  } else {
    $("#drillStage").innerHTML = renderDrillCard(chapter, drills, drillIndex[chapter.id]);
    bindDrill(chapter, drills);
  }
}

function jumpToChapterDrill(chapterId) {
  const chapter = chapterById[chapterId];
  state.scenarioId = "D";
  const tasks = buildScenarioTasks("D");
  const idx = tasks.findIndex(t => t.id === `d-${chapterId}`);
  if (idx >= 0) {
    state.taskIndex = idx;
    renderTopbar();
    renderRadar();
    renderCurrentTask();
  }
}

/* ---------- 模拟测验（简化版） ---------- */
let mockState = null;

function startMockTest() {
  mockState = {
    questions: pickMockQuestions(10),
    current: 0,
    correct: 0,
    wrong: 0,
    startTime: Date.now()
  };
  $("#taskCard").innerHTML = `
    <p class="eyebrow">模拟测验 · ${mockState.questions.length} 题</p>
    <h2>进行中</h2>
    <div class="question-box" id="mockQuestion"></div>
    <div class="actions">
      <button class="primary-btn" id="mockSubmit" type="button">提交</button>
      <button class="ghost-btn" id="mockSkip" type="button">跳过</button>
    </div>
    <div class="question-box" data-type="answer" id="mockAnswer" hidden></div>
  `;
  renderMockQuestion();
  $("#mockSubmit").onclick = gradeMock;
  $("#mockSkip").onclick = () => {
    mockState.wrong++;
    state.errors[mockState.questions[mockState.current].chapter] = (state.errors[mockState.questions[mockState.current].chapter] || 0) + 1;
    saveState();
    renderRadar();
    nextMock();
  };
  startMockTimer(25 * 60);
}

function renderMockQuestion() {
  const q = mockState.questions[mockState.current];
  $("#mockQuestion").innerHTML = `
    <strong>第 ${mockState.current + 1} 题 · ${escapeHtml(chapterById[q.chapter].title)}</strong><br>
    ${escapeHtml(q.q)}
  `;
}

function gradeMock() {
  const q = mockState.questions[mockState.current];
  $("#mockAnswer").hidden = false;
  $("#mockAnswer").innerHTML = `<strong>参考答案</strong><br>${escapeHtml(q.answer)}`;
  // 简化：只要点提交就算对
  mockState.correct++;
  state.completed[`chapter:${q.chapter}`] = true;
  saveState();
  setTimeout(nextMock, 1500);
}

function nextMock() {
  mockState.current++;
  if (mockState.current >= mockState.questions.length) {
    finishMock();
    return;
  }
  $("#mockAnswer").hidden = true;
  renderMockQuestion();
}

function finishMock() {
  const wrong = mockState.questions.filter((_, i) => i >= mockState.correct).length;
  $("#taskCard").innerHTML = `
    <p class="eyebrow">完成</p>
    <h2>测验结果</h2>
    <div class="question-box" data-type="answer">
      答对：${mockState.correct} / ${mockState.questions.length}<br>
      薄弱章节已自动标记。
    </div>
    <div class="actions">
      <button class="primary-btn" data-tone="green" id="mockBack" type="button">返回分诊台</button>
    </div>
  `;
  $("#mockBack").onclick = showLanding;
  renderRadar();
}

function pickMockQuestions(n) {
  // 按错误数加权抽题：错题越多越易被抽中
  const all = [];
  chapters.forEach(c => {
    const weight = 1 + (state.errors[c.id] || 0);
    for (let i = 0; i < weight; i++) {
      all.push(...generateDrills(c).map(d => ({
        chapter: c.id,
        q: d.q,
        answer: d.answer
      })));
    }
  });
  // 洗牌取前 n
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, n);
}

let mockTimer = null;
function startMockTimer(seconds) {
  clearInterval(mockTimer);
  const deadline = Date.now() + seconds * 1000;
  mockTimer = setInterval(() => {
    const remain = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    const mm = String(Math.floor(remain / 60)).padStart(2, "0");
    const ss = String(remain % 60).padStart(2, "0");
    $("#timerDisplay").textContent = `${mm}:${ss}`;
    if (remain === 0) {
      clearInterval(mockTimer);
      showRecall("测验时间到！");
      finishMock();
    }
  }, 1000);
}

/* ---------- 番茄计时器 ---------- */
let pomodoroInterval = null;
let pomodoroSeconds = 25 * 60;

function initPomodoro() {
  $("#startTimer").addEventListener("click", () => {
    if (pomodoroInterval) {
      clearInterval(pomodoroInterval);
      pomodoroInterval = null;
      $("#startTimer").textContent = "▶";
      return;
    }
    $("#startTimer").textContent = "⏸";
    pomodoroInterval = setInterval(() => {
      pomodoroSeconds--;
      renderTimerDisplay();
      if (pomodoroSeconds <= 0) {
        clearInterval(pomodoroInterval);
        pomodoroInterval = null;
        $("#startTimer").textContent = "▶";
        pomodoroSeconds = parseInt($("#timerMode").value) * 60;
        showRecall("⏰ 番茄到点！休息 5 分钟。");
        playDing();
      }
    }, 1000);
  });

  $("#resetTimer").addEventListener("click", () => {
    if (pomodoroInterval) clearInterval(pomodoroInterval);
    pomodoroInterval = null;
    pomodoroSeconds = parseInt($("#timerMode").value) * 60;
    $("#startTimer").textContent = "▶";
    renderTimerDisplay();
  });

  $("#timerMode").addEventListener("change", () => {
    pomodoroSeconds = parseInt($("#timerMode").value) * 60;
    renderTimerDisplay();
  });
}

function renderTimerDisplay() {
  const mm = String(Math.floor(pomodoroSeconds / 60)).padStart(2, "0");
  const ss = String(pomodoroSeconds % 60).padStart(2, "0");
  $("#timerDisplay").textContent = `${mm}:${ss}`;
}

function playDing() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch (e) { /* 静默失败 */ }
}

/* ---------- 召回 toast ---------- */
function showRecall(message) {
  const toast = $("#recallToast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showRecall._t);
  showRecall._t = setTimeout(() => { toast.hidden = true; }, 4000);
}

/* ---------- 全局初始化 ---------- */
function init() {
  loadState();
  renderTriage();
  renderQuickCounts();
  initPomodoro();
  initQuickEntries();
  // cheatsheet / mistakes 场景里的套路标记按钮
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".js-mark-tihuo");
    if (btn) {
      const id = btn.dataset.type;
      markTypeError(id);
      renderRadar();
      const t = tihuoList.find(x => x.id === id);
      showRecall(`已标记「${t.name}」又不会；下一步会优先弹这条`);
      // 重新渲染当前任务，刷新错数显示
      setTimeout(() => renderCurrentTask(), 0);
    }
    const okBtn = e.target.closest(".js-mark-tihuo-ok");
    if (okBtn) {
      const id = okBtn.dataset.type;
      state.typeErrors[id] = 0;
      saveState();
      showRecall("已重置这条套路。继续保持～");
      setTimeout(() => renderCurrentTask(), 0);
    }
    // 打印按钮
    if (e.target.closest("#csPrint")) {
      window.print();
    }
  });
  $("#backToTriage").addEventListener("click", showLanding);
  $("#openRadarBtn").addEventListener("click", () => showRecall("左侧栏就是章节雷达。选 D 场景可点击章节进入练习。"));
}

function renderQuickCounts() {
  const totalErr = Object.values(state.errors).reduce((a, b) => a + b, 0);
  const totalType = Object.values(state.typeErrors).reduce((a, b) => a + b, 0);
  const tip = $("#quickMistakeCount");
  if (!tip) return;
  const total = totalErr + totalType;
  tip.textContent = total ? `共 ${total} 条错题分布（按章节 / 按题型）` : "还没有错题";
}

function initQuickEntries() {
  $$(".quick-card").forEach(card => {
    card.addEventListener("click", () => {
      const entry = card.dataset.entry;
      if (entry === "cheatsheet") showScenario("Q-cheatsheet");
      else if (entry === "mistakes") showScenario("Q-mistakes");
    });
  });
}

document.addEventListener("DOMContentLoaded", init);