"use client";

import { useEffect, useRef, useState } from "react";
import TodoFilter from "@/components/TodoFilter";
import TodoFooter from "@/components/TodoFooter";
import TodoInput, { TITLE_INPUT_ID } from "@/components/TodoInput";
import TodoItem from "@/components/TodoItem";
import { loadTodos, saveTodos } from "@/lib/storage";
import {
  addTodo,
  clearCompleted,
  countActive,
  deleteTodo,
  editTodo,
  filterTodos,
  isOverdue,
  toggleTodo,
  toLocalDate,
  type Filter,
  type Todo,
} from "@/lib/todos";

const EMPTY_MESSAGE: Record<Filter, string> = {
  all: "ToDo はまだありません。上の欄から追加しましょう。",
  active: "未完了の ToDo はありません。",
  done: "完了済みの ToDo はありません。",
};

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // 操作した行が一覧から消えたあとにフォーカスを移す先（次の行の id、なければ null＝文面の入力欄）
  const pendingFocus = useRef<{ id: string | null } | null>(null);

  // サーバー側の描画と食い違わないよう、読み込みはマウント後に行う
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodos(loadTodos());
    setLoaded(true);
  }, []);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const el = target.id
      ? document.querySelector<HTMLElement>(`[data-todo-id="${target.id}"] input[type="checkbox"]`)
      : document.getElementById(TITLE_INPUT_ID);
    el?.focus();
  }, [todos]);

  // 読み込み前に空の配列を保存してしまわないよう、保存は操作のたびにここから行う
  function update(next: Todo[]) {
    setTodos(next);
    setSaveFailed(!saveTodos(next));
  }

  function handleAdd(title: string, dueDate: string): boolean {
    const next = addTodo(todos, title, dueDate || undefined);
    if (next === todos) return false;
    update(next);
    return true;
  }

  function handleEdit(id: string, title: string) {
    const next = editTodo(todos, id, title);
    if (next !== todos) update(next);
  }

  // 「次の行」は、いま見えている一覧で数える
  function focusNextOf(id: string) {
    const index = visible.findIndex((t) => t.id === id);
    pendingFocus.current = { id: visible[index + 1]?.id ?? null };
  }

  function handleToggle(id: string) {
    const next = toggleTodo(todos, id);
    // 絞り込み中は、切り替えた行が一覧から消えることがある
    if (!filterTodos(next, filter).some((t) => t.id === id)) focusNextOf(id);
    update(next);
  }

  function handleDelete(id: string) {
    focusNextOf(id);
    update(deleteTodo(todos, id));
  }

  function handleClearCompleted() {
    pendingFocus.current = { id: null }; // 押したボタンが無効になるので、入力欄へ移す
    update(clearCompleted(todos));
  }

  const visible = filterTodos(todos, filter);
  const activeCount = countActive(todos);
  const today = toLocalDate(new Date());

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold">今日やること</h1>
      {saveFailed && (
        <div
          role="alert"
          className="flex gap-2 rounded-lg border border-amber-500 bg-amber-100 p-4 text-sm text-amber-900"
        >
          <span aria-hidden="true">！</span>
          <span>
            保存できませんでした。ブラウザの保存容量がいっぱいかもしれません。このまま使えますが、ページを閉じると内容が消えることがあります。
          </span>
        </div>
      )}
      <TodoInput onAdd={handleAdd} />
      <TodoFilter value={filter} onChange={setFilter} />
      {!loaded ? (
        <p className="py-6 text-center text-slate-500">読み込み中…</p>
      ) : visible.length === 0 ? (
        <p className="py-6 text-center text-slate-500">
          {EMPTY_MESSAGE[todos.length === 0 ? "all" : filter]}
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white py-2">
          {visible.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              overdue={isOverdue(todo, today)}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}
      {todos.length > 0 && (
        <TodoFooter
          activeCount={activeCount}
          hasCompleted={activeCount < todos.length}
          onClearCompleted={handleClearCompleted}
        />
      )}
    </main>
  );
}
