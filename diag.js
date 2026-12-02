/* Fault finding on the TV: a detailed record of what the player was doing, sent to our
   server (/api/diag, kept apart from the parents' log) whenever something goes wrong.

   - Always in memory: the last 90 moments: every player state change, every 2 s while a
     video is open (time, how far it has loaded, quality, sound, network, memory), every
     video opened or tried again, and the messages YouTube's player sends to the page.
   - Sent at once, with all of that: a YouTube error, a page error, a picture stuck while
     "playing" (time not moving for 6 s), loading for more than 6 s, the network dropping.
   - Kept in this device's storage until the server has it (at most 40 reports).
   Read on the server: /var/lib/private/kids-tube/families/<family>/diag/<UTC day>.jsonl
   The TV page hands in its player, playingId, playingCat, retried and device: diag.use(() => ({ ... })). */
(() => {
  const BOOT = Date.now(), trail = [], msgs = [];
  let ctx = () => ({});
  const get = (name) => { try { return ctx()[name]; } catch (e) { return undefined; } };
  const P = () => { const p = get("player"); return p && typeof p.getPlayerState === "function" ? p : null; };
  const call = (p, fn) => { try { return p[fn](); } catch (e) { return undefined; } };
  const round = (x, n = 1) => (typeof x === "number" && isFinite(x) ? Math.round(x * 10 ** n) / 10 ** n : x);
  function snap() {
    const p = P(), c = navigator.connection || {}, m = performance.memory;
    const s = { up: Math.round((Date.now() - BOOT) / 1000), vis: document.visibilityState, on: navigator.onLine };
    if (c.effectiveType) Object.assign(s, { net: c.effectiveType, down: c.downlink, rtt: c.rtt });
    if (m) s.mem = Math.round(m.usedJSHeapSize / 1e6);
    if (p) {
      const dur = call(p, "getDuration"), lf = call(p, "getVideoLoadedFraction");
      Object.assign(s, { st: call(p, "getPlayerState"), t: round(call(p, "getCurrentTime")), dur: round(dur, 0),
        loaded: round(lf * dur), q: call(p, "getPlaybackQuality"), rate: call(p, "getPlaybackRate"),
        vol: call(p, "getVolume"), muted: call(p, "isMuted") });
    }
    return s;
  }
  function note(k, extra) {
    trail.push(Object.assign({ ms: Date.now() - BOOT, k }, extra || {}, snap()));
    if (trail.length > 90) trail.shift();
  }
  // What YouTube's player tells the page (its own events), the last 40, short.
  addEventListener("message", (e) => {
    if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin || "http://x").hostname)) return;
    let d = e.data, k = "?";
    try { if (typeof d === "string") d = JSON.parse(d); k = d.event || "?"; } catch (err) { /* not JSON */ }
    const info = d && d.info, row = { ms: Date.now() - BOOT, k };
    if (info && typeof info === "object") row.keys = Object.keys(info).slice(0, 12).join(",");
    const raw = typeof e.data === "string" ? e.data : JSON.stringify(e.data);
    if (/error|fail|bot|sign in|unavailable/i.test(raw) || k !== "infoDelivery") row.raw = raw.slice(0, 600);
    const routine = k === "infoDelivery" && !row.raw && /^(currentTime|videoBytesLoaded|videoLoadedFraction|currentTimeLastUpdated_|playbackRate|mediaReferenceTime|progressState|,)*$/.test(row.keys || "");
    if (routine) return; // the progress it sends 4 times a second: the 2-second moments already have it
    msgs.push(row); if (msgs.length > 40) msgs.shift();
  });

  let queue = [];
  try { queue = JSON.parse(localStorage.getItem("diagQ") || "[]") || []; } catch (e) { queue = []; }
  const keep = () => { try { localStorage.setItem("diagQ", JSON.stringify(queue)); } catch (e) { queue = queue.slice(-10); } };
  let sending = false;
  async function flush() {
    if (sending || !queue.length || !window.NT || !NT.base || !NT.token()) return;
    sending = true;
    try {
      const dev = get("device") || "unknown", batch = queue.slice(0, 10);
      const r = await NT.call("/diag", { device: String(dev).slice(0, 40), events: batch });
      if (r && r.ok) { queue = queue.slice(batch.length); keep(); }
    } catch (e) { /* offline: try again later */ }
    sending = false;
    if (queue.length) setTimeout(flush, 3000);
  }
  setInterval(flush, 60000);

  /* The server keeps one report up to 30 KB (as it writes it, Persian letters take 6 bytes each).
     Too big and it keeps only its name, so: drop the oldest moments and YouTube messages until it fits. */
  const size = (ev) => JSON.stringify(ev).replace(/[^\x00-\x7f]/g, "uXXXXX").length;
  function fit(ev) {
    const LIMIT = 26000;
    if (size(ev) > LIMIT) ev.yt.forEach((m, i) => { if (m.raw && i < ev.yt.length - 5) m.raw = m.raw.slice(0, 200); });
    while (size(ev) > LIMIT && ev.yt.length > 12) ev.yt.splice(0, Math.ceil(ev.yt.length / 5));
    while (size(ev) > LIMIT && ev.trail.length > 15) ev.trail.splice(0, Math.ceil(ev.trail.length / 5));
    while (size(ev) > LIMIT && (ev.trail.length || ev.yt.length)) { ev.trail.shift(); ev.yt.shift(); }
    return ev;
  }
  function report(k, extra) {
    const p = P(), cat = get("playingCat"), ev = Object.assign({ k, at: Date.now(), v: get("playingId") || null, s: cat && cat.key || null }, extra || {});
    const tries = get("retried"); if (tries && ev.v) ev.retry = tries[ev.v] || 0;
    ev.now = snap();
    if (p) {
      const vd = call(p, "getVideoData") || {};
      Object.assign(ev, { title: vd.title, author: vd.author, url: call(p, "getVideoUrl"), levels: call(p, "getAvailableQualityLevels"),
        frame: (() => { try { const f = p.getIframe(); return f.src.split("?")[0] + " " + f.clientWidth + "x" + f.clientHeight; } catch (e) { return undefined; } })() });
    }
    Object.assign(ev, { ua: navigator.userAgent, screen: screen.width + "x" + screen.height + "@" + (devicePixelRatio || 1), page: location.href.split("#")[0],
      trail: trail.slice(), yt: msgs.slice() });
    fit(ev);
    note("report:" + k);
    queue.push(ev); if (queue.length > 40) queue = queue.slice(-40);
    keep(); flush();
  }

  // Every 2 s while a video is open: a moment in the trail; and watch for a stuck picture or long loading.
  let lastT = null, sameFor = 0, loadFor = 0, told = {};
  setInterval(() => {
    const p = P(); if (!p || !get("playingId")) return;
    const st = call(p, "getPlayerState"), t = call(p, "getCurrentTime");
    note("tick");
    if (st === 1 && t === lastT) sameFor += 2; else sameFor = 0;
    loadFor = st === 3 ? loadFor + 2 : 0;
    lastT = t;
    const key = get("playingId") + ":" + Math.floor((t || 0) / 30);
    if (sameFor >= 6 && told.stuck !== key) { told.stuck = key; report("stuck", { secs: sameFor }); }
    if (loadFor >= 6 && told.load !== key) { told.load = key; report("slow-load", { secs: loadFor }); }
  }, 2000);

  addEventListener("error", (e) => report("page-error", { msg: String(e.message).slice(0, 300), src: (e.filename || "").split("/").pop() + ":" + e.lineno + ":" + e.colno, stack: e.error && String(e.error.stack).slice(0, 800) }));
  addEventListener("unhandledrejection", (e) => report("promise-error", { msg: String(e.reason && (e.reason.stack || e.reason)).slice(0, 800) }));
  addEventListener("securitypolicyviolation", (e) => report("blocked", { what: e.violatedDirective, url: String(e.blockedURI).slice(0, 200) }));
  addEventListener("offline", () => { note("offline"); report("offline"); });
  addEventListener("online", () => note("online"));
  document.addEventListener("visibilitychange", () => note("visibility"));

  window.diag = {
    use: (f) => { ctx = f; }, note, report, flush,
    state: (e) => note("state", { to: e && e.data }),
    error: (e) => report("yt-error", { code: e && e.data }),
    quality: (e) => note("quality", { to: e && e.data }),
    rate: (e) => note("rate", { to: e && e.data }),
    trail: () => trail.slice(), queue: () => queue.slice(), fit, size, // for checking from the console
  };
  setTimeout(() => report("boot"), 5000); // once per opening: which device and version, so faults can be matched to it
})();
