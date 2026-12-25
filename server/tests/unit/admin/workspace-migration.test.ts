import assert from "node:assert/strict";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

test("workspace migration preserves existing configuration and leaves build caches behind", async () => {
  const root = await mkdtemp(join(tmpdir(), "piwork-migration-"));
  const server = join(root, "server");
  const script = join(server, "scripts/migrate-local.mjs");
  try {
    await mkdir(join(server, "scripts"), { recursive: true });
    await copyFile("scripts/migrate-local.mjs", script);
    await writeFile(join(root, ".env.local"), "source");
    await writeFile(join(root, ".env"), "older");
    await writeFile(join(server, ".env"), "existing");
    const dirs = [".pi", ".uploads", ".piwork/pi-agent"];
    for (const dir of [...dirs, ".piwork/artifacts"]) {
      await mkdir(join(root, dir), { recursive: true });
      await writeFile(join(root, dir, "marker"), "local");
    }
    await import(pathToFileURL(script).href);
    await import(pathToFileURL(script).href + "?repeat");
    assert.equal(await readFile(join(server, ".env.local"), "utf8"), "source");
    assert.equal(await readFile(join(root, ".env.local"), "utf8"), "source");
    assert.equal(await readFile(join(server, ".env"), "utf8"), "existing");
    assert.equal(
      await readFile(join(root, ".piwork/artifacts/marker"), "utf8"),
      "local"
    );
    for (const dir of dirs)
      assert.equal(
        await readFile(join(server, dir, "marker"), "utf8"),
        "local"
      );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
