// Bộ máy vẽ tóc + gió. Ảnh từng kiểu tóc nằm ở file riêng toc_<tên>.js (xem hướng dẫn trong toc_thuymac.js).
const TOC_DANG_DUNG = "thuymac";
const HAIR_STYLES = {};

(function (globalScope) {
  "use strict";

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function drawTexturedTriangle(ctx, img, u0, v0, u1, v1, u2, v2, x0, y0, x1, y1, x2, y2) {
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const pad = 0.45;
    const ex = (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const len = Math.hypot(dx, dy) || 1;
      return [x + (dx / len) * pad, y + (dy / len) * pad];
    };
    const [ex0, ey0] = ex(x0, y0);
    const [ex1, ey1] = ex(x1, y1);
    const [ex2, ey2] = ex(x2, y2);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex0, ey0);
    ctx.lineTo(ex1, ey1);
    ctx.lineTo(ex2, ey2);
    ctx.closePath();
    ctx.clip();

    const denom = u0 * (v1 - v2) - v0 * (u1 - u2) + (u1 * v2 - u2 * v1);
    if (Math.abs(denom) < 1e-6) {
      ctx.restore();
      return;
    }
    const a = (x0 * (v1 - v2) - v0 * (x1 - x2) + (x1 * v2 - x2 * v1)) / denom;
    const b = (y0 * (v1 - v2) - v0 * (y1 - y2) + (y1 * v2 - y2 * v1)) / denom;
    const c = (u0 * (x1 - x2) - x0 * (u1 - u2) + (u1 * x2 - u2 * x1)) / denom;
    const d = (u0 * (y1 - y2) - y0 * (u1 - u2) + (u1 * y2 - u2 * y1)) / denom;
    const e = (u0 * (v1 * x2 - v2 * x1) - v0 * (u1 * x2 - u2 * x1) + x0 * (u1 * v2 - u2 * v1)) / denom;
    const f = (u0 * (v1 * y2 - v2 * y1) - v0 * (u1 * y2 - u2 * y1) + y0 * (u1 * v2 - u2 * v1)) / denom;

    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  class InkWashHairRenderer {
    constructor(options = {}) {
      this.config = HAIR_STYLES[options.style || TOC_DANG_DUNG];
      this.windStrength = options.windStrength ?? 1.0;
      this.showDroplets = options.showDroplets ?? true;
      this.images = {};
      this.ready = false;
      this.time = 0;
      this.animName = "idle";
      this.angles = {
        back: 0,
        ribbon: 0,
        side_r: 0,
        side_l: 0,
        front: 0
      };
    }

    load() {
      const entries = Object.entries(this.config.layers);
      return Promise.all(
        entries.map(([name, meta]) => new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            this.images[name] = img;
            resolve();
          };
          img.onerror = reject;
          img.src = meta.dataUri;
        }))
      ).then(() => {
        this.ready = true;
        return this;
      });
    }

    update(dt, animName = "idle") {
      this.time += dt;
      this.animName = animName;
      if (animName === "rest") {
        for (const k of Object.keys(this.angles)) this.angles[k] = 0;
        return;
      }
      const t = this.time;
      const ws = this.windStrength;
      const wGust = (0.65 + 0.35 * Math.sin(t * 1.15)) * ws;
      const wFast = Math.sin(t * 4.4);
      const wMid = Math.sin(t * 2.7 - 0.6);
      const wTrail = (animName === "run") ? 14.0 : (animName === "walk" ? 6.0 : (animName === "meditate" ? 4.5 : 2.0));

      this.angles.back = wTrail + (wMid * 3.8 + wFast * 1.4) * wGust;
      this.angles.ribbon = 4.0 + wTrail * 0.6 + (Math.sin(t * 4.9 - 0.8) * 6.5 + wMid * 3.2) * wGust;
      this.angles.side_r = 2.5 + wTrail * 0.35 + (Math.sin(t * 3.4 - 0.4) * 3.8 + wFast * 1.1) * wGust;
      this.angles.side_l = 1.8 + wTrail * 0.25 + (Math.sin(t * 3.2 - 0.9) * 3.2 + wFast * 0.9) * wGust;
      this.angles.front = 0;
    }

    _getLayerWorld(name, headTransform) {
      const meta = this.config.layers[name];
      const rad = ((headTransform.angleDeg || 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const ox = meta.offset_from_head_pivot[0];
      const oy = meta.offset_from_head_pivot[1];
      return {
        x: headTransform.x + ox * cos - oy * sin,
        y: headTransform.y + ox * sin + oy * cos,
        angleDeg: (headTransform.angleDeg || 0) + (this.angles[name] || 0)
      };
    }

    // Lưới gió rất nặng: chỉ dựng lại 12 lần/giây vào canvas đệm, các khung còn lại dán ảnh
    _drawBackCached(ctx, img, meta) {
      const pad = 40, frame = Math.floor(this.time * 12), key = frame + this.animName;
      if (!this._cv) {
        this._cv = document.createElement("canvas");
        this._cv.width = meta.size[0] + pad * 2; this._cv.height = meta.size[1] + pad * 2;
      }
      if (this._key !== key) {
        this._key = key;
        const o = this._cv.getContext("2d"), t = this.time;
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, this._cv.width, this._cv.height);
        o.translate(pad + meta.pivot[0], pad + meta.pivot[1]);
        this.time = frame / 12; this._drawBackMesh(o, img, meta); this.time = t;
      }
      ctx.drawImage(this._cv, -meta.pivot[0] - pad, -meta.pivot[1] - pad);
    }

    _drawBackMesh(ctx, img, meta) {
      const w = img.naturalWidth || meta.size[0];
      const h = img.naturalHeight || meta.size[1];
      const pivX = meta.pivot[0];
      const pivY = meta.pivot[1];

      if (this.animName === "rest") {
        ctx.drawImage(img, -pivX, -pivY);
        return;
      }

      const cols = 4;
      const rows = 4;
      const t = this.time;
      const isRun = this.animName === "run";
      const isWalk = this.animName === "walk";
      const gust = (0.72 + 0.28 * Math.sin(t * 1.25)) * this.windStrength;
      const ampY = (isRun ? 9.5 : (isWalk ? 7.2 : 5.8)) * gust;
      const ampX = (isRun ? 7.5 : (isWalk ? 5.0 : 3.8)) * gust;
      const speed = isRun ? 7.6 : (isWalk ? 5.6 : 4.2);

      const verts = [];
      for (let r = 0; r <= rows; r++) {
        const v = r / rows;
        const sy = v * h;
        const row = [];
        for (let c = 0; c <= cols; c++) {
          const u = c / cols;
          const sx = u * w;
          const distFromScalp = Math.hypot((u - pivX / w) * 1.15, v - pivY / h);
          const flex = smoothstep(0.14, 0.92, distFromScalp);
          const phase = t * speed - distFromScalp * 5.2;
          const flutterY = (Math.sin(phase) * ampY + Math.sin(phase * 1.85 + 0.7) * (ampY * 0.34)) * flex;
          const flutterX = (Math.cos(phase * 0.9) * ampX - (isRun ? 8.5 : (isWalk ? 3.5 : 1.5))) * flex;
          row.push({ u: sx, v: sy, x: sx - pivX + flutterX, y: sy - pivY + flutterY });
        }
        verts.push(row);
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = verts[r][c];
          const b = verts[r][c + 1];
          const d = verts[r + 1][c];
          const e = verts[r + 1][c + 1];
          drawTexturedTriangle(ctx, img, a.u, a.v, b.u, b.v, d.u, d.v, a.x, a.y, b.x, b.y, d.x, d.y);
          drawTexturedTriangle(ctx, img, b.u, b.v, e.u, e.v, d.u, d.v, b.x, b.y, e.x, e.y, d.x, d.y);
        }
      }
    }

    /** Vẽ lớp tóc sau + hạt mực bay (gọi TRƯỚC khi vẽ thân nhân vật) */
    drawBack(ctx, headTransform) {
      if (!this.ready) return;
      const meta = this.config.layers.back;
      if (!meta) return;
      const img = this.images.back;
      const wT = this._getLayerWorld("back", headTransform);

      ctx.save();
      ctx.translate(wT.x, wT.y);
      ctx.rotate((wT.angleDeg * Math.PI) / 180);
      if (this.mesh) this._drawBackCached(ctx, img, meta);
      else { // nhân vật nhỏ trên bản đồ: chỉ uốn nghiêng cả ảnh theo gió, rất nhẹ máy
        const run = this.animName === "run", w = Math.sin(this.time * (run ? 7.6 : 4.2));
        ctx.transform(1, w * (run ? .09 : .05), 0, 1 + w * .02, 0, 0);
        ctx.drawImage(img, -meta.pivot[0], -meta.pivot[1]);
      }
      ctx.restore();

      if (this.showDroplets && this.animName !== "rest") {
        ctx.save();
        for (let i = 0; i < 8; i++) {
          const life = ((this.time * 0.42 + i * 0.137) % 1.0);
          const alpha = Math.sin(life * Math.PI) * 0.42;
          const px = wT.x - 108 - life * 58 + Math.sin(this.time * 2.5 + i * 2.1) * 7;
          const py = wT.y + 42 + ((i * 23) % 92) - life * 24 + Math.cos(this.time * 2.2 + i) * 5;
          const rad = (1.1 + (i % 3) * 0.65) * (1.0 - life * 0.45);
          ctx.fillStyle = `rgba(26, 26, 30, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    /** Vẽ 4 lớp tóc trước: lọn hai bên, dải lụa và mái (gọi SAU khi vẽ đầu nhân vật) */
    drawFront(ctx, headTransform) {
      if (!this.ready) return;
      const frontOrder = ["side_l", "side_r", "ribbon", "front"];
      for (const name of frontOrder) {
        const meta = this.config.layers[name];
        if (!meta) continue;
        const img = this.images[name];
        const wT = this._getLayerWorld(name, headTransform);
        ctx.save();
        ctx.translate(wT.x, wT.y);
        ctx.rotate((wT.angleDeg * Math.PI) / 180);
        ctx.drawImage(img, -meta.pivot[0], -meta.pivot[1]);
        ctx.restore();
      }
    }
  }

  globalScope.InkWashHairRenderer = InkWashHairRenderer;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { InkWashHairRenderer };
  }
})(typeof window !== "undefined" ? window : globalThis);