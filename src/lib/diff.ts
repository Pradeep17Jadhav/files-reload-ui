/** Finds what stayed the same between two long lists, so that everything else is what was removed or added. */

type Pair = [a: number, b: number];

/** So many steps are tried between two anchors before a part counts as rewritten. It keeps the memory small. */
const MAX_STEPS = 1500;
/** So many in a row have to be the same, and be there only once, to be an anchor. */
const RUN = 4;

/** The places that are the same in both lists, in order. `run` is how many in a row make an anchor in long lists. */
export function matches(a: readonly string[], b: readonly string[], run = RUN): Pair[] {
  const found: Pair[] = [];
  let [fromA, fromB] = [0, 0];
  // Short lists are searched as a whole, which always finds the most.
  const fixed = a.length + b.length > MAX_STEPS ? anchors(a, b, run) : [];
  for (const [toA, toB] of [...fixed, [a.length, b.length] as Pair]) {
    between(a, b, fromA, toA, fromB, toB, found);
    if (toA < a.length) found.push([toA, toB]);
    [fromA, fromB] = [toA + 1, toB + 1];
  }
  return found;
}

/** Short runs that are only once in each list are surely the same place. They cut a long search into short ones. */
function anchors(a: readonly string[], b: readonly string[], run: number): Pair[] {
  const once = (list: readonly string[]) => {
    const places = new Map<string, number>();
    for (let i = 0; i + run <= list.length; i++) {
      const key = list.slice(i, i + run).join("\u0000");
      places.set(key, places.has(key) ? -1 : i);
    }
    return places;
  };
  const inB = once(b);
  const pairs: Pair[] = [];
  for (const [key, at] of once(a)) {
    const other = inB.get(key) ?? -1;
    if (at >= 0 && other >= 0) pairs.push([at, other]);
  }
  return rising(pairs);
}

/** The longest part of the pairs, sorted by their first number, whose second numbers rise too. */
function rising(pairs: Pair[]): Pair[] {
  const ends: number[] = [];
  const before = new Int32Array(pairs.length).fill(-1);
  pairs.forEach(([, b], i) => {
    let [low, high] = [0, ends.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (pairs[ends[middle]!]![1] < b) low = middle + 1;
      else high = middle;
    }
    if (low) before[i] = ends[low - 1]!;
    ends[low] = i;
  });
  const result: Pair[] = [];
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before[i]!) result.push(pairs[i]!);
  return result.reverse();
}

/** The shortest way from one part to the other, by the method of Myers. */
function between(a: readonly string[], b: readonly string[], fromA: number, toA: number, fromB: number, toB: number, found: Pair[]): void {
  while (fromA < toA && fromB < toB && a[fromA] === b[fromB]) found.push([fromA++, fromB++]);
  const tail: Pair[] = [];
  while (fromA < toA && fromB < toB && a[toA - 1] === b[toB - 1]) tail.push([--toA, --toB]);
  const [n, m] = [toA - fromA, toB - fromB];
  if (n && m) found.push(...shortest(a, b, fromA, fromB, n, m));
  found.push(...tail.reverse());
}

function shortest(a: readonly string[], b: readonly string[], fromA: number, fromB: number, n: number, m: number): Pair[] {
  const most = Math.min(n + m, MAX_STEPS);
  const middle = most + 1;
  const reach = new Int32Array(2 * most + 3);
  const trail: Int32Array[] = [];
  for (let steps = 0; steps <= most; steps++) {
    trail.push(reach.slice(middle - steps - 1, middle + steps + 2));
    for (let k = -steps; k <= steps; k += 2) {
      let x = k === -steps || (k !== steps && reach[middle + k - 1]! < reach[middle + k + 1]!) ? reach[middle + k + 1]! : reach[middle + k - 1]! + 1;
      while (x < n && x - k < m && a[fromA + x] === b[fromB + x - k]) x++;
      reach[middle + k] = x;
      if (x < n || x - k < m) continue;
      return back(trail, k, n).map(([left, right]) => [fromA + left, fromB + right]);
    }
  }
  return [];
}

function back(trail: Int32Array[], k: number, x: number): Pair[] {
  const pairs: Pair[] = [];
  for (let steps = trail.length - 1; steps >= 0; steps--) {
    const reach = trail[steps]!;
    const at = (line: number) => reach[line + steps + 1]!;
    const down = k === -steps || (k !== steps && at(k - 1) < at(k + 1));
    const line = down ? k + 1 : k - 1;
    const start = steps ? (down ? at(line) : at(line) + 1) : 0;
    while (x > start) pairs.push([--x, x - k]);
    if (steps) x = at(line);
    k = line;
  }
  return pairs.reverse();
}
