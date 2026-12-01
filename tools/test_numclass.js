// Run: node kids-tube/tools/test_numclass.js
const assert = require("assert");
const R = require("../numclass-rules.js");
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

assert.deepStrictEqual(R.STEPS.map((s) => s.id), [1, 2, 3, 4, 5, 6, 7]);
for (let id = 1; id <= 7; id++) for (let k = 0; k < 200; k++) {
  const t = R.task(id, rnd), s = R.STEPS[id - 1];
  assert.ok(s.kinds.includes(t.kind), `step ${id} kind ${t.kind}`);
  if (t.options) { assert.strictEqual(t.options.length, 4); assert.ok(t.options.includes(t.n)); assert.strictEqual(new Set(t.options).size, 4); }
  if (t.kind === "pick" || t.kind === "give" || t.kind === "numeral") assert.ok(t.n >= s.lo && t.n <= s.hi, `n ${t.n} in step ${id}`);
  if (t.kind === "more") assert.ok(t.a !== t.b && t.a >= 1 && t.b <= 5);
  if (t.kind === "onemore") assert.strictEqual(t.n, t.from + 1);
}
const l = R.lesson(3, rnd); assert.strictEqual(l.length, 5); assert.strictEqual(l[0].step, 2); assert.ok(l.slice(1).every((t) => t.step === 3));
assert.strictEqual(R.lesson(1, rnd)[0].step, 1);
// placement
let st = { step: 1, inStep: 0, done: false };
st = R.place(st, true); assert.deepStrictEqual(st, { step: 1, inStep: 1, done: false });
st = R.place(st, true); assert.deepStrictEqual(st, { step: 2, inStep: 0, done: false });
st = R.place(st, false); assert.deepStrictEqual(st, { step: 2, inStep: 0, done: true });
assert.deepStrictEqual(R.place({ step: 7, inStep: 1, done: false }, true), { step: 7, inStep: 0, done: true });
// moving up and down
assert.strictEqual(R.nextStep(3, [{ step: 3, first: 4, total: 4 }]), 3); // one good class is not enough
assert.strictEqual(R.nextStep(3, [{ step: 3, first: 4, total: 5 }, { step: 3, first: 5, total: 5 }]), 4);
assert.strictEqual(R.nextStep(3, [{ step: 2, first: 5, total: 5 }, { step: 3, first: 5, total: 5 }]), 3); // the older one was another step
assert.strictEqual(R.nextStep(3, [{ step: 3, first: 1, total: 4 }, { step: 3, first: 1, total: 5 }]), 2);
assert.strictEqual(R.nextStep(1, [{ step: 1, first: 0, total: 4 }, { step: 1, first: 0, total: 4 }]), 1);
assert.strictEqual(R.nextStep(7, [{ step: 7, first: 4, total: 4 }, { step: 7, first: 4, total: 4 }]), 7);
assert.strictEqual(R.nextStep(3, [{ step: 3, first: 3, total: 4 }, { step: 3, first: 2, total: 4 }]), 3); // in between: stay
console.log("numclass rules: ok");
