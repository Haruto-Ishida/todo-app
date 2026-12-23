export type Todo = {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string; // "YYYY-MM-DD"
  createdAt: string; // ISO 8601
};

export type Filter = "all" | "active" | "done";

/** 空の文面なら何もせず、同じ配列をそのまま返す（呼び出し側は参照の比較で「追加されなかった」と分かる）。 */
export function addTodo(
  todos: Todo[],
  title: string,
  dueDate?: string,
  now: Date = new Date(),
): Todo[] {
  const trimmed = title.trim();
  if (trimmed === "") return todos;
  const todo: Todo = {
    id: crypto.randomUUID(),
    title: trimmed,
    done: false,
    createdAt: now.toISOString(),
  };
  if (dueDate) todo.dueDate = dueDate;
  return [...todos, todo];
}

export function toggleTodo(todos: Todo[], id: string): Todo[] {
  return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

/** 空の文面なら元の文面のまま。 */
export function editTodo(todos: Todo[], id: string, title: string): Todo[] {
  const trimmed = title.trim();
  if (trimmed === "") return todos;
  return todos.map((t) => (t.id === id ? { ...t, title: trimmed } : t));
}

export function deleteTodo(todos: Todo[], id: string): Todo[] {
  return todos.filter((t) => t.id !== id);
}

export function clearCompleted(todos: Todo[]): Todo[] {
  return todos.filter((t) => !t.done);
}

export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  if (filter === "active") return todos.filter((t) => !t.done);
  if (filter === "done") return todos.filter((t) => t.done);
  return todos;
}

/** 端末のローカル日付を "YYYY-MM-DD" で返す（toISOString() は UTC なので日付がずれることがある）。 */
export function toLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** today は端末のローカル日付 "YYYY-MM-DD"。期限日が今日より前の未完了だけ true。 */
export function isOverdue(todo: Todo, today: string): boolean {
  return !todo.done && todo.dueDate !== undefined && todo.dueDate < today;
}

export function countActive(todos: Todo[]): number {
  return todos.filter((t) => !t.done).length;
}
