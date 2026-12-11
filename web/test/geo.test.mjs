import test from "node:test";
import assert from "node:assert/strict";
import { blocked } from "../src/lib/geo.ts";

const prod = { NODE_ENV: "production" };
const from = (country, path) => blocked({ country, path }, prod);

test("a US visitor reads the public record and never the pay-in page", () => {
  for (const path of ["/", "/treasury", "/lawmakers", "/lawmakers/cleo-fields", "/lawmakers/cleo-fields/opengraph-image", "/filings", "/filings/20037940-13", "/opengraph-image", "/icon.svg"]) assert.equal(from("US", path), false, path);
  for (const path of ["/fund", "/fund/x", "/treasury/x", "/lawmakers/a/b", "/api/anything", "/blocked"]) assert.equal(from("US", path), true, path);
});

test("an unlocated production visitor is kept out of the pay-in page, a visitor from elsewhere is not", () => {
  assert.equal(from(null, "/fund"), true);
  assert.equal(blocked({ country: null, path: "/fund" }, { ...prod, ALLOW_UNKNOWN_COUNTRY: "1" }), false);
  assert.equal(from("IN", "/fund"), false);
  assert.equal(from(null, "/"), false);
});
