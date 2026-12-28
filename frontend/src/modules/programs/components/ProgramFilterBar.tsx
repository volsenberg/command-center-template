import { SearchField } from "@heroui/react";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";

export function ProgramFilterBar() {
  const searchQuery = useCommandCenterStore((s) => s.searchQuery);
  const setSearchQuery = useCommandCenterStore((s) => s.setSearchQuery);

  return (
    <SearchField
      aria-label="Search programs or agencies"
      value={searchQuery}
      onChange={setSearchQuery}
      variant="secondary"
      className="w-full"
    >
      <SearchField.Group className="min-h-11 rounded-xl">
        <SearchField.SearchIcon />
        <SearchField.Input
          placeholder="Search programs or agencies..."
          className="text-base [@media(pointer:fine)]:text-xs"
        />
        <SearchField.ClearButton className="h-9 w-9" />
      </SearchField.Group>
    </SearchField>
  );
}
