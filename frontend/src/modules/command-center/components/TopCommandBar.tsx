import { Button } from "@heroui/react";
import {
  ArrowLeft01Icon,
  Globe02Icon,
  MapsIcon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { useSyncExternalStore } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { APP_CONFIG } from "@/core/config/app.config";
import { useTheme } from "@/core/theme-context";
import { useCommandCenterStore } from "../store/useCommandCenterStore";

const emptySubscribe = () => () => {};

interface TopCommandBarProps {
  children?: React.ReactNode;
}

export function TopCommandBar({ children }: TopCommandBarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isGlobeMode = useCommandCenterStore((s) => s.isGlobeMode);
  const selectedProgramId = useCommandCenterStore((s) => s.selectedProgramId);
  const selectedProvinceCode = useCommandCenterStore(
    (s) => s.selectedProvinceCode,
  );
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);
  const resetFilters = useCommandCenterStore((s) => s.resetFilters);
  const dispatchCamera = useCommandCenterStore((s) => s.dispatchCamera);

  const isDark = mounted && resolvedTheme === "dark";
  const isDrilledDown =
    isGlobeMode ||
    Boolean(selectedProgramId) ||
    Boolean(selectedProvinceCode) ||
    selectedCategory !== "all" ||
    activeRegion !== "nasional";

  return (
    <header
      data-hud-edge="top"
      className="pointer-events-none relative z-30 flex shrink-0 flex-nowrap items-center justify-between gap-2 lg:gap-2.5 xl:gap-3 select-none"
    >
      {/* Left Brand Card */}
      <div
        title={`${APP_CONFIG.name} — ${APP_CONFIG.subtitle}`}
        className="pointer-events-auto flex h-[48px] w-[48px] justify-center lg:w-fit lg:justify-start xl:h-[56px] lg:max-w-[220px] xl:max-w-[280px] shrink-0 items-center gap-2.5 rounded-2xl hud-glass px-0 lg:px-3 xl:px-3.5 xl:pr-4"
      >
        <div className="flex h-8 w-8 xl:h-9 xl:w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs">
          <AppIcon icon={Globe02Icon} size={18} />
        </div>
        <div className="hidden lg:block min-w-0 leading-tight">
          <h1 className="truncate text-xs xl:text-sm font-bold tracking-tight text-foreground">
            {APP_CONFIG.name}
          </h1>
          <p className="truncate text-[10px] xl:text-[11px] text-muted">
            {APP_CONFIG.subtitle}
          </p>
        </div>
      </div>

      {/* Center Slot (Year + KPI Strip + Mode) */}
      {children && (
        <div className="pointer-events-none flex min-w-0 flex-1 justify-center">
          {children}
        </div>
      )}

      {/* Right Actions */}
      <div className="pointer-events-auto flex h-[48px] xl:h-[56px] shrink-0 items-center gap-1.5 rounded-2xl hud-glass px-1.5">
        <Button
          size="sm"
          variant={isDrilledDown ? "danger" : "secondary"}
          aria-label={isDrilledDown ? "Back to National View" : "National View"}
          onPress={() => {
            if (isDrilledDown) {
              resetFilters();
            } else {
              dispatchCamera("indonesia");
            }
          }}
          className={
            isDrilledDown
              ? "h-9 xl:h-11 min-w-9 xl:min-w-[144px] gap-1.5 xl:gap-2 rounded-xl bg-rose-600 px-2.5 lg:px-3 xl:px-3.5 text-xs font-semibold text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 active:scale-95"
              : "h-9 xl:h-11 min-w-9 xl:min-w-[144px] gap-1.5 xl:gap-2 rounded-xl px-2.5 lg:px-3 xl:px-3.5 text-xs font-semibold active:scale-95"
          }
        >
          <AppIcon
            icon={isDrilledDown ? ArrowLeft01Icon : MapsIcon}
            size={16}
          />
          <span className="hidden lg:inline whitespace-nowrap">
            {isDrilledDown ? "Back to National" : "National View"}
          </span>
        </Button>

        <div className="mx-0.5 h-5 w-px bg-separator/70" />

        <Button
          size="sm"
          isIconOnly
          variant="ghost"
          aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          onPress={() => setTheme(isDark ? "light" : "dark")}
          className="h-9 w-9 xl:h-11 xl:w-11 rounded-xl active:scale-95"
        >
          <AppIcon icon={isDark ? Sun03Icon : Moon02Icon} size={17} />
        </Button>
      </div>
    </header>
  );
}
