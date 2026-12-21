// Điểm khởi động: tải dữ liệu, vẽ khung, điều hướng, phím tắt.
import { S, ACT, hooks, L, LANG_NAME, stepDef, stepMinutes, stepsForMode, isDone, weekInfo, streak, loadPlan, planDay } from "./state.js";
import { api } from "./api.js";
import { $, $$, esc, pref, toast, stopSpeak } from "./util.js";
import { initCards, importLessonVocab, cardsTabHTML, srsRevealed, addCard } from "./srs.js";
import { stepHTML, afterStep, emptyHTML } from "./steps.js";
import { testsTabHTML } from "./test.js";
import { progressTabHTML } from "./progress.js";

async function boot() {
  const st = await api.state();
  if (!st) { document.body.innerHTML = `<p style="padding:40px">Không kết nối được server. Hãy mở app bằng <b>start.bat</b> (python server.py).</p>`; return; }
  S.today = S.viewDate = st.today; S.lessons = st.lessons; S.tests = st.tests;
  S.cur = await api.curriculum();
  S.progress = (await api.progress()) || { days: {} };
  await initCards();
  // Mở thẳng tab/phần qua địa chỉ: #test, #progress, #cards, #drill, #write…
  const h = location.hash.slice(1);
  if (["test", "progress", "cards"].includes(h)) S.tab = h;
  else if (S.cur.steps.some(s => s.id === h)) S.step = h;
  await openDate(S.today);
}

async function openDate(date) {
  S.viewDate = date;
  [S.lesson] = await Promise.all([S.lessons.includes(date) ? api.lesson(date) : null, loadPlan(date)]);
  const w = weekInfo(date), avail = S.lesson ? Object.keys(S.lesson.lessons) : [];
  let lang = pref.get("lang_" + date, "en");
  if (avail.length && !avail.includes(lang)) lang = avail[0];
  S.lang = lang;
  importLessonVocab();
  const list = stepsForMode();
  if (!list.includes(S.step) || (S.step === "srs" && !location.hash)) S.step = list.find(id => !isDone(id)) || list[0];
  render();
}

/* ---------- Vẽ ---------- */
function render() {
  document.body.classList.toggle("ja", S.lang === "ja");
  $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === S.tab));
  $$(".dock [data-lang]").forEach(b => b.classList.toggle("on", b.dataset.lang === S.lang));
  $("#streak").textContent = `🔥 ${streak()} ngày`;
  const dates = [...new Set([S.today, ...S.lessons])].sort().reverse();
  $("#dateSel").innerHTML = dates.map(d => `<option value="${d}" ${d === S.viewDate ? "selected" : ""}>${d === S.today ? "Hôm nay · " : ""}${d}${S.lessons.includes(d) ? "" : " (chưa có bài)"}</option>`).join("");
  $("#view-today").classList.toggle("hidden", S.tab !== "today");
  $("#view-other").classList.toggle("hidden", S.tab === "today");
  $("#dock").classList.toggle("hidden", S.tab !== "today");
  if (S.tab === "today") { renderSide(); renderPanel(); }
  else $("#view-other").innerHTML = S.tab === "test" ? testsTabHTML() : S.tab === "progress" ? progressTabHTML() : cardsTabHTML();
}
function renderSide() {
  const w = weekInfo(), list = stepsForMode(), L0 = L();
  const n = list.filter(id => isDone(id)).length;
  $("#streak").textContent = `🔥 ${streak()} ngày`;
  $("#side").innerHTML = `
    <div class="side-head">
      <div class="eyebrow">${w.day} · ${S.lang === "en" ? "English" : "日本語"}</div>
      <div class="side-theme"><b>${esc(L0 ? L0.theme : (planDay() || w).theme)}</b><br><span class="note">${esc((planDay() || {})[S.lang]?.focus || w[S.lang] || "")}</span></div>
    </div>
    <div class="mode-seg">${["30", "60"].map(m => `<button class="${S.mode === m ? "on" : ""}" data-act="mode" data-arg="${m}">${esc(S.cur.modes[m].label)}</button>`).join("")}</div>
    <div class="progress"><div style="width:${n / list.length * 100}%"></div></div>
    <div class="note side-pad">${n}/${list.length} phần${S.mode === "30" ? splitHTML() : ""}</div>
    ${S.mode === "30" ? otherLangHTML() : ""}
    <ul class="steps">${list.map((id, i) => `<li class="${id === S.step ? "on" : ""} ${isDone(id) ? "done" : ""}" data-act="go" data-arg="${id}">
      <span class="dot">${isDone(id) ? "✓" : i + 1}</span><span>${stepDef(id).name}<small>${stepMinutes(id)} phút</small></span></li>`).join("")}</ul>
    <div class="kbd-hint"><kbd>Ctrl</kbd>+<kbd>\`</kbd> đổi ngôn ngữ · <kbd>T</kbd> bản dịch · <kbd>[</kbd><kbd>]</kbd> chuyển phần</div>`;
}
// Chế độ song song: EN và JA chia 4 kỹ năng (mỗi bên 2), mai đổi ngược
function splitHTML() {
  const sk = lg => stepsForMode(lg).filter(id => !["srs", "drill"].includes(id)).map(id => stepDef(id).name).join(" + ");
  return `<br>Hôm nay: <b>EN</b> ${sk("en")} · <b>JA</b> ${sk("ja")}.<br>Mai đổi ngược, để ngày nào cũng đủ nghe–nói–đọc–viết.`;
}
// Chế độ song song: nhắc tiến độ của ngôn ngữ còn lại
function otherLangHTML() {
  const o = S.lang === "en" ? "ja" : "en", d = (S.progress.days[S.viewDate] || {}).done || {};
  const ol = stepsForMode(o), k = ol.filter(id => d[`${o}:${id}`]).length;
  const has = !!(S.lesson && S.lesson.lessons && S.lesson.lessons[o]);
  return `<div class="note side-pad">${o === "en" ? "English" : "日本語"}: ${has ? `${k}/${ol.length} phần` : "chưa có bài"} · <a href="#" data-act="lang" data-arg="${o}">chuyển</a> (Ctrl+\`)</div>`;
}
function renderPanel() {
  const p = $("#panel");
  if (!L() && S.step !== "srs") { p.innerHTML = emptyHTML(); return; }
  p.innerHTML = stepHTML(S.step);
  afterStep(S.step);
}
hooks.render = render; hooks.renderSide = renderSide;
window.BD = { S, ACT }; // để gỡ lỗi trong DevTools (F12)
ACT._rerender = render;

