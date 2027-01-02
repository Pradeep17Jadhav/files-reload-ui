import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { loadPage, NOT_FOUND, PAGES } from "../../src/app/router";
import { headOf } from "../../src/app/seo";
import type { Guide } from "../../src/tools/guide";
import { TOOLS } from "../../src/tools/registry";

const SITE = "https://example.com";
const guides = async () => Promise.all(TOOLS.filter(({ id }) => existsSync(`src/tools/${id}/guide.ts`)).map(async ({ id, name }) => ({ id, name, guide: ((await import(`../../src/tools/${id}/guide.ts`)) as { default: Guide }).default })));

test("every tool has a guide", () => {
  expect(TOOLS.filter(({ id }) => !existsSync(`src/tools/${id}/guide.ts`)).map(({ id }) => id)).toEqual([]);
});

test("guides are fit for search engines, and lead to other tools", async () => {
  const all = await guides();
  const answers = all.flatMap(({ guide }) => guide.questions.map(([, answer]) => answer));
  expect(answers.filter((answer, i) => answers.indexOf(answer) !== i), "the same answer twice").toEqual([]);
  expect(new Set(all.map(({ guide }) => guide.title)).size).toBe(all.length);
  for (const { id, name, guide } of all) {
    expect(guide.title.startsWith(name), `${id}: begins with its name`).toBe(true);
    expect(guide.title.length, `${id}: title`).toBeLessThanOrEqual(46);
    expect(guide.description.length, `${id}: description`).toBeGreaterThan(70);
    expect(guide.description.length, `${id}: description`).toBeLessThanOrEqual(160);
    for (const [ask, answer] of guide.questions) expect(answer.match(/[.?!]”?(?= |$)/g)!.length, `${id}: ${ask}`).toBeGreaterThanOrEqual(2);
    expect([3, 4], `${id}: steps`).toContain(guide.steps.length);
    expect(guide.facts.length, `${id}: facts`).toBeGreaterThanOrEqual(2);
    expect([6, 7, 8], `${id}: questions`).toContain(guide.questions.length);
    expect(new Set(guide.questions.map(([ask]) => ask)).size, `${id}: the same question twice`).toBe(guide.questions.length);
    for (const [ask] of guide.questions) expect(ask, id).toMatch(/\?$/);
    expect([3, 4], `${id}: related`).toContain(guide.related.length);
    expect(new Set(guide.related).size, id).toBe(guide.related.length);
    for (const other of guide.related) expect(TOOLS.some((tool) => tool.id === other && other !== id), `${id} leads to ${other}`).toBe(true);
  }
});

test("every page has a title and a description of its own", async () => {
  const pages = await Promise.all([...PAGES, NOT_FOUND].map(({ path }) => loadPage(path)));
  for (const key of ["title", "description"] as const) expect(new Set(pages.map((page) => page[key])).size, key).toBe(pages.length);
  for (const { path, title } of pages) expect(title.length, path).toBeLessThanOrEqual(60);
});

test("search engines get whole addresses, or none", async () => {
  const page = await loadPage("/trim-audio/");
  const tags = headOf(page, SITE, true);
  expect(tags).toContainEqual(["link", { rel: "canonical", href: `${SITE}/trim-audio/` }]);
  const { "@graph": graph } = JSON.parse(tags.find(([name]) => name === "script")![2]!) as { "@graph": { "@type": string; itemListElement?: { item: string }[] }[] };
  expect(graph.map((part) => part["@type"])).toEqual(["WebApplication", "BreadcrumbList"]);
  expect(graph[1]!.itemListElement!.map(({ item }) => item)).toEqual([`${SITE}/`, `${SITE}/audio/`, `${SITE}/trim-audio/`]);
  expect(JSON.stringify(headOf(page, "", true))).not.toMatch(/canonical|og:url|og:image|ld\+json/);
  expect(headOf(page, SITE, false)).toEqual([["meta", { name: "robots", content: "noindex" }]]);
});
