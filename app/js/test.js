// Bài kiểm tra định kỳ (đầu vào, sau 30 ngày…): bấm giờ, chấm theo kỹ năng, lưu kết quả ra file.
import { S, ACT } from "./state.js";
import { api } from "./api.js";
import { $, $$, esc, startTimer, stopTimer, toast } from "./util.js";

let cur = null; // { id, lang, test, answers: [], done }

const LV = { 1: "Dễ", 2: "Trung bình", 3: "Khó" };
const pct = (r, t) => (t ? Math.round(r / t * 100) : 0);

export function testsTabHTML() {
  if (cur) return runnerHTML();
  const rows = S.tests.map(t => t.langs.map(lg => {
    const res = t.results[lg], last = res && res.attempts && res.attempts[res.attempts.length - 1];
    return `<div class="test-card">
      <div><div class="eyebrow">${lg === "en" ? "English" : "日本語"}</div><b>${esc(t.id)}</b>
        <div class="note">${last ? `Lần gần nhất ${last.date}: <b>${last.right}/${last.total}</b> (${pct(last.right, last.total)}%) · ${res.attempts.length} lần làm` : "Chưa làm"}</div></div>
      <div class="row">${last ? `<button class="btn" data-act="reviewTest" data-arg="${t.id}:${lg}">Xem lại</button>` : ""}
        <button class="btn pri" data-act="startTest" data-arg="${t.id}:${lg}">${last ? "Làm lại" : "Bắt đầu"}</button></div></div>`;
  }).join("")).join("");
  return `<div class="card"><h2>Kiểm tra định kỳ</h2>
    <p class="muted">Làm ở <b>ngày 0</b> để biết điểm xuất phát, làm đề song song ở <b>ngày 30</b> để đo tiến bộ theo từng kỹ năng. Không tra cứu, làm đúng giờ.</p>
    ${rows || `<p>Chưa có đề nào.</p>`}
    <p class="note">Tạo đề mới (ví dụ sau 30 ngày): nói với Claude Code <code>đọc file prompts/tao-de-kiem-tra.md tạo đề kiểm tra sau 30 ngày</code>.</p></div>
    ${compareHTML()}`;
}

/* ---------- Bảng so sánh các lần làm theo kỹ năng ---------- */
function compareHTML() {
  const blocks = [];
  for (const lg of ["en", "ja"]) {
    const att = [];
    S.tests.forEach(t => ((t.results[lg] || {}).attempts || []).forEach(a => att.push({ id: t.id, ...a })));
    if (!att.length) continue;
    const skills = [...new Set(att.flatMap(a => Object.keys(a.bySkill || {})))];
    blocks.push(`<h3>${lg === "en" ? "English" : "日本語"}</h3><table><tr><th>Đề · ngày</th><th>Tổng</th>${skills.map(s => `<th>${esc(s)}</th>`).join("")}</tr>
      ${att.map(a => `<tr><td>${esc(a.id)}<div class="note">${a.date}</div></td><td><b>${pct(a.right, a.total)}%</b></td>
        ${skills.map(s => { const v = (a.bySkill || {})[s]; return `<td>${v ? `${v[0]}/${v[1]}` : "—"}</td>`; }).join("")}</tr>`).join("")}</table>`);
  }
  return blocks.length ? `<div class="card"><h2>Tiến bộ theo kỹ năng</h2>${blocks.join("")}</div>` : "";
}

/* ---------- Làm bài ---------- */
ACT.startTest = async arg => {
  const [id, lang] = arg.split(":");
  const test = await api.test(id, lang);
  if (!test) return toast("Không tải được đề");
  cur = { id, lang, test, answers: [], done: false };
  ACT._rerender();
  window.scrollTo(0, 0);
  startTimer(test.minutes * 60, $("#testTimer"), () => { toast("Hết giờ — tự nộp bài"); ACT.submitTest(); });
};
ACT.reviewTest = async arg => {
  const [id, lang] = arg.split(":");
  const test = await api.test(id, lang);
  const res = (S.tests.find(t => t.id === id).results[lang] || {}).attempts || [];
  const last = res[res.length - 1];
  cur = { id, lang, test, answers: last ? last.answers : [], done: true, result: last };
  ACT._rerender(); window.scrollTo(0, 0);
};
ACT.exitTest = () => {
  if (cur && !cur.done && !confirm("Thoát sẽ huỷ bài đang làm. Thoát?")) return;
  stopTimer(); cur = null; ACT._rerender();
};

