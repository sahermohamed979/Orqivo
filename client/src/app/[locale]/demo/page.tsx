import { getTranslations, setRequestLocale } from "next-intl/server";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Link } from "@/i18n/navigation";
import { DemoConversation } from "./demo-conversation";

export default async function DemoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <main className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
      <nav className="flex items-center justify-between gap-4">
        <Link href="/" prefetch={false} className="underline underline-offset-4">
          {t("demo.back")}
        </Link>
        <LocaleSwitcher />
      </nav>
      <h1 className="mt-8 text-3xl font-semibold">{t("demo.title")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("simulation")}</p>
      <p className="my-6 rounded-xl bg-muted p-4 leading-7">{t("demo.brief")}</p>
      <DemoConversation />
    </main>
  );
}
