"use client";

import { useEffect, useRef, useState } from "react";
import TodoInput, { TITLE_INPUT_ID } from "@/components/TodoInput";
import TodoItem from "@/components/TodoItem";
import { loadTodos, saveTodos } from "@/lib/storage";
import { addTodo, deleteTodo, editTodo, toggleTodo, type Todo } from "@/lib/todos";

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // 削除のあとにフォーカスを移す先（次の行の id、なければ null＝文面の入力欄）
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

  function handleDelete(id: string) {
    const index = todos.findIndex((t) => t.id === id);
    pendingFocus.current = { id: todos[index + 1]?.id ?? null };
    update(deleteTodo(todos, id));
  }

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold">ToDo</h1>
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
      {!loaded ? (
        <p className="py-6 text-center text-slate-500">読み込み中…</p>
      ) : todos.length === 0 ? (
        <p className="py-6 text-center text-slate-500">
          ToDo はまだありません。上の欄から追加しましょう。
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white py-2">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={(id) => update(toggleTodo(todos, id))}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
