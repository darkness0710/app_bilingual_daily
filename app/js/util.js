// Tiện ích dùng chung: DOM, escape, TTS, chấm chính tả, hẹn giờ, markdown mini.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function addDays(key, n) { const d = new Date(key + "T00:00:00"); d.setDate(d.getDate() + n); return todayKey(d); }

// Tùy chọn giao diện nhỏ (ngôn ngữ đang chọn, chế độ 30/60) — dữ liệu học thật lưu ở server.
export const pref = {
  get(k, d) { try { const v = localStorage.getItem("bd2_" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem("bd2_" + k, JSON.stringify(v)); }
};

export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

export function toast(msg, ms = 2600) {
  let el = $("#toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add("show");
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), ms);
}

export function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(() => toast("✔ Đã copy"));
  const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
  document.execCommand("copy"); ta.remove(); toast("✔ Đã copy");
}

/* ---------- TTS (giọng đọc có sẵn của Windows/trình duyệt) ---------- */
let voices = [];
const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function speak(text, lang, rate = 1) {
  if (!window.speechSynthesis || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "ja" ? "ja-JP" : "en-US";
  u.rate = rate;
  const want = lang === "ja" ? "ja" : "en-us";
  const v = voices.find(v => v.lang.replace("_", "-").toLowerCase().startsWith(want))
         || voices.find(v => v.lang.toLowerCase().startsWith(lang));
  if (v) u.voice = v;
  else if (lang === "ja") toast("Chưa có giọng tiếng Nhật: Windows Settings → Time & language → Speech → Add voices → Japanese", 6000);
  speechSynthesis.speak(u);
}
export const stopSpeak = () => window.speechSynthesis && speechSynthesis.cancel();

/* ---------- Chép chính tả: so khớp LCS theo từ (EN) hoặc ký tự (JA) ---------- */
const FW_DIGITS = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
export function tokenize(s, lang) {
  s = FW_DIGITS(String(s).toLowerCase()).replace(/[.,!?;:"“”'’、。！？「」（）()\-—・\s]+/g, " ").trim();
  return lang === "ja" ? Array.from(s.replace(/\s+/g, "")) : s.split(/\s+/).filter(Boolean);
}
export function lcsMark(target, input) {
  const n = target.length, m = input.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = target[i] === input[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const marks = []; let i = 0, j = 0;
  while (i < n) {
    if (j < m && target[i] === input[j]) { marks.push(true); i++; j++; }
    else if (j < m && dp[i][j + 1] >= dp[i + 1][j]) j++;
    else { marks.push(false); i++; }
  }
  return { marks, score: n ? Math.round(dp[0][0] / n * 100) : 0 };
}

/* ---------- Hẹn giờ (1 cái dùng chung) ---------- */
let timerInt = null;
export function startTimer(sec, el, onEnd) {
  clearInterval(timerInt);
  let s = sec;
  const tick = () => {
    if (!document.body.contains(el)) return clearInterval(timerInt);
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    if (s-- <= 0) { clearInterval(timerInt); el.textContent = "Hết giờ"; onEnd && onEnd(); }
  };
  tick(); timerInt = setInterval(tick, 1000);
}
export const stopTimer = () => clearInterval(timerInt);

/* ---------- Markdown mini (để hiện kết quả chấm bài) ---------- */
export function md(src) {
  const lines = String(src).replace(/\r/g, "").split("\n");
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  let html = "", i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const body = rows.filter(r => !/^\s*\|\s*:?-{2,}/.test(r));
      html += "<table>" + body.map((r, k) => "<tr>" + cells(r).map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join("") + "</tr>").join("") + "</table>";
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) { html += `<h4>${inline(h[2])}</h4>`; i++; continue; }
    if (/^\s*[-*]\s+/.test(l)) {
      html += "<ul>"; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*[-*]\s+/, ""))}</li>`; html += "</ul>"; continue;
    }
    if (/^\s*\d+\.\s+/.test(l)) {
      html += "<ol>"; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*\d+\.\s+/, ""))}</li>`; html += "</ol>"; continue;
    }
    if (/^\s*>/.test(l)) { html += `<blockquote>${inline(l.replace(/^\s*>\s?/, ""))}</blockquote>`; i++; continue; }
    if (l.trim()) html += `<p>${inline(l)}</p>`;
    i++;
  }
  return html;
}
