import type { Todo } from "./todos";

const KEY = "todo-app:todos";

function toTodo(value: unknown): Todo | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.id !== "string" ||
    typeof v.title !== "string" ||
    v.title.trim() === "" ||
    typeof v.done !== "boolean" ||
    typeof v.createdAt !== "string"
  ) {
    return null;
  }
  const todo: Todo = { id: v.id, title: v.title, done: v.done, createdAt: v.createdAt };
  if (typeof v.dueDate === "string") todo.dueDate = v.dueDate;
  return todo;
}

/** 読めない・形が合わないときは [] を返す。形が合わない要素だけは捨てて、読める分を返す。 */
export function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      const todo = toTodo(item);
      return todo ? [todo] : [];
    });
  } catch {
    return [];
  }
}

/** 保存できたら true、失敗（容量不足など）なら false。例外は投げない。 */
export function saveTodos(todos: Todo[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(todos));
    return true;
  } catch {
    return false;
  }
}
