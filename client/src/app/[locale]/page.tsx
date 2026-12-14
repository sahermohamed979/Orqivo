import { getTranslations, setRequestLocale } from "next-intl/server";

import { ApiStatusBadge } from "@/components/features/health/api-status-badge";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Link } from "@/i18n/navigation";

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
      <main className="w-full max-w-2xl rounded-2xl border border-border bg-background p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="font-semibold" dir="ltr">
            {t("appTitle")}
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

        <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-6">
          <Link href="/demo" prefetch={false} className="rounded-lg bg-foreground px-5 py-3 font-medium text-background hover:opacity-85">
            {t("tryDemo")}
          </Link>
          <p className="text-sm text-muted-foreground">{t("simulation")}</p>
        </div>
        {process.env.NODE_ENV === "development" && <ApiStatusBadge />}
      </main>
    </div>
  );
}