/* ---------- Hành động ---------- */
ACT.tab = t => { S.tab = t; stopSpeak(); render(); };
ACT.go = id => { S.step = id; stopSpeak(); renderSide(); renderPanel(); window.scrollTo({ top: 0, behavior: "smooth" }); };
ACT.mode = m => { S.mode = m; pref.set("mode_v3", m); const l = stepsForMode(); if (!l.includes(S.step)) S.step = l[0]; render(); };
ACT.lang = lg => {
  if (lg === S.lang) return;
  S.lang = lg; pref.set("lang_" + S.viewDate, lg); stopSpeak();
  const l = stepsForMode(); if (!l.includes(S.step)) S.step = l.find(id => !isDone(id)) || l[0];
  const y = window.scrollY; render(); window.scrollTo(0, y);
};
ACT.toggleTr = () => { document.body.classList.toggle("show-tr"); $("#trBtn").classList.toggle("on"); };
ACT.move = d => { const l = stepsForMode(), i = l.indexOf(S.step); const n = l[Math.max(0, Math.min(l.length - 1, i + +d))]; if (n !== S.step) ACT.go(n); };

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el.dataset.arg, el); }
});
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-form=addCard]"); if (!f) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f)); for (const k in v) v[k] = v[k].trim();
  if (!v.en && !v.ja) return toast("Nhập ít nhất English hoặc 日本語");
  addCard(v); render();
});
$("#dateSel").addEventListener("change", e => openDate(e.target.value));

document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.code === "Backquote") { e.preventDefault(); return ACT.lang(S.lang === "en" ? "ja" : "en"); }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || S.tab !== "today") return;
  const k = e.key.toLowerCase();
  if (S.step === "srs" && $("#flash")) {
    if (e.code === "Space") { e.preventDefault(); return ACT.reveal(); }
    if (srsRevealed() && "1234".includes(k)) return ACT.grade(["1", "3", "4", "5"]["1234".indexOf(k)]);
  }
  if (k === "t") ACT.toggleTr();
  else if (k === "l") ACT.lang(S.lang === "en" ? "ja" : "en");
  else if (k === "[") ACT.move(-1);
  else if (k === "]") ACT.move(1);
});

boot().catch(err => { console.error(err); toast("Lỗi khởi động: " + err.message, 8000); });
