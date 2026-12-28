import { Modal, ScrollShadow, SearchField } from "@heroui/react";
import {
  Location01Icon,
  MapsLocation01Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "react";
import { fetchApiJson } from "@/core/api-client";
import { AppIcon } from "@/core/components/AppIcon";
import { getPortalContainer } from "@/core/portal-root";
import { formatCurrencyCompact } from "@/modules/programs/data/category-meta";
import type { ProvinceMapSummary } from "@/modules/programs/types";
import { useCommandCenterStore } from "../store/useCommandCenterStore";

interface SearchableDistrict {
  provinceCode: string;
  provinceName: string;
  districtCode: string;
  districtName: string;
  coordinates: [number, number];
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  programCount: number;
}

interface LocationSearchModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  provinces: ProvinceMapSummary[];
  activeYear: string;
  isFieldMode: boolean;
}

export function LocationSearchModal({
  isOpen,
  onOpenChange,
  provinces,
  activeYear,
  isFieldMode,
}: LocationSearchModalProps) {
  const [query, setQuery] = useState("");
  const [districts, setDistricts] = useState<SearchableDistrict[]>([]);
  const selectProvince = useCommandCenterStore((s) => s.selectProvince);
  const selectProvinceAndDistrict = useCommandCenterStore(
    (s) => s.selectProvinceAndDistrict,
  );

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const mode = isFieldMode ? "field" : "office";
    fetchApiJson<{ districts?: SearchableDistrict[] }>(
      `/api/locations?year=${encodeURIComponent(activeYear)}&mode=${mode}`,
      { signal: controller.signal },
    )
      .then((res) => setDistricts(res.districts ?? []))
      .catch(() => {
        // ignore aborts
      });
    return () => controller.abort();
  }, [isOpen, activeYear, isFieldMode]);

  const q = query.trim().toLowerCase();

  const matchedProvinces = useMemo(() => {
    if (!q) return provinces.slice(0, 8);
    return provinces
      .filter((p) => p.provinceName.toLowerCase().includes(q))
      .slice(0, 10);
  }, [provinces, q]);

  const matchedDistricts = useMemo(() => {
    if (!q) return districts.slice(0, 10);
    return districts
      .filter(
        (d) =>
          d.districtName.toLowerCase().includes(q) ||
          d.provinceName.toLowerCase().includes(q),
      )
      .slice(0, 16);
  }, [districts, q]);

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop
        variant="blur"
        isDismissable
        UNSTABLE_portalContainer={getPortalContainer()}
      >
        <Modal.Container size="md" placement="center">
          <Modal.Dialog className="w-[min(94vw,620px)] max-w-none max-h-[84dvh] flex flex-col overflow-hidden rounded-3xl hud-glass p-0">
            <Modal.CloseTrigger />
            <Modal.Header className="border-b border-separator/70 px-5 py-4 pr-12">
              <div className="flex items-center gap-3">
                <Modal.Icon className="bg-accent/12 text-accent shrink-0">
                  <AppIcon icon={MapsLocation01Icon} size={18} />
                </Modal.Icon>
                <div className="min-w-0 text-left">
                  <Modal.Heading className="text-base font-bold tracking-tight text-foreground leading-snug">
                    Search Province or District
                  </Modal.Heading>
                  <p className="mt-0.5 text-xs text-muted">
                    Jump directly to any Indonesian province or district
                  </p>
                </div>
              </div>
            </Modal.Header>

            <Modal.Body className="mt-0 flex-1 overflow-hidden p-5 space-y-3">
              <SearchField
                aria-label="Search province or district"
                value={query}
                onChange={setQuery}
                variant="secondary"
                autoFocus
                className="w-full"
              >
                <SearchField.Group className="min-h-11 rounded-xl">
                  <SearchField.SearchIcon />
                  <SearchField.Input placeholder="Type a province or city name (e.g. Jakarta, Surabaya, Bali)..." />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>

              <ScrollShadow className="max-h-[54dvh] space-y-3 overflow-y-auto pr-1 touch-scroll">
                {matchedProvinces.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Provinces ({matchedProvinces.length})
                    </p>
                    {matchedProvinces.map((p) => (
                      <button
                        key={p.provinceCode}
                        type="button"
                        onClick={() => {
                          selectProvince(p.provinceCode, p.coordinates);
                          onOpenChange(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/70 bg-background/60 px-3 py-2 text-left transition-colors hover:border-accent/60 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AppIcon
                            icon={Location01Icon}
                            size={14}
                            className="text-accent"
                          />
                          <span className="truncate text-xs font-semibold text-foreground">
                            {p.provinceName}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-foreground">
                          {formatCurrencyCompact(p.actualAmount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedDistricts.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Districts &amp; Cities ({matchedDistricts.length})
                    </p>
                    {matchedDistricts.map((d) => (
                      <button
                        key={`${d.provinceCode}:${d.districtCode}`}
                        type="button"
                        onClick={() => {
                          selectProvinceAndDistrict(
                            d.provinceCode,
                            d.districtCode,
                            d.coordinates,
                          );
                          onOpenChange(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/70 bg-background/60 px-3 py-2 text-left transition-colors hover:border-accent/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {d.districtName}
                          </p>
                          <p className="truncate text-[10px] text-muted">
                            {d.provinceName} · {d.programCount} programs
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-foreground">
                          {formatCurrencyCompact(d.actualAmount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedProvinces.length === 0 &&
                  matchedDistricts.length === 0 && (
                    <p className="py-8 text-center text-xs text-muted">
                      No matching provinces or districts found.
                    </p>
                  )}
              </ScrollShadow>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
