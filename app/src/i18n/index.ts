import { computed, ref, watchEffect } from "vue";
import { IntlMessageFormat } from "intl-messageformat";
import zh from "./messages/zh.json";
import en from "./messages/en.json";

const locales = { zh, en };
export const locale = ref<"zh" | "en">(
  document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=(en|zh)/)?.[1] === "en"
    ? "en"
    : "zh",
);
export const theme = ref(localStorage.getItem("theme") || "system");
const system = matchMedia("(prefers-color-scheme: dark)");
const dark = ref(system.matches);
export const isDark = computed(
  () => theme.value === "dark" || (theme.value === "system" && dark.value),
);
system.addEventListener("change", (e) => {
  dark.value = e.matches;
});
watchEffect(() => {
  document.cookie =
    "NEXT_LOCALE=" + locale.value + "; Max-Age=31536000; Path=/; SameSite=Lax";
  document.documentElement.lang = locale.value;
  localStorage.setItem("theme", theme.value);
  document.documentElement.classList.toggle("dark", isDark.value);
});
type Dictionary = { [key: string]: string | Dictionary };
const formats = new Map<string, IntlMessageFormat>();
export function t(
  key: string,
  args: Record<string, string | number> = {},
): string {
  let value: Dictionary | string = locales[locale.value];
  for (const part of key.split(".")) {
    if (typeof value === "string" || !Object.hasOwn(value, part)) return key;
    value = value[part];
  }
  if (typeof value !== "string") return key;
  if (!value.includes("{")) return value;
  const id = locale.value + key;
  let fmt = formats.get(id);
  if (!fmt) {
    fmt = new IntlMessageFormat(value, locale.value, undefined, {
      ignoreTag: true,
    });
    formats.set(id, fmt);
  }
  return String(fmt.format(args));
}
export function localize(label?: Record<string, string> | string) {
  if (typeof label === "string") return label;
  return (
    label?.[locale.value === "zh" ? "zh-CN" : "en"] ||
    label?.en ||
    label?.["zh-CN"] ||
    ""
  );
}
export function date(value?: string | null) {
  return value
    ? new Date(value).toLocaleString(locale.value, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
}
