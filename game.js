// Đắc Ma Tán Tiên — lõi game. Chỉnh cân bằng ở các hằng số bên dưới.
const $ = id => document.getElementById(id);
const KEY = "vandao_save", CAP = 500;
const REALMS = ["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần"], LAYERS = 9;
let S = { started: false }, LOG = [];
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { S = d.S; LOG = d.LOG || []; } } catch (e) {}
function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ S, LOG })); } catch (e) {} }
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
const ACTS = {
  than: { name: "Rèn thể", sub: "Khí Huyết · Căn Cốt", cd: 20, run() { add("hp", rnd(3, 7)); add("can", rnd(1, 3)); return "Ngươi đốn củi, luyện quyền tới khi mồ hôi ướt áo."; } },
  ngo: { name: "Ngộ đạo", sub: "Thần Thức · Đạo", cd: 30, run() { add("thuc", rnd(2, 4)); add("dao", rnd(1, 3)); S.daoTam++; return "Ngươi tĩnh tọa lật cuốn sách tranh cũ, tâm cảnh lắng lại."; } },
  di: { name: "Lịch luyện", sub: "Thân Pháp · Khí Vận · linh thạch", cd: 45, run() {
    add("than", rnd(2, 4));
    if (Math.random() * (S.hp + S.than) < 30) { S.qi *= .85; return "Gặp yêu thú, ngươi bị thương phải tháo chạy."; }
    const g = rnd(5, 15) * (S.realm + 1); S.stone += g; add("van", rnd(1, 3)); S.qi = Math.min(need(), S.qi + need() * .08);
    return `Hái được linh thảo giữa núi: +${g} linh thạch.`; } },
  dan: { name: "Dùng Tụ Linh Đan", sub: "50 linh thạch · +25% tu vi", cd: 5, cost: 50, run() { S.qi = Math.min(need(), S.qi + need() * .25); return "Đan dược tan ra, linh khí cuộn trào."; } },
};
function act(id) {
  const a = ACTS[id]; if ((S.cd[id] || 0) > Date.now() || S.stone < (a.cost || 0)) return;
  S.stone -= a.cost || 0; S.cd[id] = Date.now() + a.cd * 1000; log(a.run()); save(); render();
}
// Vị trí 3 hàng chỉ số trên ảnh bảng (% chiều cao)
const PANELS = [[IMG.ui_thechat, ["hp", "can", "van"]], [IMG.ui_tamthan, ["thuc", "than", "dao"]]], ROW = [38.7, 60.5, 82.3];
const UI = { panel: true, tab: "stat" };
function openPanel() { UI.panel = true; $("panel").classList.remove("hide"); }
function closePanel() { UI.panel = false; $("panel").classList.add("hide"); }
function showTab() {
  document.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === UI.tab));
  $("tab-stat").classList.toggle("hide", UI.tab !== "stat"); $("tab-act").classList.toggle("hide", UI.tab !== "act");
}
function build() {
  if (!S.started) {
    $("app").innerHTML = `<div class="start"><h1>Đắc Ma Tán Tiên</h1><p class="center">得魔散仙 · Chọn thân phận</p><div class="grid"><button data-g="nam">Nam</button><button data-g="nu">Nữ</button></div></div>`;
    document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => start(b.dataset.g)); return;
  }
  // Màn chính = bản đồ nhân vật đi lại. Bảng chỉ số (có 2 tab) là cửa sổ nổi, bấm X để đóng.
  const stat = PANELS.map(([img, keys]) => `<div class="panel"><img src="${img}" alt="">${keys.map((k, i) => `<div class="fill" id="f-${k}" style="left:40.2%;top:${ROW[i] - 2.2}%"></div><div class="num" id="n-${k}" style="top:${ROW[i]}%"></div>`).join("")}</div>`).join("");
  $("app").innerHTML = `<div id="mapview"><canvas id="map"></canvas>
    <div class="hud hud-tl"><b id="h-realm"></b><div class="mini"><i id="h-fill"></i></div><span id="h-qi"></span></div>
    <button class="hud-btn" id="open-panel">🧘 Tu luyện</button>
    <div class="hud hud-bl">Thôn Thanh Khê · Chạm hoặc giữ ngón tay để di chuyển</div></div>
  <div id="panel" class="modal${UI.panel ? "" : " hide"}"><div class="card">
    <button class="x" id="close" aria-label="Đóng">✕</button>
    <div class="tabs"><button data-t="stat" class="on">Chỉ số</button><button data-t="act">Lịch luyện</button></div>
    <div class="tab" id="tab-stat"><div class="cols">
      <section class="col-l"><h1 id="realm"></h1><div id="sub" class="center"></div>
        <div class="row"><img class="taiji" src="${IMG.ui_taiji}" alt=""><div class="grow"><div id="qi"></div><div class="bar"><img src="${IMG.ui_bar}" alt=""><div class="fill" id="qifill"></div></div><div id="spd"></div></div></div>
        ${stat}</section>
      <section class="col-r"><div class="grid"><button class="wide" id="bt"></button></div><div class="logbox"></div></section></div></div>
    <div class="tab hide" id="tab-act"><div class="cols">
      <section class="col-r"><div class="grid">${Object.keys(ACTS).map(k => `<button data-a="${k}"></button>`).join("")}</div></section>
      <section class="col-r"><div class="logbox"></div><button id="reset">Chơi lại từ đầu</button></section></div></div>
  </div></div>`;
  document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { UI.tab = b.dataset.t; showTab(); });
  $("close").onclick = closePanel; $("open-panel").onclick = openPanel; showTab(); initMap();
  $("bt").onclick = breakthrough;
  document.querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b.dataset.a));
  $("reset").onclick = () => { if (confirm("Xóa nhân vật và chơi lại?")) { S = { started: false }; save(); build(); } };
}
function render() {
  if (!S.started) return;
  const n = need(), full = S.qi >= n;
  $("realm").textContent = `${REALMS[S.realm]} tầng ${S.layer}`;
  $("sub").textContent = `Linh căn: ${S.linhCanAn || "chưa khai mở"} · Đạo Tâm ${S.daoTam} · Linh thạch ${S.stone}`;
  $("qi").textContent = `TU VI: ${Math.floor(S.qi)} / ${n}`; $("spd").textContent = `TỐC ĐỘ: ${speed()} / giây`;
  $("qifill").style.width = 90.4 * Math.min(1, S.qi / n) + "%";
  PANELS.forEach(([, keys]) => keys.forEach(k => { $("f-" + k).style.width = 39 * S[k] / CAP + "%"; $("n-" + k).textContent = `${S[k]} / ${CAP}`; }));
  $("bt").disabled = !full || maxed(); $("bt").className = "wide" + (full && !maxed() ? " hot" : "");
  $("bt").innerHTML = maxed() ? "Đã đạt đỉnh phong" : `Đột phá<small>Tỉ lệ ${chance()}%</small>`;
  document.querySelectorAll("[data-a]").forEach(b => {
    const a = ACTS[b.dataset.a], left = Math.ceil(((S.cd[b.dataset.a] || 0) - Date.now()) / 1000);
    b.disabled = left > 0 || S.stone < (a.cost || 0); b.innerHTML = `${a.name}<small>${left > 0 ? `chờ ${left} giây` : a.sub}</small>`;
  });
  const lg = LOG.map(([t, c]) => `<p class="${c}">${t}</p>`).join(""); document.querySelectorAll(".logbox").forEach(e => e.innerHTML = lg);
  $("h-realm").textContent = `${REALMS[S.realm]} tầng ${S.layer}`; $("h-fill").style.width = 100 * Math.min(1, S.qi / n) + "%"; $("h-qi").textContent = `Tu vi ${Math.floor(S.qi)} / ${n}`;
  $("open-panel").className = "hud-btn" + (full && !maxed() ? " hot" : "");
  checkStory();
}
function gain(sec) { if (S.started && !maxed()) S.qi = Math.min(need(), S.qi + speed() * sec); }
let tick = Date.now(), count = 0;
if (S.started) gain(Math.min(8 * 3600, (Date.now() - S.last) / 1000)); // tu luyện khi rời game, tối đa 8 giờ
build(); render();
setInterval(() => {
  const now = Date.now(), dt = (now - tick) / 1000; tick = now;
  if (!S.started || $("story")) return; // đang xem cốt truyện thì tạm dừng
  gain(Math.min(8 * 3600, dt)); if (++count % 5 === 0) save(); render();
}, 1000);
