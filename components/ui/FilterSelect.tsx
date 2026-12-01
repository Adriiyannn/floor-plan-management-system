"use client";

import { Select } from "@/components/ui/FormControls";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  allLabel?: string;
  ariaLabel?: string;
  className?: string;
}

/** Dropdown used to filter a list (status, type, parent record, …). */
export function FilterSelect({
  value,
  onChange,
  options,
  allLabel = "All",
  ariaLabel = "Filter",
  className,
}: FilterSelectProps) {
  return (
    <Select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={ariaLabel}
      className={`py-2.5 ${className ?? ""}`}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}
