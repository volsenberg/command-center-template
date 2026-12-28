import {
  Building03Icon,
  FlashIcon,
  Home03Icon,
  Hospital02Icon,
  LaptopIcon,
  Layers01Icon,
  MoneyBag02Icon,
  OrganicFoodIcon,
  Plant02Icon,
  Restaurant01Icon,
  RoadLocation01Icon,
  SchoolIcon,
  ShipIcon,
  Stethoscope02Icon,
  WaterEnergyIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { ProgramCategory } from "../types";

export const PROGRAM_CATEGORY_ICONS: Record<ProgramCategory, IconSvgElement> = {
  public_services: Hospital02Icon,
  infrastructure: RoadLocation01Icon,
  economic_stability: OrganicFoodIcon,
  social_protection: MoneyBag02Icon,
  supporting: Layers01Icon,
};

export const PROGRAM_CODE_ICONS: Record<string, IconSvgElement> = {
  "01": Restaurant01Icon,
  "02": Stethoscope02Icon,
  "03": Hospital02Icon,
  "04": SchoolIcon,
  "05": Building03Icon,
  "06": RoadLocation01Icon,
  "07": WaterEnergyIcon,
  "08": FlashIcon,
  "09": LaptopIcon,
  "10": Plant02Icon,
  "11": ShipIcon,
  "12": Home03Icon,
  SUP: Layers01Icon,
};

export function getProgramIcon(
  rawCode: string | undefined,
  category: ProgramCategory,
): IconSvgElement {
  if (rawCode) {
    const normalized = rawCode.trim().toUpperCase();
    if (PROGRAM_CODE_ICONS[normalized]) {
      return PROGRAM_CODE_ICONS[normalized];
    }
  }
  return PROGRAM_CATEGORY_ICONS[category];
}
