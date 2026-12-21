// Tab Tiến độ: streak, lịch 28 ngày, độ chính xác theo phần, lịch tuần & lộ trình.
import { S, streak, studied, stepDef, weekStart } from "./state.js";
import { esc, addDays } from "./util.js";
import { due } from "./srs.js";

const SEC = { drill: "Luyện đề", listen: "Nghe", read: "Đọc" };

// Kế hoạch tuần (data/plans/<thứ Hai>.json) do "lên kế hoạch tuần" tạo
function planHTML() {
  const p = S.plan;
  if (!p) return `<div class="card"><h2>Kế hoạch tuần ${weekStart()}</h2>
    <p>Chưa có. Mở Claude Code và nói <code>lên kế hoạch tuần</code> (hoặc gõ <code>/plan-week</code>), rồi F5.</p></div>`;
  const cell = x => x ? `<div class="plan-g">${(x.grammar || []).map(g => `<span class="chip">${esc(g)}</span>`).join("")}</div><div class="note">${esc(x.vocab || "")}</div>` : "";
  const rows = p.days.map(d => `<tr class="${d.date === S.today ? "hl" : ""}">
      <td><b>${esc(S.cur.week[new Date(d.date + "T00:00:00").getDay()].day)}</b><div class="note">${d.date.slice(5)}${d.status === "done" ? " ✔" : ""}</div></td>
      <td><b>${esc(d.theme)}</b><div class="note">${esc(d.scenario)}</div>${d.review ? `<div class="note">↺ ${esc(d.review)}</div>` : ""}</td>
      <td>${cell(d.en)}</td><td class="ja-cell">${cell(d.ja)}</td></tr>`).join("");
  return `<div class="card"><h2>Kế hoạch tuần ${esc(p.week_start)}</h2>
    ${p.story ? `<p>${esc(p.story)}</p>` : ""}
    ${(p.goals || []).length ? `<p class="note"><b>Mục tiêu tuần:</b> ${p.goals.map(esc).join(" · ")}</p>` : ""}
    <table class="plan"><tr><th>Ngày</th><th>Tình huống</th><th>English</th><th>日本語</th></tr>${rows}</table>
    <p class="note">Mỗi ngày nói <code>tạo bài hôm nay</code>: bài sẽ bám đúng kế hoạch này. File: <code>data/plans/${esc(p.week_start)}.json</code>.</p></div>`;
}

export function progressTabHTML() {
  const days = S.progress.days || {};
  const dates = Object.keys(days).filter(studied).sort();
  const minutes = Object.values(days).reduce((sum, d) =>
    sum + Object.keys(d.done || {}).reduce((s, k) => { const st = stepDef(k.split(":").pop()); return s + (st ? st.min : 0); }, 0), 0);

  // Lịch 28 ngày
  const cells = [];
  for (let i = 27; i >= 0; i--) {
    const d = addDays(S.today, -i), n = Object.keys((days[d] || {}).done || {}).length;
    cells.push(`<div class="cal c${Math.min(n, 7) > 5 ? 3 : n >= 3 ? 2 : n > 0 ? 1 : 0}" title="${d}: ${n} phần"></div>`);
  }

  // Độ chính xác 30 ngày gần nhất
  const acc = { en: {}, ja: {} };
  for (const [d, rec] of Object.entries(days)) {
    if (d < addDays(S.today, -30)) continue;
    for (const [lg, sc] of Object.entries(rec.scores || {}))
      for (const [k, [r, t]] of Object.entries(sc)) { const a = (acc[lg][k] ||= [0, 0]); a[0] += r; a[1] += t; }
  }
  const accRows = ["en", "ja"].map(lg => `<tr><td><b>${lg === "en" ? "English" : "日本語"}</b></td>${Object.keys(SEC).map(k => {
    const v = acc[lg][k]; return `<td>${v ? `${Math.round(v[0] / v[1] * 100)}% <span class="note">(${v[0]}/${v[1]})</span>` : "—"}</td>`; }).join("")}</tr>`).join("");

  const wk = [1, 2, 3, 4, 5, 6, 0].map(i => { const w = S.cur.week[i]; const today = new Date(S.today + "T00:00:00").getDay() === i;
    return `<tr class="${today ? "hl" : ""}"><td><b>${w.day}</b></td><td>${esc(w.theme)}</td><td class="note"><span class="tag en">EN</span> ${esc(w.en)}</td><td class="note"><span class="tag ja">JA</span> ${esc(w.ja)}</td></tr>`; }).join("");

  return `<div class="stats">
      <div class="stat"><b>${streak()}</b><span>ngày liên tiếp</span></div>
      <div class="stat"><b>${dates.length}</b><span>ngày đã học</span></div>
      <div class="stat"><b>${Math.round(minutes / 6) / 10}</b><span>giờ (ước tính)</span></div>
      <div class="stat"><b>${S.cards.length}</b><span>thẻ · ${due().length} đến hạn</span></div>
    </div>
    <div class="card"><h2>28 ngày gần nhất</h2><div class="cal-grid">${cells.join("")}</div>
      <p class="note">Ô đậm = hoàn thành ≥ 3 phần (tính vào streak).</p></div>
    <div class="card"><h2>Độ chính xác (30 ngày)</h2>
      <table><tr><th></th>${Object.values(SEC).map(s => `<th>${s}</th>`).join("")}</tr>${accRows}</table>
      <p class="note">Tính từ các lần bấm "Kiểm tra đáp án". Dữ liệu ở <code>data/progress.json</code>.</p></div>
    ${planHTML()}
    <div class="card"><h2>Lịch tuần</h2><table><tr><th>Ngày</th><th>Chủ đề chung</th><th>Trọng tâm English</th><th>Trọng tâm 日本語</th></tr>${wk}</table>
      <p class="note">Chế độ 30 phút: ${esc(S.cur.modes["30"].note)}. Sửa lịch ở <code>data/curriculum.json</code>.</p></div>
    <div class="card"><h2>Lộ trình</h2><table><tr><th>Mốc</th><th>Trọng tâm</th><th>English</th><th>日本語</th></tr>
      ${S.cur.roadmap.map(r => `<tr><td><b>${esc(r.w)}</b></td><td>${esc(r.t)}</td><td>${esc(r.en)}</td><td>${esc(r.ja)}</td></tr>`).join("")}</table>
      <p class="note"><b>Ngoài app:</b> nghe thêm 20 phút/ngày (podcast tech tiếng Anh, NHK/YouTube tiếng Nhật) — lượng nghe là thứ app không thay được.</p></div>`;
}
