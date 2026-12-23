"use client";

import { useEffect, useRef, useState } from "react";
import type { Todo } from "@/lib/todos";

type Props = {
  todo: Todo;
  /** 期限を過ぎた未完了なら true */
  overdue: boolean;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
};

export default function TodoItem({ todo, overdue, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const finished = useRef(false); // Enter / Esc のあとの blur で二重に確定しないための印
  const refocusText = useRef(false);
  const textRef = useRef<HTMLSpanElement>(null);
  const editRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      editRef.current?.focus();
      editRef.current?.select();
    } else if (refocusText.current) {
      refocusText.current = false;
      textRef.current?.focus();
    }
  }, [editing]);

  function startEdit() {
    finished.current = false;
    setDraft(todo.title);
    setEditing(true);
  }

  function commit(refocus: boolean) {
    if (finished.current) return;
    finished.current = true;
    onEdit(todo.id, draft); // 空なら呼び出し側で変更されない（元の文面のまま）
    refocusText.current = refocus;
    setEditing(false);
  }

  function cancel() {
    if (finished.current) return;
    finished.current = true;
    refocusText.current = true;
    setEditing(false);
  }

  return (
    <li data-todo-id={todo.id} className="flex items-start gap-2 px-4 py-1">
      <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => onToggle(todo.id)}
          aria-label={`『${todo.title}』を完了にする`}
          className="h-5 w-5"
        />
      </label>
      <div className="min-w-0 flex-1 sm:flex sm:items-start sm:gap-4">
        {editing ? (
          <input
            ref={editRef}
            type="text"
            maxLength={200}
            aria-label="ToDo の文面を編集"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return; // 日本語入力の変換確定の Enter は無視
              if (e.key === "Enter") {
                e.preventDefault();
                commit(true);
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancel();
              }
            }}
            onBlur={() => commit(false)}
            className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-base"
          />
        ) : (
          <span
            ref={textRef}
            tabIndex={0}
            onDoubleClick={startEdit}
            onKeyDown={(e) => {
              if (e.key === "F2") {
                e.preventDefault();
                startEdit();
              }
            }}
            className={`flex min-h-11 min-w-0 flex-1 items-center break-words py-2 leading-relaxed ${
              todo.done ? "text-slate-500 line-through" : "text-slate-900"
            }`}
          >
            {todo.title}
          </span>
        )}
        {todo.dueDate && (
          <p className={`shrink-0 pb-2 text-sm sm:py-3 ${overdue ? "font-bold text-red-700" : "text-slate-500"}`}>
            {`期限 ${todo.dueDate}${overdue ? "（期限切れ）" : ""}`}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDelete(todo.id)}
        aria-label={`『${todo.title}』を削除`}
        className="min-h-11 min-w-11 shrink-0 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 hover:text-red-700"
      >
        削除
      </button>
    </li>
  );
}
