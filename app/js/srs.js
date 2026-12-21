// Thẻ từ song ngữ + lặp lại ngắt quãng (SM-2). Lưu ở data/cards.json.
import { S, ACT, saveProgress, day, stepMinutes } from "./state.js";
import { api } from "./api.js";
import { $, esc, speak, toast, debounce, addDays } from "./util.js";

// Thẻ 1 ngôn ngữ của bản v1 → khái niệm song ngữ tương ứng (để chuyển dữ liệu cũ)
const LEGACY_MAP = { "mitigate": "mitigate", "root cause": "root cause", "roll back": "roll back", "escalate": "escalate", "tentative": "tentative", "on track": "on track", "in accordance with": "in accordance with", "address (v)": "address (an issue)", "障害": "outage", "復旧": "restore / recover", "切り戻し": "roll back", "再発防止": "prevent recurrence", "閾値": "threshold", "見積もり": "estimate", "承認": "approval", "恐れ入りますが": "Sorry to bother you, but…" };

export const isBi = c => !!(c.en && c.ja);
const newCard = (v, i = 0) => Object.assign({ id: Date.now() * 100 + i, ef: 2.5, reps: 0, ivl: 0, seen: 0, due: S.today }, v);
const save = debounce(() => api.put("cards", S.cards).catch(e => toast(e.message)), 300);

export async function initCards() {
  let cards = await api.cards();
  if (cards) { S.cards = cards; return; }
  // Lần đầu chạy bản 2: lấy thẻ mẫu + chuyển thẻ cũ trong trình duyệt (nếu có) sang file
  const seeds = await fetch("/data/seed-cards.json").then(r => r.json()).catch(() => []);
  let old = []; try { old = JSON.parse(localStorage.getItem("bd_cards")) || []; } catch { }
  const byEn = Object.fromEntries(seeds.map(s => [s.en, s]));
  const out = [], seen = {};
  for (const c of old) {
    const en = isBi(c) ? c.en : LEGACY_MAP[c.front];
    const base = byEn[en] || (isBi(c) ? c : null);
    if (!base) { if (c.front) out.push({ ...newCard({ en: c.lang === "en" ? c.front : "", ja: c.lang === "ja" ? c.front : "", vi: c.back }), ef: c.ef, reps: c.reps, ivl: c.ivl, due: c.due }); continue; }
    if (seen[base.en]) continue;
    seen[base.en] = true;
    out.push({ ...newCard(base), id: c.id, ef: c.ef ?? 2.5, reps: c.reps ?? 0, ivl: c.ivl ?? 0, due: c.due ?? S.today });
  }
  seeds.forEach((s, i) => { if (!seen[s.en]) out.push(newCard(s, i)); });
  S.cards = out;
  await api.put("cards", S.cards);
  if (old.length) toast("Đã chuyển thẻ cũ sang data/cards.json");
}

// Từ vựng của bài tự vào kho thẻ (mỗi bài chỉ nhập 1 lần, kể cả khi bạn đã xoá thẻ)
export function importLessonVocab() {
  if (!S.lesson) return;
  const imp = (S.progress.imported ||= {});
  let added = 0;
  for (const [lg, ls] of Object.entries(S.lesson.lessons)) {
    const key = `${S.lesson.date}:${lg}`;
    if (imp[key] || !ls.vocab) continue;
    ls.vocab.forEach((v, i) => { if (!S.cards.some(c => c.en === v.en)) { S.cards.push(newCard(v, i)); added++; } });
    imp[key] = true;
  }
  if (added) { save(); toast(`+${added} thẻ mới từ bài hôm nay`); }
  saveProgress();
}

export const due = () => S.cards.filter(c => c.due <= S.today);

// Giới hạn để vừa thời gian: ~25 giây/thẻ (5 phút ≈ 12 lượt), tối đa NEW_PER_DAY thẻ mới mỗi ngày.
// Thẻ đến hạn mà chưa ôn kịp thì để sang hôm sau, không mất.
const SEC_PER_CARD = 25, NEW_PER_DAY = 10;
const srsDay = () => { const d = day(S.today); d.srs ||= { new: 0, en: 0, ja: 0, extra: {} }; d.srs.extra ||= {}; return d.srs; };
const quota = () => Math.round(stepMinutes("srs") * 60 / SEC_PER_CARD) + (srsDay().extra[S.lang] || 0);
const newLeft = () => Math.max(0, NEW_PER_DAY - srsDay().new);
function queue() {
  if ((srsDay()[S.lang] || 0) >= quota()) return [];
  const all = due();
  return [...all.filter(c => c.seen), ...all.filter(c => !c.seen).slice(0, newLeft())];
}
const dirOf = c => (isBi(c) ? ["en", "ja", "vi"][(c.seen || 0) % 3] : c.en ? "en" : "ja");

