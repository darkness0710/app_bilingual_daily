// Gọi server local (server.py). Mọi dữ liệu học được lưu thành file trong data/.

const json = r => (r.ok ? r.json() : null);
const text = r => (r.ok ? r.text() : null);
const get = p => fetch("/api/" + p, { cache: "no-store" });

export const api = {
  state: () => get("state").then(json),
  curriculum: () => get("curriculum").then(json),
  progress: () => get("progress").then(json),
  cards: () => get("cards").then(json),
  lesson: date => get("lesson/" + date).then(json),
  file: (date, name) => get(`file/${date}/${name}`).then(text),
  test: (id, lang) => get(`test/${id}/${lang}`).then(json),

  put: (path, obj) => fetch("/api/" + path, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(obj)
  }).then(r => { if (!r.ok) throw new Error("Lưu thất bại: " + path); return r; }),
  putText: (path, t) => fetch("/api/" + path, { method: "PUT", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: t }),
  putBlob: (path, blob) => fetch("/api/" + path, { method: "PUT", body: blob })
};
