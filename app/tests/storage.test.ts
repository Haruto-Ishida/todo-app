import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadTodos, saveTodos } from "@/lib/storage";
import type { Todo } from "@/lib/todos";

const KEY = "todo-app:todos";
const todo: Todo = {
  id: "a",
  title: "牛乳を買う",
  done: false,
  dueDate: "2026-10-20",
  createdAt: "2026-10-13T00:00:00.000Z",
};

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("saveTodos / loadTodos", () => {
  it("保存したものをそのまま読める", () => {
    expect(saveTodos([todo])).toBe(true);
    expect(loadTodos()).toEqual([todo]);
  });

  it("キー todo-app:todos に Todo[] の JSON で保存する", () => {
    saveTodos([todo]);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([todo]);
  });
});

describe("loadTodos が [] を返すとき", () => {
  it("何も保存されていない", () => {
    expect(loadTodos()).toEqual([]);
  });

  it("JSON として読めない", () => {
    localStorage.setItem(KEY, "{broken");
    expect(loadTodos()).toEqual([]);
  });

  it("配列ではない", () => {
    localStorage.setItem(KEY, JSON.stringify({ a: 1 }));
    expect(loadTodos()).toEqual([]);
    localStorage.setItem(KEY, "null");
    expect(loadTodos()).toEqual([]);
  });

  it("localStorage の読み取りが例外を投げる", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(loadTodos()).toEqual([]);
  });
});

describe("形が合わない要素", () => {
  it("合わない要素だけ捨て、読める分を返す", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([
        todo,
        { id: "b", title: "done がない", createdAt: "x" },
        null,
        "文字列",
        { id: 1, title: "id が数値", done: false, createdAt: "x" },
        { id: "c", title: "   ", done: false, createdAt: "x" },
      ]),
    );
    expect(loadTodos()).toEqual([todo]);
  });

  it("dueDate が文字列でなければ取り除く", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([{ id: "a", title: "x", done: false, createdAt: "y", dueDate: 5 }]),
    );
    expect(loadTodos()).toEqual([{ id: "a", title: "x", done: false, createdAt: "y" }]);
  });
});

describe("saveTodos の失敗", () => {
  it("容量不足などで例外が出たら false を返し、例外は投げない", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(saveTodos([todo])).toBe(false);
  });
});
