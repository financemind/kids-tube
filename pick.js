/* "Which one goes with this?": a silent picture question after a video.
   For the "picture only" age (no sound, no words): the video's own picture
   at the top, four pictures below in the colours of the remote's keys. One
   of them was in the video. Noyan picks it with a colour key, or arrows + OK.
   Right: stars, then the TV goes on as usual. Another one: that card only
   shakes and fades, no "wrong". After 30 seconds with no answer, the right
   card glows and the TV goes on.
   The questions are in video-questions.json ("pick"); the pictures in pick/.
   Only for videos that have one, from stage 2 on, once per video per page load. */
(function () {
  let data = null;
  fetch("video-questions.json?v=2").then((r) => r.json()).then((j) => { data = j; }).catch(() => {});
  const ORDER = ["red", "green", "yellow", "blue"];
  const COL = { red: "#e63946", green: "#2a9d4b", yellow: "#f6c90e", blue: "#2f7fe0" };
  const asked = new Set();
  let cur = null; // the question on screen: { id, answer, done, timer }

  const css = document.createElement("style");
  css.textContent = `
.pick { position: absolute; inset: 0; display: grid; grid-template-rows: 1fr auto; justify-items: center; align-items: center; gap: 3vh; padding: 4vh 4vw 6vh;
  background: radial-gradient(ellipse at 50% 30%, #2c3f80, #14204a 75%); }
.pick .pkmain { height: 46vh; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 3vh; border: .8vh solid #fff; box-shadow: 0 1.4vh 0 rgba(0,0,0,.3); }
.pick .pkrow { display: flex; gap: 3vw; direction: ltr; }
.pick .pkopt { width: 24vh; height: 24vh; padding: 1.6vh; border: 0; border-radius: 3.4vh; background: #fff; box-shadow: 0 1.2vh 0 var(--c), 0 0 0 .9vh var(--c);
  transition: transform .15s, opacity .4s; cursor: pointer; }
.pick .pkopt img { width: 100%; height: 100%; object-fit: contain; display: block; }
.pick .pkopt:focus { outline: none; transform: translateY(-1.4vh) scale(1.06); box-shadow: 0 1.2vh 0 var(--c), 0 0 0 1.4vh #fff; }
.pick .pkopt.no { animation: pkshake .5s; opacity: .3; }
.pick .pkopt.yes { animation: pkyes .9s ease-out forwards; }
.pick .pkopt.hint { animation: pkglow 1s ease-in-out infinite alternate; }
@keyframes pkshake { 20%, 60% { transform: translateX(-2vh); } 40%, 80% { transform: translateX(2vh); } }
@keyframes pkyes { 50% { transform: scale(1.35); } 100% { transform: scale(1.2); } }
@keyframes pkglow { to { transform: scale(1.12); box-shadow: 0 1.2vh 0 var(--c), 0 0 0 2vh #fff; } }
.pick .pkstar { position: absolute; width: 9vh; height: 9vh; left: 50%; top: 55%; margin: -4.5vh; pointer-events: none; animation: pkfly 1.4s ease-out forwards; }
@keyframes pkfly { 0% { transform: translate(0,0) scale(.3); opacity: 1; } 100% { transform: translate(var(--x), var(--y)) scale(1.2) rotate(200deg); opacity: 0; } }`;
  document.head.appendChild(css);

  const STAR = '<svg viewBox="-10 -10 20 20"><path d="M0-9 2.6-2.8 9.4-2.8 3.9 1.4 6 8.2 0 4.2-6 8.2-3.9 1.4-9.4-2.8-2.6-2.8Z" fill="#ffd23f" stroke="#e8a400" stroke-width="1"/></svg>';
  const stage = () => (typeof stageNow === "function" ? stageNow() : 4);

  window.pickDue = (id) => !!(data && id && data[id] && data[id].pick && !asked.has(id) && stage() >= 2);

  window.showPick = (id, done) => {
    asked.add(id);
    const p = data[id].pick;
    const opts = [p.answer, ...p.others.slice(0, 3)].sort(() => Math.random() - 0.5);
    showCover(`<div class="pick"><img class="pkmain" alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg">
      <div class="pkrow">${opts.map((o, i) => `<button class="pkopt" type="button" data-o="${o}" aria-label="${ORDER[i]}" style="--c:${COL[ORDER[i]]}"><img alt="" src="pick/${o}.jpg"></button>`).join("")}</div></div>`, null);
    const q = (cur = { id, answer: p.answer, done, timer: 0 });
    const finish = (wait) => {
      clearTimeout(q.timer);
      setTimeout(() => { if (cur === q && !$("stage").hidden) { cur = null; done(); } }, wait);
    };
    q.choose = (btn) => {
      if (cur !== q || !btn || btn.classList.contains("no") || q.over) return;
      if (btn.dataset.o === q.answer) {
        q.over = true; btn.classList.add("yes");
        const box = $("cover").querySelector(".pick");
        for (let i = 0; i < 10; i++) {
          const s = document.createElement("div"); s.className = "pkstar"; s.innerHTML = STAR;
          const a = (i / 10) * Math.PI * 2; s.style.setProperty("--x", Math.cos(a) * 40 + "vw"); s.style.setProperty("--y", Math.sin(a) * 38 + "vh");
          box.appendChild(s);
        }
        finish(2600);
      } else btn.classList.add("no");
    };
    $("cover").querySelectorAll(".pkopt").forEach((b) => { b.onclick = () => q.choose(b); });
    const first = $("cover").querySelector(".pkopt"); if (first) first.focus({ preventScroll: true });
    q.timer = setTimeout(() => { // no answer: show the right one and go on
      if (cur !== q || q.over) return;
      q.over = true;
      const right = $("cover").querySelector(`.pkopt[data-o="${q.answer}"]`); if (right) right.classList.add("hint");
      finish(3000);
    }, 30000);
  };

  // The remote's colour keys: each picks the card of its colour.
  window.pickColor = (c) => {
    if (!cur || $("cover").hidden || !$("cover").querySelector(".pick")) return false;
    const i = ORDER.indexOf(c);
    if (i >= 0) cur.choose($("cover").querySelectorAll(".pkopt")[i]);
    return true;
  };
})();
