import { getTranslations } from "next-intl/server";
import { requireAdminRole } from "@/lib/admin/access";
import {
  piPackageErrorResponse,
  piPackagesUnauthorized,
} from "@/lib/admin/pi-package-http";
import { listPiPackages } from "@/lib/db/pi-package-queries";
import { syncBuiltinSearchPackages } from "@/lib/pi-packages/builtin";
import {
  installPiPackage,
  PiPackageError,
  retireLegacyMcpAdapterPackage,
  uninstallPiPackage,
} from "@/lib/pi-packages/manager";

async function errorResponse(error: unknown, status = 400) {
  const t = await getTranslations("adminApi");
  return Response.json(
    { error: error instanceof Error ? error.message : t("operationFailed") },
    { status }
  );
}

/** 管理端 pi 官方插件:已装列表/安装/卸载;仅管理员可用。 */
export async function GET() {
  const session = await requireAdminRole();
  if (!session) {
    return piPackagesUnauthorized();
  }
  try {
    // 触发旧系统插件(pi-mcp-adapter)退役清理;幂等,失败降级
    await retireLegacyMcpAdapterPackage();
    // The search services that ship with piwork are records as well.
    await syncBuiltinSearchPackages();
    const packages = await listPiPackages();
    return Response.json(
      { packages },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error, 500);
  }
}

export async function POST(request: Request) {
  const session = await requireAdminRole();
  if (!session) {
    return piPackagesUnauthorized();
  }
  try {
    const body = (await request.json()) as {
      source?: unknown;
      capability?: unknown;
    };
    if (typeof body.source !== "string" || !body.source.trim()) {
      const t = await getTranslations("adminApi");
      return errorResponse(new Error(t("piInvalidSource")));
    }

    const result = await installPiPackage({
      requireWebSearch: body.capability === "web-search",
      source: body.source,
      userId: session.userId,
    });
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
      status: 201,
    });
  } catch (error) {
    if (error instanceof PiPackageError) {
      return piPackageErrorResponse(error);
    }
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  const session = await requireAdminRole();
  if (!session) {
    return piPackagesUnauthorized();
  }
  try {
    const body = (await request.json()) as { source?: unknown };
    if (typeof body.source !== "string" || !body.source.trim()) {
      const t = await getTranslations("adminApi");
      return errorResponse(new Error(t("piInvalidSource")));
    }

    const result = await uninstallPiPackage(body.source.trim());
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof PiPackageError) {
      return piPackageErrorResponse(error);
    }
    return errorResponse(error);
  }
}
