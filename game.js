// Đắc Ma Tán Tiên — lõi game. Chỉnh cân bằng ở các hằng số bên dưới.
const $ = id => document.getElementById(id);
const KEY = "vandao_save", CAP = 500;
const REALMS = ["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần"], LAYERS = 9;
let S = { started: false }, LOG = [];
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { S = d.S; LOG = d.LOG || []; } } catch (e) {}
let saveT = 0;
function saveNow() { saveT = 0; S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ S, LOG })); } catch (e) {} }
function save() { if (!saveT) saveT = setTimeout(saveNow, 400); }
addEventListener("pagehide", () => { if (saveT) { clearTimeout(saveT); saveNow(); } });
document.addEventListener("visibilitychange", () => { if (document.hidden && saveT) { clearTimeout(saveT); saveNow(); } });
function log(t, c = "") { LOG.unshift([t, c]); LOG.length = Math.min(LOG.length, 30); }
const need = () => Math.round(100 * Math.pow(1.35, S.realm * LAYERS + S.layer - 1));
const speed = () => +((1 + S.can / 100 + S.thuc / 200) * Math.pow(2, S.realm) * (1 + .1 * S.realm) * (S.linhCanAn ? 1.2 : 1)).toFixed(1); // .1*realm: ngọc bội mở thêm tầng
const maxed = () => S.realm === REALMS.length - 1 && S.layer === LAYERS;
const chance = () => Math.max(20, Math.min(95, Math.round((S.layer === LAYERS ? 55 : 85) + S.van / 20 + S.dao / 20)));
const add = (k, v) => S[k] = Math.max(0, Math.min(CAP, S[k] + v));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function start(gender) {
  S = { started: true, newLife: true, story: {}, gender, realm: 0, layer: 1, qi: 0, hp: 100, can: 15, van: 25, thuc: 12, than: 10, dao: 0, daoTam: 0, stone: 0, cd: {} };
  LOG = []; log("Một sinh linh giáng thế tại thôn Thanh Khê.", "gold"); build(); save(); render();
}
function breakthrough() {
  if (S.qi < need() || maxed()) return;
  const major = S.layer === LAYERS;
  if (major && S.daoTam < 10 && Math.random() < .35) { S.qi *= .5; S.daoTam += 3; log("Tâm Ma quấy nhiễu! Tu vi tổn hao một nửa, nhưng đạo tâm được tôi luyện.", "bad"); }
  else if (Math.random() * 100 < chance()) {
    S.qi = 0; if (major) { S.realm++; S.layer = 1; } else S.layer++;
    add("hp", major ? 60 : 12); add("can", major ? 15 : 2); add("thuc", major ? 15 : 2); add("dao", major ? 25 : 3);
    log(`Đột phá thành công: ${REALMS[S.realm]} tầng ${S.layer}!`, "gold");
  } else { S.qi *= .7; log("Đột phá thất bại, linh khí tán mất ba phần.", "bad"); }
  save(); render();
}
const ACTS = {};
function act(id) {
  const a = ACTS[id]; if ((S.cd[id] || 0) > Date.now()) return;
  S.cd[id] = Date.now() + a.cd * 1000; log(a.run()); save(); render();
}
// Vị trí 3 hàng chỉ số trên ảnh bảng (% chiều cao)
const PANELS = [[IMG.ui_thechat, ["hp", "can", "van"]], [IMG.ui_tamthan, ["thuc", "than", "dao"]]], ROW = [38.7, 60.5, 82.3];
const UI = { panel: true };
function openPanel() { UI.panel = true; lastLog0 = null; const tt = $("sktoast"); if (tt) tt.classList.remove("on"); $("panel").classList.remove("hide"); render(); }
function closePanel() { UI.panel = false; $("panel").classList.add("hide"); }
// ---- Cụm nút chiến đấu (góc dưới bên phải, đối diện joystick) ----
// 1 nút Đánh thường (to) · 1 nút Lướt · 6 nút Công pháp. Phím: J = đánh, K = lướt, 1-6 = công pháp.
// Công pháp: Rèn thể / Ngộ đạo / Linh đan dùng ACTS (tu luyện); Kiếm khí / Hộ thể / Hỏa cầu là chiêu mới (hiện chỉ có hiệu ứng, chờ có quái để gắn sát thương).
const BASIC = { atk: { name: "Đánh thường", cd: .5 }, dash: { name: "Lướt", cd: 1.5 } };
const EMPTY = { name: "Ô trống", cd: 0, can: () => "Ô kỹ năng trống, chưa gắn chiêu." };
const TECH = {
  e1: EMPTY, e2: EMPTY,
  lai: { name: "Kiếm lai", cd: 2, can() { return KL.swords.length >= KL.MAX ? "Đã đủ 3 phi kiếm." : ""; }, run() { klSummon(); return `Kiếm lai! Phi kiếm hộ thân (${KL.swords.length}/${KL.MAX}).`; } },
  khu: { name: "Kiếm khư", cd: 20, can() { return KL.swords.length ? "" : "Cần dùng Kiếm Lai triệu hồi kiếm trước."; }, run() { klStartKhu(); return "Kiếm Khư khai mở! Nút đánh thành ngự kiếm 3 đòn trong 12 giây."; } },
  ho: { name: "Hộ thể", cd: 15, run() { return "Linh khí bao quanh thân, dựng nên tầng hộ thể."; } },
  pha: { name: "Phá Quân Kiếm Cảnh", cd: 15, run() { klPha(); return "Phá Quân Kiếm Cảnh! Cự kiếm xé trời giáng xuống."; } },
};
const SKILLS = ["e1", "e2", "lai", "khu", "ho", "pha"]; // 6 ô công pháp, thứ tự = phím 1..6
const SK_GLYPH = { atk: "攻", dash: "閃", e1: "＋", e2: "＋", lai: "劍", khu: "墟", ho: "盾", pha: "破" },
  SK_SHORT = { atk: "Đánh", dash: "Lướt", e1: "Trống", e2: "Trống", lai: "Kiếm lai", khu: "Kiếm khư", ho: "Hộ thể", pha: "Phá quân" },
  SK_COLOR = { lai: "#9fe0ff", khu: "#7fc8ee", ho: "#9ad0a0", pha: "#cdefff" };
