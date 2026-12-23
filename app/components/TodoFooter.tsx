"use client";

type Props = {
  /** 未完了の数（絞り込みに関係なく全体） */
  activeCount: number;
  hasCompleted: boolean;
  onClearCompleted: () => void;
};

export default function TodoFooter({ activeCount, hasCompleted, onClearCompleted }: Props) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite">{`残り ${activeCount} 件`}</p>
      <button
        type="button"
        disabled={!hasCompleted}
        onClick={onClearCompleted}
        className="min-h-11 rounded-md border border-slate-300 bg-white px-4 text-base text-slate-900 enabled:hover:text-red-700 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        完了済みを消す
      </button>
    </div>
  );
}
