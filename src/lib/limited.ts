/** Does the same work for many things, a few at a time, and gives the answers in the order of the things. */
export async function limited<T, R>(items: readonly T[], atOnce: number, work: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const run = async () => {
    for (let i; (i = next++) < items.length; ) {
      try {
        results[i] = await work(items[i]!, i);
      } catch (error) {
        next = items.length; // Nothing new is started once one has failed.
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, run));
  return results;
}
