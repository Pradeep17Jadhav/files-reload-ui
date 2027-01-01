import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { findPreset, PICTURE_PRESETS } from "../../src/lib/presets";
import { COMMON } from "../../src/app/Footer";
import { searchTools, toolsOf, TOOLS } from "../../src/tools/registry";
import { TOOLS as EXPECTED } from "../e2e/tool-names";

test("the tools are the ones that the browser tests expect", () => {
  expect(TOOLS.map(({ id, name }) => ({ id, name }))).toEqual(EXPECTED);
});

test("every tool has its own folder, and every folder is a tool", () => {
  const folders = readdirSync("src/tools", { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);
  expect(folders.sort()).toEqual(TOOLS.map(({ id }) => id).sort());
  for (const { id, load } of TOOLS) {
    expect(existsSync(`src/tools/${id}/index.tsx`)).toBe(true);
    // The folder that is loaded has to be the one of the tool, or the page asks for the wrong files.
    expect(load.toString()).toContain(`${id}/index.tsx`);
  }
});

test("the tools in the footer exist, each under its own kind", () => {
  for (const group of ["pdf", "image", "audio", "video", "code"] as const) expect(toolsOf(group).map(({ id }) => id)).toEqual(expect.arrayContaining([...COMMON[group]]));
});

test("addresses, names and descriptions are fit for search engines", () => {
  expect(new Set(TOOLS.map(({ id }) => id)).size).toBe(TOOLS.length);
  expect(new Set(TOOLS.map(({ description }) => description)).size).toBe(TOOLS.length);
  for (const { id, name, description } of TOOLS) {
    expect(id).toMatch(/^[a-z\d]+(-[a-z]+)*$/);
    expect(name.length, name).toBeLessThanOrEqual(30);
    expect(description.length, name).toBeLessThanOrEqual(120);
    expect(searchTools(name).map((tool) => tool.name)).toContain(name);
  }
});

test("presets can be found, and those with rules name the official source", () => {
  expect(new Set(PICTURE_PRESETS.map(({ id }) => id)).size).toBe(PICTURE_PRESETS.length);
  for (const preset of PICTURE_PRESETS) {
    expect(findPreset(preset.id)).toBe(preset);
    if (preset.group !== "screen") expect(preset.source, preset.name).toMatch(/^https:\/\//);
  }
});
