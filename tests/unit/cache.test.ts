import { expect, test } from "vitest";
import { Cache } from "../../src/lib/cache";

test("keeps the things used last, and never more than fit", () => {
  const gone: string[] = [];
  const cache = new Cache<string>(3, 100, (value) => gone.push(value));
  for (const name of ["a", "b", "c"]) cache.set(name, name, 10);
  cache.get("a");
  cache.set("d", "d", 10);
  expect(gone).toEqual(["b"]);
  expect(cache.get("a")).toBe("a");

  const small = new Cache<string>(100, 100, (value) => gone.push(value));
  for (let i = 0; i < 6; i++) small.set(`${i}`, `${i}`, 25);
  expect(["0", "1", "2", "3", "4", "5"].map((key) => small.get(key) !== undefined)).toEqual([false, false, true, true, true, true]);
});

test("does not keep what would push out everything else", () => {
  const cache = new Cache<string>(10, 100);
  cache.set("small", "small", 10);
  expect(cache.set("large", "large", 26)).toBe(false);
  expect(cache.get("large")).toBeUndefined();
  expect(cache.get("small")).toBe("small");
  // A new version takes the place of the old one, also in the count of bytes.
  for (let i = 0; i < 50; i++) cache.set("small", `${i}`, 20);
  expect(cache.get("small")).toBe("49");
});

test("forgets everything at once", () => {
  const gone: number[] = [];
  const cache = new Cache<number>(10, 100, (value) => gone.push(value));
  cache.set("a", 1, 1);
  cache.set("b", 2, 1);
  cache.clear();
  expect(gone).toEqual([1, 2]);
  expect(cache.get("a")).toBeUndefined();
});
