// Các phần học trong ngày: Ôn từ · Luyện đề · Nghe · Đọc · Nói · Viết · Dịch chéo.
import { S, ACT, L, LANG_NAME, planDay, stepDef, stepMinutes, stepsForMode, isDone, day, doneKey, saveProgress, recordScore, hooks } from "./state.js";
import { $, $$, esc, speak, stopSpeak, tokenize, lcsMark, startTimer, debounce, md, toast, copyText } from "./util.js";
import { api } from "./api.js";
import { srsHTML, renderCard } from "./srs.js";

const T = x => (typeof x === "string" ? x : (x && x.t) || "");
// Bản dịch luôn được vẽ sẵn, chỉ ẩn/hiện bằng CSS (body.show-tr) để bật/tắt không làm mất chữ đã gõ.
const tr = s => (s ? `<div class="tr">${esc(s)}</div>` : "");
const jc = () => (S.lang === "ja" ? "ja-text" : "");
const QUIZ = {};

/* ---------- Khung chung ---------- */
export function stepHTML(id) {
  const s = stepDef(id), body = R[id]();
  return `<div class="row between"><h2>${s.name}</h2>
      <span class="row"><button class="btn" data-act="timer" data-arg="${stepMinutes(id) * 60}">⏱ ${stepMinutes(id)} phút</button><span class="timer" id="timer"></span></span></div>
    <div class="goal"><b>Hôm nay:</b> ${esc(s[S.lang])}<br><b>Mục tiêu:</b> ${esc(s.goal)}</div>
    ${body}
    <div class="row step-footer" id="stepFooter">${footerHTML(id)}</div>`;
}
export function afterStep(id) { (AFTER[id] || (() => { }))(); }

function footerHTML(id) {
  const list = stepsForMode(), nxt = list[list.indexOf(id) + 1];
  const nxtName = nxt ? stepDef(nxt).name : "";
  if (isDone(id)) return `<span class="done-badge">✔ Đã hoàn thành</span>
      <button class="btn" data-act="undo" data-arg="${id}">↺ Bỏ hoàn thành</button><span class="spacer"></span>
      ${nxt ? `<button class="btn pri" data-act="go" data-arg="${nxt}">Tiếp: ${nxtName} →</button>` : `<span class="muted">Xong bài hôm nay 🎉</span>`}`;
  return `<button class="btn ok" data-act="complete" data-arg="${id}">✔ Hoàn thành${nxt ? " → " + nxtName : ""}</button>`;
}
ACT.complete = id => {
  day().done[doneKey(id)] = true; saveProgress();
  const list = stepsForMode(), nxt = list[list.indexOf(id) + 1];
  hooks.renderSide();
  if (nxt) ACT.go(nxt); else $("#stepFooter").innerHTML = footerHTML(id);
};
ACT.undo = id => { delete day().done[doneKey(id)]; saveProgress(); hooks.renderSide(); $("#stepFooter").innerHTML = footerHTML(id); };
ACT.timer = sec => startTimer(+sec, $("#timer"));

/* ---------- Trắc nghiệm ---------- */
function quizHTML(key, items) {
  QUIZ[key] = items;
  return items.map((q, i) => `<div class="q" id="${key}-${i}"><b class="qtext">${i + 1}. ${esc(q.q)}</b>${tr(q.q_tr)}
      ${q.o.map((o, j) => `<label><input type="radio" name="${key}-${i}" value="${j}"><span>${"ABCD"[j]}. ${esc(o)}${q.o_tr ? `<span class="tr-in"> / ${esc(q.o_tr[j])}</span>` : ""}</span></label>`).join("")}
      ${q.explain ? `<div class="explain hidden">💡 ${esc(q.explain)}</div>` : ""}</div>`).join("")
    + `<div class="row"><button class="btn pri" data-act="checkQuiz" data-arg="${key}">Kiểm tra đáp án</button><span class="muted" id="${key}-res"></span></div>`;
}
ACT.checkQuiz = key => {
  const items = QUIZ[key]; let right = 0;
  items.forEach((q, i) => {
    const box = $(`#${key}-${i}`), labels = $$("label", box), sel = $(`input[name="${key}-${i}"]:checked`, box);
    labels.forEach((lb, j) => { lb.classList.remove("right", "wrong"); if (j === q.a) lb.classList.add("right"); });
    if (sel) { if (+sel.value === q.a) right++; else labels[+sel.value].classList.add("wrong"); }
    const ex = $(".explain", box); if (ex) ex.classList.remove("hidden");
  });
  $(`#${key}-res`).innerHTML = `<b>${right}/${items.length}</b> câu đúng`;
  recordScore(key, right, items.length);
};

