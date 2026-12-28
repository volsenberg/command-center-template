import { Button } from "@heroui/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import type { MapViewMode } from "../store/useCommandCenterStore";

function useDismissOnOutside(
  open: boolean,
  onClose: () => void,
  ref: React.RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, ref]);
}

interface YearDropdownButtonProps {
  availableYears: string[];
  activeYear: string;
  loadingYear: string | null;
  onSelectYear: (year: string) => void;
}

export function YearDropdownButton({
  availableYears,
  activeYear,
  loadingYear,
  onSelectYear,
}: YearDropdownButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  useDismissOnOutside(open, () => setOpen(false), containerRef);

  if (availableYears.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative flex h-[48px] xl:h-[56px] shrink-0 items-center rounded-2xl hud-glass p-1 xl:p-1.5 select-none"
    >
      <Button
        size="sm"
        variant="primary"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Select Fiscal Year"
        onPress={() => setOpen((prev) => !prev)}
        className="h-9 xl:h-11 gap-1.5 rounded-xl px-3 xl:px-3.5 font-mono text-xs font-bold active:scale-95"
      >
        <span className="whitespace-nowrap">
          {loadingYear ? "…" : activeYear}
        </span>
        <AppIcon
          icon={ArrowDown01Icon}
          size={14}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </Button>

      {open && (
        <div
          role="menu"
          aria-label="Fiscal Year"
          className="absolute left-0 top-full mt-2 z-50 w-36 rounded-2xl border border-separator/80 hud-glass p-1.5 shadow-xl flex flex-col gap-1"
        >
          {availableYears.map((yr) => {
            const isActive = activeYear === yr;
            const isLoading = loadingYear === yr;
            return (
              <Button
                key={yr}
                size="sm"
                variant={isActive ? "primary" : "ghost"}
                isDisabled={loadingYear !== null && !isLoading}
                onPress={() => {
                  onSelectYear(yr);
                  setOpen(false);
                }}
                className="h-10 w-full justify-between rounded-xl px-3 font-mono text-xs font-bold active:scale-[0.985]"
              >
                <span>FY {yr}</span>
                {isLoading ? (
                  <span>…</span>
                ) : isActive ? (
                  <span className="text-[10px] font-sans opacity-90">Active</span>
                ) : null}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface MapModeDropdownButtonProps {
  mapViewMode: MapViewMode;
  onSelectMapMode: (mode: MapViewMode) => void;
}

export function MapModeDropdownButton({
  mapViewMode,
  onSelectMapMode,
}: MapModeDropdownButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isFieldMode = mapViewMode === "field";
  useDismissOnOutside(open, () => setOpen(false), containerRef);

  return (
    <div
      ref={containerRef}
      className="relative flex h-[48px] xl:h-[56px] shrink-0 items-center rounded-2xl hud-glass p-1 xl:p-1.5 select-none"
    >
      <Button
        size="sm"
        variant="primary"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Select Map Layer Mode"
        onPress={() => setOpen((prev) => !prev)}
        className="h-9 xl:h-11 gap-1.5 rounded-xl px-3 xl:px-3.5 text-xs font-bold active:scale-95"
      >
        <span className="whitespace-nowrap">
          {isFieldMode ? "Field Sites" : "Offices"}
        </span>
        <AppIcon
          icon={ArrowDown01Icon}
          size={14}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </Button>

      {open && (
        <div
          role="menu"
          aria-label="Map Layer Mode"
          className="absolute right-0 top-full mt-2 z-50 w-44 rounded-2xl border border-separator/80 hud-glass p-1.5 shadow-xl flex flex-col gap-1"
        >
          <Button
            size="sm"
            variant={!isFieldMode ? "primary" : "ghost"}
            onPress={() => {
              onSelectMapMode("office");
              setOpen(false);
            }}
            className="h-10 w-full justify-between rounded-xl px-3 text-xs font-bold active:scale-[0.985]"
          >
            <span>Office Locations</span>
            {!isFieldMode && (
              <span className="text-[10px] font-normal opacity-90">Active</span>
            )}
          </Button>
          <Button
            size="sm"
            variant={isFieldMode ? "primary" : "ghost"}
            onPress={() => {
              onSelectMapMode("field");
              setOpen(false);
            }}
            className="h-10 w-full justify-between rounded-xl px-3 text-xs font-bold active:scale-[0.985]"
          >
            <span>Field Sites</span>
            {isFieldMode && (
              <span className="text-[10px] font-normal opacity-90">Active</span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
