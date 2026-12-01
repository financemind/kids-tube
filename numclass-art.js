/* Drawings shared by the number class on the TV (numclass.js) and the tablet games
   (tablet.html): the little things that get counted, the day's theme colours, and a
   group of N things sized for the biggest count on screen. */
(function () {
  const FA = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const ITEM = {
    apple: '<circle cy="1.5" r="7.5" fill="#e63946"/><path d="M0-5Q1-9 4-9" stroke="#6b3e1f" stroke-width="1.6" fill="none"/><ellipse cx="3.5" cy="-7" rx="3" ry="1.6" fill="#3aa655"/><ellipse cx="-3" cy="-1" rx="1.8" ry="2.6" fill="#fff" opacity=".5"/>',
    candle: '<rect x="-3" y="-3" width="6" height="12" rx="1.5" fill="#6fc3ff"/><path d="M-3 0L3-2M-3 4L3 2M-3 8L3 6" stroke="#fff" stroke-width="1"/><path d="M0-10Q4-6 0-4Q-4-6 0-10Z" fill="#ffb703"/>',
    seat: '<rect x="-6" y="-8" width="12" height="9" rx="2" fill="#2a9d8f"/><rect x="-7" y="0" width="14" height="4" rx="1.5" fill="#21867a"/><path d="M-5 4V9M5 4V9" stroke="#21867a" stroke-width="2"/>',
    flower: [0, 72, 144, 216, 288].map((a) => `<ellipse cy="-4.5" rx="3" ry="4.5" fill="#ff6fa5" transform="rotate(${a})"/>`).join("") + '<circle r="3" fill="#ffd23f"/>',
    fish: '<path d="M-8 0Q-2-7 5 0Q-2 7-8 0Z" fill="#ff8c42"/><path d="M4 0L9-5L9 5Z" fill="#ff8c42"/><circle cx="-4" cy="-1" r="1.2" fill="#24324f"/>',
    balloon: '<ellipse cy="-2" rx="6" ry="7.5" fill="#9b5de5"/><path d="M0 5.5Q-1 8 1 10" stroke="#555" stroke-width=".8" fill="none"/><path d="M-1 5.3L1 5.3L0 6.8Z" fill="#9b5de5"/>',
    star: '<path d="M0-9 2.6-2.8 9.4-2.8 3.9 1.4 6 8.2 0 4.2-6 8.2-3.9 1.4-9.4-2.8-2.6-2.8Z" fill="#ffd23f" stroke="#e8a400" stroke-width=".8"/>',
    car: '<rect x="-8" y="-2" width="16" height="6" rx="2" fill="#e63946"/><path d="M-5-2L-3-6H3L5-2Z" fill="#e63946"/><circle cx="-4.5" cy="5" r="2.2" fill="#24324f"/><circle cx="4.5" cy="5" r="2.2" fill="#24324f"/>',
  };
  const THEMES = [{ key: "apple", bg: "#dff3e4" }, { key: "candle", bg: "#fde7ef" }, { key: "seat", bg: "#e3f2fd" }, { key: "flower", bg: "#fff4d6" },
    { key: "fish", bg: "#d6f1fb" }, { key: "balloon", bg: "#efe6fb" }, { key: "star", bg: "#c9d6f2" }];

  function group(n, key, opt = {}) {
    if (!n) return '<svg viewBox="0 0 24 24"></svg>';
    // The box is sized for the biggest count on screen (opt.cap), so every thing has the same size and only the count differs.
    const cap = Math.max(n, opt.cap || 0), pc = cap <= 5 ? cap : Math.ceil(cap / 2);
    const per = n <= pc ? n : pc, rows = Math.ceil(n / per), W = pc * 24, H = Math.ceil(cap / pc) * 24;
    const x0 = (W - per * 24) / 2, y0 = (H - rows * 24) / 2;
    let g = "";
    for (let i = 0; i < n; i++) {
      const x = x0 + (i % per) * 24 + 12, y = y0 + Math.floor(i / per) * 24 + 12, last = opt.newLast && i === n - 1;
      g += `<g transform="translate(${x} ${y})">${opt.empty ? `<circle class="spot" r="9" style="--i:${i}"/>` : `<g class="it${last ? " new" : ""}" style="--i:${i}">${ITEM[key]}</g>`}</g>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
  }
  window.NCART = { FA, ITEM, THEMES, group };
})();
