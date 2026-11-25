import { test } from "node:test";
import assert from "node:assert/strict";
import { gaCookieNames } from "./google-analytics";

test("finds _ga and _ga_* cookies only", () => {
  assert.deepEqual(gaCookieNames("nm_consent=granted; _ga=GA1.1.1; _ga_62DJNGTDWT=GS1; _gat=1"), ["_ga", "_ga_62DJNGTDWT"]);
});
