// Thế giới: 1 bản đồ thôn (ảnh PNG riêng: map1.png). Chạm/giữ ngón tay để di chuyển, hoặc phím mũi tên / WASD.
// Nhà đá + lối đi lát đá nối từ Đài Tu Luyện ra 3 nhà. Thêm map mới: thêm mục vào MAPS.
// Phím B: bật/tắt hiển thị vùng chắn (đỏ) và lối đi (xanh) để chỉnh số liệu bên dưới.
const RS = .6, R = v => Math.round(v * RS), RB = a => [a[0], ...a.slice(1).map(R)]; // thu nhỏ phòng
const TS = 32; let WW = 3200, WH = 1800; // kích thước map đang chơi (mỗi map có w,h riêng)
// Góc nhìn: số ô nhìn thấy theo chiều dọc. Càng lớn = camera càng cao, thấy rộng hơn (đánh boss). Cũ: 11.
const VIEW_TILES = 20;
const ALTAR = { x: 1600, y: 1020 };
// Vùng chắn: ["r",x,y,w,h] chữ nhật · ["e",cx,cy,rx,ry] elip · ["s",x1,y1,x2,y2,bán kính] đoạn thẳng dày (dòng sông)
const MAPS = {
  1: {
    img: "map1.png", w: 3200, h: 1800, bg: "#b2b68c", name: "Thôn Thanh Khê", spawn: [1600, 1140], altar: true,
    blocks: [
      // viền bản đồ
      ["r", 0, 0, 3200, 60], ["r", 0, 1740, 3200, 60], ["r", 0, 0, 60, 1800], ["r", 3140, 0, 60, 1800],
      // thân 3 ngôi nhà (chỉ chặn phần tường; thềm, mái hiên hai bên và phía sau nhà đều đi lại được, mái che nhân vật)
      // mỗi nhà: 2 mảng tường + đoạn sau cửa; chừa lối đúng cửa (rộng 110) để đi thẳng lên vào phòng
      ["r", 425, 440, 160, 230], ["r", 695, 440, 160, 230], ["r", 585, 440, 110, 160],
      // nhà giữa & nhà phải: bít kín cả cửa, không vào được (chỉ còn nhà bên trái)
      ["r", 2345, 440, 430, 230],
      ["r", 1385, 320, 430, 230],
    ],
    // Vật thể vẽ theo chiều sâu: đứng trước (y lớn hơn sy) thì nhân vật đè lên nhà, đứng sau thì nhà che nhân vật.
    objs: [
      { img: "house.png", x: 640, y: 740, w: 640, h: 472, sy: 670 },
      { img: "house.png", x: 2560, y: 740, w: 640, h: 472, sy: 670 },
      { img: "house.png", x: 1600, y: 620, w: 640, h: 472, sy: 550 },
    ],
    // Đi thẳng vào cửa là vào phòng
    exits: [
      { r: [585, 610, 110, 60], fn: () => enterRoom(640, 700), noglow: true },
    ],
    // Điểm tương tác: x,y = chỗ chạm; px,py = chỗ nhân vật đứng để dùng; fn = việc làm
    acts: [
      { x: 640, y: 610, r: 120, px: 640, py: 650, fn: () => enterRoom(640, 700) },
    ],
  },
  2: { // Tĩnh thất: phòng tu luyện, thu nhỏ theo RS (nhân vật giữ nguyên cỡ). Cửa ở giữa tường trên: vào từ cửa, ra cũng bằng cửa.
    img: "room.png", sc: RS, w: R(1200), h: R(700), bg: "#1e1812", name: "Tĩnh thất", spawn: [R(600), R(335)], walkIn: [R(600), R(420)],
    blocks: [
      ["r", 0, 0, 545, 305], ["r", 655, 0, 545, 305], ["r", 545, 0, 110, 282], // tường trên, chừa đúng khung cửa (x 545-655)
      ["r", 0, 0, 203, 700], ["r", 997, 0, 203, 700], ["r", 0, 640, 1200, 60],
      ["e", 600, 470, 62, 20], // chân bồ đoàn
    ].map(RB),
    exits: [{ r: [550, 284, 100, 22].map(R), to: 1, at: () => M.back || [640, 700], noglow: true }],
    objs: [{ img: "bodoan.png", x: R(600), y: R(490), w: R(150), h: R(147), sy: R(470) }],
    acts: [{ x: R(600), y: R(425), r: R(90), px: R(725), py: R(515), label: "Bồ đoàn · Nhập định", ly: R(345), med: true, fn: () => startMed() }],
  },
};
// vào nhà: nhớ cửa để ra đúng chỗ
const enterRoom = (bx, by) => { if (M.fade) return; M.back = [bx, by]; M.fade = { t: 0, to: 2, at: MAPS[2].spawn, walk: MAPS[2].walkIn }; };
const applyMapSize = () => { WW = curMap().w || 3200; WH = curMap().h || 1800; };
const OBJ_IMG = {};
Object.values(MAPS).forEach(mp => { mp.im = new Image(); mp.im.src = mp.img; (mp.objs || []).forEach(o => { o.im = OBJ_IMG[o.img] || (OBJ_IMG[o.img] = Object.assign(new Image(), { src: o.img })); }); });
const drawObjs = (c, mp, front) => (mp.objs || []).forEach(o => { if ((o.sy > M.y) === front && o.im.complete && o.im.naturalWidth) c.drawImage(o.im, o.x - o.w / 2, o.y - o.h, o.w, o.h); });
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
// Nhãn điểm tương tác (hiện khi nhân vật đứng gần)
function drawActs(c, t) {
  (curMap().acts || []).forEach(a => {
    if (M.med || !a.label || Math.hypot(M.x - a.px, M.y - a.py) > 260) return;
    const y = a.ly + Math.sin(t * 3) * 2;
    c.font = "700 14px sans-serif"; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "rgba(40,28,12,.75)"; c.fillStyle = "#ffe9bd";
    c.strokeText(a.label, a.x, y); c.fillText(a.label, a.x, y);
  });
}
const actNear = () => (curMap().acts || []).find(a => Math.hypot(M.x - a.px, M.y - a.py) < 70);
function runAct(a) { M.pend = null; M.tx = null; M.vx = M.vy = 0; a.fn(); }
function drawExits(c, t) {
  curMap().exits.forEach(e => {
    const [x, y, w, h] = e.r, p = .5 + .5 * Math.sin(t * 3), edge = x > 0 ? WW : 0;
    if (!e.noglow) {
      const g = c.createLinearGradient(edge, 0, edge + (x > 0 ? -140 : 140), 0);
      g.addColorStop(0, `rgba(255,226,140,${.28 + .18 * p})`); g.addColorStop(1, "rgba(255,226,140,0)");
      c.fillStyle = g; c.fillRect(x > 0 ? WW - 140 : 0, y - 20, 140, h + 40);
    }
    if (!e.label) return;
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
    if (M.fade.t >= .3 && !M.fade.done) { M.fade.done = true; M.map = M.fade.to; applyMapSize(); M.pend = null; KL.phas = []; KL.atk = null; M.x = M.fade.at[0]; M.y = M.fade.at[1]; M.tx = null; S.map = M.map; hudLoc(); }
    if (M.fade.t >= .3) { M.fa = Math.max(0, 1 - (M.fade.t - .3) / .35); if (M.fade.t >= .65) { const w = M.fade.walk; M.fade = null; M.fa = 0; if (w) { M.tx = w[0]; M.ty = w[1]; } } }
  }
  // di chuyển
  let dx = 0, dy = 0, spd = 1; const K = M.keys;
  if (K.ArrowLeft || K.a) dx -= 1; if (K.ArrowRight || K.d) dx += 1; if (K.ArrowUp || K.w) dy -= 1; if (K.ArrowDown || K.s) dy += 1;
  const lock = $("story") || !$("panel").classList.contains("hide") || M.fade || UI.set || EDIT.on || M.med;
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
  if (!M.fade) { const ex = curMap().exits.find(e => inRect(e.r, M.x, M.y)); if (ex) { if (ex.fn) ex.fn(); else M.fade = { t: 0, to: ex.to, at: typeof ex.at === "function" ? ex.at() : ex.at }; } }
  if (M.pend && !M.fade) { if ((M.joy && M.joy.m > 0) || Object.keys(M.keys).length || lock) M.pend = null; else if (Math.hypot(M.x - M.pend.px, M.y - M.pend.py) < 40) runAct(M.pend); }
  if (S.started && Math.floor(ts) !== M.sv) { M.sv = Math.floor(ts); S.pos = [Math.round(M.x), Math.round(M.y)]; S.map = M.map; }
  // vẽ
  const mp = curMap(), c = cv.getContext("2d"), k = S.started ? (Math.min(1, S.qi / need()) || 0) : 0;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = mp.bg || "#d8c9a8"; c.fillRect(0, 0, cw, ch);
  const [shx, shy] = klShake(); c.scale(z, z); c.translate(-cx0 + shx, -cy0 + shy);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "low";
  if (mp.im.complete && mp.im.naturalWidth) { const x0 = Math.max(0, camX), y0 = Math.max(0, camY), x1 = Math.min(WW, camX + vw), y1 = Math.min(WH, camY + vh); const q = mp.sc || 1; c.drawImage(mp.im, x0 / q, y0 / q, (x1 - x0) / q, (y1 - y0) / q, x0, y0, x1 - x0, y1 - y0); } // chỉ vẽ phần đang nhìn thấy
  drawExits(c, ts);
  if (mp.altar) drawAltar(c, ts, k);
  if (M.tx != null) { c.strokeStyle = "rgba(60,40,20,.7)"; c.lineWidth = 2; c.beginPath(); c.ellipse(M.tx, M.ty, 9 + Math.sin(ts * 8) * 2, 5, 0, 0, 7); c.stroke(); }
  drawObjs(c, mp, false); klDrawBack(c); drawPlayer(c, ts, k); klDrawFront(c); drawFx(c); drawObjs(c, mp, true); drawActs(c, ts); if (M.med) drawMed(c, ts);
  if (M.dbg) {
    c.fillStyle = "rgba(220,30,30,.35)"; c.strokeStyle = "rgba(220,30,30,.9)"; c.lineWidth = 2;
    mp.blocks.forEach(s => { c.beginPath(); if (s[0] === "r") c.rect(s[1], s[2], s[3], s[4]); else if (s[0] === "e") c.ellipse(s[1], s[2], s[3], s[4], 0, 0, 7); else { c.lineCap = "round"; c.lineWidth = s[5] * 2; c.moveTo(s[1], s[2]); c.lineTo(s[3], s[4]); c.stroke(); c.lineWidth = 2; return; } c.fill(); c.stroke(); });
    c.fillStyle = "rgba(30,200,60,.35)"; mp.exits.forEach(e => c.fillRect(...e.r));
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  medUi(cx0, cy0, z);
  if (M.fa > 0) { c.fillStyle = `rgba(20,14,8,${M.fa})`; c.fillRect(0, 0, cw, ch); }
}

// ===== Nhập định ở bồ đoàn: màn hình tối lại, tốc độ tu luyện nhân MED_X =====
const MED_X = 3;
function startMed() {
  if (M.med || M.fade) return; const a = (curMap().acts || []).find(q => q.med); if (!a) return;
  M.med = true; M.tx = null; M.pend = null; M.vx = M.vy = 0; M.joy = null; M.x = a.px; M.y = a.py; M.fx = -1; M.fy = 0; M.moving = false;
  const k = $("joyk"); if (k) k.style.transform = ""; medOv(true);
}
function stopMed() { if (!M.med) return; M.med = false; medOv(false); }
function medOv(on) {
  let o = $("medov");
  if (!o) { const mv = $("mapview"); if (!mv) return;
    mv.insertAdjacentHTML("beforeend", '<div id="medov" class="medov"><div class="medt"><b>Nhập định tu luyện</b><span id="med-spd"></span><div class="mini"><i id="med-fill"></i></div><span id="med-qi"></span><em>Chạm màn hình để xuất định</em></div></div><button id="medbtn" class="medbtn">🧘 Nhập định</button>');
    o = $("medov"); o.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); stopMed(); });
    $("medbtn").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); startMed(); }); }
  o.classList.toggle("on", !!on); if (on) medTxt();
}
function medTxt() {
  const n = need(), s = $("med-spd"); if (!s) return;
  s.textContent = `Tốc độ ${(speed() * MED_X).toFixed(1)} / giây (×${MED_X})`;
  $("med-qi").textContent = `Tu vi ${Math.floor(S.qi)} / ${n}`; $("med-fill").style.width = 100 * Math.min(1, S.qi / n) + "%";
}
function medUi(cx0, cy0, z) {
  const o = $("medov"), b = $("medbtn");
  if (b) { const a = actNear(); b.classList.toggle("on", !!(a && a.med && !M.med && !M.fade && !UI.panel)); }
  if (!o || !M.med) return;
  o.style.setProperty("--mx", (M.x - cx0) * z + "px"); o.style.setProperty("--my", (M.y - 22 - cy0) * z + "px");
  if (Math.floor(Date.now() / 250) !== M.medT) { M.medT = Math.floor(Date.now() / 250); medTxt(); }
}
function drawMed(c, t) {
  const x = M.x, y = M.y, p = .5 + .5 * Math.sin(t * 2.2);
  const g = c.createRadialGradient(x, y - 18, 4, x, y - 18, 54 + 10 * p); g.addColorStop(0, `rgba(190,255,235,${.45 + .15 * p})`); g.addColorStop(1, "rgba(120,220,200,0)");
  c.fillStyle = g; c.fillRect(x - 70, y - 90, 140, 130);
  for (let i = 0; i < 16; i++) { const ph = (t * .3 + i / 16) % 1, px = x + Math.sin(i * 7.3 + t * .9) * 24 * (1 - ph * .3), py = y - 4 - ph * 78;
    c.globalAlpha = Math.sin(ph * Math.PI) * .85; c.fillStyle = "#c8fff0"; c.beginPath(); c.arc(px, py, 1.4 + (i % 3) * .5, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}
function hudLoc() { const e = $("h-loc"); if (e) e.textContent = `${curMap().name} · Cần điều khiển hoặc chạm để di chuyển`; }
function setTarget(e) {
  const { x, y, z } = M.cam; M.tx = Math.max(16, Math.min(WW - 16, x + e.offsetX / z)); M.ty = Math.max(16, Math.min(WH - 16, y + e.offsetY / z));
}
let mapKeysBound = false;
function initMap() {
  const cv = $("map"); if (!cv) return; M.cv = cv; M.last = 0; M.tx = null; M.fade = null; M.fa = 0; M.dash = null; M.vx = M.vy = 0; M.fxs = []; klReset();
  M.map = MAPS[S.map] ? S.map : 1; applyMapSize(); const sp = curMap().spawn;
  if (S.pos && S.map === M.map && M.map === 1) { M.x = S.pos[0]; M.y = S.pos[1]; if (blocked(M.x, M.y)) { M.x = sp[0]; M.y = sp[1]; } } else { M.x = sp[0]; M.y = sp[1]; }
  S.map = M.map; hudLoc(); M.med = false; medOv(false);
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
    M.down = true; setTarget(e); M.pend = null;
    const ta = (curMap().acts || []).find(a => Math.hypot(M.tx - a.x, M.ty - a.y) < a.r);
    if (ta) { if (Math.hypot(M.x - ta.px, M.y - ta.py) < 60) { runAct(ta); return; } M.pend = ta; M.tx = ta.px; M.ty = ta.py; }
    if (curMap().altar && Math.hypot(M.tx - ALTAR.x, M.ty - ALTAR.y) < 40 && Math.hypot(M.x - ALTAR.x, M.y - ALTAR.y) < 110) { M.tx = null; openPanel(); }
  });
  cv.addEventListener("pointermove", e => { if (!M.down) return; if (M.pend) { const q = e.offsetX / M.cam.z + M.cam.x, w = e.offsetY / M.cam.z + M.cam.y; if (Math.hypot(q - M.pend.x, w - M.pend.y) < M.pend.r) return; M.pend = null; } setTarget(e); });
  ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => M.down = false));
  if (!mapKeysBound) {
    mapKeysBound = true;
    const norm = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
    addEventListener("keydown", e => { const k = norm(e);
      if (M.med) { if ((k.length === 1 && "wasde".includes(k)) || k.startsWith("Arrow") || k === "Escape") stopMed(); return; }
      if (k === "b") M.dbg = !M.dbg;
      if (k === "e" || k === "Enter") { const a = actNear(); if (a && !M.fade) runAct(a); }
      if ("wasd".includes(k) && k.length === 1 || k.startsWith("Arrow")) { M.keys[k] = true; if (k.startsWith("Arrow") && $("map")) e.preventDefault(); } });
    addEventListener("keyup", e => { delete M.keys[norm(e)]; });
  }
  requestAnimationFrame(mapFrame);
}
