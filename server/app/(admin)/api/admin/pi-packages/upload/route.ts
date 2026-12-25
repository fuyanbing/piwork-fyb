import { getTranslations } from "next-intl/server";
import { requireAdminRole } from "@/lib/admin/access";
import {
  piPackageErrorResponse,
  piPackagesUnauthorized,
} from "@/lib/admin/pi-package-http";
import { PiPackageError } from "@/lib/pi-packages/manager";
import { installUploadedSearchPackage } from "@/lib/pi-packages/upload";
import {
  MAX_PLUGIN_UPLOAD_BYTES,
  PluginUploadError,
} from "@/lib/pi-packages/upload-archive";

/**
 * Adds a search service from an uploaded Pi plugin (multipart field `file`).
 * The package has to be a search declaration without any Pi resource, so
 * nothing in it is ever executed. Administrators only.
 */
export async function POST(request: Request) {
  const session = await requireAdminRole();
  if (!session) {
    return piPackagesUnauthorized();
  }
  const t = await getTranslations("adminApi");
  const tooLarge = () =>
    Response.json(
      { error: t("piUploadTooLarge", { kb: MAX_PLUGIN_UPLOAD_BYTES / 1024 }) },
      { status: 413 }
    );
  // Refuse before reading the body; the multipart framing adds little.
  if (
    Number(request.headers.get("content-length") ?? 0) >
    MAX_PLUGIN_UPLOAD_BYTES * 2
  ) {
    return tooLarge();
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: t("piUploadFileRequired") }, { status: 400 });
  }
  const content = new Uint8Array(await file.arrayBuffer());
  try {
    const result = await installUploadedSearchPackage(content, session.userId);
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
      status: 201,
    });
  } catch (error) {
    if (error instanceof PluginUploadError) {
      return error.code === "tooLarge"
        ? tooLarge()
        : Response.json({ error: t("piUploadInvalid") }, { status: 400 });
    }
    if (error instanceof PiPackageError) {
      return piPackageErrorResponse(error);
    }
    console.error("Failed to record an uploaded search plugin:", error);
    return Response.json({ error: t("piInstallFailed") }, { status: 500 });
  }
}
