// Thế giới: 2 bản đồ tranh thủy mặc. Chạm/giữ ngón tay để di chuyển, hoặc phím mũi tên / WASD.
// Map 1 = Thảo Nguyên (chỗ đặt trấn/nhà sau này). Đi hết sang mép phải Map 1 -> qua Map 2 = Hoang Mạc.
// Phím B: bật/tắt hiển thị vùng chắn (đỏ) và lối đi (xanh) để chỉnh số liệu bên dưới.
const TS = 32, WW = 1920, WH = 1080;
// Góc nhìn: số ô nhìn thấy theo chiều dọc. Càng lớn = camera càng cao, thấy rộng hơn (đánh boss). Cũ: 11.
const VIEW_TILES = 18;
const ALTAR = { x: 960, y: 610 };
// Vùng chắn: ["r",x,y,w,h] chữ nhật · ["e",cx,cy,rx,ry] elip · ["s",x1,y1,x2,y2,bán kính] đoạn thẳng dày (dòng sông)
const MAPS = {
  1: {
    img: MAP_IMG.map1, name: "Thảo Nguyên", spawn: [1780, 570], altar: true,
    blocks: [
      ["r", 0, 0, 1920, 245], ["r", 0, 0, 700, 330], ["r", 1000, 0, 560, 295], ["r", 1560, 190, 360, 300],
      ["s", 0, 580, 120, 548, 34], ["s", 120, 548, 250, 520, 34], ["s", 250, 520, 300, 470, 34], ["s", 300, 470, 380, 392, 32],
      ["s", 380, 392, 560, 335, 30], ["s", 560, 335, 640, 300, 28], ["s", 640, 300, 700, 252, 26], ["s", 700, 252, 830, 232, 24],
      ["e", 150, 385, 85, 115], ["e", 255, 545, 55, 28], ["e", 1290, 265, 40, 45],
      ["r", 0, 700, 330, 380], ["e", 430, 975, 95, 105], ["r", 1620, 660, 300, 420], ["e", 1500, 985, 75, 75], ["e", 1710, 482, 55, 30],
      ["r", 0, 1030, 1920, 50],
    ],
    exits: [{ r: [1862, 480, 58, 180], to: 2, at: [150, 500], label: "Hoang Mạc ›", lx: 1790, ly: 560 }],
  },
  2: {
    img: MAP_IMG.map2, name: "Hoang Mạc", spawn: [150, 500],
    blocks: [
      ["r", 0, 0, 300, 462], ["r", 0, 0, 640, 115], ["e", 500, 175, 150, 100], ["r", 1050, 0, 640, 250], ["e", 1330, 235, 170, 60],
      ["r", 1790, 110, 130, 390], ["e", 1700, 410, 110, 70], ["r", 1760, 640, 160, 440], ["e", 1700, 780, 110, 100],
      ["r", 1370, 935, 390, 145], ["r", 500, 905, 260, 175], ["e", 800, 985, 70, 100],
      ["r", 0, 542, 230, 340], ["e", 180, 860, 100, 70], ["r", 0, 880, 330, 200], ["r", 0, 1030, 1920, 50],
    ],
    exits: [{ r: [0, 462, 44, 80], to: 1, at: [1780, 570], label: "‹ Thảo Nguyên", lx: 110, ly: 505 }],
  },
};
Object.values(MAPS).forEach(mp => { mp.im = new Image(); mp.im.src = mp.img; });
const hitShape = (s, x, y) => s[0] === "r" ? x >= s[1] && x <= s[1] + s[3] && y >= s[2] && y <= s[2] + s[4]
  : s[0] === "e" ? ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1
  : (() => { const dx = s[3] - s[1], dy = s[4] - s[2], l2 = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((x - s[1]) * dx + (y - s[2]) * dy) / l2)); return Math.hypot(x - s[1] - u * dx, y - s[2] - u * dy) <= s[5]; })();

