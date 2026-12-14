import { NextIntlClientProvider } from "next-intl";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import { PiPackagesPage } from "../../components/admin/tools/pi-packages-page";
import { PreferencesProvider } from "../../components/preferences-provider";
import messages from "../../i18n/messages/zh.json";
import { SEARCHAPI_PACKAGE } from "./search-packages-fixtures";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing root");
}
createRoot(root).render(
  <NextIntlClientProvider locale="zh" messages={messages}>
    <main className="mx-auto min-w-0 max-w-[960px] px-4 py-6">
      <PreferencesProvider>
        {/* The services that ship with piwork are listed before anything is read. */}
        <PiPackagesPage initialPackages={[SEARCHAPI_PACKAGE]} searchOnly />
      </PreferencesProvider>
    </main>
    {/* Mounted by the admin layout in the application; feedback is asserted here. */}
    <Toaster position="top-center" />
  </NextIntlClientProvider>
);
