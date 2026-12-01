/* The number class on the TV: a few minutes a day with the little dinosaur.
   Full-screen, drawn in SVG (no pictures to load), picked with the remote's
   colour keys like the picture question after videos. Rules (ladder, tasks,
   placement, moving up) are in numclass-rules.js. Progress is kept on the
   family server (/api/class). Spec: docs/superpowers/specs/2026-12-01-number-class-design.md */
(function () {
  const R = window.NUMCLASS;
  const ORDER = ["red", "green", "yellow", "blue"];
  const COL = { red: "#e63946", green: "#2a9d4b", yellow: "#f6c90e", blue: "#2f7fe0" };
  const { FA, ITEM, THEMES, group } = window.NCART; // numclass-art.js

  const css = document.createElement("style");
  css.textContent = `
#nc { position: fixed; inset: 0; z-index: 60; background: var(--ncbg, #dff3e4); display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; padding: 3vh 4vw; font-family: system-ui, sans-serif; }
#nc .nctop { display: flex; align-items: center; justify-content: center; gap: 4vw; height: 34vh; }
#nc .ncdino { height: 30vh; } #nc .ncdino svg { height: 100%; }
#nc .ncdino.ncdancing { animation: ncdance .5s ease-in-out 6 alternate; }
#nc .box { background: #fff; border-radius: 3vh; padding: 2vh 3vh; box-shadow: 0 1vh 0 rgba(0,0,0,.15); display: grid; place-items: center; gap: 1vh; }
#nc .target { height: 26vh; min-width: 26vh; } #nc .target svg { height: 22vh; max-width: 56vw; }
#nc .plate { height: 22vh; min-width: 40vh; } #nc .plate svg { height: 18vh; max-width: 70vw; }
#nc .ncrow { display: flex; gap: 3vw; justify-content: center; align-items: center; direction: ltr; }
#nc .card { width: 23vh; height: 23vh; border: 0; border-radius: 3vh; background: #fff; padding: 1.6vh; display: grid; place-items: center; box-shadow: 0 1.2vh 0 var(--c), 0 0 0 .9vh var(--c); transition: transform .15s, opacity .4s; }
#nc .card.wide { width: 38vh; }
#nc .card svg { width: 100%; height: 100%; }
#nc .card:focus { outline: none; transform: translateY(-1.4vh) scale(1.06); box-shadow: 0 1.2vh 0 var(--c), 0 0 0 1.4vh #fff; }
#nc .card.no { animation: ncshake .5s; opacity: .3; }
#nc .card.yes, #nc .card.hint { animation: ncyes .8s ease-out forwards; }
#nc .key { width: 15vh; height: 15vh; border: 0; border-radius: 50%; background: var(--c); box-shadow: 0 1vh 0 rgba(0,0,0,.25); display: grid; place-items: center; }
#nc .key svg { width: 70%; height: 70%; }
#nc .key:focus { outline: none; box-shadow: 0 1vh 0 rgba(0,0,0,.25), 0 0 0 1vh #fff; }
#nc .digit { font: 800 7vh/1 system-ui, sans-serif; color: #1d2b4f; }
#nc .nccount .it, #nc .nccount .spot { animation: ncpulse .6s ease-out both; animation-delay: calc(var(--i) * .7s); }
#nc .spot { fill: none; stroke: #9aa7c7; stroke-width: 2; stroke-dasharray: 4 3; }
#nc .new { animation: ncpop .6s ease-out both; animation-delay: 1s; }
#nc .ncboard { display: flex; gap: .8vw; direction: ltr; }
#nc .sq { width: 7.6vw; height: 7.6vw; border-radius: 1.4vw; background: #fff; display: grid; place-items: center; font: 800 4vw/1 system-ui, sans-serif; color: #1d2b4f; box-shadow: 0 .6vh 0 rgba(0,0,0,.15); position: relative; }
#nc .sq.on { background: #ffd23f; }
#nc .sq .tok { position: absolute; bottom: 100%; width: 7.6vw; } #nc .sq .tok svg { width: 100%; }
#nc .die { width: 14vh; height: 14vh; border-radius: 2.4vh; background: #fff; box-shadow: 0 1vh 0 var(--c), 0 0 0 .8vh var(--c); border: 0; display: grid; place-items: center; }
#nc .die svg { width: 80%; }
#nc .star { position: absolute; width: 9vh; height: 9vh; left: 50%; top: 50%; margin: -4.5vh; pointer-events: none; animation: ncfly 1.4s ease-out forwards; }
@keyframes ncshake { 20%, 60% { transform: translateX(-2vh); } 40%, 80% { transform: translateX(2vh); } }
@keyframes ncyes { 50% { transform: scale(1.3); } 100% { transform: scale(1.15); } }
@keyframes ncpulse { 50% { transform: scale(1.6); } }
@keyframes ncpop { 0% { transform: scale(0); } 70% { transform: scale(1.5); } 100% { transform: scale(1); } }
@keyframes ncdance { to { transform: translateY(-3vh) rotate(4deg); } }
@keyframes ncfly { 0% { transform: translate(0,0) scale(.3); opacity: 1; } 100% { transform: translate(var(--x), var(--y)) scale(1.2) rotate(200deg); opacity: 0; } }`;
  document.head.appendChild(css);

  // ---- drawing ----
  const digitsOn = () => stageNow() >= 6;
  const dino = () => `<div class="ncdino"><svg viewBox="0 0 200 160">${typeof dinoSvg === "function" ? dinoSvg({}) : ""}</svg></div>`;
  const MINUS = '<svg viewBox="-10 -10 20 20"><path d="M-6 0H6" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>';
  const CHECK = '<svg viewBox="-10 -10 20 20"><path d="M-6 0L-2 5L7-5" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const STAR = '<svg viewBox="-10 -10 20 20">' + ITEM.star + "</svg>";
  const dieFace = (k) => `<svg viewBox="0 0 30 30">${(k === 1 ? [[15, 15]] : [[9, 9], [21, 21]]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#1d2b4f"/>`).join("")}</svg>`;

  // ---- state ----
  let saved = { step: null, history: [] }; // from the server (or this TV when there is none)
  function loadLocal() { try { return JSON.parse(localStorage.getItem("nc.state") || "null"); } catch (e) { return null; } }
  function saveLocal(d) { try { localStorage.setItem("nc.state", JSON.stringify(d)); } catch (e) {} }
  saved = loadLocal() || saved;
  async function refresh() { if (!API) return; const r = await NT.call("/class"); if (r.ok && r.body) { saved = r.body; saveLocal(saved); } }
  refresh();
  setInterval(refresh, 10 * 60 * 1000);

  let S = null; // the class on screen

  window.classDue = () => {
    const g = gamesCfg();
    if (S || g.numclass === false || stageNow() < 3 || !window.NUMCLASS) return false;
    let doneDay = ""; try { doneDay = localStorage.getItem("nc.day") || ""; } catch (e) {}
    const last = saved.history[saved.history.length - 1];
    return doneDay !== dayKey() && !(last && last.day === dayKey());
  };

  window.classLive = () => {
    if (!S || !S.cur) return null;
    const t = S.cur;
    return { state: "class", title: `${t.kind}:${t.n || t.a || 0}:${S.step}` };
  };

  window.startClass = (onEnd) => {
    const day = new Date(), di = Math.floor((day - new Date(day.getFullYear(), 0, 0)) / 864e5);
    const theme = THEMES[di % THEMES.length];
    const placing = saved.step == null;
    const rnd = Math.random;
    S = { onEnd, theme, placing, step: placing ? 1 : saved.step, rnd, i: 0, results: [], place: { step: 1, inStep: 0, done: false },
      tasks: placing ? null : R.lesson(saved.step, rnd), cur: null, timer: 0, wait: 0, keys: null };
    const el = document.createElement("div"); el.id = "nc"; el.style.setProperty("--ncbg", theme.bg);
    document.body.appendChild(el);
    try { localStorage.setItem("nc.day", dayKey()); } catch (e) {}
    intro();
  };

  function screen(html) { const el = document.getElementById("nc"); el.innerHTML = html; return el; }
  function later(ms, f) { clearTimeout(S.timer); const s = S; S.timer = setTimeout(() => { if (S === s) f(); }, ms); }

  function intro() {
    screen(`<div class="nctop">${dino()}<div class="box target">${group(3, S.theme.key)}</div></div>`);
    later(3000, nextTask);
  }

  function nextTask() {
    let t;
    if (S.placing) {
      if (S.place.done || S.results.length >= 10) return finish();
      t = R.task(S.place.step, S.rnd);
    } else {
      if (S.i >= S.tasks.length) return finish();
      t = S.tasks[S.i];
    }
    S.i++; S.cur = t; S.tries = 0; S.keys = null;
    ({ pick: showPick, numeral: showPick, onemore: showPick, give: showGive, more: showMore, board: showBoard })[t.kind](t);
    clearTimeout(S.wait); const s = S;
    S.wait = setTimeout(() => { if (S === s && S.cur === t && !S.over) reveal(); }, 45000);
  }

  function done(result) {
    const t = S.cur; S.over = true; clearTimeout(S.wait);
    S.results.push({ step: t.step, kind: t.kind, result });
    if (S.placing) S.place = R.place(S.place, result === "first");
    if (result !== "shown") cheer();
    later(result === "shown" ? 3200 : 2200, () => { S.over = false; nextTask(); });
  }
  function cheer() {
    const el = document.getElementById("nc");
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("div"); s.className = "star"; s.innerHTML = STAR;
      const a = (i / 8) * Math.PI * 2; s.style.setProperty("--x", Math.cos(a) * 38 + "vw"); s.style.setProperty("--y", Math.sin(a) * 36 + "vh");
      el.appendChild(s);
    }
  }
  function miss(btn) {
    S.tries++;
    if (btn) btn.classList.add("no");
    if (S.tries >= 2) reveal();
  }
  function reveal() { // count together: the things light up one by one, then the right answer
    S.over = true;
    const el = document.getElementById("nc");
    el.querySelectorAll(".target, .plate, .card").forEach((b) => b.classList.remove("nccount"));
    const box = el.querySelector(".target") || el.querySelector(".plate"); if (box) box.classList.add("nccount");
    if (S.reveal) S.reveal();
    const right = el.querySelector(".card[data-right]"); if (right) { right.classList.remove("no"); right.classList.add("hint"); }
    done("shown");
  }

  // ---- pick: which card has as many? (also numeral cards and "one more") ----
  function showPick(t) {
    const key = S.theme.key;
    const cap = Math.max(t.n, ...t.options);
    const target = t.kind === "onemore" ? group(t.n, key, { newLast: true, cap }) : t.kind === "numeral" ? group(t.n, key, { cap }) : group(t.n, key, { empty: true, cap });
    const card = (k, i) => {
      const inner = t.kind === "numeral" ? `<div class="digit">${FA(k)}</div>` : group(k, key, { cap }) + (digitsOn() ? `<div class="digit" style="font-size:4vh">${FA(k)}</div>` : "");
      return `<button class="card" type="button" style="--c:${COL[ORDER[i]]}" ${k === t.n ? "data-right" : ""}>${inner}</button>`;
    };
    const el = screen(`<div class="nctop">${dino()}<div class="box target">${target}</div></div><div class="ncrow">${t.options.map(card).join("")}</div>`);
    el.querySelectorAll(".card").forEach((b) => { b.onclick = () => choose(b); });
    el.querySelector(".card").focus({ preventScroll: true });
    S.reveal = null;
    S.keys = (c) => { const i = ORDER.indexOf(c); if (i >= 0) choose(el.querySelectorAll(".card")[i]); };
  }
  function choose(b) {
    if (!b || S.over || b.classList.contains("no")) return;
    if (b.hasAttribute("data-right")) {
      b.classList.add("yes");
      const box = document.querySelector("#nc .target");
      if (box && S.cur.kind === "pick") box.innerHTML = group(S.cur.n, S.theme.key, { cap: Math.max(...S.cur.options) }); // the empty spots fill up
      done(S.tries ? "second" : "first");
    } else miss(b);
  }

  // ---- give: put as many on the plate as on the card ----
  function showGive(t) {
    const key = S.theme.key;
    S.have = 0;
    const el = screen(`<div class="nctop">${dino()}<div class="box target">${group(t.n, key)}</div></div>
      <div class="box plate">${group(0, key, { cap: t.n })}</div>
      <div class="ncrow"><button class="key" type="button" data-k="red" style="--c:${COL.red}">${MINUS}</button>
      <button class="key" type="button" data-k="yellow" style="--c:${COL.yellow}"><svg viewBox="-10 -10 20 20">${ITEM[key]}</svg></button>
      <button class="key" type="button" data-k="green" style="--c:${COL.green}">${CHECK}</button></div>`);
    const draw = () => { el.querySelector(".plate").innerHTML = group(S.have, key, { cap: Math.max(t.n, S.have) }); };
    const act = (c) => {
      if (S.over) return;
      if (c === "yellow") { S.have = Math.min(10, S.have + 1); draw(); }
      else if (c === "red") { S.have = Math.max(0, S.have - 1); draw(); }
      else if (c === "green") {
        if (S.have === t.n) done(S.tries ? "second" : "first");
        else { const p = el.querySelector(".plate"); p.classList.remove("no"); void p.offsetWidth; p.style.animation = "ncshake .5s"; setTimeout(() => { p.style.animation = ""; }, 600); miss(null); }
      }
    };
    el.querySelectorAll(".key").forEach((b) => { b.onclick = () => act(b.dataset.k); });
    el.querySelector('[data-k="yellow"]').focus({ preventScroll: true });
    S.reveal = () => { S.have = t.n; draw(); el.querySelector(".plate").classList.add("nccount"); };
    S.keys = act;
  }

  // ---- more: which basket has more? ----
  function showMore(t) {
    const key = S.theme.key, big = t.a > t.b ? 0 : 1;
    const el = screen(`<div class="nctop">${dino()}</div><div class="ncrow">${[t.a, t.b].map((k, i) =>
      `<button class="card wide" type="button" style="--c:${COL[ORDER[i]]}" ${i === big ? "data-right" : ""}>${group(k, key, { cap: Math.max(t.a, t.b) })}</button>`).join("")}</div>`);
    el.querySelectorAll(".card").forEach((b) => { b.onclick = () => choose(b); });
    el.querySelector(".card").focus({ preventScroll: true });
    S.reveal = () => el.querySelectorAll(".card").forEach((b) => b.classList.add("nccount"));
    S.keys = (c) => { const i = ORDER.indexOf(c); if (i === 0 || i === 1) choose(el.querySelectorAll(".card")[i]); };
  }

  // ---- board: the dinosaur walks along numbered squares 1 to 10 ----
  function showBoard() {
    S.at = 0;
    const el = screen(`<div class="ncboard">${Array.from({ length: 10 }, (_, i) => `<div class="sq" data-i="${i + 1}">${FA(i + 1)}</div>`).join("")}</div>
      <button class="die" type="button" style="--c:${COL.yellow}">${dieFace(1)}</button>`);
    const tok = `<div class="tok"><svg viewBox="0 0 200 160">${typeof dinoSvg === "function" ? dinoSvg({}) : ""}</svg></div>`;
    const put = () => el.querySelectorAll(".sq").forEach((q) => { const i = +q.dataset.i; q.classList.toggle("on", i <= S.at); const t = q.querySelector(".tok"); if (t) t.remove(); if (i === Math.max(1, S.at)) q.insertAdjacentHTML("beforeend", tok); });
    put();
    let moving = false;
    const roll = () => {
      if (moving || S.over) return;
      const k = 1 + Math.floor(S.rnd() * 2); moving = true;
      el.querySelector(".die").innerHTML = dieFace(k);
      let left = k;
      const hop = () => {
        if (S.over) return;
        S.at = Math.min(10, S.at + 1); put(); left--;
        if (S.at >= 10) { moving = false; done("first"); return; }
        if (left > 0) setTimeout(hop, 700); else moving = false;
      };
      setTimeout(hop, 500);
    };
    el.querySelector(".die").onclick = roll;
    el.querySelector(".die").focus({ preventScroll: true });
    S.reveal = () => { S.at = 10; put(); };
    S.keys = (c) => { if (c === "yellow") roll(); };
  }

  // ---- the end ----
  async function finish() {
    clearTimeout(S.wait); S.cur = null;
    const main = S.placing ? [] : S.results.slice(1).filter((r) => r.step === S.step); // the warm-up does not count
    const first = S.placing ? 0 : main.filter((r) => r.result === "first").length, total = S.placing ? 0 : main.length;
    const step = S.placing ? S.place.step : S.step;
    const next = S.placing ? S.place.step : R.nextStep(S.step, [...saved.history, { step: S.step, first, total }]);
    const body = { day: dayKey(), step, first, total, next };
    saved = { step: next, history: [...saved.history, { day: body.day, step, first, total }].slice(-60) }; saveLocal(saved);
    if (API) { const r = await NT.call("/class/save", body); if (r.ok && r.body) { saved = r.body; saveLocal(saved); } }
    const el = screen(`<div class="nctop">${dino()}</div><div class="box target">${group(3, "car")}</div>`);
    el.querySelector(".ncdino").classList.add("ncdancing"); cheer();
    later(4500, close);
  }
  function close() {
    clearTimeout(S.timer); clearTimeout(S.wait);
    const el = document.getElementById("nc"); if (el) el.remove();
    const end = S.onEnd; S = null;
    if (end) end();
  }
  function abort() { // back key: today's class stops here; it comes again tomorrow
    if (!S) return;
    if (!S.placing && S.results.length) {
      const main = S.results.slice(1).filter((r) => r.step === S.step);
      const body = { day: dayKey(), step: S.step, first: main.filter((r) => r.result === "first").length, total: main.length, next: S.step };
      if (API) NT.call("/class/save", body);
    }
    close();
  }

  const COLOR = { 403: "red", 404: "green", 405: "yellow", 406: "blue", ColorF0Red: "red", ColorF1Green: "green", ColorF2Yellow: "yellow", ColorF3Blue: "blue" };
  window.classKey = (e) => {
    if (!S) return false;
    const c = COLOR[e.keyCode] || COLOR[e.key];
    if (c) { if (S.keys) S.keys(c); return true; }
    if (["Escape", "Backspace", "GoBack", "BrowserBack", "XF86Back"].includes(e.key) || [10009, 461, 8, 27].includes(e.keyCode)) { abort(); return true; }
    if (e.key === "Enter" || e.keyCode === 13) {
      const f = document.activeElement;
      if (f && document.getElementById("nc") && document.getElementById("nc").contains(f)) f.click();
      return true;
    }
    if (e.key.startsWith("Arrow")) {
      const all = [...document.querySelectorAll("#nc button")], i = all.indexOf(document.activeElement);
      const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      if (all.length) all[(i + d + all.length) % all.length].focus({ preventScroll: true });
      return true;
    }
    return true; // nothing else leaks to the page under the class
  };
})();
