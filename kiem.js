// Kiếm Khách Thủy Mặc — nhân vật ráp từ các mảnh (skeleton rig).
// Mỗi "xương" có điểm khớp (j) tính từ gốc (pivot) của xương cha, điểm xoay (pivot) là tỉ lệ trên ảnh mảnh.
// Đơn vị: pixel của sprite sheet; KIEM_G = tỉ lệ phóng ra thế giới game (nhân vật cao ≈ 46px).
const KIEM_G = 0.5, KIEM_K = 2; // G: nhân vật cao ≈ 72px; K: sprite sheet dày gấp 2 đơn vị rig
const KIEM_BONES = {
  scabbard:  { part: "scabbard", parent: "torso",     z: 1, j: [6, 2],    pv: [.15, .15], base: -0.30, flip: true },
  arm_back:  { part: "arm_b",    parent: "torso",     z: 2, j: [5, -26],  pv: [.35, .12], base: -0.06 },
  leg_back:  { part: "leg_a",    parent: "torso",     z: 3, j: [3, 27],   pv: [.45, .08], base: 0 },
  skirt:     { part: "skirt",    parent: "torso",     z: 4, j: [0, 3],    pv: [.50, .08], base: 0 },
  leg_front: { part: "leg_b",    parent: "torso",     z: 5, j: [-3, 27],  pv: [.48, .08], base: 0 },
  torso:     { part: "torso",    parent: null,        z: 6, j: [0, 0],    pv: [.50, .55], base: 0 },
  head:      { part: "head",     parent: "torso",     z: 7, j: [1, -29],  pv: [.58, .72], base: 0 },
  sword:     { part: "sword",    parent: "arm_front", z: 8, j: [3, 36],   pv: [.16, .20], base: 0.02 },
  arm_front: { part: "arm_a",    parent: "torso",     z: 9, j: [-5, -26], pv: [.55, .10], base: 0.10 },
};
const KIEM_ORDER = Object.keys(KIEM_BONES).sort((a, b) => KIEM_BONES[a].z - KIEM_BONES[b].z);
const m2 = {
  I: () => [1, 0, 0, 1, 0, 0],
  T: (x, y) => [1, 0, 0, 1, x, y],
  R: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
  S: (x, y) => [x, 0, 0, y, 0, 0],
  mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
};
// Tính tư thế: p = pha bước chân (rad), amt = 0..1 (mức đang đi), t = thời gian (giây)
function kiemPose(t, p, amt, sl) {
  const sn = Math.sin(p), cs = Math.cos(p), br = Math.sin(t * 2);
  const stride = .62 * amt;
  const A = {
    torso: { a: .07 * amt + .015 * br, dx: 0, dy: -Math.abs(cs) * 3.2 * amt + br * .6 * (1 - amt), sy: 1 + .012 * br * (1 - amt) },
    head: { a: -.05 * amt - .02 * br + Math.sin(p - 1.2) * .03 * amt },
    skirt: { a: Math.sin(p - 1.0) * .09 * amt + Math.sin(t * 1.6) * .02 },
    leg_front: { a: sn * stride, dy: -Math.max(0, -cs) * 4 * amt },
    leg_back: { a: -sn * stride, dy: -Math.max(0, cs) * 4 * amt },
    arm_front: { a: -sn * .28 * amt + Math.sin(t * 1.7) * .02 },
    arm_back: { a: sn * .5 * amt + Math.sin(t * 1.7 + 1) * .03 },
    sword: { a: sn * .05 * amt },
    scabbard: { a: Math.sin(p - .6) * .08 * amt },
  };
  if (sl != null) { // nhát chém: s = 0..1 (giơ kiếm -> chém xuống -> thu kiếm)
    const e = x => x * x * (3 - 2 * x), L = (a, b, x) => a + (b - a) * e(x);
    let arm, tor, sw = 0, lg = 0;
    if (sl < .3) { const x = sl / .3; arm = L(.1, -2.5, x); tor = L(0, -.1, x); sw = L(0, -.2, x); }
    else if (sl < .6) { const x = (sl - .3) / .3; arm = L(-2.5, -.7, x); tor = L(-.1, .22, x); sw = L(-.2, .5, x); lg = x; }
    else { const x = (sl - .6) / .4; arm = L(-.7, .1, x); tor = L(.22, 0, x); sw = L(.5, 0, x); lg = 1 - x; }
    A.arm_front = { a: arm - .1 }; A.torso.a += tor; A.sword = { a: sw };
    A.arm_back.a = -.5 * (tor + .1); A.leg_front.a += .35 * lg; A.leg_back.a -= .25 * lg; A.skirt.a += .15 * lg; A.torso.dy += 1.5 * lg;
  }
  const W = {}, out = [];
  const place = k => {
    if (W[k]) return W[k];
    const b = KIEM_BONES[k], an = A[k] || {}, pr = b.parent ? place(b.parent) : m2.mul(m2.S(KIEM_G, KIEM_G), m2.T(0, 0));
    // gốc tọa độ: bàn chân giữa ở (0,0); torso đặt cao 78 so với mặt đất
    const root = b.parent ? m2.I() : m2.T(0, -78);
    let m = m2.mul(pr, root);
    m = m2.mul(m, m2.T(b.j[0] + (an.dx || 0), b.j[1] + (an.dy || 0)));
    m = m2.mul(m, m2.R(b.base + (an.a || 0)));
    if (an.sy) m = m2.mul(m, m2.S(1, an.sy));
    return W[k] = m;
  };
  KIEM_ORDER.forEach(k => out.push({ k, part: KIEM_BONES[k].part, m: place(k), pv: KIEM_BONES[k].pv, flip: !!KIEM_BONES[k].flip }));
  return out;
}
let KIEM_IMG = null;
function kiemReady() {
  if (!KIEM_IMG) { KIEM_IMG = new Image(); KIEM_IMG.src = KIEM_SHEET.src; }
  return KIEM_IMG.complete && KIEM_IMG.naturalWidth > 0;
}
// Vẽ: (x,y) = điểm chân; face = 1 (phải) / -1 (trái)
function drawKiem(c, x, y, face, t, walk, amt, sl) {
  const pose = kiemPose(t, walk * 7, amt, sl), base = c.getTransform();
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  pose.forEach(o => {
    const r = KIEM_SHEET.pos[o.part], w = r[2] / KIEM_K, h = r[3] / KIEM_K;
    let m = m2.mul(m2.T(x, y), m2.mul(m2.S(face, 1), o.m));   // mặt người nhìn sang phải, lật theo hướng đi
    if (o.flip) m = m2.mul(m, m2.S(-1, 1));
    c.setTransform(base); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    c.drawImage(KIEM_IMG, r[0], r[1], r[2], r[3], -o.pv[0] * w, -o.pv[1] * h, w, h);
  });
  c.restore();
}
if (typeof module !== "undefined") module.exports = { kiemPose, KIEM_SHEET: typeof KIEM_SHEET !== "undefined" ? KIEM_SHEET : null };
