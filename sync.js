/* Đồng bộ dữ liệu qua GitHub Gist riêng tư của chính bạn.
 * - Chỉ cần token loại classic với đúng một quyền: gist. Token lưu trong trình duyệt, không đưa vào bản sao lưu.
 * - Mỗi lần ghi dữ liệu (khoá giam10kg.*), thời điểm sửa được ghi lại. Khi đồng bộ:
 *   chỉ máy này đổi -> đẩy lên; chỉ Gist đổi -> kéo về; cả hai đổi -> hỏi bạn chọn, không tự ghi đè.
 */
(function () {
  "use strict";
  const PFX = "giam10kg.", FILE = "giam10kg-data.json", API = "https://api.github.com";
  const KS = "giam10kg.sync.v1", KMOD = "giam10kg.mod", KBAK = "giam10kg.localbak";
  const SKIP = new Set([KS, KMOD, KBAK, "giam10kg.t", "giam10kg.noti"]);
  const G10 = window.G10 = { skip: SKIP, reload: () => location.reload() };

  const origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
  let suspended = false, busy = false, timer = null, lastMsg = "";
  const ls = window.localStorage;

  function touch(k) {
    if (suspended || !k.startsWith(PFX) || SKIP.has(k)) return;
    origSet.call(ls, KMOD, String(Math.max(Date.now(), mod() + 1)));
    schedule();
  }
  Storage.prototype.setItem = function (k, v) { origSet.call(this, k, v); if (this === ls) touch(String(k)); };
  Storage.prototype.removeItem = function (k) { origRemove.call(this, k); if (this === ls) touch(String(k)); };

  const load = () => { try { return JSON.parse(ls.getItem(KS)) || null; } catch (e) { return null; } };
  let s = load();
  const save = () => origSet.call(ls, KS, JSON.stringify(s));
  const mod = () => +ls.getItem(KMOD) || 0;
  const keys = () => { const o = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k.startsWith(PFX) && !SKIP.has(k)) o.push(k); } return o; };
  const localData = () => { const d = {}; keys().forEach(k => d[k] = ls.getItem(k)); return d; };

  async function api(method, path, body, token) {
    const r = await fetch(API + path, {
      method,
      headers: Object.assign({ Authorization: "Bearer " + (token || s.token), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, body ? { "Content-Type": "application/json" } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) throw new Error("Token không hợp lệ hoặc đã hết hạn. Hãy tạo token mới.");
    if (r.status === 403 || r.status === 429) throw new Error("GitHub đang giới hạn truy cập hoặc token thiếu quyền gist. Thử lại sau ít phút.");
    if (r.status === 404) throw new Error("Không tìm thấy dữ liệu trên GitHub (token có quyền gist chưa?).");
    if (!r.ok) throw new Error("GitHub trả lỗi " + r.status);
    return r;
  }

  async function findGist() {
    for (let page = 1; page <= 3; page++) {
      const list = await (await api("GET", `/gists?per_page=100&page=${page}`)).json();
      const g = list.find(x => x.files && x.files[FILE]);
      if (g) return g;
      if (list.length < 100) break;
    }
    return null;
  }

  async function readRemote() {
    const g = await (await api("GET", "/gists/" + s.gistId)).json();
    const f = g.files && g.files[FILE];
    if (!f) return null;
    const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    const j = JSON.parse(text);
    if (!j || j.app !== "giam-10kg" || typeof j.data !== "object") throw new Error("Tệp trên Gist không đúng định dạng.");
    return { updatedMs: +j.updatedMs || 0, data: j.data };
  }

  async function push() {
    const M0 = mod();
    const payload = { app: "giam-10kg", updatedMs: Date.now(), data: localData() };
    const files = { [FILE]: { content: JSON.stringify(payload) } };
    if (!s.gistId) {
      const g = await (await api("POST", "/gists", { description: "Giảm 10 kg: dữ liệu đồng bộ (đừng sửa tay)", public: false, files })).json();
      s.gistId = g.id;
    } else {
      await api("PATCH", "/gists/" + s.gistId, { files });
    }
    s.lastRemoteMs = payload.updatedMs; s.lastSyncedMod = M0; s.conflict = false; s.lastSyncAt = Date.now();
    save();
    return "Đã đẩy dữ liệu lên Gist.";
  }

  function pull(remote) {
    origSet.call(ls, KBAK, JSON.stringify({ at: new Date().toISOString(), data: localData() }));  // giữ bản cũ của máy này
    suspended = true;
    const localNow = Math.max(Date.now(), mod() + 1);
    try {
      keys().forEach(k => origRemove.call(ls, k));
      Object.keys(remote.data).forEach(k => {
        if (k.startsWith(PFX) && !SKIP.has(k) && typeof remote.data[k] === "string") { JSON.parse(remote.data[k]); origSet.call(ls, k, remote.data[k]); }
      });
      origSet.call(ls, KMOD, String(localNow));
    } finally { suspended = false; }
    s.lastRemoteMs = remote.updatedMs; s.lastSyncedMod = localNow; s.conflict = false; s.lastSyncAt = Date.now();
    save();
    return "Đã tải dữ liệu từ Gist về máy này.";
  }

  async function sync(manual) {
    if (!s || !s.token || busy) return;
    if (s.conflict && !manual) return;
    busy = true; status("Đang đồng bộ...");
    try {
      if (!s.gistId) { const g = await findGist(); if (g) { s.gistId = g.id; save(); } }
      const remote = s.gistId ? await readRemote() : null;
      const M = mod(), hasLocal = keys().length > 0;
      let msg;
      if (!remote) {
        msg = hasLocal ? await push() : "Chưa có dữ liệu để đồng bộ.";
      } else if (s.lastRemoteMs == null) {                       // lần kết nối đầu tiên
        if (!hasLocal) { msg = pull(remote); needReload = true; }
        else if (sameData(remote.data)) { s.lastRemoteMs = remote.updatedMs; s.lastSyncedMod = M; s.conflict = false; s.lastSyncAt = Date.now(); save(); msg = "Hai bên đã giống nhau."; }
        else { s.conflict = true; save(); msg = ""; }
      } else if (remote.updatedMs === s.lastRemoteMs) {          // Gist không đổi
        if (M > (s.lastSyncedMod || 0)) msg = await push();
        else { s.lastSyncAt = Date.now(); save(); msg = "Đã đồng bộ, không có thay đổi."; }
      } else if (M <= (s.lastSyncedMod || 0)) {                  // chỉ Gist đổi
        msg = pull(remote); needReload = true;
      } else { s.conflict = true; save(); msg = ""; }            // cả hai cùng đổi
      status(msg);
      if (needReload) { needReload = false; G10.reload(); }
    } catch (e) {
      status("Lỗi: " + (e && e.message ? e.message : "không đồng bộ được."), true);
    } finally { busy = false; render(); }
  }
  let needReload = false;
  const sameData = d => { const l = localData(), a = Object.keys(l).sort(), b = Object.keys(d).filter(k => !SKIP.has(k)).sort(); return JSON.stringify(a) === JSON.stringify(b) && a.every(k => l[k] === d[k]); };

  function schedule() {
    if (!s || !s.token || s.conflict) return;
    clearTimeout(timer); timer = setTimeout(() => sync(false), 4000);
  }

  async function connect(token) {
    token = String(token || "").trim();
    if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) throw new Error("Token trông không hợp lệ. Hãy dán lại đúng chuỗi bắt đầu bằng ghp_.");
    const r = await api("GET", "/user", null, token);
    const sc = r.headers.get("x-oauth-scopes");
    if (sc !== null) {
      const list = sc.split(",").map(x => x.trim()).filter(Boolean);
      if (!list.includes("gist")) throw new Error("Token chưa có quyền gist.");
      if (list.length > 1) throw new Error("Token có quyền thừa (" + list.filter(x => x !== "gist").join(", ") + "). Vì an toàn, hãy tạo token chỉ với quyền gist.");
    }
    s = { token, gistId: null, lastRemoteMs: null, lastSyncedMod: 0, conflict: false, lastSyncAt: 0 };
    save();
    await sync(true);
  }
  function disconnect() { origRemove.call(ls, KS); s = null; status(""); render(); }

  // ---- giao diện (chỉ khi trang có thẻ #syncCard) ----
  const $ = id => document.getElementById(id);
  function status(m, isErr) { lastMsg = m || ""; const el = $("sStatus"); if (el) { el.textContent = lastMsg; el.style.color = isErr ? "#c0392b" : ""; } }
  function render() {
    const c = $("syncCard"); if (!c) return;
    $("sConnect").hidden = !!(s && s.token);
    $("sOn").hidden = !(s && s.token);
    $("sConflict").hidden = !(s && s.conflict);
    if (s && s.token) {
      $("sInfo").textContent = s.conflict ? "Dữ liệu ở máy này và trên Gist khác nhau. Hãy chọn bản muốn giữ." :
        "Đã kết nối." + (s.lastSyncAt ? " Lần đồng bộ cuối: " + new Date(s.lastSyncAt).toLocaleString("vi-VN") + "." : "");
    }
    const el = $("sStatus"); if (el) el.textContent = lastMsg;
  }
  function wire() {
    if (!$("syncCard")) return;
    $("gConnect").addEventListener("click", async () => {
      const b = $("gConnect"); b.disabled = true; status("Đang kiểm tra token...");
      try { await connect($("gtoken").value); $("gtoken").value = ""; }
      catch (e) { status("Lỗi: " + e.message, true); }
      b.disabled = false; render();
    });
    $("gNow").addEventListener("click", () => sync(true));
    $("gOff").addEventListener("click", () => { if (confirm("Ngắt kết nối? Dữ liệu trên máy và trên Gist vẫn được giữ nguyên.")) disconnect(); });
    $("gUseRemote").addEventListener("click", async () => {
      try { const r = await readRemote(); if (!r) throw new Error("Gist chưa có dữ liệu."); status(pull(r)); G10.reload(); } catch (e) { status("Lỗi: " + e.message, true); }
    });
    $("gUseLocal").addEventListener("click", async () => {
      if (!confirm("Ghi đè dữ liệu trên Gist bằng dữ liệu của máy này? (Gist vẫn giữ lịch sử các phiên bản cũ.)")) return;
      try { status(await push()); } catch (e) { status("Lỗi: " + e.message, true); }
      render();
    });
    render();
  }
  G10.sync = sync; G10.connect = connect; G10.disconnect = disconnect; G10.state = () => s; G10.render = render;

  document.addEventListener("DOMContentLoaded", () => {
    wire();
    if (s && s.token) setTimeout(() => sync(false), 600);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && s && s.token && !s.conflict && Date.now() - (s.lastSyncAt || 0) > 30000) sync(false);
  });
})();
