import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePtr } from "../keeper/ptr.mjs";
import { sinceDisclosure } from "../keeper/leaderboard.mjs";

// Rows copied from House filings 20035487, 20035340 and the page layout around them.
const sample = `
ID        Owner Asset                                        Transaction Date             Notification Amount                Cap.
                                                             Type                         Date                               Gains >
                      Alphabet Inc. - Class A Common Stock P                11/06/2026 11/16/2026         $15,001 -
                      (GOOGL) [ST]                                                                        $50,000
                      F      S     : New
                      S           O : Focus Partners IRA

           SP          NVIDIA Corporation - Common Stock S (partial)                08/31/2026 09/14/2026             $1,001 - $15,000
                       (NVDA) [ST]
                       F      S      : New

                      US Treasury Bill [GS]                      P                 10/13/2026 11/01/2026             $15,001 -
                                                                                                          $50,000
`;

test("reads ticker, side, dates and amount range across wrapped lines", () => {
  const [a, b, c] = parsePtr(sample);
  assert.deepEqual([a.ticker, a.type, a.traded, a.notified, a.amount, a.owner], ["GOOGL", "P", "2026-11-06", "2026-11-16", "$15,001 - $50,000", "self"]);
  assert.deepEqual([b.ticker, b.type, b.owner, b.amount], ["NVDA", "S", "SP", "$1,001 - $15,000"]);
  assert.deepEqual([c.ticker, c.amount], [null, "$15,001 - $50,000"]);
});

test("measures from the first close after the filing was public", () => {
  const series = [{ day: "2026-11-02", close: 100 }, { day: "2026-11-03", close: 200 }, { day: "2026-11-04", close: 220 }];
  assert.equal(sinceDisclosure(series, "2026-11-02").change.toFixed(2), "0.10");
  assert.equal(sinceDisclosure(series, "2026-11-04"), null);
});
