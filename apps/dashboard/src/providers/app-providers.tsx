import type { ReactNode } from "react";
import { QueryProvider } from "./query-provider";

/**
 * Application-wide providers. Add new providers here (theme, auth, i18n, ...)
 * as the dashboard grows.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
