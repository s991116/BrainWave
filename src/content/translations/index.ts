import { da, type TranslationKey } from "./da";
import { en } from "./en";

export type Locale = "da" | "en";

const dictionaries = { da, en };

let locale: Locale = "da";

export function setLocale(next: Locale) {
  locale = next;
}

export function t(
  key: TranslationKey,
  vars: Record<string, string | number> = {},
): string {
  const template = dictionaries[locale][key] ?? da[key];
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    String(vars[name] ?? ""),
  );
}
