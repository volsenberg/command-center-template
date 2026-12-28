import { useCallback, useEffect, useState } from "react";
import { fetchApiJson } from "@/core/api-client";
import { ThemeProvider } from "@/core/theme-context";
import { CommandCenterShell } from "@/modules/command-center/components/CommandCenterShell";
import type { CommandCenterDataset } from "@/modules/programs/types";

export function App() {
  const [dataset, setDataset] = useState<CommandCenterDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchApiJson<CommandCenterDataset>("/api/dashboard", {
      signal: controller.signal,
    })
      .then((data) => {
        setDataset(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load Command Center dataset.";
        setError(msg);
      });

    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <ThemeProvider>
        <div className="flex h-dvh w-full items-center justify-center bg-[#cfe3f5] dark:bg-[#091322] p-4">
          <div className="hud-glass max-w-md rounded-2xl p-5 text-center space-y-3">
            <p className="text-sm font-semibold text-foreground">
              Failed to Load Command Center
            </p>
            <p className="text-xs text-muted">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center justify-center rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-90"
            >
              Retry
            </button>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  if (!dataset) {
    return (
      <ThemeProvider>
        <div className="flex h-dvh w-full items-center justify-center bg-[#cfe3f5] dark:bg-[#091322]">
          <div className="hud-glass flex items-center gap-3 rounded-2xl px-4 py-2.5 text-xs font-medium text-foreground">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-accent" />
            Loading Command Center Data...
          </div>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <CommandCenterShell dataset={dataset} />
    </ThemeProvider>
  );
}