const skDef = id => ACTS[id] || TECH[id] || BASIC[id];
// Bố cục: nút Đánh ở tâm, nút Lướt chếch dưới-trái, 6 công pháp xếp cung phía trên-trái (tâm tính từ góc dưới-phải)
const SK_C = { r: 84, b: 80 };
const SK_POS = (() => {
  const CR = SK_C.r, CB = SK_C.b, pol = (r, deg, s) => ({ s, r: CR - r * Math.cos(deg * Math.PI / 180), b: CB + r * Math.sin(deg * Math.PI / 180) });
  const o = { atk: { s: 80, r: CR, b: CB }, dash: pol(88, 190, 50) };
  SKILLS.forEach((id, i) => o[id] = pol(124, 66 + i * 20.8, 42));
  return o;
})();
const SK_KEYS = { atk: "J", dash: "K" };
let toastT = 0;
function castSkill(id, aim) {
  const a = skDef(id), b = document.querySelector(`[data-sk="${id}"]`);
  if (!a || !S.started || UI.panel || UI.set || EDIT.on || $("story") || M.fade) return;
  S.cd = S.cd || {};
  if ((S.cd[id] || 0) > Date.now()) { if (b) { b.classList.remove("deny"); void b.offsetWidth; b.classList.add("deny"); } return; }
  const tech = !!(ACTS[id] || TECH[id]);
  const err = a.can ? a.can() : "";
  if (err) { if (b) { b.classList.remove("deny"); void b.offsetWidth; b.classList.add("deny"); } klToast(err); return; }
  if (aim) { M.ax = aim.x; M.ay = aim.y; if (Math.abs(aim.x) > .2) M.fx = Math.sign(aim.x); }
  if (ACTS[id]) act(id);
  else { S.cd[id] = Date.now() + (id === "atk" && klKhu() ? 320 : a.cd * 1000); if (a.run) { log(a.run()); save(); render(); } }
  if (tech) { M.castAt = Date.now(); M.castId = id; M.castCol = SK_COLOR[id]; }
  if (id === "atk" && klKhu()) klCombo();
  else if (typeof mapFx === "function") mapFx(id, SK_COLOR[id]);
  if (tech) klToast(LOG[0] ? LOG[0][0] : "");
  tickSkills();
}
function klToast(msg) { const t = $("sktoast"); if (t) { t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3200); } }
// ---- Cài đặt điều khiển: cỡ cần/nút, độ rõ, kéo hướng, vị trí tự đặt. Lưu riêng, không mất khi chơi lại ----
const CFG_KEY = "vandao_ui";
const CFG = Object.assign({ joy: 1, sk: 1, op: 1, aim: true }, (() => { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; } catch (e) { return {}; } })());
if (!CFG.pos || typeof CFG.pos !== "object") CFG.pos = {};
[["dan", "lai"], ["kiem", "khu"], ["hoa", "pha"]].forEach(([o, n]) => { if (CFG.pos[o] && !CFG.pos[n]) CFG.pos[n] = CFG.pos[o]; });
let cfgT = 0;
function saveCfg() { clearTimeout(cfgT); cfgT = setTimeout(() => { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch (e) {} }, 250); }
const EDIT = { on: false };
const AIMABLE = { atk: 70, dash: 94, pha: 170 }; // chiêu có hướng -> tầm hiển thị mũi tên
const JOY_BASE = { l: 26, b: 46, s: 132 };
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, hi < lo ? lo : v));
// tọa độ cơ bản (chưa cộng vị trí người chơi tự đặt) của 1 nút kỹ năng, đã nhân cỡ
function skBase(id) { const p = SK_POS[id], k = CFG.sk; return { s: p.s * k, r: SK_C.r + (p.r - SK_C.r) * k, b: SK_C.b + (p.b - SK_C.b) * k }; }
function layoutControls() {
  const mv = $("mapview"); if (!mv) return;
  const W = mv.clientWidth || 640, H = mv.clientHeight || 320;
  mv.style.setProperty("--op", CFG.op);
  document.querySelectorAll("[data-sk]").forEach(b => {
    const id = b.dataset.sk, base = skBase(id), o = CFG.pos[id] || [0, 0], s = base.s;
    const r = clampN(base.r - o[0], s / 2 + 4, W - s / 2 - 4), bt = clampN(base.b - o[1], s / 2 + 4, H - s / 2 - 4);
    if (CFG.pos[id]) CFG.pos[id] = [base.r - r, base.b - bt];
    const st = b.style; st.width = st.height = Math.round(s) + "px"; st.right = Math.round(r - s / 2) + "px"; st.bottom = Math.round(bt - s / 2) + "px";
  });
  const j = $("joy"); if (j) {
    const s = JOY_BASE.s * CFG.joy, o = CFG.pos.joy || [0, 0], l = clampN(JOY_BASE.l + o[0], 4, W - s - 4), bt = clampN(JOY_BASE.b - o[1], 4, H - s - 4);
    if (CFG.pos.joy) CFG.pos.joy = [l - JOY_BASE.l, JOY_BASE.b - bt];
    j.style.width = j.style.height = Math.round(s) + "px"; j.style.left = Math.round(l) + "px"; j.style.bottom = Math.round(bt) + "px";
  }
}
addEventListener("resize", () => layoutControls());
// kéo để đặt vị trí (chế độ chỉnh): đổi vector màn hình sang vector của khung (khung có thể đã xoay 90°)
function dragControl(e, el, id) {
  e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (_) {}
  const sx = e.clientX, sy = e.clientY, o0 = (CFG.pos[id] || [0, 0]).slice(), port = matchMedia("(orientation:portrait)").matches;
  const mv = ev => {
    if (ev.pointerId !== e.pointerId) return;
    const dxs = ev.clientX - sx, dys = ev.clientY - sy, dx = port ? dys : dxs, dy = port ? -dxs : dys;
    CFG.pos[id] = [o0[0] + dx, o0[1] + dy]; // độ lệch: sang phải / xuống dưới là dương
    layoutControls();
  };
  const up = ev => { if (ev.pointerId !== e.pointerId) return; el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); saveCfg(); };
  el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
}
// bấm nút kỹ năng: chiêu có hướng thì giữ + kéo để canh, thả để tung; chạm nhanh = theo hướng đang nhìn
function wireSkills() {
  document.querySelectorAll("[data-sk]").forEach(b => {
    const id = b.dataset.sk;
    b.addEventListener("pointerdown", e => {
      e.preventDefault(); e.stopPropagation();
      if (EDIT.on) return dragControl(e, b, id);
      if (!CFG.aim || !AIMABLE[id] || (S.cd && (S.cd[id] || 0) > Date.now())) return castSkill(id);
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      b.classList.add("aim");
      let aim = null;
      const mv = ev => {
        if (ev.pointerId !== e.pointerId) return;
        const vx = ev.offsetX - b.offsetWidth / 2, vy = ev.offsetY - b.offsetHeight / 2, l = Math.hypot(vx, vy);
        aim = l > 12 ? { x: vx / l, y: vy / l } : null;
        M.aim = aim ? { x: aim.x, y: aim.y, range: AIMABLE[id], col: SK_COLOR[id] || "#fff7e2" } : null;
      };
      const end = (ev, fire) => {
        if (ev.pointerId !== e.pointerId) return;
        b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); b.removeEventListener("pointercancel", cancel);
        b.classList.remove("aim"); M.aim = null; if (fire) castSkill(id, aim);
      };
      const up = ev => end(ev, true), cancel = ev => end(ev, false);
      b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", cancel);
    });
  });
  const j = $("joy"); if (j) j.addEventListener("pointerdown", e => { if (EDIT.on) dragControl(e, j, "joy"); });
}
function openSet() {
  UI.set = true; M.joy = null; M.aim = null;
  const set = (id, v, txt) => { $("r-" + id).value = v; $("o-" + id).textContent = txt; };
  set("joy", Math.round(CFG.joy * 100), Math.round(CFG.joy * 100) + "%"); set("sk", Math.round(CFG.sk * 100), Math.round(CFG.sk * 100) + "%"); set("op", Math.round(CFG.op * 100), Math.round(CFG.op * 100) + "%");
  $("c-aim").checked = !!CFG.aim; $("setpanel").classList.remove("hide");
}
function closeSet() { UI.set = false; $("setpanel").classList.add("hide"); saveCfg(); }
function wireSettings() {
  $("open-set").onclick = openSet; $("set-close").onclick = closeSet;
  [["joy", "joy", 60, 150], ["sk", "sk", 70, 130], ["op", "op", 30, 100]].forEach(([id, key]) => {
    $("r-" + id).oninput = e => { const v = +e.target.value / 100; CFG[key] = v; $("o-" + id).textContent = e.target.value + "%"; layoutControls(); saveCfg(); };
  });
  $("c-aim").onchange = e => { CFG.aim = e.target.checked; saveCfg(); };
  $("set-edit").onclick = () => { closeSet(); EDIT.on = true; $("sktoast").classList.remove("on"); $("mapview").classList.add("editing"); $("editbar").classList.remove("hide"); };
  $("edit-done").onclick = () => { EDIT.on = false; $("mapview").classList.remove("editing"); $("editbar").classList.add("hide"); saveCfg(); openSet(); };
  $("edit-reset").onclick = () => { CFG.pos = {}; layoutControls(); saveCfg(); };
  $("set-reset").onclick = () => { CFG.joy = 1; CFG.sk = 1; CFG.op = 1; CFG.aim = true; CFG.pos = {}; layoutControls(); saveCfg(); openSet(); };
  layoutControls();
}
function tickSkills() {
  const now = Date.now(), khu = klKhu(), atk = document.querySelector('[data-sk="atk"]');
  if (atk && atk._khu !== khu) {
    atk._khu = khu; atk.classList.toggle("khu", khu);
    atk.querySelector(".g").textContent = khu ? "御" : SK_GLYPH.atk; atk.querySelector("em").textContent = khu ? "Ngự kiếm" : SK_SHORT.atk;
  }
  const kb = document.querySelector('[data-sk="khu"]'); if (kb) kb.classList.toggle("active", khu);
  document.querySelectorAll('[data-sk="lai"] .pips i').forEach((e, i) => e.classList.toggle("on", i < KL.swords.length));
  document.querySelectorAll("[data-sk]").forEach(b => {
    const id = b.dataset.sk, a = skDef(id), total = a.cd * 1000, left = (S.cd && S.cd[id] || 0) - now, cd = left > 0;
    if (cd && !b._cd) { // vừa bắt đầu hồi chiêu: chạy 1 animation CSS (không cần cập nhật từng khung hình)
      b.style.setProperty("--cd", total + "ms"); b.style.setProperty("--dl", -Math.max(0, total - left) + "ms");
      b.classList.remove("cd"); void b.offsetWidth; b.classList.add("cd"); b._cd = true;
    } else if (!cd && b._cd) { b._cd = false; b.classList.remove("cd"); }
    const txt = cd && left > 1000 ? String(Math.ceil(left / 1000)) : "";
    if (b._t !== txt) { b._t = txt; b.querySelector(".t").textContent = txt; }
  });
}
addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(), i = "123456".indexOf(e.key);
  if (i >= 0) castSkill(SKILLS[i]); else if (k === "j") castSkill("atk"); else if (k === "k") castSkill("dash");
});
setInterval(() => { if (S.started) tickSkills(); }, 250);
function build() {
  if (!S.started) {
    $("app").innerHTML = `<div class="start"><h1>Đắc Ma Tán Tiên</h1><p class="center">得魔散仙 · Chọn thân phận</p><div class="grid"><button data-g="nam">Nam</button><button data-g="nu">Nữ</button></div></div>`;
    document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => start(b.dataset.g)); return;
  }
  // Màn chính = bản đồ nhân vật đi lại. Bảng chỉ số (có 2 tab) là cửa sổ nổi, bấm X để đóng.
  const stat = PANELS.map(([img, keys]) => `<div class="panel"><img src="${img}" alt="">${keys.map((k, i) => `<div class="fill" id="f-${k}" style="left:40.2%;top:${ROW[i] - 2.2}%"></div><div class="num" id="n-${k}" style="top:${ROW[i]}%"></div>`).join("")}</div>`).join("");
  $("app").innerHTML = `<div id="mapview"><canvas id="map"></canvas>
    <div class="hud hud-tl"><b id="h-realm"></b><div class="mini"><i id="h-fill"></i></div><span id="h-qi"></span></div>
    <button class="hud-btn sq" id="open-panel" aria-label="Tu luyện" title="Tu luyện"><img src="${ICON[S.gender === 'nu' ? 'nu' : 'nam']}" alt=""></button>
    <div class="hud hud-bl" id="h-loc"></div>
    <div class="joy" id="joy"><i id="joyk"></i></div>
    <div class="skills" id="skills">${["atk", "dash", ...SKILLS].map((id, i) => { const p = SK_POS[id], kind = id[0] === "e" ? "sk-s sk-empty" : id === "atk" ? "sk-atk" : id === "dash" ? "sk-dash" : "sk-s"; return `<button class="sk ${kind}" data-sk="${id}" aria-label="${skDef(id).name}"><span class="g">${SK_GLYPH[id]}</span><em>${SK_SHORT[id]}</em><b class="t"></b>${id === "lai" ? '<span class="pips"><i></i><i></i><i></i></span>' : ""}<u>${SK_KEYS[id] || i - 1}</u></button>`; }).join("")}</div>
    <div class="sktoast" id="sktoast"></div>
    <button class="hud-btn sq" id="open-set" aria-label="Cài đặt điều khiển" title="Cài đặt điều khiển">⚙</button>
    <div class="editbar hide" id="editbar"><span>Kéo từng nút tới vị trí bạn muốn</span><button id="edit-reset">Đặt lại</button><button id="edit-done">Xong</button></div>
    <div class="modal hide" id="setpanel"><div class="card setcard">
      <button class="x" id="set-close" aria-label="Đóng">✕</button>
      <h2>Cài đặt điều khiển</h2>
      <label>Cỡ cần điều khiển <output id="o-joy"></output><input type="range" id="r-joy" min="60" max="150" step="5"></label>
      <label>Cỡ nút kỹ năng <output id="o-sk"></output><input type="range" id="r-sk" min="70" max="130" step="5"></label>
      <label>Độ rõ của nút <output id="o-op"></output><input type="range" id="r-op" min="30" max="100" step="5"></label>
      <label class="chk"><input type="checkbox" id="c-aim"> Giữ rồi kéo nút để canh hướng chiêu</label>
      <div class="grid"><button id="set-edit">Chỉnh vị trí nút</button><button id="set-reset">Mặc định</button></div>
    </div></div></div>
  <div id="panel" class="modal${UI.panel ? "" : " hide"}"><div class="card">
    <button class="x" id="close" aria-label="Đóng">✕</button>
    <div class="tab" id="tab-stat"><div class="cols">
      <section class="col-l"><h1 id="realm"></h1><div id="sub" class="center"></div>
        <div class="row"><img class="taiji" src="${IMG.ui_taiji}" alt=""><div class="grow"><div id="qi"></div><div class="bar"><img src="${IMG.ui_bar}" alt=""><div class="fill" id="qifill"></div></div><div id="spd"></div></div></div>
        ${stat}</section>
      <section class="col-r"><div class="grid"><button class="wide" id="bt"></button></div><div class="model-box"><canvas id="model" aria-label="Nhân vật"></canvas></div><button id="reset">Chơi lại từ đầu</button></section></div></div>
  </div></div>`;
  $("close").onclick = closePanel; $("open-panel").onclick = openPanel; initMap(); wireSkills(); wireSettings();
  $("bt").onclick = () => {
    const before = S.realm * 100 + S.layer; breakthrough();
    const box = document.querySelector(".model-box"); if (!box) return;
    box.classList.remove("win", "lose"); void box.offsetWidth; box.classList.add(S.realm * 100 + S.layer > before ? "win" : "lose");
  };
  $("reset").onclick = () => { if (confirm("Xóa nhân vật và chơi lại?")) { S = { started: false }; save(); build(); } };
}
let lastLog0 = null;
function render() {
  if (!S.started) return;
  const n = need(), full = S.qi >= n;
  $("realm").textContent = `${REALMS[S.realm]} tầng ${S.layer}`;
  $("sub").textContent = `Linh căn: ${S.linhCanAn || "chưa khai mở"} · Đạo Tâm ${S.daoTam}`;
  $("qi").textContent = `TU VI: ${Math.floor(S.qi)} / ${n}`; $("spd").textContent = `TỐC ĐỘ: ${speed()} / giây`;
  $("qifill").style.width = 90.4 * Math.min(1, S.qi / n) + "%";
  PANELS.forEach(([, keys]) => keys.forEach(k => { $("f-" + k).style.width = 39 * S[k] / CAP + "%"; $("n-" + k).textContent = `${S[k]} / ${CAP}`; }));
  $("bt").disabled = !full || maxed(); $("bt").className = "wide" + (full && !maxed() ? " hot" : "");
  $("bt").innerHTML = maxed() ? "Đã đạt đỉnh phong" : `Đột phá<small>Tỉ lệ ${chance()}%</small>`;
  $("h-realm").textContent = `${REALMS[S.realm]} tầng ${S.layer}`; $("h-fill").style.width = 100 * Math.min(1, S.qi / n) + "%"; $("h-qi").textContent = `Tu vi ${Math.floor(S.qi)} / ${n}`;
  $("open-panel").className = "hud-btn sq" + (full && !maxed() ? " hot" : "");
  checkStory();
}
function gain(sec) { if (S.started && !maxed()) S.qi = Math.min(need(), S.qi + speed() * sec * (M.med ? MED_X : 1)); }
let tick = Date.now(), count = 0;
if (S.started) gain(Math.min(8 * 3600, (Date.now() - S.last) / 1000)); // tu luyện khi rời game, tối đa 8 giờ
build(); render();
setInterval(() => {
  const now = Date.now(), dt = (now - tick) / 1000; tick = now;
  if (!S.started || $("story")) return; // đang xem cốt truyện thì tạm dừng
  gain(Math.min(8 * 3600, dt)); if (++count % 5 === 0) save(); render();
}, 1000);
