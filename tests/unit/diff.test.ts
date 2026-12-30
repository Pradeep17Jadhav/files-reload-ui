import { expect, test } from "vitest";
import { matches } from "../../src/lib/diff";
import { limited } from "../../src/lib/limited";

const words = (text: string) => text.split(" ");
/** What is left of a list without the places that stayed. */
const rest = (list: string[], kept: number[]) => list.filter((_, i) => !kept.includes(i)).join(" ");

test("only the changed words are found", () => {
  const [a, b] = [words("the rent is 1000 dollars and includes water"), words("the rent is 1250 dollars and now includes water")];
  const same = matches(a, b);
  expect(rest(a, same.map(([i]) => i))).toBe("1000");
  expect(rest(b, same.map(([, i]) => i))).toBe("1250 now");
  expect(matches([], ["a"])).toEqual([]);
  expect(matches(["a"], ["b"])).toEqual([]);
  expect(matches(["a", "b"], ["a", "b"])).toEqual([[0, 0], [1, 1]]);
});

test("what is said to be the same always is, in rising order, and there is nothing longer", () => {
  let seed = 3;
  const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 300; round++) {
    const list = () => Array.from({ length: next(14) }, () => "abc"[next(3)]!);
    const [a, b] = [list(), list()];
    const same = matches(a, b);
    same.forEach(([i, j], at) => {
      expect(a[i]).toBe(b[j]);
      if (at) expect(i > same[at - 1]![0] && j > same[at - 1]![1]).toBe(true);
    });
    const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    a.forEach((x, i) => b.forEach((y, j) => { best[i + 1]![j + 1] = x === y ? best[i]![j]! + 1 : Math.max(best[i]![j + 1]!, best[i + 1]![j]!); }));
    expect(same.length).toBe(best[a.length]![b.length]!);
  }
});

test("a long book with a new chapter is compared quickly", () => {
  const a = Array.from({ length: 120_000 }, (_, i) => `w${(i * 7919) % 5000}`);
  const b = [...a.slice(0, 40_000), ...Array.from({ length: 9000 }, (_, i) => `new${i}`), ...a.slice(40_000)];
  const start = performance.now();
  expect(matches(a, b).length).toBeGreaterThan(a.length * 0.99);
  expect(performance.now() - start).toBeLessThan(3000);
});

test("work runs a few at a time, keeps its order, and stops after a failure", async () => {
  let [now, most, started] = [0, 0, 0];
  const work = async (n: number) => {
    most = Math.max(most, ++now);
    started++;
    await new Promise((done) => setTimeout(done, 5 - n));
    now--;
    if (n === 9) throw new Error("no");
    return n * 2;
  };
  expect(await limited([1, 2, 3, 4], 2, work)).toEqual([2, 4, 6, 8]);
  expect(most).toBe(2);
  started = 0;
  await expect(limited([9, 1, 2, 3, 4, 1, 2], 1, work)).rejects.toThrow("no");
  expect(started).toBe(1);
});
