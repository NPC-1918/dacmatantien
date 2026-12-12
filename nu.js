// =========================================================================
// NU: nhân vật nữ tu tiên 18 mảnh (rig.json) + mảnh chậu/quần biến dạng theo mesh
// Ảnh: nu.png (atlas 0.5x). M.x/M.y = chân, M.fx = hướng, M.amt = mức di chuyển, M.walk = pha bước.
// =========================================================================
const NU_A = 0.5;          // tỉ lệ atlas so với ảnh gốc 512px
const NU_G = 72 / 512;     // px game trên mỗi px ảnh gốc (nhân vật cao ~72px)
const NU_RIG = {"upper_arm_l":{"parent":"torso","size":[41,102],"pivot":[15.64,15.52],"attach":[70.66,28.52],"z":1,"rect":[153,0,20,51],"follow":null,"ratio":null},"forearm_l":{"parent":"upper_arm_l","size":[36,86],"pivot":[11.91,12.91],"attach":[25.91,88.91],"z":2,"rect":[197,0,18,43],"follow":null,"ratio":null},"hand_l":{"parent":"forearm_l","size":[30,65],"pivot":[14.74,10.05],"attach":[24.74,76.05],"z":3,"rect":[337,0,15,32],"follow":null,"ratio":null},"hip_glute_l":{"parent":"pelvis","size":[31,49],"pivot":[8.39,11.08],"attach":[69.39,49.08],"z":4,"rect":[447,0,16,24],"follow":"thigh_l","ratio":0.45},"foot_l":{"parent":"calf_l","size":[59,51],"pivot":[14.96,12.39],"attach":[18.96,123.39],"z":5,"rect":[397,0,30,26],"follow":null,"ratio":null},"calf_l":{"parent":"thigh_l","size":[38,135],"pivot":[22.39,15.87],"attach":[27.39,133.87],"z":6,"rect":[61,0,19,68],"follow":null,"ratio":null},"thigh_l":{"parent":"pelvis","size":[56,150],"pivot":[27.39,22.08],"attach":[69.39,49.08],"z":7,"rect":[31,0,28,75],"follow":null,"ratio":null},"hip_glute_r":{"parent":"pelvis","size":[33,50],"pivot":[25.18,13.79],"attach":[23.18,50.79],"z":8,"rect":[429,0,16,25],"follow":"thigh_r","ratio":0.45},"foot_r":{"parent":"calf_r","size":[34,66],"pivot":[16.09,12.39],"attach":[11.09,122.39],"z":9,"rect":[318,0,17,33],"follow":null,"ratio":null},"calf_r":{"parent":"thigh_r","size":[48,134],"pivot":[28.2,16.57],"attach":[17.2,135.57],"z":10,"rect":[82,0,24,67],"follow":null,"ratio":null},"thigh_r":{"parent":"pelvis","size":[58,153],"pivot":[29.18,23.79],"attach":[23.18,50.79],"z":11,"rect":[0,0,29,76],"follow":null,"ratio":null},"pelvis":{"parent":null,"size":[92,76],"pivot":[47.14,39.69],"attach":[0.0,0.0],"z":12,"rect":[270,0,46,38],"follow":null,"ratio":null},"torso":{"parent":"pelvis","size":[86,134],"pivot":[44.14,120.68],"attach":[47.14,10.68],"z":13,"rect":[108,0,43,67],"follow":null,"ratio":null},"neck":{"parent":"torso","size":[47,55],"pivot":[23.72,37.04],"attach":[40.72,8.04],"z":14,"rect":[371,0,24,28],"follow":null,"ratio":null},"head":{"parent":"neck","size":[62,80],"pivot":[27.01,63.85],"attach":[22.01,14.85],"z":15,"rect":[237,0,31,40],"follow":null,"ratio":null},"upper_arm_r":{"parent":"torso","size":[41,102],"pivot":[25.36,15.52],"attach":[1.36,28.52],"z":16,"rect":[175,0,20,51],"follow":null,"ratio":null},"forearm_r":{"parent":"upper_arm_r","size":[36,86],"pivot":[24.09,12.91],"attach":[15.09,88.91],"z":17,"rect":[217,0,18,43],"follow":null,"ratio":null},"hand_r":{"parent":"forearm_r","size":[30,65],"pivot":[15.26,10.05],"attach":[11.26,76.05],"z":18,"rect":[354,0,15,32],"follow":null,"ratio":null}};
const NU = { img: new Image(), ok: false, mesh: true, face: 1, order: null, ground: 0 };

