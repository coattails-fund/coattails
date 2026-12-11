import { test } from "node:test";
import assert from "node:assert/strict";
import { filingId, membersOf, scoreboard, slugify, sortMembers, statusOf } from "../src/lib/stats.ts";
import { blocked } from "../src/lib/geo.ts";
import { buyQueue } from "../lib/queue.mjs";

const line = (over) => ({ type: "P", ticker: "X", token: "0xa", member: "Ann Lee", district: "CA01", traded: "2026-11-01", filed: "2026-11-11", docId: "7", row: 0, ...over });

test("a filing line is mirrored, queued or has no live market", () => {
  const buyable = new Set(["0xa"]);
  assert.equal(statusOf(line(), new Set(["7-0"]), buyable), "mirrored");
  assert.equal(statusOf(line(), new Set(), buyable), "queued");
  assert.equal(statusOf(line({ token: "0xb" }), new Set(), buyable), "nomarket");
  assert.equal(statusOf(line({ token: null }), new Set(), buyable), "nomarket");
});

test("a lawmaker's figures count every pick and average only the priced ones", () => {
  const picks = new Map([["7-0", { change: 0.2 }], ["7-1", { change: -0.1 }]]);
  const [m] = membersOf([line(), line({ row: 1 }), line({ row: 2, filed: "2026-11-21" }), line({ type: "S", row: 3 })], picks);
  assert.deepEqual([m.slug, m.buys.length, m.priced, m.up, m.average.toFixed(3), m.hitRate, m.lag.toFixed(1), m.lastFiled], ["ann-lee", 3, 2, 1, "0.050", 0.5, "13.3", "2026-11-21"]);
  assert.equal(slugify("María E. Salazar, Jr."), "maria-e-salazar-jr");
  assert.equal(filingId({ docId: "0007", row: 2 }), "7-2");
});

test("the scoreboard line counts only lawmakers with a return", () => {
  assert.deepEqual(scoreboard([{ average: -0.1 }, { average: 0.2 }, { average: 0 }, { average: null }, { average: -0.3 }]), { down: 2, total: 4 });
});

test("sorting keeps lawmakers without a return last in both directions", () => {
  const rows = [{ name: "a", average: 0.1, buys: [] }, { name: "b", average: null, buys: [] }, { name: "c", average: -0.1, buys: [] }];
  assert.deepEqual(sortMembers(rows, "return", "desc").map((m) => m.name), ["a", "c", "b"]);
  assert.deepEqual(sortMembers(rows, "return", "asc").map((m) => m.name), ["c", "a", "b"]);
});

test("the queue is newest filing first and drops what was bought or has no market", () => {
  const trades = [line({ row: 0 }), line({ row: 1, filed: "2026-11-30" }), line({ row: 2, token: "0xz" }), line({ row: 3, type: "S" })];
  assert.deepEqual(buyQueue(trades, [{ token: "0xa" }]).map((t) => t.row), [1, 0]);
  assert.deepEqual(buyQueue(trades, [{ token: "0xa" }], new Set(["7-1"])).map((t) => t.row), [0]);
});

test("US and unlocated production visitors are blocked on every path", () => {
  const prod = { NODE_ENV: "production" };
  const visit = (country, path = "/", userAgent = "Mozilla/5.0") => ({ country, path, userAgent });
  for (const path of ["/", "/treasury", "/lawmakers/ann-lee/opengraph-image", "/filings/7-0", "/fund"]) assert.equal(blocked(visit("US", path), prod), true);
  assert.equal(blocked(visit(null), prod), true);
  assert.equal(blocked(visit(null), { ...prod, ALLOW_UNKNOWN_COUNTRY: "1" }), false);
  assert.equal(blocked(visit("IN"), prod), false);
});

test("preview crawlers pass only when switched on, and never to the pay-in page", () => {
  const bot = { country: "US", path: "/lawmakers/ann-lee", userAgent: "Twitterbot/1.0" };
  assert.equal(blocked(bot, { NODE_ENV: "production" }), true);
  const on = { NODE_ENV: "production", ALLOW_PREVIEW_BOTS: "1" };
  assert.equal(blocked(bot, on), false);
  assert.equal(blocked({ ...bot, path: "/fund" }, on), true);
  assert.equal(blocked({ ...bot, userAgent: "Mozilla/5.0" }, on), true);
});
