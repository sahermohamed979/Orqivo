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
  const { data, isSuccess, isFetching, isPending, refetch } = useQuery({
    queryKey: ["backend", "health"] as const,
    queryFn: fetchBackendHealth,
    enabled: false,
    retry: 0,
  });

  // Variables
  const statusText = isFetching
    ? "..."
    : isSuccess && data
      ? `${t("statusHealthy")} (${data.service})`
      : t("statusUnavailable");

  const dotClassName = isFetching || isPending
    ? "bg-zinc-400"
    : isSuccess
      ? "bg-emerald-500"
      : "bg-amber-500";

  return (
    <button type="button" onClick={() => void refetch()} disabled={isFetching}
      className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm">
      <span className={`size-2 rounded-full ${dotClassName}`} />
      <span className="font-medium">{t("apiStatusLabel")}:</span>
      <span className="text-muted-foreground">{isPending && !isFetching ? t("checkApi") : statusText}</span>
    </button>
  );
}
