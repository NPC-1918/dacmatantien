// Bản đồ thế giới: nhân vật tu tiên đi lại được. Chạm/giữ ngón tay để di chuyển, hoặc phím mũi tên / WASD.
const TS = 32, MW = 60, MH = 42, WW = MW * TS, WH = MH * TS;
const ALTAR = { x: 30 * TS, y: 14 * TS };
const MAPD = (() => {
  let seed = 20261211;
  const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const g = new Uint8Array(MW * MH), solid = new Uint8Array(MW * MH), objs = [], houses = [];
  // g: 0 cỏ, 1 đường, 2 nước, 3 vách đá, 4 hoa
  const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  const set = (x, y, v) => { if (inb(x, y)) g[y * MW + x] = v; };
  const get = (x, y) => inb(x, y) ? g[y * MW + x] : 3;
  for (let x = 0; x < MW; x++) { set(x, 21, 1); set(x, 22, 1); }
  for (let y = 3; y < MH; y++) { set(29, y, 1); set(30, y, 1); }
  // vách núi phía bắc
  for (let x = 0; x < MW; x++) { const h = 2 + (R() < .4 ? 1 : 0); for (let y = 0; y <= h; y++) { if (get(x, y) !== 1) { set(x, y, 3); solid[y * MW + x] = 1; } } }
  // ao
  const pond = (cx, cy, rx, ry) => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 && get(x, y) === 0) { set(x, y, 2); solid[y * MW + x] = 1; } };
  pond(46, 11, 7, 4.5); pond(10, 33, 5, 3.5); pond(48, 33, 4, 3);
  // nhà trong thôn
  [[22, 15], [35, 15], [22, 26], [35, 26]].forEach(([x, y]) => {
    houses.push({ x, y });
    objs.push({ t: "house", x, y, w: 4, h: 3, by: (y + 3) * TS });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) solid[(y + j) * MW + x + i] = 1;
    if (y < 21) for (let j = y + 3; j < 21; j++) set(x + 1, j, 1); else for (let j = 23; j < y; j++) set(x + 1, j, 1);
  });
  // cây, đá, hoa
  const nearHouse = (x, y) => houses.some(h => x >= h.x - 1 && x <= h.x + 4 && y >= h.y - 2 && y <= h.y + 3);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x, edge = x < 2 || y >= MH - 2 || x >= MW - 2;
    if (g[i] === 1 || g[i] === 2 || g[i] === 3 || solid[i] || nearHouse(x, y)) continue;
    if (edge) { objs.push({ t: "tree", x, y, by: (y + 1) * TS }); solid[i] = 1; continue; }
    if (Math.hypot(x - 30, y - 23) < 4 || Math.hypot(x - 30, y - 14) < 3.5) { if (R() < .1) g[i] = 4; continue; }
    const r = R();
    if (r < .085) { objs.push({ t: "tree", x, y, by: (y + 1) * TS }); solid[i] = 1; }
    else if (r < .097) { objs.push({ t: "rock", x, y, by: (y + 1) * TS }); solid[i] = 1; }
    else if (r < .17) g[i] = 4;
  }
  objs.sort((a, b) => a.by - b.by);
  // nền tĩnh vẽ sẵn 1 lần
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const ground = document.createElement("canvas"); ground.width = WW; ground.height = WH;
  const c = ground.getContext("2d");
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = g[y * MW + x], h = hash(x, y) % 100, px = x * TS, py = y * TS;
    if (v === 2) {
      c.fillStyle = h < 50 ? "#4f8fa8" : "#5a9bb3"; c.fillRect(px, py, TS, TS);
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 6, py + 10 + h % 10); c.quadraticCurveTo(px + 12, py + 6 + h % 10, px + 18, py + 10 + h % 10); c.stroke();
      if (get(x, y - 1) !== 2) { c.fillStyle = "#3d6f86"; c.fillRect(px, py, TS, 3); }
    } else if (v === 3) {
      c.fillStyle = h < 50 ? "#6b6258" : "#756b5f"; c.fillRect(px, py, TS, TS);
      c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(px + 4, py + 6 + h % 12, 12, 4); c.fillRect(px + 16, py + 18, 10, 3);
      c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(px + 2, py + 2, 14, 3);
    } else if (v === 1) {
      c.fillStyle = h < 40 ? "#d9c49a" : "#decba3"; c.fillRect(px, py, TS, TS);
      c.fillStyle = "rgba(120,90,50,.35)"; c.fillRect(px + h % 24, py + (h >> 3) % 24, 3, 2); c.fillRect(px + (h >> 2) % 22, py + (h >> 5) % 26, 2, 2);
    } else {
      c.fillStyle = h < 30 ? "#7fa258" : h > 70 ? "#8db066" : "#86a95f"; c.fillRect(px, py, TS, TS);
      c.fillStyle = "rgba(60,100,40,.35)"; c.fillRect(px + h % 26, py + (h >> 2) % 26, 2, 4);
      if (v === 4) { const col = ["#f4e07a", "#f2f2f2", "#e8869a", "#b79be8"][h % 4]; c.fillStyle = col; [[8, 10], [20, 18], [12, 24]].forEach(([a, b], k) => { if ((h >> k) & 1 || k === 0) { c.beginPath(); c.arc(px + a, py + b, 2.2, 0, 7); c.fill(); } }); }
    }
  }
  return { ground, objs, solid };
})();

