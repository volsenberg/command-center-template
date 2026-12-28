import { Chip, Modal, ScrollShadow, Tabs } from "@heroui/react";
import {
  BookOpen01Icon,
  InformationCircleIcon,
  MapsLocation01Icon,
  Target02Icon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { getPortalContainer } from "@/core/portal-root";
import {
  formatCurrencyCompact,
  PRIORITY_PILLAR_KEYS,
  PROGRAM_CATEGORY_META,
} from "@/modules/programs/data/category-meta";
import type { PriorityProgram } from "@/modules/programs/types";
import { useCommandCenterStore } from "../store/useCommandCenterStore";

interface GlossaryModalProps {
  programs: PriorityProgram[];
  supportingProgram: PriorityProgram | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const KEY_TERMS = [
  {
    term: "Budget",
    desc: "Total authorized annual allocation for a program, agency, or geographic region.",
  },
  {
    term: "Actual (Net Spend)",
    desc: "Total disbursed funds minus refunds and adjustments during the active fiscal year.",
  },
  {
    term: "On Hold",
    desc: "Portion of allocated budget temporarily reserved pending administrative clearance or milestone verification.",
  },
  {
    term: "Office Locations Mode",
    desc: "Aggregates spending by the managing administrative office or regional headquarters.",
  },
  {
    term: "Field Sites Mode",
    desc: "Maps physical deployment impact to destination provinces and districts, rendering 3D funding flow arcs and geo-referenced site pins.",
  },
  {
    term: "Execution Thresholds",
    desc: "On Track (>= 85%), Attention (65% - 84.9%), and Delayed (< 65%).",
  },
];

export function GlossaryModal({
  programs,
  supportingProgram,
  isOpen,
  onOpenChange,
}: GlossaryModalProps) {
  const [tab, setTab] = useState("guide");
  const selectProgram = useCommandCenterStore((s) => s.selectProgram);
  const setSelectedCategory = useCommandCenterStore(
    (s) => s.setSelectedCategory,
  );

  const handleJumpToProgram = (p: PriorityProgram) => {
    setSelectedCategory(p.isSupporting ? "supporting" : "all");
    selectProgram(
      p.id,
      p.provinceCount <= 1 ? p.primaryCoordinates : undefined,
    );
    onOpenChange(false);
  };

  const allPrograms = supportingProgram
    ? [...programs, supportingProgram]
    : programs;

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop
        variant="blur"
        isDismissable
        UNSTABLE_portalContainer={getPortalContainer()}
      >
        <Modal.Container size="lg" placement="center">
          <Modal.Dialog className="w-[min(94vw,760px)] max-w-none max-h-[86dvh] flex flex-col overflow-hidden rounded-3xl hud-glass p-0">
            <Modal.CloseTrigger />
            <Modal.Header className="border-b border-separator/70 px-5 py-4 pr-12">
              <div className="flex items-center gap-3">
                <Modal.Icon className="bg-accent/12 text-accent shrink-0">
                  <AppIcon icon={BookOpen01Icon} size={18} />
                </Modal.Icon>
                <div className="min-w-0 text-left">
                  <Modal.Heading className="text-base font-bold tracking-tight text-foreground leading-snug">
                    Command Center Glossary &amp; Guide
                  </Modal.Heading>
                  <p className="mt-0.5 text-xs text-muted">
                    Navigation guide, strategic pillars, and metric definitions
                  </p>
                </div>
              </div>
            </Modal.Header>

            <Modal.Body className="mt-0 flex-1 overflow-hidden p-0">
              <Tabs
                selectedKey={tab}
                onSelectionChange={(k) => setTab(String(k))}
                className="flex h-full flex-col"
              >
                <div className="px-5 pt-3 pb-2">
                  <Tabs.ListContainer>
                    <Tabs.List
                      aria-label="Glossary Sections"
                      className="w-full sm:w-fit"
                    >
                      <Tabs.Tab
                        id="guide"
                        className="gap-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        <AppIcon
                          icon={MapsLocation01Icon}
                          size={14}
                          className="shrink-0"
                        />
                        Quick Guide
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab
                        id="terms"
                        className="gap-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        <AppIcon
                          icon={InformationCircleIcon}
                          size={14}
                          className="shrink-0"
                        />
                        Key Terms
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab
                        id="programs"
                        className="gap-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        <AppIcon
                          icon={Target02Icon}
                          size={14}
                          className="shrink-0"
                        />
                        Programs ({allPrograms.length})
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>
                </div>

                <ScrollShadow className="flex-1 overflow-y-auto px-5 pb-5 touch-scroll space-y-2.5">
                  {tab === "guide" && (
                    <div className="space-y-2.5 text-xs leading-relaxed text-foreground/85">
                      <div className="rounded-2xl border border-separator/70 bg-background/60 p-3.5 space-y-1">
                        <p className="font-bold text-foreground">
                          1. Explore the 3D Globe &amp; Regions
                        </p>
                        <p className="text-muted">
                          Use the bottom Regional bar to fly between Sumatra, Java, Kalimantan, Sulawesi, Bali &amp; Nusa Tenggara, and Maluku &amp; Papua. Toggle Satellite mode or 2D/3D pitch at the bottom-right.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-separator/70 bg-background/60 p-3.5 space-y-1">
                        <p className="font-bold text-foreground">
                          2. Multi-Level Drill-Down
                        </p>
                        <p className="text-muted">
                          Click any province polygon or pin to inspect its districts. In{" "}
                          <strong className="text-foreground">Field Sites</strong> mode, selecting a district reveals geo-referenced site pins and animated 3D funding flow arcs.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-separator/70 bg-background/60 p-3.5 space-y-2">
                        <p className="font-bold text-foreground">
                          3. Strategic Pillars
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {PRIORITY_PILLAR_KEYS.map((key) => {
                            const meta = PROGRAM_CATEGORY_META[key];
                            return (
                              <div
                                key={key}
                                className="flex items-center gap-2 rounded-xl border border-separator/60 bg-surface/80 px-3 py-2"
                              >
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: meta.badgeHex }}
                                />
                                <span className="text-xs font-semibold text-foreground">
                                  {meta.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === "terms" && (
                    <div className="space-y-2">
                      {KEY_TERMS.map((item) => (
                        <div
                          key={item.term}
                          className="rounded-2xl border border-separator/70 bg-background/60 p-3.5"
                        >
                          <p className="text-xs font-bold text-foreground">
                            {item.term}
                          </p>
                          <p className="mt-1 text-xs text-muted">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === "programs" && (
                    <div className="space-y-2">
                      {allPrograms.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleJumpToProgram(p)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-separator/70 bg-background/60 px-3.5 py-2.5 text-left transition-colors hover:border-accent/60 cursor-pointer active:scale-[0.99]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Chip
                                size="sm"
                                variant="soft"
                                className="h-5 px-1.5 font-mono text-[10px] font-bold"
                              >
                                {p.code}
                              </Chip>
                              <span className="truncate text-xs font-semibold text-foreground">
                                {p.name}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted">
                              {p.leadAgency} ·{" "}
                              {PROGRAM_CATEGORY_META[p.category].shortLabel}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold text-foreground">
                            {formatCurrencyCompact(p.budgetAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollShadow>
              </Tabs>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