const M = { map: 1, x: 0, y: 0, fx: 0, fy: 1, walk: 0, moving: false, keys: {}, tx: null, ty: null, down: false, cam: { x: 0, y: 0, z: 1 }, run: 0, cv: null, fade: null, fa: 0, ax: 0, ay: 1, vx: 0, vy: 0, fxs: [], dash: null };
const curMap = () => MAPS[M.map];
const solidAt = (px, py) => {
  if (px < 14 || py < 14 || px > WW - 14 || py > WH - 14) return true;
  return curMap().blocks.some(s => hitShape(s, px, py));
};
const blocked = (x, y) => solidAt(x - 7, y - 4) || solidAt(x + 7, y - 4) || solidAt(x - 7, y) || solidAt(x + 7, y);
const inRect = (r, x, y) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];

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
// Nhân vật: tạm là quả cầu linh khí (placeholder) — chờ khung nhân vật mới. Thay thân hàm này khi có sprite mới.
function drawPlayer(c, t, k) {
  if (M.castAt) { // hiệu ứng thi triển skill: vòng linh khí lan ra dưới chân + quầng sáng quanh người
    const p = (Date.now() - M.castAt) / 900;
    if (p < 1) {
      const col = M.castCol || "#ffe9bd", e = 1 - p;
      c.save(); c.globalAlpha = e * .9; c.strokeStyle = col; c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(M.x, M.y - 1, 8 + 26 * p, 3 + 9 * p, 0, 0, 7); c.stroke();
      c.globalAlpha = e * .35; c.fillStyle = col; c.beginPath(); c.ellipse(M.x, M.y - 34, 16 + 6 * p, 40 - 6 * p, 0, 0, 7); c.fill(); c.restore();
    } else M.castAt = 0;
  }
  if (typeof drawNu === "function" && drawNu(c, t)) return; // nhân vật nữ 18 mảnh (nu.js); chưa nạp xong ảnh thì vẽ quả cầu tạm
  const x = M.x, y = M.y, a = M.amt || 0, bob = a ? Math.abs(Math.sin(M.walk * 9)) * 3 : Math.sin(t * 2) * 1;
  c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(x, y - 1, 11 - bob * .5, 4, 0, 0, 7); c.fill();
  const gr = c.createRadialGradient(x, y - 16 - bob, 2, x, y - 16 - bob, 15 + 6 * k);
  gr.addColorStop(0, "rgba(240,255,250,1)"); gr.addColorStop(.5, "rgba(130,215,200,.95)"); gr.addColorStop(1, "rgba(70,160,150,0)");
  c.fillStyle = gr; c.beginPath(); c.arc(x, y - 16 - bob, 15 + 6 * k, 0, 7); c.fill();
}
// Hiệu ứng chiến đấu: đánh thường (vệt chém), lướt (vệt mờ), kiếm khí (nguyệt kiếm bay), hộ thể (vòng sáng)
function mapFx(id, col) {
  const n = Math.hypot(M.ax, M.ay) || 1, ax = M.ax / n, ay = M.ay / n, t = Date.now(), f = { k: id, t, x: M.x, y: M.y, ax, ay, col: col || "#ffe9bd" };
  if (id === "atk") f.d = .22; else if (id === "dash") { f.d = .35; M.dash = { t: 0, ax, ay }; } else if (id === "kiem") f.d = .6; else if (id === "hoa") f.d = .7; else if (id === "ho") f.d = 3; else return;
  M.fxs.push(f);
}
function drawFx(c) {
  if (M.aim) { const q = M.aim, y0 = M.y - 20, x1 = M.x + q.x * q.range, y1 = y0 + q.y * q.range, h = Math.atan2(q.y, q.x);
    c.save(); c.lineCap = "round"; c.strokeStyle = q.col; c.fillStyle = q.col; c.globalAlpha = .85; c.lineWidth = 3; c.setLineDash([9, 7]);
    c.beginPath(); c.moveTo(M.x, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 12 * Math.cos(h - .5), y1 - 12 * Math.sin(h - .5)); c.lineTo(x1 - 12 * Math.cos(h + .5), y1 - 12 * Math.sin(h + .5)); c.closePath(); c.fill(); c.restore(); }
  const now = Date.now(); M.fxs = M.fxs.filter(f => now - f.t < f.d * 1000);
  M.fxs.forEach(f => {
    const p = (now - f.t) / (f.d * 1000), e = 1 - p, ang = Math.atan2(f.ay, f.ax); c.save(); c.lineCap = "round";
    if (f.k === "atk") { c.translate(M.x, M.y - 20); c.rotate(ang); c.globalAlpha = e; c.strokeStyle = "#fff7e2"; c.lineWidth = 1 + 5 * e; c.beginPath(); c.arc(0, 0, 30, -1.15, -1.15 + 2.3 * Math.min(1, p * 2.5)); c.stroke(); }
    else if (f.k === "dash") { c.globalAlpha = e * .45; c.strokeStyle = "#ffe9bd"; c.lineWidth = 12 * e + 2; c.beginPath(); c.moveTo(f.x, f.y - 16); c.lineTo(M.x, M.y - 16); c.stroke(); }
    else if (f.k === "kiem") { c.translate(f.x + f.ax * 280 * p, f.y - 20 + f.ay * 280 * p); c.rotate(ang); c.globalAlpha = Math.min(1, e * 1.6); c.strokeStyle = f.col; c.lineWidth = 9; c.globalAlpha *= .3; c.beginPath(); c.arc(-14, 0, 22, -.95, .95); c.stroke(); c.globalAlpha /= .3; c.lineWidth = 4; c.beginPath(); c.arc(-14, 0, 22, -.95, .95); c.stroke(); }
    else if (f.k === "hoa") { const q = Math.min(1, p * 1.25), x = f.x + f.ax * 260 * q, y = f.y - 20 + f.ay * 260 * q, r = 9 + 4 * Math.sin(now / 50); c.globalAlpha = Math.min(1, e * 2.5); c.fillStyle = "rgba(255,120,40,.35)"; c.beginPath(); c.arc(x, y, r + 7, 0, 7); c.fill(); c.fillStyle = "#ffb347"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "#fff2c0"; c.beginPath(); c.arc(x, y, r * .45, 0, 7); c.fill(); }
    else if (f.k === "ho") { c.globalAlpha = Math.min(1, e * 5) * (.5 + .2 * Math.sin(now / 110)); c.strokeStyle = f.col; c.fillStyle = f.col; c.lineWidth = 2.5; c.beginPath(); c.ellipse(M.x, M.y - 22, 24, 34, 0, 0, 7); c.stroke(); c.globalAlpha *= .22; c.fill(); }
    c.restore();
  });
}
function drawExits(c, t) {
  curMap().exits.forEach(e => {
    const [x, y, w, h] = e.r, p = .5 + .5 * Math.sin(t * 3), edge = x > 0 ? WW : 0;
    const g = c.createLinearGradient(edge, 0, edge + (x > 0 ? -140 : 140), 0);
    g.addColorStop(0, `rgba(255,226,140,${.28 + .18 * p})`); g.addColorStop(1, "rgba(255,226,140,0)");
    c.fillStyle = g; c.fillRect(x > 0 ? WW - 140 : 0, y - 20, 140, h + 40);
    c.font = "700 14px sans-serif"; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "rgba(40,28,12,.75)"; c.fillStyle = "#ffe9bd";
    c.strokeText(e.label, e.lx, e.ly - 56 + Math.sin(t * 3) * 2); c.fillText(e.label, e.lx, e.ly - 56 + Math.sin(t * 3) * 2);
  });
}
function mapFrame(t) {
  const cv = M.cv; if (!cv || !document.body.contains(cv)) return;
  requestAnimationFrame(mapFrame);
  const ts = t / 1000, dt = Math.min(.1, ts - (M.last || ts)); M.last = ts;
  const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return;
  const dpr = Math.min(1.25, window.devicePixelRatio || 1);
  if (UI.panel && !M.fade && cv.width > 300) return; // bảng đang che bản đồ: khỏi vẽ lại
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const z = Math.max(.5, Math.min(3, ch / (VIEW_TILES * TS))), vw = cw / z, vh = ch / z;
  const camX = vw >= WW ? (WW - vw) / 2 : Math.max(0, Math.min(WW - vw, M.x - vw / 2));
  const camY = vh >= WH ? (WH - vh) / 2 : Math.max(0, Math.min(WH - vh, M.y - 30 - vh / 2));
  const snap = v => Math.round(v * z * dpr) / (z * dpr), cx0 = snap(camX), cy0 = snap(camY);
  M.cam = { x: cx0, y: cy0, z };
  // chuyển map: tối dần -> đổi map -> sáng dần
  if (M.fade) {
    M.fade.t += dt; M.fa = Math.min(1, M.fade.t / .3);
    if (M.fade.t >= .3 && !M.fade.done) { M.fade.done = true; M.map = M.fade.to; KL.phas = []; KL.atk = null; M.x = M.fade.at[0]; M.y = M.fade.at[1]; M.tx = null; S.map = M.map; hudLoc(); }
    if (M.fade.t >= .3) { M.fa = Math.max(0, 1 - (M.fade.t - .3) / .35); if (M.fade.t >= .65) { M.fade = null; M.fa = 0; } }
  }
  // di chuyển
  let dx = 0, dy = 0, spd = 1; const K = M.keys;
  if (K.ArrowLeft || K.a) dx -= 1; if (K.ArrowRight || K.d) dx += 1; if (K.ArrowUp || K.w) dy -= 1; if (K.ArrowDown || K.s) dy += 1;
  const lock = $("story") || !$("panel").classList.contains("hide") || M.fade || UI.set || EDIT.on;
  if (lock) { dx = dy = 0; M.tx = null; }
  else if (dx || dy) { M.tx = null; }
  else if (M.joy && M.joy.m > 0) { dx = M.joy.x; dy = M.joy.y; spd = Math.min(1, M.joy.m); M.tx = null; }
  else if (M.tx != null) { const ex = M.tx - M.x, ey = M.ty - M.y, d = Math.hypot(ex, ey); if (d < 4) M.tx = null; else { dx = ex / d; dy = ey / d; } }
  M.moving = false;
  let tvx = 0, tvy = 0;
  if (dx || dy) { const l = Math.hypot(dx, dy); tvx = dx / l * 130 * spd; tvy = dy / l * 130 * spd; M.ax = dx / l; M.ay = dy / l; }
  if (M.dash) { // đang lướt: lao nhanh theo hướng đã chọn, vẫn bị vùng chắn cản
    const d = M.dash; d.t += dt;
    if (lock || d.t >= .18) M.dash = null; else { tvx = d.ax * 520; tvy = d.ay * 520; M.vx = tvx; M.vy = tvy; M.tx = null; }
  }
  if (!M.dash) { const k = 1 - Math.exp(-dt * (tvx || tvy ? 16 : 22)); M.vx += (tvx - M.vx) * k; M.vy += (tvy - M.vy) * k; if (Math.abs(M.vx) < 1 && !tvx) M.vx = 0; if (Math.abs(M.vy) < 1 && !tvy) M.vy = 0; }
  if (M.vx || M.vy) {
    const nx = M.x + M.vx * dt, ny = M.y + M.vy * dt;
    if (!blocked(nx, M.y)) { if (nx !== M.x) M.moving = true; M.x = nx; } else M.vx = 0;
    if (!blocked(M.x, ny)) { if (ny !== M.y) M.moving = true; M.y = ny; } else M.vy = 0;
    if (Math.abs(M.vx) > 26) M.fx = Math.sign(M.vx); if (Math.abs(M.vy) > 26) M.fy = Math.sign(M.vy); else if (Math.abs(M.vx) > 60) M.fy = 0;
    if (M.moving) M.walk += dt * Math.min(1.4, Math.hypot(M.vx, M.vy) / 130 + .2);
  }
  M.amt = (M.amt || 0) + ((M.moving ? 1 : 0) - (M.amt || 0)) * Math.min(1, dt * 10);
  if (!M.fade) { const ex = curMap().exits.find(e => inRect(e.r, M.x, M.y)); if (ex) M.fade = { t: 0, to: ex.to, at: ex.at }; }
  if (S.started && Math.floor(ts) !== M.sv) { M.sv = Math.floor(ts); S.pos = [Math.round(M.x), Math.round(M.y)]; S.map = M.map; }
  // vẽ
  const mp = curMap(), c = cv.getContext("2d"), k = S.started ? (Math.min(1, S.qi / need()) || 0) : 0;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#d8c9a8"; c.fillRect(0, 0, cw, ch);
  const [shx, shy] = klShake(); c.scale(z, z); c.translate(-cx0 + shx, -cy0 + shy);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "low";
  if (mp.im.complete && mp.im.naturalWidth) { const x0 = Math.max(0, camX), y0 = Math.max(0, camY), x1 = Math.min(WW, camX + vw), y1 = Math.min(WH, camY + vh); c.drawImage(mp.im, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); } // chỉ vẽ phần đang nhìn thấy
  drawExits(c, ts);
  if (mp.altar) drawAltar(c, ts, k);
  if (M.tx != null) { c.strokeStyle = "rgba(60,40,20,.7)"; c.lineWidth = 2; c.beginPath(); c.ellipse(M.tx, M.ty, 9 + Math.sin(ts * 8) * 2, 5, 0, 0, 7); c.stroke(); }
  klDrawBack(c); drawPlayer(c, ts, k); klDrawFront(c); drawFx(c);
  if (M.dbg) {
    c.fillStyle = "rgba(220,30,30,.35)"; c.strokeStyle = "rgba(220,30,30,.9)"; c.lineWidth = 2;
    mp.blocks.forEach(s => { c.beginPath(); if (s[0] === "r") c.rect(s[1], s[2], s[3], s[4]); else if (s[0] === "e") c.ellipse(s[1], s[2], s[3], s[4], 0, 0, 7); else { c.lineCap = "round"; c.lineWidth = s[5] * 2; c.moveTo(s[1], s[2]); c.lineTo(s[3], s[4]); c.stroke(); c.lineWidth = 2; return; } c.fill(); c.stroke(); });
    c.fillStyle = "rgba(30,200,60,.35)"; mp.exits.forEach(e => c.fillRect(...e.r));
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (M.fa > 0) { c.fillStyle = `rgba(20,14,8,${M.fa})`; c.fillRect(0, 0, cw, ch); }
}
function hudLoc() { const e = $("h-loc"); if (e) e.textContent = `${curMap().name} · Cần điều khiển hoặc chạm để di chuyển`; }
function setTarget(e) {
  const { x, y, z } = M.cam; M.tx = Math.max(16, Math.min(WW - 16, x + e.offsetX / z)); M.ty = Math.max(16, Math.min(WH - 16, y + e.offsetY / z));
}
let mapKeysBound = false;
function initMap() {
  const cv = $("map"); if (!cv) return; M.cv = cv; M.last = 0; M.tx = null; M.fade = null; M.fa = 0; M.dash = null; M.vx = M.vy = 0; M.fxs = []; klReset();
  M.map = MAPS[S.map] ? S.map : 1; const sp = curMap().spawn;
  if (S.pos && S.map === M.map) { M.x = S.pos[0]; M.y = S.pos[1]; if (blocked(M.x, M.y)) { M.x = sp[0]; M.y = sp[1]; } } else { M.x = sp[0]; M.y = sp[1]; }
  S.map = M.map; hudLoc();
  const joy = $("joy"), knob = $("joyk");
  if (joy) {
    const upd = e => {
      const R = joy.clientWidth / 2, vx = e.offsetX - R, vy = e.offsetY - R, l = Math.hypot(vx, vy) || 1, m = Math.min(1, l / R);
      M.joy = m < .12 ? { x: 0, y: 0, m: 0 } : { x: vx / l, y: vy / l, m };
      knob.style.transform = `translate(${vx / l * Math.min(l, R) * .6}px,${vy / l * Math.min(l, R) * .6}px)`;
    };
    joy.addEventListener("pointerdown", e => { if (EDIT.on || UI.set) return; e.preventDefault(); e.stopPropagation(); try { joy.setPointerCapture(e.pointerId); } catch (_) {} M.joyId = e.pointerId; upd(e); });
    joy.addEventListener("pointermove", e => { if (M.joyId === e.pointerId) upd(e); });
    ["pointerup", "pointercancel"].forEach(n => joy.addEventListener(n, e => { if (M.joyId !== e.pointerId) return; M.joyId = null; M.joy = null; knob.style.transform = ""; }));
  }
  cv.addEventListener("pointerdown", e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    M.down = true; setTarget(e);
    if (curMap().altar && Math.hypot(M.tx - ALTAR.x, M.ty - ALTAR.y) < 40 && Math.hypot(M.x - ALTAR.x, M.y - ALTAR.y) < 110) { M.tx = null; openPanel(); }
  });
  cv.addEventListener("pointermove", e => { if (M.down) setTarget(e); });
  ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => M.down = false));
  if (!mapKeysBound) {
    mapKeysBound = true;
    const norm = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
    addEventListener("keydown", e => { const k = norm(e);
      if (k === "b") M.dbg = !M.dbg;
      if ("wasd".includes(k) && k.length === 1 || k.startsWith("Arrow")) { M.keys[k] = true; if (k.startsWith("Arrow") && $("map")) e.preventDefault(); } });
    addEventListener("keyup", e => { delete M.keys[norm(e)]; });
  }
  requestAnimationFrame(mapFrame);
}
