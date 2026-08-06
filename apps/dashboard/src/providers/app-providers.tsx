import type { ReactNode } from "react";
import { QueryProvider } from "./query-provider";
import { AuthProvider } from "../features/auth/auth-context";
import { Toaster } from "@/components/ui/sonner";

/**
 * Application-wide providers. Add new providers here (theme, i18n, ...) as the
 * dashboard grows. Auth sits above the router so guards can read session state.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        {children}
        <Toaster richColors position="top-center" />
      </AuthProvider>
    </QueryProvider>
  );
}
