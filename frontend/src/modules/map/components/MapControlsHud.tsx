import { Button, Tooltip } from "@heroui/react";
import {
  BookOpen01Icon,
  EarthIcon,
  Layers01Icon,
  MapIcon,
  MinusSignIcon,
  PlusSignIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import { REGION_LIST } from "../constants";

interface MapControlsHudProps {
  onOpenGlossary?: () => void;
  onOpenLocationSearch?: () => void;
}

export function MapControlsHud({
  onOpenGlossary,
  onOpenLocationSearch,
}: MapControlsHudProps) {
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);
  const isGlobeMode = useCommandCenterStore((s) => s.isGlobeMode);
  const is3DPitch = useCommandCenterStore((s) => s.is3DPitch);
  const isSatelliteMode = useCommandCenterStore((s) => s.isSatelliteMode);
  const setActiveRegion = useCommandCenterStore((s) => s.setActiveRegion);
  const toggleSatelliteMode = useCommandCenterStore(
    (s) => s.toggleSatelliteMode,
  );
  const dispatchCamera = useCommandCenterStore((s) => s.dispatchCamera);

  return (
    <footer
      data-hud-edge="bottom"
      className="pointer-events-none relative z-20 flex shrink-0 items-center justify-between gap-2 lg:gap-3 select-none"
    >
      {/* Bottom-Left: Glossary & Location Search */}
      {onOpenGlossary || onOpenLocationSearch ? (
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 xl:gap-2">
          {onOpenGlossary && (
            <div className="hud-glass flex items-center rounded-2xl p-1 xl:p-1.5">
              <Tooltip delay={150}>
                <Tooltip.Trigger>
                  <Button
                    size="sm"
                    isIconOnly
                    variant="ghost"
                    onPress={onOpenGlossary}
                    aria-label="Open Glossary & Guide"
                    className="h-10 w-10 xl:h-11 xl:w-11 rounded-xl text-foreground active:scale-95"
                  >
                    <AppIcon
                      icon={BookOpen01Icon}
                      size={18}
                      className="text-accent"
                    />
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow placement="top">
                  <Tooltip.Arrow />
                  <span className="text-xs font-semibold">Glossary</span>
                </Tooltip.Content>
              </Tooltip>
            </div>
          )}

          {onOpenLocationSearch && (
            <div className="hud-glass flex items-center rounded-2xl p-1 xl:p-1.5">
              <Tooltip delay={150}>
                <Tooltip.Trigger>
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={onOpenLocationSearch}
                    aria-label="Search Provinces or Districts"
                    className="h-10 w-10 xl:h-11 xl:w-11 2xl:w-auto 2xl:px-3 min-w-10 rounded-xl gap-2 text-foreground active:scale-95"
                  >
                    <AppIcon
                      icon={Search01Icon}
                      size={17}
                      className="shrink-0 text-accent"
                    />
                    <span className="hidden 2xl:inline text-xs font-semibold text-muted">
                      Search region…
                    </span>
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow placement="top">
                  <Tooltip.Arrow />
                  <span className="text-xs font-semibold">
                    Search Province / District
                  </span>
                </Tooltip.Content>
              </Tooltip>
            </div>
          )}
        </div>
      ) : (
        <div className="w-12 shrink-0" />
      )}

      {/* Bottom-Center: Regional Quick-Jump Bar */}
      <div className="pointer-events-none flex min-w-0 flex-1 justify-center lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:max-w-[calc(100%-340px)]">
        <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar touch-scroll rounded-2xl hud-glass p-1 xl:p-1.5">
          <span className="flex shrink-0 items-center gap-1.5 pl-2 pr-1 text-[11px] font-semibold text-muted">
            <AppIcon icon={MapIcon} size={14} />
            Region
          </span>
          <div className="mr-0.5 h-5 w-px shrink-0 bg-separator/70" />
          {REGION_LIST.map((region) => {
            const isActive = !isGlobeMode && activeRegion === region.id;
            return (
              <Button
                key={region.id}
                size="sm"
                variant={isActive ? "primary" : "ghost"}
                onPress={() => setActiveRegion(region.id)}
                className={cn(
                  "h-10 xl:h-11 shrink-0 rounded-xl px-2.5 xl:px-3.5 text-xs font-semibold active:scale-95",
                  !isActive && "text-foreground/80",
                )}
              >
                {region.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right: Map Controls */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 xl:gap-2">
        <div className="hud-glass flex items-center gap-1 rounded-2xl p-1 xl:p-1.5">
          <Tooltip delay={150}>
            <Tooltip.Trigger>
              <Button
                size="sm"
                isIconOnly
                variant={isSatelliteMode ? "primary" : "ghost"}
                aria-label="Toggle Satellite View"
                onPress={toggleSatelliteMode}
                className="h-10 w-10 xl:h-11 xl:w-11 rounded-xl active:scale-95"
              >
                <AppIcon icon={EarthIcon} size={17} />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow placement="top">
              <Tooltip.Arrow />
              <span className="text-xs font-semibold">
                {isSatelliteMode ? "Standard Map" : "Satellite Mode"}
              </span>
            </Tooltip.Content>
          </Tooltip>
          <Tooltip delay={150}>
            <Tooltip.Trigger>
              <Button
                size="sm"
                isIconOnly
                variant={is3DPitch ? "secondary" : "ghost"}
                aria-label="Toggle 2D/3D Pitch"
                onPress={() => dispatchCamera("toggle_pitch")}
                className="h-10 w-10 xl:h-11 xl:w-11 rounded-xl active:scale-95"
              >
                <AppIcon icon={Layers01Icon} size={17} />
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow placement="top">
              <Tooltip.Arrow />
              <span className="text-xs font-semibold">
                {is3DPitch ? "2D View" : "3D Tilt"}
              </span>
            </Tooltip.Content>
          </Tooltip>
        </div>

        <div className="hud-glass flex items-center gap-1 rounded-2xl p-1 xl:p-1.5">
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Zoom Out"
            onPress={() => dispatchCamera("zoom_out")}
            className="h-10 w-10 xl:h-11 xl:w-11 rounded-xl active:scale-95"
          >
            <AppIcon icon={MinusSignIcon} size={17} />
          </Button>
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Zoom In"
            onPress={() => dispatchCamera("zoom_in")}
            className="h-10 w-10 xl:h-11 xl:w-11 rounded-xl active:scale-95"
          >
            <AppIcon icon={PlusSignIcon} size={17} />
          </Button>
        </div>
      </div>
    </footer>
  );
}
