import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyInitData } from "./verify.ts";

const BOT = "123456:TEST-token";
const NOW = 1_800_000_000_000;
const authDate = Math.floor(NOW / 1000) - 60;
const user = JSON.stringify({ id: 42, first_name: "Олена", username: "olena", photo_url: "https://t.me/i/userpic/320/x.jpg" });

// Independent implementation of Telegram's documented signing, for building fixtures.
function sign(fields, bot = BOT) {
  const dcs = Object.entries(fields)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(bot).digest();
  const hash = createHmac("sha256", secret).update(dcs).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

const fields = { query_id: "AAH", user, auth_date: String(authDate) };

test("valid signature", () => {
  const r = verifyInitData(sign(fields), BOT, { now: NOW });
  assert.equal(r.ok, true);
  assert.equal(r.user.id, 42);
  assert.equal(r.user.first_name, "Олена");
  assert.equal(r.user.username, "olena");
});

test("wrong bot token", () => {
  assert.deepEqual(verifyInitData(sign(fields), "other:token", { now: NOW }), { ok: false, reason: "bad_hash" });
});

test("tampered hash / data / short hash / non-hex", () => {
  const good = sign(fields);
  const p = new URLSearchParams(good);
  const h = p.get("hash");
  p.set("hash", (h[0] === "0" ? "1" : "0") + h.slice(1));
  assert.equal(verifyInitData(p.toString(), BOT, { now: NOW }).reason, "bad_hash");
  const q = new URLSearchParams(good);
  q.set("user", JSON.stringify({ id: 43, first_name: "X" }));
  assert.equal(verifyInitData(q.toString(), BOT, { now: NOW }).reason, "bad_hash");
  const s = new URLSearchParams(good);
  s.set("hash", "abcd");
  assert.equal(verifyInitData(s.toString(), BOT, { now: NOW }).reason, "bad_hash");
  s.set("hash", "z".repeat(64));
  assert.equal(verifyInitData(s.toString(), BOT, { now: NOW }).reason, "bad_hash");
});

test("expired and far-future auth_date", () => {
  const old = sign({ ...fields, auth_date: String(authDate - 86400 - 10) });
  assert.equal(verifyInitData(old, BOT, { now: NOW }).reason, "expired");
  const future = sign({ ...fields, auth_date: String(authDate + 3600) });
  assert.equal(verifyInitData(future, BOT, { now: NOW }).reason, "expired");
  assert.equal(verifyInitData(old, BOT, { now: NOW, maxAgeSec: 90000 }).ok, true);
});

test("missing hash / auth_date / garbage", () => {
  const noHash = new URLSearchParams(fields).toString();
  assert.equal(verifyInitData(noHash, BOT, { now: NOW }).reason, "missing_hash");
  const rest = { query_id: fields.query_id, user };
  assert.equal(verifyInitData(sign(rest), BOT, { now: NOW }).reason, "missing_auth_date");
  assert.equal(verifyInitData("", BOT).ok, false);
  assert.equal(verifyInitData("%%%", BOT).ok, false);
  assert.equal(verifyInitData(sign(fields), "").ok, false);
});

test("bad user JSON is rejected after a valid signature", () => {
  assert.equal(verifyInitData(sign({ ...fields, user: "{nope" }), BOT, { now: NOW }).reason, "bad_user");
  assert.equal(verifyInitData(sign({ auth_date: String(authDate) }), BOT, { now: NOW }).reason, "bad_user");
});

// ---------- Login Widget ----------
import { createHash } from "node:crypto";
import { verifyLoginWidget } from "./verify.ts";

function signWidget(fields, bot = BOT) {
  const dcs = Object.entries(fields)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHash("sha256").update(bot).digest();
  return new URLSearchParams({ ...fields, hash: createHmac("sha256", secret).update(dcs).digest("hex") });
}
const wf = { id: "42", first_name: "Олена", username: "olena", auth_date: String(authDate) };

test("widget: valid signature", () => {
  const r = verifyLoginWidget(signWidget(wf), BOT, { now: NOW });
  assert.equal(r.ok, true);
  assert.equal(r.user.id, 42);
  assert.equal(r.user.username, "olena");
});

test("widget: Mini App signing scheme is not accepted", () => {
  const q = new URLSearchParams(sign(wf));
  assert.deepEqual(verifyLoginWidget(q, BOT, { now: NOW }), { ok: false, reason: "bad_hash" });
});

test("widget: tampered id / wrong bot", () => {
  const q = signWidget(wf);
  q.set("id", "43");
  assert.deepEqual(verifyLoginWidget(q, BOT, { now: NOW }), { ok: false, reason: "bad_hash" });
  assert.deepEqual(verifyLoginWidget(signWidget(wf), "other:token", { now: NOW }), { ok: false, reason: "bad_hash" });
});

test("widget: unsigned extra params are ignored, not trusted", () => {
  const q = signWidget(wf);
  q.set("next", "https://evil.example");
  assert.equal(verifyLoginWidget(q, BOT, { now: NOW }).ok, true);
});

test("widget: expired / missing hash", () => {
  const old = signWidget({ ...wf, auth_date: String(authDate - 2 * 86400) });
  assert.deepEqual(verifyLoginWidget(old, BOT, { now: NOW }), { ok: false, reason: "expired" });
  const q = signWidget(wf);
  q.delete("hash");
  assert.deepEqual(verifyLoginWidget(q, BOT, { now: NOW }), { ok: false, reason: "missing_hash" });
});
