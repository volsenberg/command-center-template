import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "@/core/utils/cn";

export interface AppIconProps {
  icon: IconSvgElement;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function AppIcon({
  icon,
  size = 18,
  strokeWidth = 1.75,
  className,
}: AppIconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      color="currentColor"
      strokeWidth={strokeWidth}
      className={cn("shrink-0", className)}
    />
  );
}
