import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  desktopLoginReturn,
  hashDesktopSecret,
  isDesktopLoginSameOrigin,
} from "../../../lib/auth/desktop-login";

test("desktop authorization matches the public proxy origin including its port", () => {
  const request = (origin: string, extra: Record<string, string> = {}) =>
    new Request("http://localhost:3002/api/auth/desktop/authorize", {
      headers: {
        host: "123.56.79.62:82",
        origin,
        "x-forwarded-host": "123.56.79.62:82",
        "x-forwarded-proto": "http",
        ...extra,
      },
    });
  assert.equal(
    isDesktopLoginSameOrigin(request("http://123.56.79.62:82")),
    true
  );
  for (const origin of [
    "https://evil.test",
    "http://localhost:3002",
    "http://123.56.79.62",
    "https://123.56.79.62:82",
    "null",
    "",
  ]) {
    assert.equal(isDesktopLoginSameOrigin(request(origin)), false);
  }
  assert.equal(
    isDesktopLoginSameOrigin(
      request("https://piwork.net", {
        "x-forwarded-host": "piwork.net",
        "x-forwarded-proto": "https",
      })
    ),
    true
  );
  for (const host of [
    "evil.test,123.56.79.62:82",
    "user@123.56.79.62:82",
    "123.56.79.62:82/path",
    "123.56.79.62:82#x",
    "123.56.79.62:82?x",
    "[",
  ]) {
    assert.equal(
      isDesktopLoginSameOrigin(
        request("http://123.56.79.62:82", { "x-forwarded-host": host })
      ),
      false
    );
  }
  assert.equal(
    isDesktopLoginSameOrigin(
      request("http://123.56.79.62:82", { "x-forwarded-proto": "http,https" })
    ),
    false
  );
});

test("desktop authorization supports direct requests and rejects missing origins", () => {
  const url = "http://localhost:3000/api/auth/desktop/authorize";
  assert.equal(
    isDesktopLoginSameOrigin(
      new Request(url, { headers: { origin: "http://localhost:3000" } })
    ),
    true
  );
  assert.equal(
    isDesktopLoginSameOrigin(
      new Request(url, {
        headers: { host: "piwork.test:82", origin: "http://piwork.test:82" },
      })
    ),
    true
  );
  assert.equal(isDesktopLoginSameOrigin(new Request(url)), false);
});

test("desktop login return URLs cannot redirect to other pages or origins", () => {
  const state = randomBytes(32).toString("base64url");
  const challenge = hashDesktopSecret(randomBytes(32).toString("base64url"));
  const target = `/desktop-login?challenge=${challenge}&state=${state}`;
  assert.equal(desktopLoginReturn(target), target);
  for (const value of [
    null,
    "https://evil.test",
    "//evil.test/desktop-login",
    "/desktop-login",
    `${target}#fragment`,
    target.replace(challenge, "bad"),
    "/desktop-login?state=x&challenge=y",
  ]) {
    assert.equal(desktopLoginReturn(value), null);
  }
  assert.equal(
    desktopLoginReturn(`${target}&callbackUrl=https://evil.test`),
    target
  );
});
