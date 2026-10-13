"use client";

import { useRef, useState } from "react";

type Props = {
  /** 追加できたら true、文面が空で追加されなかったら false を返す */
  onAdd: (title: string, dueDate: string) => boolean;
};

export const TITLE_INPUT_ID = "todo-title";

export default function TodoInput({ onAdd }: Props) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [showError, setShowError] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (onAdd(title, dueDate)) {
      setTitle("");
      setDueDate("");
      setShowError(false);
    } else {
      setShowError(true);
    }
    titleRef.current?.focus();
  }

  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_160px_auto]"
    >
      <div className="col-span-2 sm:col-span-1">
        <label htmlFor={TITLE_INPUT_ID} className="sr-only">
          やること
        </label>
        <input
          id={TITLE_INPUT_ID}
          ref={titleRef}
          type="text"
          maxLength={200}
          placeholder="やることを入力"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setShowError(false);
          }}
          aria-describedby={showError ? "todo-title-error" : undefined}
          aria-invalid={showError || undefined}
          className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-base"
        />
        {showError && (
          <p id="todo-title-error" className="mt-1 text-sm text-red-700">
            やることを入力してください
          </p>
        )}
      </div>
      <label className="flex flex-col text-sm text-slate-500">
        期限日（任意）
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-base text-slate-900"
        />
      </label>
      <button
        type="submit"
        className="min-h-11 self-end rounded-md bg-blue-600 px-5 text-base font-medium text-white hover:bg-blue-700"
      >
        追加
      </button>
    </form>
  );
}
