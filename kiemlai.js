// Bộ kiếm: Kiếm Lai (triệu hồi phi kiếm, tối đa 3) · Kiếm Khư (ngự kiếm 3 đòn) · Phá Quân Kiếm Cảnh
const KL = { MAX: 3, KHU_MS: 12000, swords: [], khuEnd: 0, step: 0, lastHit: 0, atk: null, phas: [] };
const klNow = () => Date.now();
const klClamp = v => Math.max(0, Math.min(1, v));
const klEase = v => 1 - Math.pow(1 - klClamp(v), 3);
const klKhu = () => klNow() < KL.khuEnd;
function klReset() { KL.swords = []; KL.khuEnd = 0; KL.atk = null; KL.phas = []; KL.step = 0; }
function klSummon() { if (KL.swords.length < KL.MAX) KL.swords.push(klNow()); }
function klStartKhu() { KL.khuEnd = klNow() + KL.KHU_MS; KL.step = 0; KL.lastHit = 0; }
function klAim() { const n = Math.hypot(M.ax, M.ay) || 1; return Math.atan2(M.ay / n, M.ax / n); }
function klCombo() {
  const t = klNow(); if (t - KL.lastHit > 1200) KL.step = 0;
  KL.atk = { t, hit: KL.step + 1, ang: klAim(), d: KL.step === 2 ? .42 : .3 };
  KL.step = (KL.step + 1) % 3; KL.lastHit = t;
}
function klPha() {
  const a = klAim(), x = M.x + Math.cos(a) * 170, y = M.y + Math.sin(a) * 170;
  const bits = Array.from({ length: 28 }, () => ({ a: Math.random() * 6.283, v: 50 + Math.random() * 130, up: 40 + Math.random() * 100, s: 2 + Math.random() * 4 }));
  const cracks = Array.from({ length: 9 }, (_, i) => [i * .7 + Math.random() * .4, 55 + Math.random() * 40, Math.random() * .5 - .25]);
  KL.phas.push({ t: klNow(), x, y, dir: (M.fx < 0 ? 2 : 1) * Math.PI / 3, bits, cracks });
}
// Vẽ 1 thanh kiếm: (x,y) là tâm, ang là hướng mũi kiếm
function klSword(c, x, y, ang, len, alpha = 1) {
  const w = len * .09;
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= alpha; c.translate(-len / 2, 0);
  c.lineCap = "round"; c.strokeStyle = "rgba(110,200,255,.28)"; c.lineWidth = w * 2.6;
  c.beginPath(); c.moveTo(len * .25, 0); c.lineTo(len * .98, 0); c.stroke();
  c.fillStyle = "#dff4ff"; c.beginPath(); c.moveTo(len * .24, -w / 2); c.lineTo(len * .86, -w / 2); c.lineTo(len, 0); c.lineTo(len * .86, w / 2); c.lineTo(len * .24, w / 2); c.closePath(); c.fill();
  c.strokeStyle = "#4b9fd6"; c.lineWidth = Math.max(.8, len * .012); c.stroke();
  c.beginPath(); c.moveTo(len * .26, 0); c.lineTo(len * .9, 0); c.stroke();
  c.fillStyle = "#d6ae52"; c.fillRect(len * .2, -w * 1.3, len * .05, w * 2.6);
  c.fillStyle = "#4a3020"; c.fillRect(len * .04, -w * .35, len * .16, w * .7);
  c.fillStyle = "#d6ae52"; c.beginPath(); c.arc(len * .03, 0, w * .55, 0, 7); c.fill();
  c.restore();
}
// Vị trí từng phi kiếm: bay quanh người, hoặc đang đánh theo combo
function klPoses() {
  const t = klNow(), n = KL.swords.length;
  let a = KL.atk, q = 0;
  if (a) { q = (t - a.t) / (a.d * 1000); if (q >= 1) a = KL.atk = null; }
  return KL.swords.map((born, i) => {
    const th = t / 450 + i * 6.283 / n, appear = klEase((t - born) / 350);
    let x = M.x + Math.cos(th) * 30, y = M.y - 34 + Math.sin(th) * 11 - (1 - appear) * 50, ang = Math.PI / 2 + Math.cos(th) * .18;
    let front = Math.sin(th) > 0;
    if (a) {
      const w = klClamp(Math.min(q * 5, (1 - q) * 5)), off = i - (n - 1) / 2;
      let tx, ty, ta;
      if (a.hit === 3) { const d = 25 + 160 * klEase(q * 1.5); ta = a.ang; tx = M.x + Math.cos(ta) * d - Math.sin(ta) * off * 15; ty = M.y - 24 + Math.sin(ta) * d + Math.cos(ta) * off * 15; }
      else { const s = a.hit === 1 ? 1 : -1, r = 46 + i * 11 + (a.hit === 2 ? 8 : 0); ta = a.ang + s * (-1.5 + 3 * klEase(q * 1.25) - i * .18); tx = M.x + Math.cos(ta) * r; ty = M.y - 24 + Math.sin(ta) * r; }
      const da = Math.atan2(Math.sin(ta - ang), Math.cos(ta - ang));
      x += (tx - x) * w; y += (ty - y) * w; ang += da * w; front = true;
    }
    return { x, y, ang, front, appear };
  });
}
function klDrawBack(c) { // gọi trước khi vẽ nhân vật
  klDrawGround(c);
  KL.poses = klPoses();
  KL.poses.filter(p => !p.front).forEach(p => klSword(c, p.x, p.y, p.ang, 38, p.appear * .85));
}
function klDrawFront(c) { // gọi sau khi vẽ nhân vật
  const a = KL.atk;
  if (a) { // vệt chém / vệt đâm
    const q = klClamp((klNow() - a.t) / (a.d * 1000));
    c.save(); c.translate(M.x, M.y - 24); c.rotate(a.ang); c.lineCap = "round"; c.globalAlpha = 1 - q;
    if (a.hit === 3) {
      const d = 25 + 170 * klEase(q * 1.5);
      c.strokeStyle = "rgba(60,160,235,.75)"; c.lineWidth = 14 * (1 - q) + 2; c.beginPath(); c.moveTo(20, 0); c.lineTo(d, 0); c.stroke();
      if (q > .4) { c.strokeStyle = "#eaffff"; c.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const r = i * .785, l = 10 + 35 * q; c.beginPath(); c.moveTo(195 + Math.cos(r) * l * .4, Math.sin(r) * l * .4); c.lineTo(195 + Math.cos(r) * l, Math.sin(r) * l); c.stroke(); } }
    } else {
      const s = a.hit === 1 ? 1 : -1; c.scale(1, s);
      const end = -1.5 + 3 * klEase(q * 1.25);
      c.strokeStyle = "rgba(60,160,235,.7)"; c.lineWidth = 18 * (1 - q) + 2; c.beginPath(); c.arc(0, 0, 56, -1.5, end); c.stroke();
      c.strokeStyle = "#f2fdff"; c.lineWidth = 4 * (1 - q) + 1; c.beginPath(); c.arc(0, 0, 63, -1.5, end); c.stroke();
    }
    c.restore();
  }
  (KL.poses || []).filter(p => p.front).forEach(p => klSword(c, p.x, p.y, p.ang, 38, p.appear));
  klDrawPha(c);
}
function klDrawGround(c) {
  const now = klNow(); KL.phas = KL.phas.filter(f => now - f.t < 6000);
  KL.phas.forEach(f => {
    const s = (now - f.t) / 1000;
    c.save(); c.translate(f.x, f.y);
    if (s < .65) { // trận kiếm báo hiệu
      c.globalAlpha = klClamp(s * 5); c.scale(1, .55); c.rotate(s * 3); c.strokeStyle = "#8fdcff"; c.lineWidth = 2.5;
      for (const r of [68, 48]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
      for (let i = 0; i < 8; i++) { c.rotate(.785); c.beginPath(); c.moveTo(48, 0); c.lineTo(68, 0); c.stroke(); }
    } else { // hố
      const big = s < 1.05 ? .6 : 1;
      c.globalAlpha = klClamp((6 - s) / 1.5); c.scale(big, big * .55);
      const g = c.createRadialGradient(0, 0, 8, 0, 0, 72); g.addColorStop(0, "rgba(20,10,5,.95)"); g.addColorStop(.65, "rgba(65,38,20,.85)"); g.addColorStop(1, "rgba(90,60,35,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 72, 0, 7); c.fill();
      c.strokeStyle = "#b09066"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 52, 0, 7); c.stroke();
      c.strokeStyle = "rgba(30,16,8,.9)"; c.lineWidth = 3;
      f.cracks.forEach(([a, l, b]) => { c.beginPath(); c.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); c.lineTo(Math.cos(a + b) * l * .8, Math.sin(a + b) * l * .8); c.lineTo(Math.cos(a) * (l + 25), Math.sin(a) * (l + 25)); c.stroke(); });
    }
    c.restore();
  });
}
function klDrawPha(c) {
  KL.phas.forEach(f => {
    const s = (klNow() - f.t) / 1000, LEN = 170, dx = Math.cos(f.dir), dy = Math.sin(f.dir);
    if (s > .3 && s < 1.1) { // kiếm khổng lồ xuyên xéo xuống đất
      const q = klClamp((s - .3) / .35), tip = -450 * (1 - q * q) + 32, mid = tip - LEN / 2;
      c.save(); c.beginPath(); c.rect(f.x - 600, f.y - 700, 1200, 700); c.clip();
      if (q < 1) { c.lineCap = "round"; c.strokeStyle = "rgba(150,220,255,.4)"; c.lineWidth = 22; c.beginPath(); c.moveTo(f.x + dx * (tip - LEN - 130), f.y + dy * (tip - LEN - 130)); c.lineTo(f.x + dx * mid, f.y + dy * mid); c.stroke(); }
      klSword(c, f.x + dx * mid, f.y + dy * mid, f.dir, LEN);
      c.restore();
    }
    if (s >= .65 && s < 1.05) { const p = (s - .65) / .4; c.save(); c.globalAlpha = .3 + .5 * p; c.fillStyle = "#cdefff"; c.beginPath(); c.ellipse(f.x, f.y, 14 + 26 * p, 7 + 13 * p, 0, 0, 7); c.fill(); c.restore(); }
    const e = s - 1.05;
    if (e >= 0 && e < 1.2) { // nổ tung
      c.save(); c.translate(f.x, f.y);
      if (e < .5) {
        const p = e / .5, r = 20 + 85 * klEase(p);
        c.globalAlpha = 1 - p;
        const g = c.createRadialGradient(0, -15, 0, 0, -15, r); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#ffe58a"); g.addColorStop(.7, "#ff7a2a"); g.addColorStop(1, "rgba(200,40,10,0)");
        c.fillStyle = g; c.beginPath(); c.arc(0, -15, r, 0, 7); c.fill();
        c.strokeStyle = "#dff4ff"; c.lineWidth = 7 * (1 - p) + 1; c.beginPath(); c.ellipse(0, 0, 30 + 130 * p, 17 + 72 * p, 0, 0, 7); c.stroke();
      }
      c.globalAlpha = klClamp(1 - e / 1.2) * .45; c.fillStyle = "#6b5a4a";
      for (let i = 0; i < 7; i++) { const a = i * .9, d = 20 + 40 * klEase(e); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d * .5 - 35 * e, 10 + 16 * e, 0, 7); c.fill(); }
      c.globalAlpha = klClamp((1.2 - e) * 2);
      f.bits.forEach((b, i) => { const h = Math.max(0, b.up * e * 2.5 - 150 * e * e * 2.2); c.fillStyle = i % 3 ? "#5a3f2a" : "#ffb347"; c.fillRect(Math.cos(b.a) * b.v * e, Math.sin(b.a) * b.v * e * .55 - h, b.s, b.s); });
      c.restore();
    }
  });
}
function klShake() {
  let m = 0;
  KL.phas.forEach(f => { const s = (klNow() - f.t) / 1000; if (s >= .65 && s < .85) m = Math.max(m, 4 * (.85 - s) / .2); if (s >= 1.05 && s < 1.5) m = Math.max(m, 10 * (1.5 - s) / .45); });
  return m ? [(Math.random() - .5) * m, (Math.random() - .5) * m] : [0, 0];
}
