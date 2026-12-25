import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { build as esbuildBuild } from "esbuild";
import { unzipSync } from "fflate";

import {
  isForbiddenEntryPath,
  isUnsafeEntryPath,
  type PackageInspection,
  PluginPackageError,
  packageError,
} from "./contract";
import { staticScanSources } from "./static-scan";

/** 平台管理的插件工作区根目录（staging 与不可变 artifact） */
export function pluginWorkspaceRoot(): string {
  return resolve(process.cwd(), ".piwork");
}

/** 外部依赖解析位置：构建产物通过 node_modules 符号链接复用宿主侧审核过的包 */
function dependencyLinkTarget(specifier: string): string {
  if (specifier === "@piwork/model-provider-sdk") {
    return resolve(process.cwd(), "packages", "model-provider-sdk");
  }
  return resolve(process.cwd(), "node_modules", specifier);
}

async function hashBundle(path: string) {
  return createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
}

async function isPublished(artifact: PluginArtifact) {
  try {
    if ((await hashBundle(artifact.entryPath)) !== artifact.buildHash) {
      throw new PluginPackageError(
        "build_failed",
        "Published plugin bundle hash mismatch"
      );
    }
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

// A parallel worker may win the rename. Never replace or remove its artifact.
async function publish(
  dir: string,
  artifact: PluginArtifact,
  attempt = 0
): Promise<void> {
  try {
    await rename(dir, artifact.dir);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "";
    const locked = ["EPERM", "EACCES", "EBUSY"].includes(code);
    if (!(locked || code === "ENOTEMPTY" || code === "EEXIST")) {
      throw error;
    }
    if (await isPublished(artifact)) {
      return;
    }
    if (process.platform !== "win32" || !locked || attempt >= 4) {
      throw error;
    }
    await delay(50 * 2 ** attempt);
    await publish(dir, artifact, attempt + 1);
  }
}

export type PluginArtifact = {
  /** 构建产物入口（ESM bundle）绝对路径 */
  entryPath: string;
  /** artifact 目录（含 dist 与 node_modules 链接） */
  dir: string;
  /** bundle 内容 hash */
  buildHash: string;
};

/**
 * 从源码重新构建插件（§6.1）：解压 staging → 静态扫描 → esbuild 单文件
 * ESM bundle → 链接 allowlist 依赖。上传包内的 dist/ 不被信任、不执行。
 */
export async function buildPluginArtifact(
  zipBytes: Uint8Array,
  inspection: PackageInspection
): Promise<PluginArtifact> {
  const root = pluginWorkspaceRoot();
  const stagingRoot = join(root, "staging");
  const artifactRoot = join(
    root,
    "artifacts",
    `${inspection.packageId}@${inspection.version}`,
    inspection.sha256.slice(0, 16)
  );
  await mkdir(stagingRoot, { recursive: true });
  await mkdir(artifactRoot, { recursive: true });
  const stagingDir = await mkdtemp(
    join(stagingRoot, `${inspection.sha256.slice(0, 16)}-`)
  );
  const artifactDir = await mkdtemp(join(artifactRoot, ".building-"));
  try {
    const entries = unzipSync(zipBytes);
    const sourceFiles: [string, string][] = [];

    for (const [entryPath, bytes] of Object.entries(entries)) {
      if (isUnsafeEntryPath(entryPath) || isForbiddenEntryPath(entryPath)) {
        // inspect 已拦截；构建期双检防止绕过
        throw new PluginPackageError(
          "unsafe_path",
          `Rejected entry during build: ${entryPath}`
        );
      }
      if (entryPath === "dist" || entryPath.startsWith("dist/")) {
        // 上传产物仅作者自检用，平台丢弃后自行构建
        continue;
      }
      const target = join(stagingDir, entryPath);
      // biome-ignore lint/performance/noAwaitInLoops: 按包内条目顺序落盘 staging
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
      if (/\.(ts|tsx|js|mjs)$/.test(entryPath)) {
        sourceFiles.push([entryPath, new TextDecoder().decode(bytes)]);
      }
    }

    staticScanSources(sourceFiles);

    const outEntry = join(artifactDir, "dist", "index.js");
    try {
      await esbuildBuild({
        absWorkingDir: stagingDir,
        bundle: true,
        entryPoints: [inspection.manifest.runtime.source],
        external: [
          "@earendil-works/pi-ai",
          "@earendil-works/pi-ai/*",
          "@piwork/model-provider-sdk",
          "^node:",
        ],
        format: "esm",
        outfile: outEntry,
        platform: "node",
        sourcemap: "linked",
        target: "node22",
      });
    } catch (error) {
      throw packageError(
        "build_failed",
        `TypeScript build failed: ${error instanceof Error ? error.message : String(error)}`,
        error
      );
    }

    const buildHash = await hashBundle(outEntry);
    const dir = join(artifactRoot, buildHash);
    const artifact = {
      buildHash,
      dir,
      entryPath: join(dir, "dist", "index.js"),
    };
    // Opening the catalog builds each plugin before the user clicks Install.
    if (await isPublished(artifact)) {
      return artifact;
    }

    // allowlist 依赖在 artifact 内以符号链接提供，bundle 与宿主共享同一 pi-ai 实例
    for (const dependency of Object.keys(inspection.dependencies)) {
      const linkDir = join(artifactDir, "node_modules", dependency);
      // biome-ignore lint/performance/noAwaitInLoops: 依赖链接需逐个串行创建
      await mkdir(dirname(linkDir), { recursive: true });
      await symlink(
        dependencyLinkTarget(dependency),
        linkDir,
        process.platform === "win32" ? "junction" : "dir"
      );
    }

    await publish(artifactDir, artifact);
    return artifact;
  } finally {
    const options = {
      force: true,
      recursive: true,
      maxRetries: 3,
      retryDelay: 50,
    };
    await Promise.all([rm(stagingDir, options), rm(artifactDir, options)]);
  }
}
