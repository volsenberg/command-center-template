import {
  Cancel01Icon,
  FlashIcon,
  Hospital02Icon,
  LinkSquare02Icon,
  Location01Icon,
  Restaurant01Icon,
  SchoolIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import { sanitizeExternalUrl } from "@/lib/safe-url";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import { formatCurrencyCompact } from "@/modules/programs/data/category-meta";
import type { FieldSitePoint } from "@/modules/programs/types";

function resolveSiteStyle(siteType: string) {
  switch (siteType) {
    case "nutrition_hub":
      return {
        badgeClass:
          "border-teal-500/40 bg-teal-500/15 text-teal-800 dark:text-teal-300",
        accentHex: "#14b8a6",
        icon: Restaurant01Icon,
      };
    case "clinic":
    case "hospital":
      return {
        badgeClass:
          "border-sky-500/40 bg-sky-500/15 text-sky-800 dark:text-sky-300",
        accentHex: "#0284c7",
        icon: Hospital02Icon,
      };
    case "school":
      return {
        badgeClass:
          "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
        accentHex: "#f59e0b",
        icon: SchoolIcon,
      };
    case "energy":
      return {
        badgeClass:
          "border-yellow-500/40 bg-yellow-500/15 text-yellow-800 dark:text-yellow-300",
        accentHex: "#eab308",
        icon: FlashIcon,
      };
    default:
      return {
        badgeClass:
          "border-indigo-500/40 bg-indigo-500/15 text-indigo-800 dark:text-indigo-300",
        accentHex: "#6366f1",
        icon: Location01Icon,
      };
  }
}

interface FieldSitePinProps {
  point: FieldSitePoint;
  isSelected: boolean;
  isHovered: boolean;
  suppressSelectedTooltip?: boolean;
  onSelect: () => void;
  onClose: () => void;
  onHoverChange: (hovered: boolean) => void;
}

export function FieldSitePin({
  point,
  isSelected,
  isHovered,
  suppressSelectedTooltip = false,
  onSelect,
  onClose,
  onHoverChange,
}: FieldSitePinProps) {
  const [tooltipPos, setTooltipPos] = useState<{
    placement: "top" | "bottom";
    shiftX: number;
  }>({ placement: "top", shiftX: 0 });
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const isSidebarOpen = useCommandCenterStore((s) => s.isSidebarOpen);
  const isDetailPanelHidden = useCommandCenterStore(
    (s) => s.isDetailPanelHidden,
  );

  const highlighted = isSelected || isHovered;
  const showTooltip = isHovered || (isSelected && !suppressSelectedTooltip);

  useLayoutEffect(() => {
    if (!showTooltip) return;
    const updatePosition = () => {
      const anchor = anchorRef.current;
      const tip = tooltipRef.current;
      if (!anchor || !tip) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isDesktop = vw >= 768;

      const safeLeft = isDesktop ? (isSidebarOpen ? 360 : 88) : 12;
      const safeRight = isDesktop
        ? vw - (isDetailPanelHidden ? 88 : Math.min(440, Math.round(vw * 0.34)))
        : vw - 12;
      const safeTop = isDesktop ? 84 : 12;
      const safeBottom = isDesktop ? vh - 76 : vh - 12;

      const anchorRect = anchor.getBoundingClientRect();
      const tipWidth = tip.offsetWidth;
      const tipHeight = tip.offsetHeight;
      const gap = 8;

      const fitsAbove = anchorRect.top - gap - tipHeight >= safeTop;
      const fitsBelow = anchorRect.bottom + gap + tipHeight <= safeBottom;
      const placement: "top" | "bottom" =
        !fitsAbove && fitsBelow ? "bottom" : "top";

      const centerX = anchorRect.left + anchorRect.width / 2;
      const naturalLeft = centerX - tipWidth / 2;
      const naturalRight = naturalLeft + tipWidth;

      let shiftX = 0;
      if (naturalLeft < safeLeft) shiftX = safeLeft - naturalLeft;
      else if (naturalRight > safeRight) shiftX = safeRight - naturalRight;

      setTooltipPos((prev) =>
        prev.placement === placement && Math.abs(prev.shiftX - shiftX) < 1
          ? prev
          : { placement, shiftX: Math.round(shiftX) },
      );
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, [showTooltip, isSidebarOpen, isDetailPanelHidden]);

  const isHoveredRef = useRef(isHovered);
  const onHoverChangeRef = useRef(onHoverChange);
  useEffect(() => {
    isHoveredRef.current = isHovered;
    onHoverChangeRef.current = onHoverChange;
  }, [isHovered, onHoverChange]);

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) onHoverChangeRef.current(false);
    };
  }, []);

  const [lon, lat] = point.coordinates;
  const { badgeClass, accentHex, icon } = resolveSiteStyle(point.siteType);
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;
  const safePhotoUrl = sanitizeExternalUrl(point.photoUrl);

  return (
    <div
      ref={anchorRef}
      className={cn(
        "relative flex flex-col items-center select-none transition-transform duration-150",
        highlighted ? "z-40 scale-115" : "z-20 hover:scale-110",
      )}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onHoverChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onHoverChange(false);
      }}
    >
      {showTooltip && (
        <div
          ref={tooltipRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            transform: tooltipPos.shiftX
              ? `translateX(${tooltipPos.shiftX}px)`
              : undefined,
          }}
          className={cn(
            "absolute w-72 md:w-80 rounded-xl hud-glass p-2.5 text-left shadow-lg",
            tooltipPos.placement === "bottom"
              ? "top-full mt-2"
              : "bottom-full mb-2",
            isSelected ? "pointer-events-auto" : "pointer-events-none",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none",
                  badgeClass,
                )}
              >
                {point.programName}
              </span>
              <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-foreground">
                {point.siteName}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
                {point.address || `${point.districtName}, ${point.provinceName}`}
              </p>
            </div>
            {isSelected && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close site details"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background/70 hover:text-foreground cursor-pointer"
              >
                <AppIcon icon={Cancel01Icon} size={13} />
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1 text-[9.5px]">
            {point.status && (
              <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                {point.status}
              </span>
            )}
            {point.outputCode && (
              <span className="rounded-md border border-separator/70 bg-background/70 px-1.5 py-0.5 font-mono text-muted">
                {point.outputCode}
              </span>
            )}
            {point.inspectionDate && (
              <span className="rounded-md border border-separator/70 bg-background/70 px-1.5 py-0.5 text-muted">
                Inspected {point.inspectionDate}
              </span>
            )}
          </div>

          {(point.estimatedValue || point.beneficiaryCapacity) && (
            <div className="mt-2 rounded-lg border border-separator/60 bg-background/65 px-2.5 py-1.5 text-[10px] space-y-1">
              {point.estimatedValue != null && point.estimatedValue > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Estimated Value</span>
                  <span className="font-mono font-bold text-foreground">
                    {formatCurrencyCompact(point.estimatedValue)}
                  </span>
                </div>
              )}
              {point.beneficiaryCapacity != null &&
                point.beneficiaryCapacity > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">Beneficiary Capacity</span>
                    <span className="font-mono font-semibold text-foreground">
                      {point.beneficiaryCapacity.toLocaleString("en-US")} people
                    </span>
                  </div>
                )}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="truncate font-mono text-muted">
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </span>
            {isSelected && (
              <div className="flex shrink-0 items-center gap-1.5">
                {safePhotoUrl && (
                  <a
                    href={safePhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 rounded-md bg-accent/12 px-1.5 py-0.5 font-semibold text-accent hover:bg-accent/20"
                  >
                    <span>Evidence</span>
                    <AppIcon icon={LinkSquare02Icon} size={10} />
                  </a>
                )}
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/12 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                >
                  <AppIcon icon={Location01Icon} size={10} />
                  <span>Maps</span>
                </a>
              </div>
            )}
          </div>
          {!isSelected && (
            <p className="mt-1 text-[9px] text-muted/80">
              Click pin for site details &amp; map link
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        aria-label={`${point.siteName} (${lat.toFixed(4)}, ${lon.toFixed(4)})`}
        className={cn(
          "group relative flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full border md:border-[1.5px] bg-surface/95 text-foreground border-white/90 dark:border-zinc-800 shadow-sm md:shadow-md transition-all cursor-pointer backdrop-blur-md active:scale-95",
          isSelected
            ? "border-accent ring-2 md:ring-4 ring-accent/25"
            : "hover:border-accent/70",
        )}
      >
        <span aria-hidden="true" className="absolute -inset-2 rounded-full" />
        {isSelected && (
          <span
            className="marker-pulse-ring pointer-events-none absolute -inset-1 rounded-full"
            style={{ border: `2px solid ${accentHex}` }}
          />
        )}
        <span
          className={cn(
            "flex h-4 w-4 md:h-5 md:w-5 shrink-0 items-center justify-center rounded-full border shadow-2xs",
            badgeClass,
          )}
        >
          <AppIcon icon={icon} size={10} strokeWidth={2} className="md:hidden" />
          <AppIcon
            icon={icon}
            size={12}
            strokeWidth={2}
            className="hidden md:block"
          />
        </span>
      </button>

      <div
        className="h-1.5 w-0.5 rounded-full"
        style={{
          backgroundColor: isSelected ? "var(--accent)" : accentHex,
        }}
      />
    </div>
  );
}
