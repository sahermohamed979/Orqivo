"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { clientEnv } from "@/lib/schemes/env.schema";

const healthPayloadSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
});

type HealthPayload = z.infer<typeof healthPayloadSchema>;

async function fetchBackendHealth(): Promise<HealthPayload> {
  const response = await fetch(`${clientEnv.NEXT_PUBLIC_API_URL}/health`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  const data: unknown = await response.json();
  return healthPayloadSchema.parse(data);
}

export function ApiStatusBadge() {
  // Translation
  const t = useTranslations();

  // Queries
  const { data, isSuccess, isLoading } = useQuery({
    queryKey: ["backend", "health"] as const,
    queryFn: fetchBackendHealth,
    retry: 0,
  });

  // Variables
  const statusText = isLoading
    ? "..."
    : isSuccess && data
      ? `${t("statusHealthy")} (${data.service})`
      : t("statusUnavailable");

  const dotClassName = isLoading
    ? "bg-zinc-400"
    : isSuccess
      ? "bg-emerald-500"
      : "bg-amber-500";

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15">
      <span className={`size-2 rounded-full ${dotClassName}`} />
      <span className="font-medium">{t("apiStatusLabel")}:</span>
      <span className="text-zinc-600 dark:text-zinc-400">{statusText}</span>
    </div>
  );
}
