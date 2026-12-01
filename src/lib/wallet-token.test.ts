import { test } from "node:test";
import assert from "node:assert/strict";
import { walletToken } from "./wallet-token.ts";

test("wallet token: «Bearer <token>», the bare token and a doubled «Bearer»", () => {
  assert.equal(walletToken("Bearer abc_123-XYZ"), "abc_123-XYZ");
  assert.equal(walletToken("bearer   abc"), "abc");
  assert.equal(walletToken("abc_123-XYZ"), "abc_123-XYZ");
  assert.equal(walletToken("Bearer Bearer abc"), "abc");
  assert.equal(walletToken("  Bearer abc  "), "abc");
});

test("wallet token: nothing usable is null", () => {
  assert.equal(walletToken(null), null);
  assert.equal(walletToken(""), null);
  assert.equal(walletToken("Bearer "), null);
  assert.equal(walletToken("Bearer"), null);
  assert.equal(walletToken("Bearer abc def"), null);
});

test("wallet token: a token that starts with «bearer» letters is not cut", () => {
  assert.equal(walletToken("bearerish123"), "bearerish123");
});
