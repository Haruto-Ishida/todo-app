import { describe, expect, it } from "vitest";
import {
  addTodo,
  clearCompleted,
  countActive,
  deleteTodo,
  editTodo,
  filterTodos,
  isOverdue,
  toggleTodo,
  type Todo,
} from "@/lib/todos";

const make = (over: Partial<Todo> = {}): Todo => ({
  id: "a",
  title: "牛乳を買う",
  done: false,
  createdAt: "2026-10-13T00:00:00.000Z",
  ...over,
});

describe("addTodo", () => {
  const now = new Date("2026-10-13T01:02:03.000Z");

  it("末尾に追加し、id と createdAt を付ける", () => {
    const result = addTodo([make()], "掃除", undefined, now);
    expect(result).toHaveLength(2);
    expect(result[1]).toMatchObject({
      title: "掃除",
      done: false,
      createdAt: "2026-10-13T01:02:03.000Z",
    });
    expect(result[1].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(result[1]).not.toHaveProperty("dueDate");
  });

  it("期限日を任意で付けられる", () => {
    expect(addTodo([], "掃除", "2026-10-20", now)[0].dueDate).toBe("2026-10-20");
  });

  it("前後の空白（全角スペース含む）を取り除く", () => {
    expect(addTodo([], "  　掃除　 ", undefined, now)[0].title).toBe("掃除");
  });

  it("空・空白だけなら追加せず、同じ配列を返す", () => {
    const list = [make()];
    expect(addTodo(list, "")).toBe(list);
    expect(addTodo(list, " 　 ")).toBe(list);
  });

  it("空の期限日は付けない", () => {
    expect(addTodo([], "掃除", "", now)[0]).not.toHaveProperty("dueDate");
  });

  it("元の配列を書き換えない", () => {
    const list = [make()];
    addTodo(list, "掃除");
    expect(list).toHaveLength(1);
  });

  it("同じ文面でも別の id になる", () => {
    const list = addTodo(addTodo([], "同じ"), "同じ");
    expect(list[0].id).not.toBe(list[1].id);
  });
});

describe("toggleTodo", () => {
  it("指定した id だけ done を反転する", () => {
    const list = [make({ id: "a" }), make({ id: "b" })];
    const result = toggleTodo(list, "b");
    expect(result[0].done).toBe(false);
    expect(result[1].done).toBe(true);
    expect(toggleTodo(result, "b")[1].done).toBe(false);
    expect(list[1].done).toBe(false);
  });
});

describe("editTodo", () => {
  it("文面を書き換え、前後の空白を取り除く", () => {
    const result = editTodo([make()], "a", "  新しい文面 ");
    expect(result[0].title).toBe("新しい文面");
  });

  it("空・空白だけなら変更しない", () => {
    const list = [make()];
    expect(editTodo(list, "a", "   ")[0].title).toBe("牛乳を買う");
    expect(editTodo(list, "a", "")[0].title).toBe("牛乳を買う");
  });

  it("同じ文面の別の ToDo は変わらない", () => {
    const list = [make({ id: "a", title: "同じ" }), make({ id: "b", title: "同じ" })];
    const result = editTodo(list, "b", "変えた");
    expect(result.map((t) => t.title)).toEqual(["同じ", "変えた"]);
  });
});

describe("deleteTodo", () => {
  it("指定した id だけ消す", () => {
    const result = deleteTodo([make({ id: "a" }), make({ id: "b" })], "a");
    expect(result.map((t) => t.id)).toEqual(["b"]);
  });
});

describe("clearCompleted", () => {
  it("完了済みだけ消す", () => {
    const list = [make({ id: "a", done: true }), make({ id: "b" }), make({ id: "c", done: true })];
    expect(clearCompleted(list).map((t) => t.id)).toEqual(["b"]);
  });
});

describe("filterTodos", () => {
  const list = [make({ id: "a", done: true }), make({ id: "b" })];
  it("all はすべて", () => {
    expect(filterTodos(list, "all")).toHaveLength(2);
  });
  it("active は未完了だけ", () => {
    expect(filterTodos(list, "active").map((t) => t.id)).toEqual(["b"]);
  });
  it("done は完了済みだけ", () => {
    expect(filterTodos(list, "done").map((t) => t.id)).toEqual(["a"]);
  });
});

describe("isOverdue", () => {
  const today = "2026-10-13";
  it("今日より前の未完了は期限切れ", () => {
    expect(isOverdue(make({ dueDate: "2026-10-12" }), today)).toBe(true);
  });
  it("今日が期限なら期限切れではない", () => {
    expect(isOverdue(make({ dueDate: "2026-10-13" }), today)).toBe(false);
  });
  it("明日以降は期限切れではない", () => {
    expect(isOverdue(make({ dueDate: "2026-10-14" }), today)).toBe(false);
  });
  it("期限なしは期限切れではない", () => {
    expect(isOverdue(make(), today)).toBe(false);
  });
  it("完了済みは期限を過ぎていても期限切れではない", () => {
    expect(isOverdue(make({ dueDate: "2026-10-01", done: true }), today)).toBe(false);
  });
  it("月・年をまたいでも日付順で比べる", () => {
    expect(isOverdue(make({ dueDate: "2026-09-30" }), "2026-10-01")).toBe(true);
    expect(isOverdue(make({ dueDate: "2025-12-31" }), "2026-01-01")).toBe(true);
  });
});

describe("countActive", () => {
  it("未完了の数を返す", () => {
    const list = [make({ id: "a", done: true }), make({ id: "b" }), make({ id: "c" })];
    expect(countActive(list)).toBe(2);
    expect(countActive([])).toBe(0);
  });
});