// thứ tự vẽ theo z_order
NU.order = Object.keys(NU_RIG).sort((a, b) => NU_RIG[a].z - NU_RIG[b].z);

// 1) Giải xương: vị trí = vị trí cha + R(cha) * ((attach - pivot cha) * scale cha)
function solveNu(anim, rootX, rootY) {
  const w = {};
  function res(id) {
    if (w[id]) return w[id];
    const p = NU_RIG[id], a = anim[id] || {};
    const sx = a.sx || 1, sy = a.sy || 1;
    if (!p.parent) {
      return (w[id] = { x: rootX + (a.dx || 0), y: rootY + (a.dy || 0), rot: a.rot || 0, sx, sy });
    }
    const P = res(p.parent), pp = NU_RIG[p.parent];
    const ox = (p.attach[0] - pp.pivot[0]) * NU_G * P.sx, oy = (p.attach[1] - pp.pivot[1]) * NU_G * P.sy;
    const c = Math.cos(P.rot), s = Math.sin(P.rot);
    // hip_glute bám theo đùi với tỉ lệ follow_ratio
    let lr = a.rot || 0;
    if (p.follow) lr += ((anim[p.follow] || {}).rot || 0) * (p.ratio || 0);
    return (w[id] = { x: P.x + ox * c - oy * s + (a.dx || 0), y: P.y + ox * s + oy * c + (a.dy || 0), rot: P.rot + lr, sx, sy });
  }
  Object.keys(NU_RIG).forEach(res);
  return w;
}

// 2) Mesh biến dạng cho mảnh pelvis: đỉnh phía dưới bám theo đùi trái/phải (xoay quanh khớp háng)
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function pelvisVerts(anim, nx, ny) {
  const p = NU_RIG.pelvis, W = p.size[0], H = p.size[1];
  const hL = NU_RIG.thigh_l.attach, hR = NU_RIG.thigh_r.attach;
  const aL = (anim.thigh_l || {}).rot || 0, aR = (anim.thigh_r || {}).rot || 0;
  const cL = Math.cos(aL), sL = Math.sin(aL), cR = Math.cos(aR), sR = Math.sin(aR);
  const midX = (hL[0] + hR[0]) / 2, hipY = (hL[1] + hR[1]) / 2;
  const v = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = i / nx * W, y = j / ny * H;
    const t = ss(hipY - 18, hipY + 10, y);            // 0 phần bụng (cứng) -> 1 đáy quần (theo đùi)
    const s = ss(midX - 12, midX + 12, x);            // 1 = nửa đùi trái, 0 = nửa đùi phải; giữa háng chia đôi
    const wL = t * s, wR = t * (1 - s);
    let dx = 0, dy = 0;
    if (wL > 0) { const rx = x - hL[0], ry = y - hL[1]; dx += wL * (rx * cL - ry * sL - rx); dy += wL * (rx * sL + ry * cL - ry); }
    if (wR > 0) { const rx = x - hR[0], ry = y - hR[1]; dx += wR * (rx * cR - ry * sR - rx); dy += wR * (rx * sR + ry * cR - ry); }
    // đùi co lại khi nhấc chân -> đáy quần kéo lên theo
    dy -= (wL * (1 - ((anim.thigh_l || {}).sy || 1)) + wR * (1 - ((anim.thigh_r || {}).sy || 1))) * (y - hipY) * 0.6;
    v.push([x + dx, y + dy, x, y]);                   // [x', y', u, v] (toạ độ ảnh gốc)
  }
  return v;
}
function drawTri(c, img, rx, ry, rw, rh, a, b, d, ex) {
  // a,b,d: [dx,dy,u,v] ; dst tính theo px game trong khung pelvis, src theo px atlas trong rect
  const P = q => [(q[0] - NU_RIG.pelvis.pivot[0]) * NU_G, (q[1] - NU_RIG.pelvis.pivot[1]) * NU_G];
  const D = [P(a), P(b), P(d)], S = [[a[2] * NU_A, a[3] * NU_A], [b[2] * NU_A, b[3] * NU_A], [d[2] * NU_A, d[3] * NU_A]];
  const det = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[2][0] - S[0][0]) * (S[1][1] - S[0][1]);
  if (Math.abs(det) < 1e-9) return;
  const m11 = ((D[1][0] - D[0][0]) * (S[2][1] - S[0][1]) - (D[2][0] - D[0][0]) * (S[1][1] - S[0][1])) / det;
  const m21 = ((D[2][0] - D[0][0]) * (S[1][0] - S[0][0]) - (D[1][0] - D[0][0]) * (S[2][0] - S[0][0])) / det;
  const m12 = ((D[1][1] - D[0][1]) * (S[2][1] - S[0][1]) - (D[2][1] - D[0][1]) * (S[1][1] - S[0][1])) / det;
  const m22 = ((D[2][1] - D[0][1]) * (S[1][0] - S[0][0]) - (D[1][1] - D[0][1]) * (S[2][0] - S[0][0])) / det;
  const e = D[0][0] - m11 * S[0][0] - m21 * S[0][1], f = D[0][1] - m12 * S[0][0] - m22 * S[0][1];
  const cx = (D[0][0] + D[1][0] + D[2][0]) / 3, cy = (D[0][1] + D[1][1] + D[2][1]) / 3;
  c.save();
  c.beginPath();
  D.forEach((q, k) => { const dx = q[0] - cx, dy = q[1] - cy, l = Math.hypot(dx, dy) || 1, x = q[0] + dx / l * ex, y = q[1] + dy / l * ex; k ? c.lineTo(x, y) : c.moveTo(x, y); });
  c.closePath(); c.clip();
  c.transform(m11, m12, m21, m22, e, f);
  c.drawImage(img, rx, ry, rw, rh, 0, 0, rw, rh);
  c.restore();
}
function drawPelvisMesh(c, anim) {
  const p = NU_RIG.pelvis, [rx, ry, rw, rh] = p.rect, nx = 3, ny = 4;
  const v = pelvisVerts(anim, nx, ny), at = (i, j) => v[j * (nx + 1) + i];
  const tr = c.getTransform(), z = Math.hypot(tr.a, tr.b) || 1, ex = Math.min(0.25, 0.5 / z); // nới viền ~0.5px màn hình để không lộ khe
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    drawTri(c, NU.img, rx, ry, rw, rh, at(i, j), at(i + 1, j), at(i, j + 1), ex);
    drawTri(c, NU.img, rx, ry, rw, rh, at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), ex);
  }
}

