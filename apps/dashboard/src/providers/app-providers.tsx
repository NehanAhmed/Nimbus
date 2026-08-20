import type { ReactNode } from "react";
import { QueryProvider } from "./query-provider";
import { AuthProvider } from "../features/auth/auth-context";
import { RealtimeProvider } from "../features/realtime/realtime-context";
import { ThemeProvider } from "./theme-provider";
import { Toaster } from "@/components/ui/sonner";

/**
 * Application-wide providers. Add new providers here (theme, i18n, ...) as the
 * dashboard grows. Theme sits outermost so every component (toasts included)
 * can read it; auth sits above the router so guards can read session state;
 * realtime sits above the router so every workspace-scoped page stays in sync
 * and the connection indicator can live in the shell.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <RealtimeProvider>
            {children}
            <Toaster richColors position="top-center" />
          </RealtimeProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
