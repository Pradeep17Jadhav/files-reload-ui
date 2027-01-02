import { expect, test } from "vitest";
import { PROJECTS } from "../../src/lib/projects";

test("the footer shows two to four other projects, and no address stands in the list twice", () => {
  const shown: string[] = PROJECTS.filter(({ show }) => show).map(({ id }) => id);
  expect(shown.length).toBeGreaterThanOrEqual(2);
  expect(shown.length).toBeLessThanOrEqual(4);
  // This site itself, and the library that the last line links to.
  for (const id of ["filesreload", "uireload"]) expect(shown).not.toContain(id);
  expect(new Set(PROJECTS.map(({ url }) => url)).size).toBe(PROJECTS.length);
});
