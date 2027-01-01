import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { HEADERS } from "../../scripts/headers.mjs";

test("Vercel sends the same security headers as the preview", () => {
  const { headers } = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
  expect(headers[0]!.source).toBe("/(.*)");
  expect(Object.fromEntries(headers[0]!.headers.map(({ key, value }) => [key, value]))).toEqual(HEADERS);
});