/* ---------- Bài làm lưu ra file (để Claude Code chấm) ---------- */
const KIND = { writing: "Viết", speaking: "Nói", bilingual: "Dịch chéo" };
const subName = kind => `${kind}-${S.lang}.md`;
function subDoc(kind, task, body) {
  return `# ${KIND[kind]} — ${S.viewDate} — ${S.lang.toUpperCase()}\n\n## Đề\n${task}\n\n## Bài làm\n${body}\n`;
}
const subBody = doc => (doc && doc.includes("\n## Bài làm\n") ? doc.split("\n## Bài làm\n")[1].replace(/\n$/, "") : "");
const saveSub = debounce((kind, task, body) => {
  api.putText(`submission/${S.viewDate}/${subName(kind)}`, subDoc(kind, task, body))
    .then(() => { const el = $(`#saved-${kind}`); if (el) el.textContent = `✔ Đã lưu · data/lessons/${S.viewDate.slice(0, 7)}/${S.viewDate}/submissions/${subName(kind)}`; });
}, 700);

function gradeBox(kind) {
  const say = `chấm bài hôm nay`;
  return `<div class="feedback-box">
      <div class="row between"><b>Chấm bằng AI</b><button class="btn sm" data-act="loadFeedback" data-arg="${kind}">↻ Xem kết quả chấm</button></div>
      <p class="note">Bài được tự lưu thành file. Mở Claude Code trong VS Code và nói: <code>${say}</code>
        <button class="btn sm" data-act="copy" data-arg="${say}">Copy</button> rồi bấm "Xem kết quả chấm".</p>
      <div class="md hidden" id="fb-${kind}"></div></div>`;
}
ACT.loadFeedback = async kind => {
  const box = $(`#fb-${kind}`);
  const t = await api.file(S.viewDate, `feedback-${kind}-${S.lang}.md`);
  box.classList.remove("hidden");
  box.innerHTML = t ? md(t) : `<p class="muted">Chưa có kết quả. Hãy nói với Claude Code: <code>chấm bài hôm nay</code>.</p>`;
};
ACT.copy = t => copyText(t);

