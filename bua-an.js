(function () {
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const KBURN = "giam10kg.burn.v1";
  const KLOG = "giam10kg.meals.v1", KCUS = "giam10kg.customFoods.v1", KTARGET = "giam10kg.target.v1";
  const MEALS = ["Bữa sáng", "Bữa trưa", "Bữa tối", "Bữa phụ"];
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const r1 = x => Math.round(x * 10) / 10;

  let DB = [], current = null;
  let logs = read(KLOG, {});
  let custom = read(KCUS, []);

  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  $("date").value = ymd(new Date());
  // Kiểm tra trình duyệt có cho lưu không, và xin lưu bền để ít bị dọn dẹp
  try { localStorage.setItem("giam10kg.t", "1"); localStorage.removeItem("giam10kg.t"); } catch (e) { $("storeWarn").hidden = false; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  let burns = read(KBURN, {});
  const saveBurns = () => localStorage.setItem(KBURN, JSON.stringify(burns));
  const okNum = v => { const n = parseFloat(v); return isFinite(n) && n >= 0 && n <= 5000 ? Math.round(n) : null; };

  // Nhận dữ liệu từ Phím tắt: ?burn=420&rest=1500&date=2026-01-31
  let imported = "";
  (function () {
    const qs = new URLSearchParams(location.search);
    if (!qs.has("burn") && !qs.has("rest")) return;
    const d = /^\d{4}-\d{2}-\d{2}$/.test(qs.get("date") || "") ? qs.get("date") : ymd(new Date());
    const a = okNum(qs.get("burn")), r = okNum(qs.get("rest"));
    if (a == null && r == null) return;
    const e = burns[d] || (burns[d] = {});
    if (a != null) e.active = a;
    if (r != null) e.rest = r;
    saveBurns();
    $("date").value = d;
    imported = `Đã nhận ${a != null ? a + " kcal vận động" : ""}${a != null && r != null ? " và " : ""}${r != null ? r + " kcal nghỉ" : ""} cho ngày ${d} từ Phím tắt.`;
    history.replaceState(null, "", location.pathname);
  })();

  // Mục tiêu calo: lấy từ trang Ăn uống nếu có, hoặc nhập tay
  const tg = read(KTARGET, null);
  if (tg && tg.kcal) { $("goal").value = Math.round(tg.kcal); $("goalHint").textContent = "Mục tiêu lấy từ trang Ăn uống. Bạn có thể sửa tay."; }
  else $("goalHint").innerHTML = 'Chưa có mục tiêu. Hãy tính ở <a href="nutrition.html">trang Ăn uống</a> hoặc nhập tay ở trên.';
  $("goal").addEventListener("change", () => { localStorage.setItem(KTARGET, JSON.stringify({ kcal: +$("goal").value || 0 })); renderLog(); });

  const getJ = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
  Promise.all([getJ("data/foods.json"), getJ("data/off-vn.json").catch(() => ({ foods: [] }))]).then(([a, b]) => {
    DB = a.foods.concat(b.foods, custom);
    initCats(); search();
  }).catch(() => { $("results").innerHTML = '<p class="hint">Không tải được dữ liệu thực phẩm. Hãy mở trang qua địa chỉ web (không mở trực tiếp từ tệp).</p>'; });

  function initCats() {
    const cats = [...new Set(DB.map(f => f.cat))];
    $("cat").innerHTML = '<option value="">Tất cả</option>' + cats.map(c => `<option>${esc(c)}</option>`).join("");
  }

  function search() {
    const q = norm($("q").value.trim()), c = $("cat").value;
    let list = DB.filter(f => (!c || f.cat === c) && (!q || norm(f.vn).includes(q)));
    const rank = { recipe: 0, custom: 0, usda: 1, est: 2, off: 3 };
    if (q) list.sort((a, b) => (norm(a.vn).indexOf(q) - norm(b.vn).indexOf(q)) || ((rank[a.src] ?? 1) - (rank[b.src] ?? 1)));
    else list.sort((a, b) => (rank[a.src] ?? 1) - (rank[b.src] ?? 1));
    const shown = list.slice(0, 40);
    $("results").innerHTML = shown.length ? shown.map(f => `<button type="button" class="res" data-id="${esc(f.id)}"><span>${esc(f.vn)}</span><small>${esc(summary(f))}</small></button>`).join("") +
      (list.length > 40 ? `<p class="hint">Còn ${list.length - 40} kết quả. Gõ thêm để lọc.</p>` : "") : '<p class="hint">Không tìm thấy món phù hợp. Bạn có thể thêm món của riêng mình bên dưới.</p>';
  }
  function summary(f) {
    if (f.fixed) return f.fixed[0][0] + " ≈ " + f.fixed[0][1] + " kcal";
    const p = f.portions && f.portions[0];
    return p ? p[0] + " ≈ " + Math.round(f.kcal * p[1] / 100) + " kcal" : Math.round(f.kcal) + " kcal/100 g";
  }
  $("q").addEventListener("input", search);
  $("cat").addEventListener("change", search);
  $("results").addEventListener("click", e => {
    const b = e.target.closest(".res"); if (!b) return;
    pick(DB.find(f => f.id === b.dataset.id));
  });

  function options(f) {
    if (f.fixed) return f.fixed.map((x, i) => ({ label: x[0], kcal: x[1], p: x[2], f: x[3], c: x[4], key: i }));
    const o = (f.portions || []).map((x, i) => ({ label: x[0], g: x[1], key: i }));
    o.push({ label: "gam (g)", g: 1, key: "g", gram: true });
    return o;
  }
  function pick(f) {
    current = f;
    $("picker").hidden = false;
    $("pName").textContent = f.vn + (f.src === "est" ? " (ước tính)" : "");
    const notes = {
      usda: "Nguồn: USDA FoodData Central, tính trên 100 g phần ăn được.",
      recipe: "Tính từ nguyên liệu USDA theo khẩu phần giả định. Gồm: " + (f.ing || "") + ". Quán khác nhau có thể lệch ±20%.",
      est: "Giá trị ước tính, sai số lớn.",
      off: "Nguồn: Open Food Facts (cộng đồng đóng góp). Hãy đối chiếu với nhãn trên bao bì.",
      custom: "Món do bạn tự thêm."
    };
    $("pNote").textContent = notes[f.src] || "";
    $("portion").innerHTML = options(f).map(o => `<option value="${o.key}">${esc(o.label)}</option>`).join("");
    $("qty").value = 1; syncQty(); preview();
    $("picker").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function selOpt() { return options(current).find(o => String(o.key) === $("portion").value); }
  function syncQty() { const o = selOpt(); if (!o) return; if (o.gram) { $("qty").step = 10; if (+$("qty").value <= 5) $("qty").value = 100; } else { $("qty").step = 0.5; if (+$("qty").value > 20) $("qty").value = 1; } }
  function calc() {
    const o = selOpt(), q = +$("qty").value;
    if (!current || !o || !(q > 0)) return null;
    if (current.fixed) {
      const has = o.p != null;
      return { kcal: o.kcal * q, p: has ? o.p * q : null, f: has ? o.f * q : null, c: has ? o.c * q : null, desc: q + " × " + o.label };
    }
    const g = o.g * q, k = g / 100;
    return { kcal: current.kcal * k, p: current.p * k, f: current.f * k, c: current.c * k, desc: o.gram ? Math.round(g) + " g" : q + " × " + o.label };
  }
  function preview() {
    const r = calc();
    $("pKcal").textContent = r ? Math.round(r.kcal) : 0;
    $("pMacro").textContent = r && r.p != null ? `Đạm ${r1(r.p)} g · Béo ${r1(r.f)} g · Tinh bột ${r1(r.c)} g` : (r ? "Không có số liệu đạm, béo, tinh bột" : "");
  }
  $("portion").addEventListener("change", () => { syncQty(); preview(); });
  $("qty").addEventListener("input", preview);
  $("addBtn").addEventListener("click", () => {
    const r = calc(); if (!r) { alert("Hãy nhập số lượng lớn hơn 0."); return; }
    const d = $("date").value; if (!d) return;
    (logs[d] = logs[d] || []).push({ name: current.vn + (current.src === "est" ? " (ước tính)" : ""), desc: r.desc, meal: $("meal").value, kcal: r.kcal, p: r.p, f: r.f, c: r.c });
    localStorage.setItem(KLOG, JSON.stringify(logs));
    renderLog();
  });

  $("cf").addEventListener("submit", e => {
    e.preventDefault();
    const num = id => { const v = parseFloat($(id).value); return isFinite(v) ? v : 0; };
    const f = { id: "c" + Date.now(), vn: $("cName").value.trim(), cat: "Món của tôi", kcal: num("cKcal"), p: num("cP"), f: num("cF"), c: num("cC"),
      portions: [["100 g", 100], ["1 phần (50 g)", 50]], src: "custom" };
    if (!f.vn) return;
    custom.push(f); localStorage.setItem(KCUS, JSON.stringify(custom));
    DB.push(f); initCats(); search(); pick(f); $("cf").reset();
  });

  function renderBurn(intake) {
    const d = $("date").value, e = burns[d] || {};
    $("bActive").value = e.active != null ? e.active : "";
    $("bRest").value = e.rest != null ? e.rest : "";
    const bmr = (read(KTARGET, {}) || {}).bmr || null;
    $("bRest").placeholder = bmr ? "Mặc định: " + bmr + " (BMR đã tính)" : "Tính BMR ở trang Ăn uống";
    const rest = e.rest != null ? e.rest : bmr;
    const active = e.active != null ? e.active : null;
    const out = (rest || 0) + (active || 0);
    $("bIn").textContent = Math.round(intake);
    $("bOut").textContent = Math.round(out);
    const bal = out - intake;
    $("bBal").textContent = Math.abs(Math.round(bal));
    $("bBalL").textContent = bal >= 0 ? "Thâm hụt" : "Dư";
    $("bKg").textContent = (Math.round(bal * 7 / 7700 * 100) / 100).toString().replace(".", ",");
    let m = imported;
    if (!rest) m += " Chưa có calo nghỉ. Hãy nhập hoặc tính BMR ở trang Ăn uống để có tổng tiêu hao đầy đủ.";
    else if (active == null) m += " Chưa có calo vận động của ngày này.";
    else if (intake <= 0) m += " Chưa nhập bữa ăn nào nên chưa tính được mức thâm hụt thật.";
    else if (bal > 1000) m += " Thâm hụt trên 1.000 kcal mỗi ngày là mức quá nhanh, hãy ăn thêm hoặc hỏi chuyên gia.";
    $("bMsg").textContent = m.trim();
  }
  const onBurn = key => () => {
    const d = $("date").value, v = okNum($(key === "active" ? "bActive" : "bRest").value);
    const e = burns[d] || (burns[d] = {});
    if (v == null) delete e[key]; else e[key] = v;
    if (!Object.keys(e).length) delete burns[d];
    saveBurns(); imported = ""; renderLog();
  };
  $("bActive").addEventListener("change", onBurn("active"));
  $("bRest").addEventListener("change", onBurn("rest"));

  const dlabel = d => d.slice(8) + "/" + d.slice(5, 7);
  function renderHist() {
    const cur = $("date").value, today = ymd(new Date());
    const dates = Object.keys(logs).filter(d => logs[d] && logs[d].length).sort().reverse().slice(0, 14);
    if (!dates.includes(today)) dates.unshift(today);
    $("hist").innerHTML = dates.map(d => {
      const k = Math.round((logs[d] || []).reduce((s, x) => s + x.kcal, 0));
      return `<button type="button" class="ghost hd${d === cur ? " on" : ""}" data-d="${esc(d)}">${d === today ? "Hôm nay" : dlabel(d)}<br><small>${k} kcal</small></button>`;
    }).join("");
  }
  $("hist").addEventListener("click", e => {
    const b = e.target.closest("[data-d]"); if (!b) return;
    $("date").value = b.dataset.d; imported = ""; renderLog();
  });

  // Sao lưu / khôi phục mọi dữ liệu của trang (nhật ký, món riêng, calo tiêu hao, lộ trình, mục tiêu)
  $("expBtn").addEventListener("click", () => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("giam10kg.") && !(window.G10 && G10.skip.has(k))) data[k] = localStorage.getItem(k); }
    const blob = new Blob([JSON.stringify({ app: "giam-10kg", saved: new Date().toISOString(), data }, null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "giam10kg-sao-luu-" + ymd(new Date()) + ".json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });
  $("impBtn").addEventListener("click", () => $("impFile").click());
  $("impFile").addEventListener("change", () => {
    const file = $("impFile").files[0]; if (!file) return;
    if (file.size > 3e6) { alert("Tệp quá lớn."); return; }
    file.text().then(t => {
      const j = JSON.parse(t);
      if (!j || j.app !== "giam-10kg" || typeof j.data !== "object") throw 0;
      const keys = Object.keys(j.data).filter(k => k.startsWith("giam10kg.") && !(window.G10 && G10.skip.has(k)) && typeof j.data[k] === "string");
      keys.forEach(k => JSON.parse(j.data[k]));  // phải là JSON hợp lệ
      if (!confirm("Khôi phục " + keys.length + " mục dữ liệu? Dữ liệu hiện tại cùng tên sẽ bị ghi đè.")) return;
      keys.forEach(k => localStorage.setItem(k, j.data[k]));
      location.reload();
    }).catch(() => alert("Tệp không hợp lệ. Hãy chọn tệp sao lưu do trang này tạo ra."));
    $("impFile").value = "";
  });

  function renderLog() {
    const d = $("date").value, items = logs[d] || [];
    let html = "", tot = { kcal: 0, p: 0, f: 0, c: 0 }, noMacro = false;
    MEALS.forEach(m => {
      const rows = items.map((x, i) => ({ x, i })).filter(o => o.x.meal === m);
      if (!rows.length) return;
      const sum = rows.reduce((s, o) => s + o.x.kcal, 0);
      html += `<h3>${esc(m)} <span class="tag">${Math.round(sum)} kcal</span></h3><table>`;
      rows.forEach(({ x, i }) => {
        tot.kcal += x.kcal;
        if (x.p == null) noMacro = true; else { tot.p += x.p; tot.f += x.f; tot.c += x.c; }
        html += `<tr><td>${esc(x.name)}<br><small class="hint">${esc(x.desc)}</small></td><td>${Math.round(x.kcal)} kcal</td><td><button class="ghost del" data-i="${i}" aria-label="Xoá">✕</button></td></tr>`;
      });
      html += "</table>";
    });
    $("log").innerHTML = html || '<p class="hint">Chưa có món nào cho ngày này.</p>';
    $("tKcal").textContent = Math.round(tot.kcal); $("tP").textContent = Math.round(tot.p); $("tF").textContent = Math.round(tot.f); $("tC").textContent = Math.round(tot.c);
    const goal = +$("goal").value;
    const pct = goal > 0 ? tot.kcal / goal * 100 : 0;
    $("dbar").style.width = Math.min(100, pct) + "%";
    $("dbar").style.background = pct > 100 ? "#d9534f" : "";
    let msg = "";
    if (goal > 0) msg = pct > 100 ? `Vượt mục tiêu ${Math.round(tot.kcal - goal)} kcal.` : `Còn ${Math.round(goal - tot.kcal)} kcal trong mục tiêu ${goal} kcal.`;
    if (noMacro) msg += " Đạm, béo, tinh bột chưa tính các món ước tính.";
    $("tMsg").textContent = msg;
    renderBurn(tot.kcal);
    renderHist();
  }
  $("log").addEventListener("click", e => {
    const b = e.target.closest(".del"); if (!b) return;
    const d = $("date").value; logs[d].splice(+b.dataset.i, 1);
    if (!logs[d].length) delete logs[d];
    localStorage.setItem(KLOG, JSON.stringify(logs)); renderLog();
  });
  $("clearBtn").addEventListener("click", () => {
    const d = $("date").value;
    if (logs[d] && confirm("Xoá toàn bộ nhật ký ngày này?")) { delete logs[d]; localStorage.setItem(KLOG, JSON.stringify(logs)); renderLog(); }
  });
  $("date").addEventListener("change", renderLog);
  renderLog();
})();
