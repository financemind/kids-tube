/* Lullabies and sound-only stories, played with the screen dark. A parent (or
   a grandparent) records them in the parents' page ("لالایی و قصهٔ صوتی").
   On the TV they are cards in the bedtime list and on the screen for babies
   under 18 months (stage 0), where nothing else plays. Pressing one turns the
   whole screen black, with only a faint moon, and plays the recording once;
   any key or a touch stops it. */
(function () {
  let items = [];
  const media = {};
  const ok = () => typeof API !== "undefined" && API && NT.token();

  document.head.insertAdjacentHTML("beforeend", `<style>
  .stories button.lullaby { background: radial-gradient(circle at 50% 35%, #2c3f80, #101736); }
  .stories button.lullaby span { position: absolute; left: 0; right: 0; bottom: 8%; color: #e8ecff; font: 700 clamp(14px, 2.2vh, 22px)/1.3 var(--body); text-align: center; padding: 0 6px; }
  .stories button.lullaby svg { top: 42%; }
  .lulldark { position: fixed; inset: 0; z-index: 60; background: #000; display: grid; place-items: center; cursor: none; transition: opacity 1.2s; }
  .lulldark svg { width: 9vh; opacity: .18; animation: lullGlow 6s ease-in-out infinite; }
  @keyframes lullGlow { 50% { opacity: .08; } }
  </style>`);
  const MOON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3 A9 9 0 1 0 21 15 A7 7 0 0 1 15 3 Z" fill="#ffe08a"/><circle cx="6" cy="5" r="1" fill="#fff"/><circle cx="19" cy="20" r=".8" fill="#fff"/></svg>`;

  async function load() {
    if (!ok()) return;
    const r = await NT.call("/lullabies", {});
    if (r.ok && r.body && Array.isArray(r.body.items)) {
      const had = items.length; items = r.body.items.filter((x) => x.audio);
      if (items.length !== had && typeof renderGrid === "function" && !document.getElementById("home").hidden) renderGrid();
    }
  }
  async function get(x) {
    if (media[x.id] === undefined) { const r = await NT.call("/lullabies/media", { id: x.id }); media[x.id] = r.ok && r.body ? r.body.data : null; }
    return media[x.id];
  }
  let dark = null;
  function stop() {
    if (!dark) return;
    const d = dark; dark = null;
    try { d.audio.pause(); } catch (e) {}
    document.removeEventListener("keydown", d.keys, true);
    d.el.style.opacity = "0"; setTimeout(() => d.el.remove(), 1200);
  }
  async function play(x) {
    stop();
    const data = await get(x); if (!data) return;
    if (typeof quietApp === "function") quietApp(); // the app's own sounds are off while it plays
    const el = document.createElement("div"); el.className = "lulldark"; el.innerHTML = MOON;
    document.body.appendChild(el);
    const audio = new Audio(data);
    const keys = (e) => { e.preventDefault(); e.stopPropagation(); stop(); }; // any key stops it, and does nothing else
    dark = { el, audio, keys };
    setTimeout(() => { if (dark && dark.el === el) document.addEventListener("keydown", keys, true); }, 300); // not the key press that started it
    el.onclick = stop; audio.onended = stop;
    audio.play().catch(stop);
  }

  // Cards for the bedtime list and the babies' screen (index.html calls this). True when there are any.
  window.lullabyButtons = (box) => {
    for (const x of items) {
      const b = document.createElement("button");
      b.className = "lullaby"; b.setAttribute("aria-label", x.title);
      b.innerHTML = `${MOON}<span></span>`; b.querySelector("span").textContent = x.title;
      b.onclick = () => play(x);
      box.appendChild(b);
    }
    return items.length > 0;
  };
  window.lullabyOpen = () => !!dark;

  load();
  setInterval(load, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