function runnerHTML() {
  const { test, done, result, lang } = cur;
  const jc = lang === "ja" ? "ja-text" : "";
  let n = 0;
  const secs = test.sections.map(sec => `<section class="test-sec"><h3>${esc(sec.name)}</h3><p class="note">${esc(sec.instructions || "")}</p>
      ${(sec.passages || []).map(p => `<div class="passage ${jc}">${p.title ? `<b>${esc(p.title)}</b>\n\n` : ""}${esc(p.text)}</div>`).join("")}
      ${sec.items.map(it => { const k = n++, a = cur.answers[k];
        return `<div class="q" id="t-${k}"><b class="qtext ${jc}">${k + 1}. ${esc(it.q)}</b>
          ${it.o.map((o, j) => `<label class="${done ? (j === it.a ? "right" : a === j ? "wrong" : "") : ""}"><input type="radio" name="t-${k}" value="${j}" ${a === j ? "checked" : ""} ${done ? "disabled" : ""}><span class="${jc}">${"ABCD"[j]}. ${esc(o)}</span></label>`).join("")}
          ${done ? `<div class="explain">💡 ${esc(it.explain)} <span class="tag">${esc(it.skill)} · ${LV[it.level] || ""}</span></div>` : ""}</div>`; }).join("")}
    </section>`).join("");
  return `<div class="card">
    <div class="test-bar"><div><div class="eyebrow">${lang === "en" ? "English" : "日本語"} · ${test.minutes} phút</div><h2>${esc(test.title)}</h2></div>
      <span class="spacer"></span>${done ? "" : `<span class="timer big" id="testTimer"></span>`}
      <button class="btn" data-act="exitTest">${done ? "← Danh sách đề" : "Thoát"}</button></div>
    ${done && result ? resultHTML(result) : `<p class="note">${esc(test.note || "")}</p>`}
    ${secs}
    ${done ? "" : `<div class="row step-footer"><button class="btn ok" data-act="submitTest">Nộp bài</button><span class="note">Câu bỏ trống tính là sai.</span></div>`}
  </div>`;
}

function resultHTML(r) {
  const row = (obj, label) => Object.entries(obj).map(([k, v]) => `<tr><td>${esc(label ? label[k] || k : k)}</td><td>${v[0]}/${v[1]}</td><td><div class="bar"><div style="width:${pct(v[0], v[1])}%"></div></div></td></tr>`).join("");
  return `<div class="result">
    <div class="score">${r.right}<span>/${r.total}</span><small>${pct(r.right, r.total)}%</small></div>
    <table><tr><th>Kỹ năng</th><th>Đúng</th><th></th></tr>${row(r.bySkill)}</table>
    <table><tr><th>Độ khó</th><th>Đúng</th><th></th></tr>${row(r.byLevel, LV)}</table>
  </div>`;
}

ACT.submitTest = async () => {
  if (!cur || cur.done) return;
  stopTimer();
  const items = cur.test.sections.flatMap(s => s.items);
  const answers = items.map((_, k) => { const el = $(`input[name="t-${k}"]:checked`); return el ? +el.value : null; });
  const bySkill = {}, byLevel = {}; let right = 0;
  items.forEach((it, k) => {
    const ok = answers[k] === it.a; if (ok) right++;
    for (const [m, key] of [[bySkill, it.skill], [byLevel, it.level]]) { m[key] ||= [0, 0]; m[key][1]++; if (ok) m[key][0]++; }
  });
  const result = { date: S.today, right, total: items.length, bySkill, byLevel, answers };
  const t = S.tests.find(x => x.id === cur.id);
  const res = (t.results[cur.lang] ||= { attempts: [] });
  res.attempts ||= []; res.attempts.push(result);
  await api.put(`test-result/${cur.id}/${cur.lang}`, res);
  Object.assign(cur, { done: true, result, answers });
  ACT._rerender(); window.scrollTo(0, 0);
  toast(`Đã lưu kết quả: ${right}/${items.length}`);
};