const M = { x: 30 * TS, y: 23.5 * TS, fx: 0, fy: 1, walk: 0, moving: false, keys: {}, tx: null, ty: null, down: false, cam: { x: 0, y: 0, z: 1 }, run: 0, cv: null };
const solidAt = (px, py) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); return tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1 || MAPD.solid[ty * MW + tx] === 1; };
const blocked = (x, y) => solidAt(x - 7, y - 6) || solidAt(x + 7, y - 6) || solidAt(x - 7, y) || solidAt(x + 7, y);

function drawTree(c, o, t) {
  const cx = o.x * TS + 16, by = o.by, sw = Math.sin(t * 1.2 + o.x * .7) * .8;
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(cx, by - 2, 13, 5, 0, 0, 7); c.fill();
  c.fillStyle = "#6b4a2b"; c.fillRect(cx - 3, by - 13, 6, 13);
  c.fillStyle = "#3f7a3c"; c.beginPath(); c.arc(cx + sw, by - 30, 16, 0, 7); c.fill();
  c.fillStyle = "#4f9248"; c.beginPath(); c.arc(cx - 6 + sw, by - 34, 10, 0, 7); c.fill();
  c.fillStyle = "#5da556"; c.beginPath(); c.arc(cx + 5 + sw, by - 37, 8, 0, 7); c.fill();
}
function drawRock(c, o) {
  const cx = o.x * TS + 16, by = o.by;
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(cx, by - 3, 14, 5, 0, 0, 7); c.fill();
  c.fillStyle = "#8a8378"; c.beginPath(); c.moveTo(cx - 13, by - 3); c.lineTo(cx - 8, by - 17); c.lineTo(cx + 4, by - 20); c.lineTo(cx + 13, by - 8); c.lineTo(cx + 11, by - 3); c.fill();
  c.fillStyle = "#a59e90"; c.beginPath(); c.moveTo(cx - 8, by - 17); c.lineTo(cx + 4, by - 20); c.lineTo(cx, by - 11); c.fill();
}
function drawHouse(c, o) {
  const L = o.x * TS, T = o.y * TS, W = o.w * TS, H = o.h * TS;
  c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(L + 4, T + H - 4, W - 4, 8);
  c.fillStyle = "#e9dfc6"; c.fillRect(L + 8, T + 38, W - 16, H - 38);
  c.strokeStyle = "#5b4a36"; c.lineWidth = 3; c.strokeRect(L + 8, T + 38, W - 16, H - 38);
  c.fillStyle = "#5b4a36"; c.fillRect(L + 8, T + 38, 5, H - 38); c.fillRect(L + W - 13, T + 38, 5, H - 38);
  c.fillStyle = "#7a3b2a"; c.fillRect(L + W / 2 - 11, T + H - 30, 22, 30);
  c.fillStyle = "#f2d27a"; c.fillRect(L + 22, T + 54, 16, 14); c.fillRect(L + W - 38, T + 54, 16, 14);
  c.strokeStyle = "#5b4a36"; c.lineWidth = 2; c.strokeRect(L + 22, T + 54, 16, 14); c.strokeRect(L + W - 38, T + 54, 16, 14);
  c.fillStyle = "#3d4a55"; c.beginPath(); c.moveTo(L - 8, T + 46); c.quadraticCurveTo(L + 16, T + 42, L + 22, T + 10); c.lineTo(L + W - 22, T + 10); c.quadraticCurveTo(L + W - 16, T + 42, L + W + 8, T + 46); c.lineTo(L + W - 6, T + 54); c.lineTo(L + 6, T + 54); c.fill();
  c.strokeStyle = "#2b343c"; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(L + 22 + i * (W - 44) / 6, T + 11); c.lineTo(L + 14 + i * (W - 28) / 6, T + 50); c.stroke(); }
  c.fillStyle = "#c0392b"; c.beginPath(); c.arc(L + W - 4, T + 66, 5, 0, 7); c.fill();
}
function drawAltar(c, t, k) {
  const { x, y } = ALTAR, p = .5 + .5 * Math.sin(t * 2);
  const gr = c.createRadialGradient(x, y, 6, x, y, 70 + 18 * p); gr.addColorStop(0, `rgba(255,220,130,${.35 + .25 * k})`); gr.addColorStop(1, "rgba(255,220,130,0)");
  c.fillStyle = gr; c.fillRect(x - 100, y - 100, 200, 200);
  c.fillStyle = "#cfc6b0"; c.beginPath(); c.ellipse(x, y, 46, 28, 0, 0, 7); c.fill();
  c.strokeStyle = "#8a806a"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#e8e0cc"; c.beginPath(); c.ellipse(x, y - 2, 34, 20, 0, 0, 7); c.fill();
  c.save(); c.translate(x, y - 2); c.scale(1, .6); c.rotate(t * .5);
  c.fillStyle = "#1c1c1c"; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill();
  c.fillStyle = "#f4efe0"; c.beginPath(); c.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2); c.arc(0, 7.5, 7.5, Math.PI / 2, -Math.PI / 2, true); c.arc(0, -7.5, 7.5, Math.PI / 2, -Math.PI / 2); c.fill();
  c.restore();
  c.font = "700 11px sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,.7)"; c.fillStyle = "#ffe9bd";
  c.strokeText("Đài Tu Luyện", x, y - 38); c.fillText("Đài Tu Luyện", x, y - 38);
}
function drawPlayerOld(c, t, k) {
  const x = M.x, y = M.y, bob = M.moving ? Math.abs(Math.sin(M.walk * 9)) * 2.2 : Math.sin(t * 2) * .6, nu = S.gender === "nu";
  const gr = c.createRadialGradient(x, y - 16, 4, x, y - 16, 26 + 14 * k); const a = .22 + .1 * Math.sin(t * 3);
  gr.addColorStop(0, `rgba(160,235,220,${a + .15 * k})`); gr.addColorStop(1, "rgba(160,235,220,0)");
  c.fillStyle = gr; c.fillRect(x - 50, y - 70, 100, 100);
  c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(x, y - 1, 9, 4, 0, 0, 7); c.fill();
  const sw = M.moving ? Math.sin(M.walk * 9) * 3 : 0;
  c.fillStyle = "#2b2420"; c.fillRect(x - 5 + sw, y - 5, 4, 5); c.fillRect(x + 1 - sw, y - 5, 4, 5);
  if (!nu && M.fy <= 0) { c.strokeStyle = "#7b5a2e"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, y - 8 - bob); c.lineTo(x + 6, y - 28 - bob); c.stroke(); }
  if (nu && M.fy <= 0) { c.fillStyle = "#1b1714"; c.fillRect(x - 7, y - 30 - bob, 14, 22); }
  c.fillStyle = nu ? "#f3d9e0" : "#e6eef2"; c.beginPath(); c.moveTo(x - 8, y - 4 - bob); c.lineTo(x + 8, y - 4 - bob); c.lineTo(x + 5, y - 21 - bob); c.lineTo(x - 5, y - 21 - bob); c.fill();
  c.strokeStyle = nu ? "#c0607a" : "#2f6f7f"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, y - 12 - bob); c.lineTo(x + 6, y - 12 - bob); c.stroke();
  c.fillStyle = nu ? "#c0607a" : "#2f6f7f"; c.fillRect(x - 7, y - 21 - bob, 14, 3);
  c.fillStyle = "#f1d3b0"; c.beginPath(); c.arc(x, y - 27 - bob, 6, 0, 7); c.fill();
  c.fillStyle = "#1b1714"; c.beginPath(); c.arc(x, y - 28 - bob, 6.3, Math.PI, 0); c.fill();
  c.beginPath(); c.arc(x, y - 35 - bob, 3, 0, 7); c.fill();
  if (nu && M.fy > 0) { c.fillRect(x - 7, y - 29 - bob, 3, 14); c.fillRect(x + 4, y - 29 - bob, 3, 14); }
  if (nu) { c.fillStyle = "#e8c46a"; c.fillRect(x + 1, y - 37 - bob, 5, 2); }
  if (M.fy >= 0) { c.fillStyle = "#1b1714"; const ex = M.fx * 2; c.fillRect(x - 3 + ex, y - 27 - bob, 1.6, 2); c.fillRect(x + 1.5 + ex, y - 27 - bob, 1.6, 2); }
}
// Nam = Kiếm Khách Thủy Mặc (ráp xương từ các mảnh, xem kiem.js); Nữ vẫn dùng hình vẽ cũ.
function drawPlayer(c, t, k) {
  M.now = t;
  if (S.gender === "nu" || !kiemReady()) return drawPlayerOld(c, t, k);
  const x = M.x, y = M.y, a = M.amt || 0;
  const gr = c.createRadialGradient(x, y - 22, 4, x, y - 22, 34 + 14 * k), al = .18 + .08 * Math.sin(t * 3);
  gr.addColorStop(0, `rgba(160,235,220,${al + .15 * k})`); gr.addColorStop(1, "rgba(160,235,220,0)");
  c.fillStyle = gr; c.fillRect(x - 60, y - 80, 120, 110);
  c.fillStyle = "rgba(0,0,0,.24)"; c.beginPath(); c.ellipse(x, y - 1, 11 - 1.5 * a * Math.abs(Math.cos(M.walk * 7)), 4, 0, 0, 7); c.fill();
  let sl = null; if (M.slashT != null) { sl = (t - M.slashT) / .55; if (sl >= 1) { M.slashT = null; sl = null; } }
  drawKiem(c, x, y, M.fx < 0 ? -1 : 1, t, M.walk, sl == null ? a : a * .4, sl);
}