function schedule(c, q) {
  // q: 1 Lại · 3 Khó · 4 Được · 5 Dễ
  const n = { ...c };
  if (q < 3) { n.reps = 0; n.ivl = 0; }
  else {
    n.reps = (n.reps || 0) + 1;
    n.ivl = n.reps === 1 ? (q === 5 ? 2 : 1) : n.reps === 2 ? (q === 5 ? 4 : q === 3 ? 2 : 3) : Math.max(1, Math.round(n.ivl * n.ef * (q === 3 ? 0.8 : q === 5 ? 1.3 : 1)));
  }
  n.ef = Math.max(1.3, (n.ef || 2.5) + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  n.seen = (n.seen || 0) + 1;
  return n;
}

/* ---------- Giao diện ôn thẻ ---------- */
export function srsHTML() {
  return `<p class="note">Nhìn mặt trước → <b>nói thành tiếng</b> đáp án → lật thẻ → tự chấm. Mỗi thẻ đổi chiều hỏi sau mỗi lần ôn (EN → JA → VI).</p>
    <div class="card flash" id="flash"></div>`;
}
let revealed = false;
export function renderCard() {
  const box = $("#flash"); if (!box) return;
  const q = queue(), all = due(), sd = srsDay(), done = sd[S.lang] || 0;
  if (!q.length) {
    const rest = all.length, newHeld = all.filter(c => !c.seen).length;
    const msg = !rest ? `Hết thẻ đến hạn hôm nay. Tổng ${S.cards.length} thẻ trong kho.`
      : done >= quota() ? `Xong lượt ôn (${done} thẻ). Còn ${rest} thẻ đến hạn, để dành lần sau.`
      : `Đã đủ ${NEW_PER_DAY} thẻ mới hôm nay. ${newHeld} thẻ mới để dành ngày mai.`;
    box.innerHTML = `<div class="front">🎉</div><p>${msg}</p>${rest && done >= quota() ? `<button class="btn" data-act="srsMore">+ Ôn thêm 5 thẻ</button>` : ""}`;
    return;
  }
  const c = q[0], dir = dirOf(c); revealed = false;
  const front = { en: c.en, ja: c.ja, vi: c.vi }[dir];
  const ask = { en: "→ Nói tiếng Nhật + nghĩa", ja: "→ Đọc kana + tiếng Anh + nghĩa", vi: "→ Nói cả tiếng Anh VÀ tiếng Nhật" }[dir];
  const play = (l, what, label) => `<button class="play ${l}" data-act="sayCard" data-arg="${l}:${what}">▶ ${label}</button>`;
  const row = (lg, word, pron, l) => word ? `<div class="wr"><span class="lg ${lg}">${lg.toUpperCase()}</span><div class="wr-main"><div class="wr-word ${lg === "ja" ? "ja-text" : ""}">${esc(word)}</div><div class="wr-pron ${lg === "ja" ? "ja-text" : ""}">${esc(pron || "")}</div></div>${l ? play(l, "word", "Nghe") : ""}</div>` : "";
  box.innerHTML = `
    <div class="note">Lượt này ${done + 1}/${quota()} · đến hạn ${all.length} · thẻ mới còn ${newLeft()}/${NEW_PER_DAY} hôm nay</div>
    <div class="front ${dir === "ja" ? "ja-text" : ""}">${esc(front)}</div>
    <div class="note">${ask}</div>
    ${dir !== "vi" ? `<div style="margin-top:8px">${play(dir, "word", "Nghe lại")}</div>` : ""}
    <div id="back" class="back hidden"><div class="word-rows">
      ${row("en", c.en, c.ipa, "en")}
      ${row("ja", c.ja, c.ja_read && c.ja_read !== c.ja ? c.ja_read : "", "ja")}
      ${row("vi", c.vi, "", null)}
      ${c.ex_en || c.ex_ja ? `<div class="wr-ex">${c.ex_en ? `<div><span>${esc(c.ex_en)}</span>${play("en", "ex", "")}</div>` : ""}${c.ex_ja ? `<div class="ja-text"><span>${esc(c.ex_ja)}</span>${play("ja", "ex", "")}</div>` : ""}</div>` : ""}
    </div></div>
    <div class="row center" id="srsBtns"><button class="btn pri" data-act="reveal">Lật thẻ (Space)</button></div>`;
  if (dir !== "vi") setTimeout(() => sayCard(dir, "word"), 60);
}
function sayCard(l, what) {
  const c = queue()[0]; if (!c) return;
  const word = l === "ja" ? (/^[〜~]/.test(c.ja) && c.ja_read ? c.ja_read.replace(/^[〜~]/, "") : c.ja) : String(c.en).replace(/\s*\(.*?\)/g, "");
  speak(what === "ex" ? (l === "ja" ? c.ex_ja : c.ex_en) : word, l);
}
ACT.sayCard = arg => { const [l, w] = arg.split(":"); sayCard(l, w); };
ACT.reveal = () => {
  if (revealed || !queue().length) return;
  revealed = true; $("#back").classList.remove("hidden");
  const c = queue()[0];
  const lbl = q => { const n = schedule(c, q); return n.ivl === 0 ? "hôm nay" : n.ivl + " ngày"; };
  $("#srsBtns").innerHTML = [["Lại", 1], ["Khó", 3], ["Được", 4], ["Dễ", 5]]
    .map(([n, q], k) => `<button class="btn grade g${q}" data-act="grade" data-arg="${q}">${n} <span class="note">${lbl(q)}</span><kbd>${k + 1}</kbd></button>`).join("");
};
ACT.grade = arg => {
  const c = queue()[0]; if (!c) return;
  const sd = srsDay(); if (!c.seen) sd.new++; sd[S.lang] = (sd[S.lang] || 0) + 1; saveProgress();
  const n = schedule(c, +arg);
  n.due = n.ivl === 0 ? S.today : addDays(S.today, n.ivl);
  const i = S.cards.indexOf(c);
  S.cards.splice(i, 1);
  S.cards.push(n);            // thẻ "Lại" xuống cuối hàng đợi hôm nay
  save(); renderCard();
};
ACT.srsMore = () => { const e = srsDay().extra; e[S.lang] = (e[S.lang] || 0) + 5; saveProgress(); renderCard(); };
export const srsRevealed = () => revealed;

/* ---------- Thêm thẻ ---------- */
export function addCard(v) {
  if (!v.en && !v.ja) return;
  S.cards.push(newCard(v)); save(); toast(`✔ Đã thêm thẻ "${v.en || v.ja}"`);
}
ACT.saveSelection = () => {
  const t = String(window.getSelection()).trim();
  if (!t) return toast("Bôi đen một từ/cụm từ trong bài trước đã");
  const other = S.lang === "en" ? "tiếng Nhật (cách đọc)" : "tiếng Anh";
  const m = prompt(`"${t}"\nNhập: nghĩa tiếng Việt | từ ${other}\nVí dụ: giảm thiểu | 軽減する（けいげんする）`);
  if (m === null) return;
  const [vi, oth = ""] = m.split("|").map(s => s.trim());
  const mm = oth.match(/^(.*?)[（(](.*?)[）)]$/);
  if (S.lang === "en") addCard({ en: t, vi, ja: mm ? mm[1].trim() : oth, ja_read: mm ? mm[2].trim() : "" });
  else addCard({ ja: t, vi, en: oth });
};

/* ---------- Tab Kho thẻ ---------- */
export function cardsTabHTML() {
  const rows = [...S.cards].sort((a, b) => a.due.localeCompare(b.due)).map(c => `<tr>
    <td><b>${esc(c.en)}</b><div class="note">${esc(c.ipa || "")}</div></td>
    <td class="ja-text">${esc(c.ja)}<div class="note">${esc(c.ja_read && c.ja_read !== c.ja ? c.ja_read : "")}</div></td>
    <td>${esc(c.vi)}</td><td class="note">${c.due <= S.today ? "<b>hôm nay</b>" : c.due}</td>
    <td><button class="btn sm" data-act="delCard" data-arg="${c.id}">Xoá</button></td></tr>`).join("");
  return `<div class="card">
    <div class="row between"><h2>Kho thẻ <span class="muted">(${S.cards.length} thẻ · ${due().length} đến hạn)</span></h2></div>
    <form class="add-card" data-form="addCard">
      <input name="en" placeholder="English"><input name="ja" placeholder="日本語"><input name="ja_read" placeholder="cách đọc (kana)"><input name="vi" placeholder="Tiếng Việt">
      <button class="btn pri">+ Thêm</button>
    </form>
    <table><tr><th>English</th><th>日本語</th><th>Tiếng Việt</th><th>Đến hạn</th><th></th></tr>${rows}</table>
    <p class="note">Lưu tại <code>data/cards.json</code>.</p></div>`;
}
ACT.delCard = id => { S.cards = S.cards.filter(c => String(c.id) !== String(id)); save(); ACT._rerender && ACT._rerender(); };
