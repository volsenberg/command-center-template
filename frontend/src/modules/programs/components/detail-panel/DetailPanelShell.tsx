import { Tooltip } from "@heroui/react";
import {
  ArrowLeftDoubleIcon,
  ArrowRightDoubleIcon,
} from "@hugeicons/core-free-icons";
import { type ReactNode, useEffect } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";

interface DetailPanelShellProps {
  embedded?: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  disableEscape?: boolean;
  children: ReactNode;
}

export function DetailPanelShell({
  embedded = false,
  isExpanded,
  onToggleExpand,
  disableEscape = false,
  children,
}: DetailPanelShellProps) {
  useEffect(() => {
    if (embedded || !isExpanded || disableEscape) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onToggleExpand();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [embedded, isExpanded, disableEscape, onToggleExpand]);

  const wrapperClass = embedded
    ? "flex max-h-[62dvh] w-full flex-col"
    : cn(
        "pointer-events-auto relative flex h-full shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isExpanded
          ? "w-[calc(100%-1.5rem)]"
          : "w-[calc(clamp(284px,25vw,360px)+1.5rem)]",
      );

  const label = isExpanded
    ? "Collapse detail panel (Esc)"
    : "Expand column view";

  return (
    <div
      data-hud-edge={!embedded && !isExpanded ? "right" : undefined}
      data-hud-target-width={
        !embedded && !isExpanded ? "detail-normal" : undefined
      }
      data-hud-pad-extra={!embedded && !isExpanded ? "22" : undefined}
      className={wrapperClass}
    >
      {!embedded && (
        <Tooltip delay={250}>
          <Tooltip.Trigger
            aria-label={label}
            aria-expanded={isExpanded}
            onClick={onToggleExpand}
            className="group absolute top-1/2 -left-5.5 z-30 flex h-20 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-separator/90 bg-white/95 dark:bg-zinc-900/95 text-accent shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-accent/60 hover:bg-accent hover:text-white active:scale-95 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <AppIcon
              icon={isExpanded ? ArrowRightDoubleIcon : ArrowLeftDoubleIcon}
              size={20}
              className={
                isExpanded
                  ? "detail-edge-nudge-right"
                  : "detail-edge-nudge-left"
              }
            />
          </Tooltip.Trigger>
          <Tooltip.Content showArrow placement={isExpanded ? "right" : "left"}>
            <Tooltip.Arrow />
            <span className="text-[11px] font-medium">{label}</span>
          </Tooltip.Content>
        </Tooltip>
      )}

      <aside
        className={cn(
          "flex h-full w-full flex-row rounded-3xl hud-glass overflow-hidden",
          isExpanded && "hud-glass-expanded",
        )}
      >
        {!embedded && (
          <div
            aria-hidden
            className="h-full w-6 shrink-0 bg-foreground/[0.015]"
          />
        )}
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-hidden",
            !embedded && "rounded-l-3xl border-l border-separator/70",
          )}
        >
          {children}
        </div>
      </aside>
    </div>
  );
}
