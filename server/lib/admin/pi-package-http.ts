import { getTranslations } from "next-intl/server";
import { ChatbotError } from "@/lib/errors";
import type {
  PiPackageError,
  PiPackageErrorCode,
} from "@/lib/pi-packages/manager";

/** PiPackageErrorCode → (adminApi message key, HTTP status) */
const ERROR_MAP: Record<PiPackageErrorCode, { key: string; status: number }> = {
  alreadyInstalled: { key: "piAlreadyInstalled", status: 409 },
  hasResources: { key: "piPackageHasResources", status: 400 },
  installFailed: { key: "piInstallFailed", status: 500 },
  invalidPackage: { key: "piPackageInvalid", status: 400 },
  invalidSource: { key: "piInvalidSource", status: 400 },
  notFound: { key: "piNotFound", status: 404 },
  notSearch: { key: "piPackageNotSearch", status: 400 },
  systemProtected: { key: "piSystemProtected", status: 400 },
};

/** Response of the admin Pi package routes for a visitor who is not an administrator. */
export function piPackagesUnauthorized(): Response {
  return new ChatbotError("unauthorized:chat").toResponse();
}

/** Localized message of a package failure; the detail never leaves the server. */
export async function piPackageErrorResponse(
  error: PiPackageError
): Promise<Response> {
  const t = await getTranslations("adminApi");
  const mapped = ERROR_MAP[error.code];
  return Response.json({ error: t(mapped.key) }, { status: mapped.status });
}
