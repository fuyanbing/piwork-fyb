import { DockerSandboxProvider } from "../../../lib/runtime/sandbox/docker/provider";

// Linux bind mounts retain the host UID and mkdtemp creates private directories.
// Match their owner while keeping the provider's read-only root and dropped capabilities.
export function bindMountTestProvider() {
  if (process.platform === "linux" && process.getuid && process.getgid) {
    return new DockerSandboxProvider({
      extraRunArgs: ["--user", `${process.getuid()}:${process.getgid()}`],
    });
  }
  return new DockerSandboxProvider();
}