// 3) Vẽ
// Tóc thủy mặc (toc.js): sau lưng vẽ trước thân, mái và dải lụa vẽ ngay sau đầu. Gió tính theo thời gian t.
const NU_HAIR = typeof InkWashHairRenderer === "function" ? new InkWashHairRenderer({ windStrength: 1.2 }) : null;
if (NU_HAIR) NU_HAIR.load();
function drawNuHair(c, part, solved, t, state) {
  if (!NU_HAIR || !NU_HAIR.ready) return;
  const h = solved.head;
  NU_HAIR.time = t; NU_HAIR.update(0, state);
  c.save(); c.scale(NU_G, NU_G); // module dùng đơn vị ảnh gốc 512px
  NU_HAIR[part](c, { x: h.x / NU_G, y: h.y / NU_G, angleDeg: h.rot * 180 / Math.PI });
  c.restore();
}
function drawNuParts(c, anim, solved, t = 0, state = "idle", big = false) {
  if (NU_HAIR) NU_HAIR.mesh = NU_HAIR.showDroplets = big; // lưới gió + giọt mực chỉ cho mô hình lớn
  drawNuHair(c, "drawBack", solved, t, state);
  for (const id of NU.order) {
    const p = NU_RIG[id], t = solved[id], [rx, ry, rw, rh] = p.rect;
    c.save();
    c.translate(t.x, t.y); c.rotate(t.rot); c.scale(t.sx, t.sy);
    if (id === "pelvis" && NU.mesh && (M.amt || 0) > .05) drawPelvisMesh(c, anim);
    else c.drawImage(NU.img, rx, ry, rw, rh, -p.pivot[0] * NU_G, -p.pivot[1] * NU_G, p.size[0] * NU_G, p.size[1] * NU_G);
    c.restore();
    if (id === "head") drawNuHair(c, "drawFront", solved, t, state);
  }
}