/* ---------- Từng phần ---------- */
const R = {
  srs: () => srsHTML(),

  drill() {
    const d = L().drill;
    if (!d) return `<p class="muted">Bài này chưa có phần Luyện đề.</p>`;
    return `<p class="note">${esc(d.title || "")} · Làm nhanh, không tra cứu, rồi mới bấm kiểm tra.</p>${quizHTML("drill", d.items)}`;
  },

  listen() {
    const d = L().listening;
    return `<h3>① Nghe lần 1 — không nhìn script</h3>
      <div class="row"><button class="btn pri" data-act="play" data-arg="script">▶ Phát</button><button class="btn" data-act="stopAudio">■ Dừng</button>
        <label class="muted">Tốc độ <select id="rate"><option>0.8</option><option selected>1</option><option>1.15</option></select></label></div>
      <h3>② Câu hỏi</h3>${quizHTML("listen", d.questions)}
      <h3>③ Chép chính tả</h3>
      ${d.dictation.map((s, i) => `<div class="q"><button class="btn sm" data-act="play" data-arg="dict:${i}">▶ Câu ${i + 1}</button>
        <input type="text" id="dic${i}" placeholder="Gõ lại câu vừa nghe…" style="margin-top:8px">
        <div class="row" style="margin-top:6px"><button class="btn sm" data-act="checkDic" data-arg="${i}">So sánh</button><span id="dicRes${i}"></span></div></div>`).join("")}
      <h3>④ Nghe lại có script</h3>
      <details><summary>Hiện transcript</summary><div class="passage ${jc()}">${esc(d.script)}</div>${tr(d.script_tr)}</details>`;
  },

  read() {
    const d = L().reading;
    const ps = d.passages || [{ title: d.title, title_tr: d.title_tr, text: d.text, text_tr: d.text_tr }];
    return ps.map((p, i) => `<h3>${ps.length > 1 ? `Đoạn ${i + 1} · ` : ""}${esc(p.title || "")}</h3>${tr(p.title_tr)}
        <div class="read-grid"><div class="passage ${jc()}">${esc(p.text)}</div>${p.text_tr ? `<div class="passage tr ${S.lang === "en" ? "ja-text" : ""}">${esc(p.text_tr)}</div>` : ""}</div>`).join("")
      + `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="saveSelection">＋ Lưu từ đang bôi đen vào kho thẻ</button></div>
      <h3>Câu hỏi</h3>${quizHTML("read", d.questions)}`;
  },

  speak() {
    const d = L().speaking;
    return `<h3>① Shadowing — mỗi câu 3 lần</h3>
      ${d.shadow.map((s, i) => `<div class="q row between"><div class="${jc()}">${esc(T(s))}${tr(s.tr)}</div>
        <span class="row"><button class="play ${S.lang}" data-act="play" data-arg="shadow:${i}">▶</button><label class="note"><input type="checkbox"> ×3</label></span></div>`).join("")}
      <h3>② Nói 60 giây</h3>
      <div class="passage">${esc(d.prompt)}</div>
      <details style="margin:8px 0"><summary>Gợi ý khung câu</summary><div class="note ${jc()}">${esc(d.template)}</div></details>
      <div class="row"><button class="btn pri" id="recBtn" data-act="rec">● Ghi âm (tối đa 60s)</button><span class="timer" id="recT"></span></div>
      <div id="recBox" style="margin-top:8px"></div>
      <h3>③ Gõ lại ý bạn đã nói</h3>
      <textarea id="spTx" class="${jc()}" style="min-height:100px" placeholder="Nghe lại ghi âm rồi gõ lại (không cần chính xác từng chữ)…"></textarea>
      <div class="note" id="saved-speaking"></div>
      <h3>④ Tự chấm</h3>
      <div class="checklist">${d.rubric.map(r => `<label><input type="checkbox"> ${esc(r)}</label>`).join("")}</div>
      ${gradeBox("speaking")}`;
  },

  write() {
    const d = L().writing;
    return `<div class="passage">${esc(d.prompt)}</div>
      <div class="cols" style="margin-top:14px">
        <div><textarea id="wTx" class="${jc()}" style="min-height:280px" placeholder="${S.lang === "ja" ? "件名：【…】" : "Subject: …"}"></textarea>
          <div class="row between"><span class="note" id="wCount"></span><span class="note" id="saved-writing"></span></div></div>
        <div><b>Checklist</b><div class="checklist">${d.checklist.map(c => `<label><input type="checkbox"> ${esc(c)}</label>`).join("")}</div></div>
      </div>${gradeBox("writing")}`;
  },

  bi() {
    const d = L().bilingual;
    return `<p class="note">Hướng dịch: <b>${esc(d.dir)}</b>. Dịch ý, không dịch từng chữ. Bản dịch được lưu cùng bài viết để AI chấm.</p>
      ${d.items.map((x, i) => `<div class="q"><div class="${jc()}"><b>${i + 1}.</b> ${esc(x.src)}</div>
        <input type="text" class="bi-in ${S.lang === "en" ? "ja-text" : ""}" data-i="${i}" style="margin-top:8px" placeholder="Bản dịch của bạn…">
        <details style="margin-top:6px"><summary>Xem bản tham khảo</summary><div class="${S.lang === "en" ? "ja-text" : ""}">${esc(x.ref)}</div></details></div>`).join("")}
      <div class="note" id="saved-bilingual"></div>`;
  }
};

/* ---------- Sau khi vẽ: nạp bài đã lưu, gắn sự kiện ---------- */
const AFTER = {
  srs: renderCard,
  async speak() {
    const ta = $("#spTx"), task = L().speaking.prompt;
    const old = subBody(await api.file(S.viewDate, subName("speaking")));
    if (old && !ta.value) ta.value = old;
    ta.addEventListener("input", () => saveSub("speaking", task, ta.value));
    const src = `/data/lessons/${S.viewDate.slice(0, 7)}/${S.viewDate}/submissions/speaking-${S.lang}.webm`;
    const r = await fetch(src, { method: "HEAD" }).catch(() => null);
    if (r && r.ok) $("#recBox").innerHTML = `<div class="row"><span class="note">Ghi âm đã lưu:</span><audio controls src="${src}?t=${Date.now()}"></audio></div>`;
  },
  async write() {
    const ta = $("#wTx"), d = L().writing;
    const count = () => {
      const n = d.unit === "words" ? (ta.value.trim().match(/\S+/g) || []).length : ta.value.replace(/\s/g, "").length;
      const ok = n >= d.min && n <= d.max;
      $("#wCount").innerHTML = `${n} ${d.unit === "words" ? "từ" : "字"} · mục tiêu ${d.min}–${d.max} ${ok ? "<b class='ok-text'>✔</b>" : ""}`;
    };
    const old = subBody(await api.file(S.viewDate, subName("writing")));
    if (old && !ta.value) ta.value = old;
    count();
    ta.addEventListener("input", () => { count(); saveSub("writing", d.prompt, ta.value); });
  },
  async bi() {
    const d = L().bilingual, ins = $$(".bi-in");
    const old = subBody(await api.file(S.viewDate, subName("bilingual")));
    const prev = [...old.matchAll(/^→ (.*)$/gm)].map(m => m[1]);
    ins.forEach((el, i) => { if (prev[i] && !el.value) el.value = prev[i]; });
    const body = () => d.items.map((x, i) => `${i + 1}. ${x.src}\n→ ${ins[i].value}\n(tham khảo: ${x.ref})`).join("\n\n");
    ins.forEach(el => el.addEventListener("input", () => saveSub("bilingual", `Dịch ${d.dir}`, body())));
  }
};

