/* Toy missions at break time. The parents keep Noyan's real toys (a name and a
   photo each) and short missions with them, each in a parent's own recorded
   voice, in the parents' page ("اسباب‌بازی‌های نویان"). When a turn of watching
   ends and "Play time!" comes, the TV shows one mission: the photos of its toys,
   big, and the parent's voice saying it. The speaker button (or OK) says it
   again. One mission per break, the same one if the screen is drawn again; the
   next break brings another. Only missions with a recorded voice are used. */
(function () {
  const $ = (id) => document.getElementById(id);
  let tz = { toys: [], missions: [] }, shown = null;
  const media = {}; // kind-id -> data URL (or null)
  const ok = () => typeof API !== "undefined" && API && NT.token();

  document.head.insertAdjacentHTML("beforeend", `<style>
  .rest.mission .scene { height: min(24vh, 30vw); }
  .tmis { display: flex; align-items: center; gap: 3vw; margin-top: 1vh; direction: ltr; }
  .tmis .pics { display: flex; gap: 1.6vw; }
  .tmis .pics img { height: min(30vh, 22vw); max-width: 26vw; aspect-ratio: 1; object-fit: cover; border-radius: 24px; border: 6px solid #fff;
    box-shadow: 0 8px 0 rgba(29,43,79,.15), 0 12px 30px rgba(0,0,0,.18); animation: tmIn .6s cubic-bezier(.3,1.5,.5,1) both; background: #fff; }
  .tmis .pics img:nth-child(2) { animation-delay: .12s; transform: rotate(2deg); } .tmis .pics img:nth-child(3) { animation-delay: .24s; } .tmis .pics img:nth-child(4) { animation-delay: .36s; }
  @keyframes tmIn { from { transform: scale(.3) rotate(-10deg); opacity: 0; } }
  .tmis .say { width: min(16vh, 12vw); aspect-ratio: 1; border-radius: 50%; border: 0; cursor: pointer; display: grid; place-items: center;
    background: radial-gradient(circle at 35% 30%, #fff8e1, #ffd36b 55%, #f2a93b); box-shadow: 0 1vh 0 #c97f22; }
  .tmis .say svg { width: 52%; }
  .tmis .say.on svg { animation: tmThump .35s ease-out infinite; }
  @keyframes tmThump { 40% { transform: scale(1.15); } }
  </style>`);

  async function load() {
    if (!ok()) return;
    const r = await NT.call("/toys", {});
    if (r.ok && r.body && Array.isArray(r.body.missions)) tz = r.body;
  }
  async function get(kind, id) {
    const k = kind + "-" + id;
    if (media[k] !== undefined) return media[k];
    const r = await NT.call("/toys/media", { kind, id });
    return (media[k] = r.ok && r.body ? r.body.data : null);
  }
  function pick() { // one mission per break: the same while this break lasts, another at the next
    const ready = tz.missions.filter((m) => m.voice);
    if (!ready.length) return null;
    const breakNo = typeof turnEnds === "function" ? turnEnds().filter(Boolean).length : 0;
    const key = (typeof dayKey === "function" ? dayKey() : "") + "#" + breakNo;
    let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { m: ready[h % ready.length], key };
  }
  let audio = null;
  async function say(m, btn) {
    const d = await get("voice", m.id); if (!d) return;
    try { if (audio) audio.pause(); } catch (e) {}
    audio = new Audio(d);
    btn.classList.add("on"); audio.onended = audio.onpause = () => btn.classList.remove("on");
    audio.play().catch(() => btn.classList.remove("on"));
  }
  const SPEAKER = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" fill="#7a4a12"/></svg>`;

  // Draw this break's mission into box (the break screen calls it). True when there is one.
  window.toyMission = (box, holder) => {
    const p = pick();
    if (!box) return false;
    box.innerHTML = "";
    if (holder) holder.classList.toggle("mission", !!p);
    if (!p) return false;
    const m = p.m, toys = m.toys.map((id) => tz.toys.find((t) => t.id === id)).filter((t) => t && t.pic);
    box.innerHTML = `<div class="tmis"><div class="pics"></div><button class="say" type="button" aria-label="Say the mission again">${SPEAKER}</button></div>`;
    const pics = box.querySelector(".pics"), btn = box.querySelector(".say");
    toys.forEach((t) => { const im = document.createElement("img"); im.alt = ""; pics.appendChild(im); get("pic", t.id).then((d) => { if (d) im.src = d; else im.remove(); }); });
    btn.onclick = () => say(m, btn);
    if (shown !== p.key) { shown = p.key; setTimeout(() => { if (btn.isConnected) say(m, btn); }, 1400); } // said once by itself; again only when asked
    return true;
  };
  window.toyMissionSay = () => { const b = document.querySelector(".tmis .say"); if (b) { b.click(); return true; } return false; };

  load();
  setInterval(load, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
