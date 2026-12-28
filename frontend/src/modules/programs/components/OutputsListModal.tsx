import { Button, Chip, Modal, SearchField, Table } from "@heroui/react";
import { Layers01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { getPortalContainer } from "@/core/portal-root";
import {
  formatCurrencyCompact,
  getStatusFromActualPct,
  PROGRAM_STATUS_META,
} from "../data/category-meta";
import type { ProgramOutputItem } from "../types";

interface OutputsListModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  outputs: ProgramOutputItem[];
}

export function OutputsListModal({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  outputs,
}: OutputsListModalProps) {
  const [search, setSearch] = useState("");

  const filteredOutputs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return outputs;
    return outputs.filter(
      (o) =>
        o.code.toLowerCase().includes(q) || o.name.toLowerCase().includes(q),
    );
  }, [outputs, search]);

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) setSearch("");
        onOpenChange(open);
      }}
    >
      <Modal.Backdrop
        variant="blur"
        isDismissable
        UNSTABLE_portalContainer={getPortalContainer()}
      >
        <Modal.Container size="cover" placement="center">
          <Modal.Dialog className="w-[min(96vw,1060px)] max-w-none h-[88dvh] max-h-[88dvh] flex flex-col gap-0 overflow-hidden rounded-3xl hud-glass !bg-[color-mix(in_oklab,var(--surface)_62%,transparent)] dark:!bg-[color-mix(in_oklab,var(--surface)_58%,transparent)] p-0">
            <Modal.CloseTrigger />
            <Modal.Header className="border-b border-separator/70 px-4 py-3 sm:px-6 sm:py-4 pr-12">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <Modal.Icon className="bg-accent/12 text-accent shrink-0">
                  <AppIcon icon={Layers01Icon} size={19} />
                </Modal.Icon>
                <div className="min-w-0 text-left">
                  <Modal.Heading className="truncate text-base sm:text-lg font-bold tracking-tight text-foreground leading-snug">
                    Deliverables — {title}
                  </Modal.Heading>
                  <p className="mt-0.5 text-xs sm:text-sm text-muted truncate">
                    {subtitle ? `${subtitle} · ` : ""}
                    Showing {filteredOutputs.length} of {outputs.length}{" "}
                    deliverables
                  </p>
                </div>
              </div>
            </Modal.Header>

            <Modal.Body className="mt-0 flex flex-1 flex-col gap-2.5 overflow-hidden px-4 py-3 sm:px-6 sm:py-3">
              <SearchField
                value={search}
                onChange={setSearch}
                aria-label="Search deliverables"
                className="w-full shrink-0"
              >
                <SearchField.Group className="h-10 rounded-xl border border-separator/80 bg-background/80 px-3">
                  <SearchField.SearchIcon className="text-muted" />
                  <SearchField.Input
                    placeholder="Search deliverable code or description..."
                    className="text-xs sm:text-sm"
                  />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>

              <div className="min-h-0 flex-1 flex flex-col overflow-hidden rounded-2xl">
                <Table className="min-h-0 flex-1 flex flex-col overflow-hidden rounded-2xl">
                  <Table.ScrollContainer className="min-h-0 flex-1 overflow-auto rounded-2xl">
                    <Table.Content
                      aria-label="Deliverables Table"
                      className="min-w-[680px]"
                    >
                      <Table.Header className="sticky top-0 z-10 bg-surface-secondary">
                        <Table.Column className="w-[48px] text-center">
                          #
                        </Table.Column>
                        <Table.Column isRowHeader className="w-[130px]">
                          Code
                        </Table.Column>
                        <Table.Column>Deliverable Description</Table.Column>
                        <Table.Column className="w-[125px] text-end">
                          Budget
                        </Table.Column>
                        <Table.Column className="w-[125px] text-end">
                          Actual
                        </Table.Column>
                        <Table.Column className="w-[95px] text-end">
                          % Exec
                        </Table.Column>
                      </Table.Header>
                      <Table.Body
                        renderEmptyState={() => (
                          <div className="py-10 text-center text-xs text-muted">
                            No deliverables match &ldquo;{search}&rdquo;.
                          </div>
                        )}
                      >
                        {filteredOutputs.map((ro, idx) => {
                          const statusMeta =
                            PROGRAM_STATUS_META[
                              getStatusFromActualPct(ro.actualPct)
                            ];
                          return (
                            <Table.Row
                              key={`${ro.code}-${idx}`}
                              id={`${ro.code}-${idx}`}
                            >
                              <Table.Cell className="text-center font-mono text-[11px] text-muted tabular-nums">
                                {idx + 1}
                              </Table.Cell>
                              <Table.Cell className="font-mono text-xs font-semibold text-foreground/80 whitespace-nowrap">
                                {ro.code}
                              </Table.Cell>
                              <Table.Cell className="text-xs font-medium text-foreground">
                                {ro.name}
                              </Table.Cell>
                              <Table.Cell className="text-end font-mono text-xs text-muted tabular-nums whitespace-nowrap">
                                {formatCurrencyCompact(ro.budgetAmount)}
                              </Table.Cell>
                              <Table.Cell className="text-end font-mono text-xs font-semibold text-foreground tabular-nums whitespace-nowrap">
                                {formatCurrencyCompact(ro.actualAmount)}
                              </Table.Cell>
                              <Table.Cell className="text-end">
                                <Chip
                                  size="sm"
                                  variant="soft"
                                  color={statusMeta.chipColor}
                                  className="h-5.5 px-2 font-mono text-[10px] font-bold tabular-nums"
                                >
                                  {ro.actualPct.toFixed(1)}%
                                </Chip>
                              </Table.Cell>
                            </Table.Row>
                          );
                        })}
                      </Table.Body>
                    </Table.Content>
                  </Table.ScrollContainer>
                </Table>
              </div>
            </Modal.Body>

            <Modal.Footer className="mt-0 border-t border-separator/70 px-4 py-3 sm:px-6 sm:py-3.5 flex flex-row items-center justify-between gap-2">
              <span className="font-mono text-[10px] sm:text-[11px] text-muted truncate">
                Sorted by largest budget allocation · Net Actual Spend
              </span>
              <Button
                slot="close"
                size="md"
                variant="primary"
                onPress={() => onOpenChange(false)}
                className="h-11 min-w-[104px] sm:min-w-[120px] shrink-0 rounded-xl px-5 sm:px-6 text-sm font-semibold active:scale-95"
              >
                Close
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