function mapFrame(t) {
  const cv = M.cv; if (!cv || !document.body.contains(cv)) return;
  requestAnimationFrame(mapFrame);
  const ts = t / 1000, dt = Math.min(.05, ts - (M.last || ts)); M.last = ts;
  const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const z = Math.max(1, Math.min(3, ch / (11 * TS))), vw = cw / z, vh = ch / z;
  const camX = vw >= WW ? (WW - vw) / 2 : Math.max(0, Math.min(WW - vw, M.x - vw / 2));
  const camY = vh >= WH ? (WH - vh) / 2 : Math.max(0, Math.min(WH - vh, M.y - 14 - vh / 2));
  M.cam = { x: camX, y: camY, z };
  // di chuyển
  let dx = 0, dy = 0; const K = M.keys;
  if (K.ArrowLeft || K.a) dx -= 1; if (K.ArrowRight || K.d) dx += 1; if (K.ArrowUp || K.w) dy -= 1; if (K.ArrowDown || K.s) dy += 1;
  if (M.wantSlash) { M.wantSlash = false; if (M.slashT == null) M.slashT = ts; }
  const lock = $("story") || !$("panel").classList.contains("hide");
  if (lock) { dx = dy = 0; M.tx = null; }
  else if (dx || dy) { M.tx = null; }
  else if (M.tx != null) { const ex = M.tx - M.x, ey = M.ty - M.y, d = Math.hypot(ex, ey); if (d < 4) M.tx = null; else { dx = ex / d; dy = ey / d; } }
  M.moving = false;
  if (dx || dy) {
    const l = Math.hypot(dx, dy), sp = 100 * dt; dx = dx / l; dy = dy / l;
    const nx = M.x + dx * sp, ny = M.y + dy * sp;
    if (!blocked(nx, M.y)) { if (nx !== M.x) M.moving = true; M.x = nx; }
    if (!blocked(M.x, ny)) { if (ny !== M.y) M.moving = true; M.y = ny; }
    if (Math.abs(dx) > .2) M.fx = Math.sign(dx); if (Math.abs(dy) > .2) M.fy = Math.sign(dy); else if (Math.abs(dx) > .5) M.fy = 0;
    if (M.moving) M.walk += dt;
  }
  M.amt = (M.amt || 0) + ((M.moving ? 1 : 0) - (M.amt || 0)) * Math.min(1, dt * 10);
  if (S.started && Math.floor(ts) !== M.sv) { M.sv = Math.floor(ts); S.pos = [Math.round(M.x), Math.round(M.y)]; }
  // vẽ
  const c = cv.getContext("2d"), k = S.started ? (Math.min(1, S.qi / need()) || 0) : 0;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#1d2a1a"; c.fillRect(0, 0, cw, ch);
  c.scale(z, z); c.translate(-camX, -camY);
  c.drawImage(MAPD.ground, 0, 0);
  drawAltar(c, ts, k);
  if (M.tx != null) { c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; c.beginPath(); c.ellipse(M.tx, M.ty, 9 + Math.sin(ts * 8) * 2, 5, 0, 0, 7); c.stroke(); }
  const vis = MAPD.objs.filter(o => o.by > camY - 20 && o.by < camY + vh + 140 && o.x * TS > camX - 150 && o.x * TS < camX + vw + 50);
  const list = vis.concat([{ t: "me", by: M.y }]).sort((a, b) => a.by - b.by);
  list.forEach(o => o.t === "tree" ? drawTree(c, o, ts) : o.t === "rock" ? drawRock(c, o) : o.t === "house" ? drawHouse(c, o) : drawPlayer(c, ts, k));
}
function setTarget(e) {
  const { x, y, z } = M.cam; M.tx = Math.max(TS, Math.min(WW - TS, x + e.offsetX / z)); M.ty = Math.max(TS, Math.min(WH - TS, y + e.offsetY / z));
}
let mapKeysBound = false;
function initMap() {
  const cv = $("map"); if (!cv) return; M.cv = cv; M.last = 0; M.tx = null;
  if (S.pos) { M.x = S.pos[0]; M.y = S.pos[1]; if (blocked(M.x, M.y)) { M.x = 30 * TS; M.y = 23.5 * TS; } } else { M.x = 30 * TS; M.y = 23.5 * TS; }
  cv.addEventListener("pointerdown", e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    M.down = true; setTarget(e);
    if (S.gender !== "nu" && Math.hypot(M.tx - M.x, M.ty - M.y + 20) < 22) { M.tx = null; M.wantSlash = true; return; }
    if (Math.hypot(M.tx - ALTAR.x, M.ty - ALTAR.y) < 40 && Math.hypot(M.x - ALTAR.x, M.y - ALTAR.y) < 110) { M.tx = null; openPanel(); }
  });
  cv.addEventListener("pointermove", e => { if (M.down) setTarget(e); });
  ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => M.down = false));
  if (!mapKeysBound) {
    mapKeysBound = true;
    const norm = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
    addEventListener("keydown", e => { const k = norm(e); if ((k === " " || k === "j") && $("map") && S.gender !== "nu") { M.wantSlash = true; e.preventDefault(); } if ("wasd".includes(k) && k.length === 1 || k.startsWith("Arrow")) { M.keys[k] = true; if (k.startsWith("Arrow") && $("map")) e.preventDefault(); } });
    addEventListener("keyup", e => { delete M.keys[norm(e)]; });
  }
  requestAnimationFrame(mapFrame);
}
