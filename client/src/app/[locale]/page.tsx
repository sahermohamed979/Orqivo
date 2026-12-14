import { getTranslations, setRequestLocale } from "next-intl/server";

import { ApiStatusBadge } from "@/components/features/health/api-status-badge";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { clientEnv } from "@/lib/schemes/env.schema";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Translation
  const t = await getTranslations();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 py-16 dark:bg-black">
      <main className="w-full max-w-2xl rounded-2xl border border-black/10 bg-white p-8 shadow-sm dark:border-white/15 dark:bg-zinc-950 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide dark:bg-white/10">
            {t("heroBadge")}
          </span>
          <LocaleSwitcher />
        </div>

        <div className="mt-8 space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("heroHeading")}
          </h1>
          <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400">
            {t("heroDescription")}
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-black/10 pt-6 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <ApiStatusBadge />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("apiUrlLabel")}:{" "}
            <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono dark:bg-white/10">
              {clientEnv.NEXT_PUBLIC_API_URL}
            </code>
          </p>
        </div>
      </main>
    </div>
  );
}