// 4) Hoạt ảnh (thân nhìn thẳng: nhấc chân = xoay đùi + gập cẳng + co chiều dọc để giả phối cảnh)
function animNu(state, t, amt) {
  const A = {}; const g = k => (A[k] = A[k] || {});
  g("upper_arm_l").rot = -0.03; g("upper_arm_r").rot = 0.03;
  g("thigh_l").rot = -0.025; g("thigh_r").rot = 0.025;
  if (state === "idle") {
    const b = Math.sin(t * 2.2);
    g("pelvis").dy = b * 0.3; g("torso").rot = b * 0.012; g("head").rot = -b * 0.015;
    g("upper_arm_l").rot += b * 0.01; g("upper_arm_r").rot -= b * 0.01;
  } else {
    // Bước đi: đùi vung trước/sau so le (ra trước = xoay ngược chiều kim đồng hồ, góc âm), nhịp 13 rad/s x biên độ 0.27 x chân dài 36px ~ 130px/s
    const ph = t * 13, s = Math.sin(ph), c = Math.cos(ph), SW = 0.27;
    g("thigh_l").rot = -SW * s;  g("thigh_r").rot = SW * s;
    // gối gập khi chân đang vung từ sau ra trước (đùi quay về phía trước)
    g("calf_l").rot = Math.max(0, c) * 0.55 + 0.04;  g("calf_r").rot = Math.max(0, -c) * 0.55 + 0.04;
    // bàn chân giữ gần phẳng so với mặt đất
    g("foot_l").rot = -(g("thigh_l").rot + g("calf_l").rot) * 0.85;  g("foot_r").rot = -(g("thigh_r").rot + g("calf_r").rot) * 0.85;
    // hông hạ khi dạng chân (chân dài 36px xoay SW), nảy nhẹ lúc chân thẳng, dồn trọng tâm sang chân trụ
    g("pelvis").dy = 1.3 * s * s - 0.5; g("pelvis").dx = s * 0.45; g("pelvis").rot = s * 0.03;
    g("torso").rot = -s * 0.035; g("head").rot = s * 0.02;
    // tay đánh ngược chân, khuỷu gập về trước khi tay đưa ra trước
    g("upper_arm_l").rot = -0.03 + 0.22 * s;  g("upper_arm_r").rot = 0.03 - 0.22 * s;
    g("forearm_l").rot = -Math.max(0, -s) * 0.3 - 0.05; g("forearm_r").rot = -Math.max(0, s) * 0.3 - 0.05;
  }
  return A;
}

// Tính độ cao chân ở tư thế gốc để gót chạm đất
(function () {
  const sv = solveNu({}, 0, 0); let m = -1e9;
  for (const f of ["foot_l", "foot_r"]) m = Math.max(m, sv[f].y + (NU_RIG[f].size[1] - NU_RIG[f].pivot[1]) * NU_G);
  NU.ground = -m;
})();
NU.img.onload = () => { NU.ok = true; };
NU.img.src = "nu.png?v=1";

function drawNu(c, t) {
  if (!NU.ok) return false;
  const a = M.amt || 0, facing = (NU.face = M.fx < 0 ? -1 : (M.fx > 0 ? 1 : (NU.face || 1)));
  const state = a > .25 ? "run" : "idle", tt = a > .25 ? M.walk : t;
  const anim = animNu(state, tt, a);
  const sv = solveNu(anim, 0, NU.ground);
  c.save(); c.translate(M.x, M.y);
  c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(0, -1, 12, 4, 0, 0, 7); c.fill();
  c.scale(facing, 1);
  drawNuParts(c, anim, sv, t, state);
  c.restore();
  return true;
}

// Mô hình đứng thở trong bảng thông tin
function drawNuModel(t) {
  const cv = document.getElementById("model");
  if (!cv || !NU.ok) return;
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
  if (!W || !H) return;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const c = cv.getContext("2d"), z = Math.min(H / 88, W / 72), b = Math.sin(t * 2.2);
  const anim = animNu("idle", t, 0);
  anim.torso.sy = 1 + b * .018; anim.torso.sx = 1 + b * .008; anim.torso.dy = -b * .35; // nhịp thở
  anim.upper_arm_l.rot += b * .02; anim.upper_arm_r.rot -= b * .02;
  const sv = solveNu(anim, 0, NU.ground), moving = M.amt; // đứng yên: không biến dạng mesh
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  c.translate(W / 2 + 6 * z, H - 6 * z); c.scale(z, z);
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, -1, 16, 4, 0, 0, 7); c.fill();
  M.amt = 0; drawNuParts(c, anim, sv, t, "idle", true); M.amt = moving;
}
(function loop(ms) {
  if (typeof UI !== "undefined" && UI.panel && ms - (NU.modelAt || 0) >= 32) { NU.modelAt = ms; drawNuModel(ms / 1000); } // ~30 khung/giây là đủ
  requestAnimationFrame(loop);
})(0);
