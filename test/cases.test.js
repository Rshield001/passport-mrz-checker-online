import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as mod from "../src/core.js";

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));

function dec(v) {
  if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1 && "b64" in v) {
    return new Uint8Array(Buffer.from(v.b64, "base64"));
  }
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]));
  return v;
}

function camel(s) {
  const p = s.split("_");
  return p[0] + p.slice(1).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join("");
}

function same(a, b, path = "") {
  if (typeof b === "number" && typeof a === "number") {
    return [Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), path];
  }
  if (b && typeof b === "object" && !Array.isArray(b)) {
    if (!a || typeof a !== "object" || Array.isArray(a)) return [false, path];
    for (const k of Object.keys(b)) {
      if (!(k in a)) return [false, path + "." + k];
      const [ok, p] = same(a[k], b[k], path + "." + k);
      if (!ok) return [false, p];
    }
    return [true, path];
  }
  if (Array.isArray(b)) {
    if (!Array.isArray(a) || a.length !== b.length) return [false, path];
    for (let i = 0; i < b.length; i++) {
      const [ok, p] = same(a[i], b[i], `${path}[${i}]`);
      if (!ok) return [false, p];
    }
    return [true, path];
  }
  return [a === b, path];
}

test("shared test cases", () => {
  cases.forEach((c, i) => {
    const fn = mod[camel(c.fn)];
    assert.equal(typeof fn, "function", `${camel(c.fn)} is not exported`);
    const args = (c.args || []).map(dec);
    let got = fn(...args);
    const [ok, where] = same(got, c.expect);
    assert.ok(ok, `case ${i} (${c.fn}) differs at ${where || "<root>"}: got ${JSON.stringify(got)}`);
  });
});
