"use client";

import { FileCheck2, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const turns = [
  { role: "writer", action: "start", message: "draft" },
  { role: "reviewer", action: "verify", message: "review" },
  { role: "writer", action: "correct", message: "revision" },
] as const;

export function DemoConversation() {
  const t = useTranslations("demo");
  const [count, setCount] = useState(0);
  const next = turns[count];

  return (
    <>
      <ol className="space-y-5" aria-live="polite">
        {turns.slice(0, count).map(({ role, message }) => (
          <li key={message} className="flex items-start gap-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-border font-semibold">
              {role === "writer" ? <PenLine size={18} /> : <FileCheck2 size={18} />}
            </span>
            <div>
              <h2 className="font-semibold">{t(role)}</h2>
              <p className="mt-1 leading-7">{t(message)}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-border pt-5">
        <button
          type="button"
          className="rounded-lg bg-foreground px-4 py-3 font-medium text-background hover:opacity-85"
          onClick={() => setCount(next ? count + 1 : 0)}
        >
          {t(next?.action ?? "reset")}
        </button>
        <span role="status" className="text-sm text-muted-foreground">{t("usage", { used: count })}</span>
      </div>
    </>
  );
}
