// Trình chiếu cốt truyện (nội dung ở data_story.js). render() gọi checkStory(): chương nào đủ điều kiện thì hiện toàn màn hình.
const storyImg = k => k === "me" ? (S.gender === "nu" ? "nu" : "nam") : k === "16" && S.gender !== "nu" ? null : k;
function checkStory() {
  if (!S.started || S.dead || S.battle || $("story")) return;
  S.story = S.story || {};
  const ch = STORY.find(c => !S.story[c.id] && c.when(S));
  if (ch) playChapter(ch);
}
function storyApply(c) {
  Object.entries(c.eff || {}).forEach(([k, v]) => S[k] = (S[k] || 0) + v);
  if (c.tam != null) S.daoTam = (S.daoTam || 0) + c.tam;
  if (c.can) S.linhCanAn = c.can;
}
const STORY_STAT = { can: "Căn Cốt", thuc: "Thần Thức", van: "Khí Vận", than: "Thân Pháp", stone: "Linh thạch" };
const ST_SPEED = 0.038; // giây mỗi chữ (tăng = chạy chậm hơn)
// Tách câu thành từng chữ cái hiện lần lượt; giữ nguyên từ để không ngắt dòng giữa từ
function typed(text, start) {
  let n = 0;
  const html = text.split(" ").map(w => `<span class="st-w">${[...w].map(c => `<span class="st-c" style="animation-delay:${(start + n++ * ST_SPEED).toFixed(2)}s">${c}</span>`).join("")}</span>`).join(" ");
  return { html, end: start + n * ST_SPEED + .5 };
}
function playChapter(ch) {
  const el = document.createElement("div"); el.id = "story"; el.style.webkitTapHighlightColor = "transparent"; document.body.appendChild(el);
  let i = -1, timer, ready = false; const picks = []; // chỉ cộng thưởng khi xong chương (tránh tải lại trang để cộng lặp)
  const paint = (html, wait) => {
    clearTimeout(timer); ready = false; el.className = ""; el.innerHTML = html; el.scrollTop = 0;
    timer = setTimeout(() => { ready = true; el.classList.add("ready"); }, wait * 1000);
  };
  const finish = () => { clearTimeout(timer); el.remove(); picks.forEach(storyApply); S.story[ch.id] = true; log(`Cốt truyện: hoàn thành chương ${ch.chap}.`, "gold"); save(); render(); };
  const next = () => { if (++i >= ch.scenes.length) return finish(); show(); };
  const show = () => {
    const s = ch.scenes[i], img = storyImg(s.img), w = s.img === "embe" && i === 0 ? 2.6 : 1;
    let end = w + .4;
    const lines = s.text.map(p => { const t = typed(p, end); end = t.end; return `<p>${t.html}</p>`; }).join("");
    paint(`<div class="st-box${img ? " st-split" : ""}">${img ? `<div class="st-art"><img src="${IMG["story_" + img]}" alt="" style="animation-duration:${w + .6}s" onerror="this.parentNode.remove()"></div>` : ""}
      <div class="st-body"><h3 style="animation-delay:${w}s">${s.title}</h3>${lines}
      ${(s.choices || []).map((c, k) => `<button class="st-choice" data-c="${k}" style="animation-delay:${end}s">${c.t}</button>`).join("")}</div></div>
      ${s.choices ? "" : `<div class="st-hint">Chạm để tiếp tục</div>`}`, end);
    el.onclick = e => {
      if (!ready) { ready = true; el.classList.add("ready", "now"); return; } // chạm sớm: hiện hết ngay
      if (!s.choices) return next();
      const b = e.target.closest("[data-c]"); if (!b) return;
      const c = s.choices[+b.dataset.c]; picks.push(c);
      const gain = Object.entries(c.eff || {}).map(([k, v]) => `${STORY_STAT[k]} +${v}`).concat(c.tam ? [`Đạo Tâm ${c.tam > 0 ? "+" : ""}${c.tam}`] : [], c.can ? [`Linh căn ẩn: ${c.can}`] : []);
      const r = typed(c.res, .3);
      paint(`<div class="st-box"><p>${r.html}</p><p class="st-gain" style="animation-delay:${r.end}s">${gain.join(" · ")}</p></div><div class="st-hint">Chạm để tiếp tục</div>`, r.end + .5);
      el.onclick = () => { if (!ready) { ready = true; el.classList.add("ready", "now"); return; } next(); };
    };
  };
  // Màn mở chương đặc biệt: ấn son + tên chương
  paint(`<div class="st-box st-title"><div class="st-seal">得魔</div><h2>${ch.chap}</h2><p style="animation-delay:.8s">${ch.sub}</p></div><div class="st-hint">Chạm để mở chương</div>`, 1.5);
  el.onclick = () => { if (ready) next(); };
}