/* ---------- Nghe / chép chính tả ---------- */
ACT.play = arg => {
  const d = L(), rate = +(($("#rate") || {}).value || 1);
  let t = "";
  if (arg === "script") t = d.listening.script;
  else if (arg.startsWith("dict:")) t = d.listening.dictation[+arg.slice(5)];
  else if (arg.startsWith("shadow:")) t = T(d.speaking.shadow[+arg.slice(7)]);
  speak(t, S.lang, arg === "script" ? rate : 0.9);
};
ACT.stopAudio = () => stopSpeak();
ACT.checkDic = i => {
  const target = L().listening.dictation[+i];
  const { marks, score } = lcsMark(tokenize(target, S.lang), tokenize($("#dic" + i).value, S.lang));
  const shown = S.lang === "ja" ? Array.from(tokenize(target, "ja").join("")) : target.replace(/[.,!?]/g, "").split(/\s+/);
  $("#dicRes" + i).innerHTML = `<b>${score}%</b> ` + shown.map((w, k) => `<span class="tok ${marks[k] ? "ok" : "miss"}">${esc(w)}</span>`).join(S.lang === "ja" ? "" : " ");
};

/* ---------- Ghi âm: lưu thẳng ra submissions/speaking-<lang>.webm ---------- */
let rec = null, recTimer = null;
ACT.rec = async () => {
  if (rec && rec.state === "recording") return rec.stop();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return toast("Không dùng được micro. Hãy cho phép trình duyệt truy cập micro.", 5000); }
  const chunks = []; rec = new MediaRecorder(stream);
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = async () => {
    clearInterval(recTimer); stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(chunks, { type: rec.mimeType });
    $("#recBtn").textContent = "● Ghi âm lại"; $("#recT").textContent = "";
    $("#recBox").innerHTML = `<div class="row"><audio controls src="${URL.createObjectURL(blob)}"></audio><span class="note">Đang lưu…</span></div>`;
    await api.putBlob(`audio/${S.viewDate}/${S.lang}`, blob);
    $("#recBox .note").textContent = "✔ Đã lưu ghi âm";
  };
  rec.start(); $("#recBtn").textContent = "■ Dừng";
  let s = 60; $("#recT").textContent = s + "s";
  recTimer = setInterval(() => { s--; const el = $("#recT"); if (el) el.textContent = s + "s"; if (s <= 0 && rec.state === "recording") rec.stop(); }, 1000);
};

/* ---------- Khi chưa có bài ---------- */
// Kế hoạch tuần của ngày này (nếu đã lập) — để biết trước sẽ học gì
function planPreviewHTML() {
  const d = planDay(); if (!d) return `<p class="note">Chưa có kế hoạch tuần. Nói <code>lên kế hoạch tuần</code> để các bài trong tuần có mạch và không lặp.</p>`;
  const x = d[S.lang] || {};
  return `<div class="card plan-preview"><h3>Kế hoạch hôm nay · ${esc(d.theme)}</h3><p>${esc(d.scenario)}</p>
    <ul><li><b>Ngữ pháp:</b> ${esc((x.grammar || []).join(" · "))}</li><li><b>Từ vựng:</b> ${esc(x.vocab || "")}</li>
    <li><b>Nghe:</b> ${esc(x.listen || "")}</li><li><b>Đọc:</b> ${esc(x.read || "")}</li><li><b>Nói:</b> ${esc(x.speak || "")}</li><li><b>Viết:</b> ${esc(x.write || "")}</li></ul></div>`;
}
export function emptyHTML() {
  const say = `đọc file prompts/create-lesson.md tạo bài ${LANG_NAME[S.lang]} ngày ${S.viewDate}`;
  return `<div class="empty">
    <div class="empty-icon">📭</div>
    <h2>Chưa có bài ${LANG_NAME[S.lang]} cho ngày ${S.viewDate}</h2>
    <p>Mở Claude Code trong VS Code và nói:</p>
    <div class="say"><code>${esc(say)}</code><button class="btn sm" data-act="copy" data-arg="${esc(say)}">Copy</button></div>
    <p class="note">Chờ 1–3 phút rồi bấm F5. Trong lúc chờ, bạn vẫn ôn thẻ được (phần <b>Ôn từ</b>).</p>
    ${planPreviewHTML()}</div>`;
}
