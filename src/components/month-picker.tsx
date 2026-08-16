"use client";

import { useRouter } from "next/navigation";
import { MONTHS_LONG } from "@/lib/format";

export function MonthPicker({ value }: { value: string }) {
  const router = useRouter();
  const now = new Date();
  const options: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push({
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`,
    });
  }

  return (
    <select
      className="field w-auto min-w-[190px]"
      value={value}
      onChange={(event) => router.push(`/reports?month=${event.target.value}`)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
