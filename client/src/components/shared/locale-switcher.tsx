"use client";

import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function LocaleSwitcher() {
  // Translation
  const t = useTranslations();

  // Navigation
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();

  // Variables
  const nextLocale: AppLocale = locale === "ar" ? "en" : "ar";

  // Functions
  function handleSwitchLocale(): void {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <button
      type="button"
      onClick={handleSwitchLocale}
      className="inline-flex h-9 items-center justify-center rounded-md border border-black/15 px-3 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
    >
      {t("switchLanguage")}
    </button>
  );
}
