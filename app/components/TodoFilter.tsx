"use client";

import type { Filter } from "@/lib/todos";

type Props = {
  value: Filter;
  onChange: (filter: Filter) => void;
};

const OPTIONS: { value: Filter; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "active", label: "未完了" },
  { value: "done", label: "完了済み" },
];

export default function TodoFilter({ value, onChange }: Props) {
  return (
    <div role="group" aria-label="表示の絞り込み" className="grid grid-cols-3 gap-2 sm:flex">
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`min-h-11 rounded-md border px-4 text-base ${
              selected
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-300 bg-white text-slate-900 hover:border-blue-600"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
