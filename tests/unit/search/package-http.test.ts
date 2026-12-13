import assert from "node:assert/strict";
import test from "node:test";
import type { WebSearchManifest } from "@/lib/pi-packages/web-search";
import {
  isNonPublicAddress,
  packageSearchAdapter,
} from "@/lib/search/adapters/package-http";
import { isSearchError } from "@/lib/search/errors";

test("the transport refuses every non-public IPv4 range", () => {
  for (const address of [
    "0.0.0.0",
    "10.1.2.3",
    "100.100.100.200", // Cloud metadata inside the carrier-grade NAT range
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254", // Link-local cloud metadata
    "172.16.0.1",
    "172.31.255.255",
    "192.0.0.8",
    "192.0.2.1",
    "192.88.99.1",
    "192.168.1.1",
    "198.51.100.1",
    "203.0.113.1",
    "224.0.0.1",
    "240.0.0.1",
    "255.255.255.255",
    // The transport resolves IPv4 only; any other shape is refused as well.
    "::1",
    "2001:2::97",
    "::ffff:127.0.0.1",
    "localhost",
    "",
  ]) {
    assert.equal(isNonPublicAddress(address), true, address);
  }
  for (const address of [
    "1.1.1.1",
    "8.8.8.8",
    "100.63.255.255",
    "100.128.0.1",
    "172.15.255.255",
    "172.32.0.1",
    "192.169.0.1",
    "198.17.255.255",
    "198.20.0.1",
    "223.255.255.255",
  ]) {
    assert.equal(isNonPublicAddress(address), false, address);
  }
});

test("the fake-ip range of local DNS-intercepting proxies is accepted", () => {
  // Clash, Surge, sing-box and Cloudflare WARP answer lookups from this range
  // and map the address back to the hostname. Blocking it refused every search
  // on such a machine within a few milliseconds.
  for (const address of ["198.18.0.1", "198.18.0.182", "198.19.255.254"]) {
    assert.equal(isNonPublicAddress(address), false, address);
  }
});

test("the real transport refuses a host that resolves to this machine", async () => {
  // Manifest validation already rejects such an endpoint, so the object is
  // typed directly: this exercises the transport as the second line of defense
  // with its default fetch, real DNS lookup and no network access.
  const manifest: WebSearchManifest = {
    name: "Loopback",
    registrationUrl: "https://platform.example.org/",
    request: {
      auth: "bearer",
      endpoint: "https://localhost/search",
      maxQueryLength: 128,
      method: "POST",
      query: "query",
    },
    response: {
      items: ["results"],
      snippet: ["summary"],
      title: "title",
      url: "url",
    },
  };
  const started = Date.now();
  await assert.rejects(
    packageSearchAdapter(manifest).search({
      apiKey: "secret",
      limit: 3,
      query: "pi",
      signal: new AbortController().signal,
    }),
    (error: unknown) => {
      assert.ok(isSearchError(error));
      assert.equal(error.code, "search_endpoint_blocked");
      assert.equal(error.cause, undefined);
      assert.doesNotMatch(error.message, /secret|127\.0\.0\.1/);
      return true;
    }
  );
  assert.ok(Date.now() - started < 5000, "refused without waiting on a socket");
});
