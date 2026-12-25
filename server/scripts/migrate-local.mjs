import { constants, copyFile, lstat, mkdir, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const server = fileURLToPath(new URL("../", import.meta.url));
const root = fileURLToPath(new URL("../../", import.meta.url));

async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return false;
  }
}

async function migrate(name, copy = false) {
  const source = join(root, name);
  const target = join(server, name);
  if (!(await exists(source))) return;
  if (await exists(target)) {
    console.warn(`Skipped ${name}. server/${name} already exists.`);
    return;
  }
  await mkdir(dirname(target), { recursive: true });
  if (copy) {
    await copyFile(source, target, constants.COPYFILE_EXCL);
  } else {
    await rename(source, target);
  }
  console.log(`${copy ? "Copied" : "Moved"} ${name} to server/${name}`);
}

for (const name of [
  ".env.local",
  ".env",
  ".env.development.local",
  ".env.production.local",
  ".env.test.local",
]) {
  await migrate(name, true);
}
// Regenerate build caches and dependency links under the new server directory.
for (const name of [".uploads", ".pi", ".piwork/pi-agent"]) {
  await migrate(name);
}
