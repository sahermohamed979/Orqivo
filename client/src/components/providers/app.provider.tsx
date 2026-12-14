import type { ReactNode } from "react";

import { NextIntlClientProvider } from "next-intl";

import { QueryProvider } from "./query.provider";

interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  return (
    <NextIntlClientProvider>
      <QueryProvider>{children}</QueryProvider>
    </NextIntlClientProvider>
  );
}
