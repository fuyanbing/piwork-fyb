import { createHash } from "node:crypto";

export const DESKTOP_CALLBACK = "piwork://auth/callback";
export const DESKTOP_CODE_TTL_MS = 60_000;

export function isDesktopLoginSameOrigin(request: Request): boolean {
  const url = new URL(request.url);
  // The ingress proxy must overwrite these headers with the public host and scheme.
  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    url.host;
  const protocol =
    request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  if (
    !host ||
    /[\s,/@?#\\]/.test(host) ||
    !["http", "https"].includes(protocol)
  ) {
    return false;
  }
  try {
    return (
      request.headers.get("origin") === new URL(`${protocol}://${host}`).origin
    );
  } catch {
    return false;
  }
}

export function hashDesktopSecret(value: string): string {
  return createHash("sha256").update(value).digest("base64url");
}

export {
  desktopLoginReturn,
  desktopSecretPattern,
} from "./desktop-login-return";
