import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Theme provider for light / dark / system. The design system (tokens and
 * `.dark` variant) lives in `@nimbus/ui`'s globals.css, keyed off the `class`
 * attribute on `<html>`, which is exactly what `next-themes` toggles. This is
 * a thin wrapper so the dashboard configures the provider once.
 */
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="nimbus-theme"
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}