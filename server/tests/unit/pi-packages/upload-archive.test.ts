import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { bundledPiPackages } from "@/lib/pi-packages/bundled";
import {
  inspectPluginUpload,
  MAX_PLUGIN_UPLOAD_BYTES,
  PluginUploadError,
} from "@/lib/pi-packages/upload-archive";

const text = (value: string | object) =>
  strToU8(typeof value === "string" ? value : JSON.stringify(value));

/** A ZIP as the browser would upload it; entry names are taken as given. */
function zip(files: Record<string, Uint8Array>): Uint8Array {
  return new Uint8Array(zipSync(files));
}

/** A ZIP with the given files beside a minimal package.json. */
function packageZip(files: Record<string, Uint8Array> = {}): Uint8Array {
  return zip({
    "package.json": text({ name: "pi-search-sample", version: "1.0.0" }),
    ...files,
  });
}

/** The refusal code of an upload, or a failure when it is accepted. */
function refusal(content: Uint8Array): PluginUploadError["code"] {
  try {
    inspectPluginUpload(content);
  } catch (error) {
    assert.ok(error instanceof PluginUploadError, String(error));
    return error.code;
  }
  throw new Error("expected the upload to be refused");
}

const MANIFEST = {
  name: "pi-search-sample",
  pi: { extensions: [] },
  version: "1.0.0",
};

test("reads a package whose manifest is at the root of the archive", () => {
  const uploaded = inspectPluginUpload(
    zip({
      LICENSE: text("Apache-2.0"),
      "package.json": text(MANIFEST),
      "README.md": text("# sample"),
    })
  );
  assert.deepEqual(uploaded.manifest, MANIFEST);
  assert.deepEqual(
    uploaded.files.map((file) => file.path),
    ["LICENSE", "package.json", "README.md"]
  );
  assert.equal(new TextDecoder().decode(uploaded.files[2].content), "# sample");
});

test("reads a package zipped with its folder, as GitHub and Finder do", () => {
  const uploaded = inspectPluginUpload(
    zip({
      "__MACOSX/._package.json": text("junk"),
      ".DS_Store": text("junk"),
      "pi-search-sample-main/.git/config": text("junk"),
      "pi-search-sample-main/docs/README.md": text("# docs"),
      "pi-search-sample-main/package.json": text(
        `\uFEFF${JSON.stringify(MANIFEST)}`
      ),
    })
  );
  // The folder is the package root; editor and version control files are dropped.
  assert.deepEqual(uploaded.manifest, MANIFEST);
  assert.deepEqual(
    uploaded.files.map((file) => file.path),
    ["docs/README.md", "package.json"]
  );
});

test("every built-in search package is a valid upload as it ships", () => {
  for (const pkg of bundledPiPackages) {
    const uploaded = inspectPluginUpload(zip({ "package.json": text(pkg) }));
    assert.deepEqual(uploaded.manifest, pkg, pkg.name);
  }
});

test("refuses anything that is not one readable package", () => {
  const manifest = text(MANIFEST);
  assert.equal(refusal(zip({ "README.md": text("# none") })), "noManifest");
  // A manifest at the root and one in a folder: two packages.
  assert.equal(
    refusal(zip({ "a/package.json": manifest, "package.json": manifest })),
    "invalidArchive"
  );
  // Files next to the package folder.
  assert.equal(
    refusal(zip({ "a/package.json": manifest, "NOTES.txt": text("x") })),
    "invalidArchive"
  );
  assert.equal(refusal(new Uint8Array([1, 2, 3, 4, 5])), "invalidArchive");
});

test("refuses entry names that would escape the package folder", () => {
  for (const name of [
    "../outside.sh",
    "a/../../outside.sh",
    "/etc/passwd",
    "C:/Windows/system.ini",
    "a/./b.txt",
    "a//b.txt",
  ]) {
    assert.equal(
      refusal(packageZip({ [name]: text("x") })),
      "invalidArchive",
      name
    );
  }
});

test("refuses a manifest that is not a JSON object", () => {
  assert.equal(
    refusal(zip({ "package.json": text("{ not json") })),
    "invalidManifest"
  );
  assert.equal(
    refusal(zip({ "package.json": text("[1, 2]") })),
    "invalidManifest"
  );
  // Not UTF-8.
  assert.equal(
    refusal(zip({ "package.json": new Uint8Array([0xff, 0xfe, 0xfd]) })),
    "invalidManifest"
  );
});

test("bounds the archive by compressed size, entry count and inflated size", () => {
  // Random bytes do not compress, so this ZIP is as large as its content.
  const random = new Uint8Array(randomBytes(MAX_PLUGIN_UPLOAD_BYTES + 1024));
  assert.ok(random.byteLength > MAX_PLUGIN_UPLOAD_BYTES);
  assert.equal(refusal(packageZip({ "blob.bin": random })), "tooLarge");

  const many: Record<string, Uint8Array> = {};
  for (let index = 0; index < 101; index += 1) {
    many[`docs/${index}.md`] = text("x");
  }
  assert.equal(refusal(packageZip(many)), "tooLarge");

  // Zeros stay small in the ZIP but inflate past the total.
  const inflated = new Uint8Array(1024 * 1024 + 1);
  assert.ok(
    packageZip({ "zero.bin": inflated }).byteLength <= MAX_PLUGIN_UPLOAD_BYTES
  );
  assert.equal(refusal(packageZip({ "zero.bin": inflated })), "tooLarge");
});
