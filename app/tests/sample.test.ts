import { describe, expect, it } from "vitest";

describe("Vitest のセットアップ", () => {
  it("テストが動く", () => {
    expect(1 + 1).toBe(2);
  });

  it("jsdom で localStorage が使える", () => {
    localStorage.setItem("todo-app:sample", "ok");
    expect(localStorage.getItem("todo-app:sample")).toBe("ok");
    localStorage.removeItem("todo-app:sample");
  });
});
