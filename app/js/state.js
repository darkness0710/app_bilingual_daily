// Trạng thái dùng chung + đăng ký hành động (data-act) + tiến độ.
import { api } from "./api.js";
import { pref, todayKey, addDays, debounce } from "./util.js";

export const S = {
  today: todayKey(),
  viewDate: todayKey(),
  lang: "en",
  mode: pref.get("mode_v3", "30"), // mặc định: song song EN 30' + JA 30'
  tab: "today",
  step: "srs",
  cur: null,          // data/curriculum.json
  lessons: [],        // các ngày đã có bài
  tests: [],          // các bộ đề kiểm tra
  lesson: null,       // lesson.json của ngày đang xem
  plan: null,         // data/plans/<thứ Hai>.json của tuần đang xem (nếu có)
  progress: { days: {} },
  cards: []
};

// Hành động gắn với nút: <button data-act="ten" data-arg="...">
export const ACT = {};
// main.js gán các hàm vẽ lại vào đây (tránh import vòng)
export const hooks = { render() {}, renderSide() {} };

export const L = () => (S.lesson && S.lesson.lessons && S.lesson.lessons[S.lang]) || null;
export const LANG_NAME = { en: "tiếng Anh", ja: "tiếng Nhật" };

export function day(date = S.viewDate) {
  const d = (S.progress.days[date] ||= {});
  d.done ||= {}; d.scores ||= {};
  return d;
}
export const saveProgress = debounce(() => api.put("progress", S.progress).catch(e => console.error(e)), 300);

export const doneKey = id => `${S.lang}:${id}`;
export const isDone = (id, date = S.viewDate) => !!day(date).done[doneKey(id)];

export function stepDef(id) { return S.cur.steps.find(s => s.id === id); }
// Chế độ 30 (song song): EN và JA nhận 2 bộ kỹ năng ngược nhau và đổi mỗi ngày,
// nên mỗi ngày đủ nghe–nói–đọc–viết, mỗi ngôn ngữ đủ 4 kỹ năng sau 2 ngày.
export function stepsForMode(lang = S.lang, date = S.viewDate) {
  const m = S.cur.modes[S.mode];
  if (S.mode === "30") return ((+date.slice(8)) % 2) ^ (lang === "ja") ? m.odd : m.even;
  return m.steps;
}
export function stepMinutes(id) { const s = stepDef(id); return S.mode === "30" && s.min30 ? s.min30 : s.min; }

// Thứ Hai của tuần chứa ngày đó (kế hoạch tuần đặt tên theo ngày này)
export const weekStart = (date = S.viewDate) => addDays(date, -((new Date(date + "T00:00:00").getDay() + 6) % 7));
export const planDay = (date = S.viewDate) => (S.plan && S.plan.days || []).find(d => d.date === date) || null;
export async function loadPlan(date = S.viewDate) {
  const ws = weekStart(date);
  if (S.plan && S.plan.week_start === ws) return;
  S.plan = await fetch(`/data/plans/${ws}.json`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
}

export function weekInfo(date = S.viewDate) { return S.cur.week[new Date(date + "T00:00:00").getDay()]; }

// Một ngày tính là "đã học" khi xong ≥ 3 phần (bất kể ngôn ngữ).
export const studied = date => Object.keys((S.progress.days[date] || {}).done || {}).length >= 3;
export function streak() {
  let n = 0, d = S.today;
  if (!studied(d)) d = addDays(d, -1);
  while (studied(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function recordScore(key, right, total) {
  const d = day();
  (d.scores[S.lang] ||= {})[key] = [right, total];
  saveProgress();
}
