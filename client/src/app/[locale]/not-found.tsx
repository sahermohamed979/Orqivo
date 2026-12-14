import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

export default async function NotFoundPage() {
  // Translation
  const t = await getTranslations("notFound");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-16 text-foreground">
      <main className="w-full max-w-md rounded-2xl border border-border p-8 text-center">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t("description")}</p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            {t("home")}
          </Link>
        </div>
      </main>
    </div>
  );
}
