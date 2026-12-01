/* Number class: the ladder and its rules, with no screen code, so node can test
   them (tools/test_numclass.js). The order follows the source cards:
   small numbers first (wynn-1990 Q1, gibson-2020 Q2), "give me N" to check that
   the last number means how many (wynn-1990 Q3, sarnecka-2008 Q1), larger sets
   of things in view (gunderson-2011 Q2), more/less and one more after that
   (sarnecka-2008 Q2-Q3), a board with numbered squares (ramani-2008 Q1-Q2).
   Not from a source: the two-classes rule for moving up or down. */
(function (root) {
  const STEPS = [
    { id: 1, name: "یک، دو، سه", kinds: ["pick"], lo: 1, hi: 3 },
    { id: 2, name: "همین‌قدر بده، تا ۳", kinds: ["give"], lo: 1, hi: 3 },
    { id: 3, name: "شمردن تا ۵", kinds: ["give", "pick"], lo: 3, hi: 5 },
    { id: 4, name: "دسته‌های بزرگ‌تر، تا ۱۰", kinds: ["pick", "give"], lo: 4, hi: 10 },
    { id: 5, name: "بیشتر و کمتر، یکی بیشتر", kinds: ["more", "onemore"], lo: 1, hi: 5 },
    { id: 6, name: "بازی صفحه‌ای ۱ تا ۱۰", kinds: ["board"], lo: 1, hi: 10 },
    { id: 7, name: "رقم‌ها", kinds: ["numeral"], lo: 1, hi: 10 },
  ];
  const clampStep = (id) => STEPS[Math.max(1, Math.min(STEPS.length, id | 0)) - 1];
  const int = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  // Four different counts, one of them n, near n, sorted small to big.
  function choices(n, lo, hi, rnd) {
    const from = Math.max(1, Math.min(lo, n - 3)), to = Math.max(hi, from + 4);
    const pool = [];
    for (let k = from; k <= to; k++) if (k !== n) pool.push(k);
    pool.sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || rnd() - 0.5);
    return [n, ...pool.slice(0, 3)].sort((a, b) => a - b);
  }
  function task(id, rnd) {
    const s = clampStep(id), kind = s.kinds[Math.floor(rnd() * s.kinds.length)];
    if (kind === "board") return { step: s.id, kind, n: 10 };
    if (kind === "more") { const a = int(rnd, 1, 5); let b = int(rnd, 1, 5); while (b === a) b = int(rnd, 1, 5); return { step: s.id, kind, a, b }; }
    if (kind === "onemore") { const from = int(rnd, 1, 4); return { step: s.id, kind, from, n: from + 1, options: choices(from + 1, 1, 6, rnd) }; }
    const n = int(rnd, s.lo, s.hi);
    return kind === "give" ? { step: s.id, kind, n } : { step: s.id, kind, n, options: choices(n, s.lo, s.hi, rnd) };
  }
  function lesson(id, rnd, count = 4) {
    const s = clampStep(id), out = [task(Math.max(1, s.id - 1), rnd)];
    for (let i = 0; i < count; i++) out.push(task(s.id, rnd));
    return out;
  }
  function place(st, ok) {
    if (!ok) return { step: st.step, inStep: 0, done: true };
    if (st.inStep + 1 < 2) return { step: st.step, inStep: st.inStep + 1, done: false };
    if (st.step >= STEPS.length) return { step: st.step, inStep: 0, done: true };
    return { step: st.step + 1, inStep: 0, done: false };
  }
  function nextStep(cur, history) {
    const last = history.filter((h) => h.total > 0).slice(-2);
    if (last.length < 2 || last.some((h) => h.step !== cur)) return cur;
    if (last.every((h) => h.first / h.total >= 0.8)) return Math.min(STEPS.length, cur + 1);
    if (last.every((h) => h.first / h.total < 0.5)) return Math.max(1, cur - 1);
    return cur;
  }
  const api = { STEPS, task, lesson, place, nextStep, choices };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NUMCLASS = api;
})(this);
