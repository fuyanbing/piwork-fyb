import brave from "@/plugins/pi-search-brave/package.json";
import deepseek from "@/plugins/pi-search-deepseek/package.json";
import exa from "@/plugins/pi-search-exa/package.json";
import searchapi from "@/plugins/pi-search-searchapi/package.json";
import tavily from "@/plugins/pi-search-tavily/package.json";
import { BUILTIN_SOURCE_PREFIX, isBuiltinSource } from "./sources";

/** Search packages that ship with piwork, read from their package.json. */
export const bundledPiPackages = [deepseek, tavily, brave, exa, searchapi];

/** Source of the package record of a built-in search service. */
export function builtinSearchSource(pkg: { name: string }): string {
  return `${BUILTIN_SOURCE_PREFIX}${pkg.name}`;
}

/** The built-in search package a package record source names, if any. */
export function builtinSearchPackage(source: string) {
  return isBuiltinSource(source)
    ? bundledPiPackages.find((pkg) => builtinSearchSource(pkg) === source)
    : undefined;
}
