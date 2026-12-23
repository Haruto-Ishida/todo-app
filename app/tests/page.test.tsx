import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/page";
import type { Todo } from "@/lib/todos";

const KEY = "todo-app:todos";

const seed = (...titles: string[]): Todo[] =>
  titles.map((title, i) => ({
    id: `id-${i}`,
    title,
    done: false,
    createdAt: "2026-10-13T00:00:00.000Z",
  }));

const stored = (): Todo[] => JSON.parse(localStorage.getItem(KEY) ?? "[]");

async function renderPage() {
  const user = userEvent.setup();
  render(<Page />);
  await screen.findByRole("textbox", { name: "やること" });
  return user;
}

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("初期表示", () => {
  it("読み込み後、ToDo がなければ空の表示を出す", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "今日やること" })).toBeInTheDocument();
    expect(
      await screen.findByText("ToDo はまだありません。上の欄から追加しましょう。"),
    ).toBeInTheDocument();
    expect(screen.queryByText("読み込み中…")).not.toBeInTheDocument();
  });

  it("読み込み前（サーバー側の描画）は「読み込み中…」を出し、空の表示は出さない", () => {
    const html = renderToString(<Page />);
    expect(html).toContain("読み込み中…");
    expect(html).not.toContain("ToDo はまだありません");
  });

  it("保存済みのデータがあれば表示する（再読み込み後も残る）", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("牛乳を買う", "掃除")));
    await renderPage();
    expect(await screen.findByText("牛乳を買う")).toBeInTheDocument();
    expect(screen.getByText("掃除")).toBeInTheDocument();
  });

  it("保存データが壊れていても落ちず、警告も出さない", async () => {
    localStorage.setItem(KEY, "{broken");
    await renderPage();
    expect(await screen.findByText(/ToDo はまだありません/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("追加", () => {
  it("追加ボタンで追加され、欄が空になり、保存される", async () => {
    const user = await renderPage();
    const input = screen.getByRole("textbox", { name: "やること" });
    await user.type(input, "  牛乳を買う ");
    await user.type(screen.getByLabelText("期限日（任意）"), "2026-10-20");
    await user.click(screen.getByRole("button", { name: "追加" }));

    expect(screen.getByText("牛乳を買う")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.getByLabelText("期限日（任意）")).toHaveValue("");
    expect(stored()).toMatchObject([{ title: "牛乳を買う", done: false, dueDate: "2026-10-20" }]);
  });

  it("Enter でも追加できる", async () => {
    const user = await renderPage();
    await user.type(screen.getByRole("textbox", { name: "やること" }), "掃除{Enter}");
    expect(screen.getByText("掃除")).toBeInTheDocument();
  });

  it("空・空白だけでは追加せず、メッセージを出して欄にフォーカスを戻す", async () => {
    const user = await renderPage();
    const input = screen.getByRole("textbox", { name: "やること" });
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: "追加" }));

    expect(screen.getByText("やることを入力してください")).toBeInTheDocument();
    expect(input).toHaveFocus();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(localStorage.getItem(KEY)).toBeNull();

    await user.type(input, "あ");
    expect(screen.queryByText("やることを入力してください")).not.toBeInTheDocument();
  });

  it("同じ文面を2件追加でき、それぞれ別々に操作できる", async () => {
    const user = await renderPage();
    const input = screen.getByRole("textbox", { name: "やること" });
    await user.type(input, "同じ{Enter}");
    await user.type(input, "同じ{Enter}");
    const boxes = screen.getAllByRole("checkbox", { name: "『同じ』を完了にする" });
    await user.click(boxes[1]);
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).toBeChecked();
  });
});

describe("完了", () => {
  it("チェックで完了・未完了が切り替わり、保存される", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("牛乳を買う")));
    const user = await renderPage();
    const box = await screen.findByRole("checkbox", { name: "『牛乳を買う』を完了にする" });
    await user.click(box);
    expect(box).toBeChecked();
    expect(stored()[0].done).toBe(true);
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(stored()[0].done).toBe(false);
  });
});

describe("編集", () => {
  beforeEach(() => {
    localStorage.setItem(KEY, JSON.stringify(seed("牛乳を買う", "掃除")));
  });

  const startEdit = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.dblClick(await screen.findByText("牛乳を買う"));
    return screen.getByRole("textbox", { name: "ToDo の文面を編集" });
  };

  it("ダブルクリックで編集を始め、全文が選択され、Enter で確定する", async () => {
    const user = await renderPage();
    const edit = await startEdit(user);
    expect(edit).toHaveFocus();
    expect(edit).toHaveValue("牛乳を買う");
    await user.keyboard("  パンを買う {Enter}");
    expect(screen.queryByRole("textbox", { name: "ToDo の文面を編集" })).not.toBeInTheDocument();
    expect(screen.getByText("パンを買う")).toHaveFocus();
    expect(stored()[0].title).toBe("パンを買う");
  });

  it("F2 でも編集を始められる", async () => {
    const user = await renderPage();
    const text = await screen.findByText("牛乳を買う");
    text.focus();
    await user.keyboard("{F2}");
    expect(screen.getByRole("textbox", { name: "ToDo の文面を編集" })).toBeInTheDocument();
  });

  it("Esc で取り消すと元の文面に戻る", async () => {
    const user = await renderPage();
    await startEdit(user);
    await user.keyboard("変えた{Escape}");
    expect(screen.getByText("牛乳を買う")).toHaveFocus();
    expect(stored()[0].title).toBe("牛乳を買う");
  });

  it("空にして確定すると元の文面に戻り、エラーは出さない", async () => {
    const user = await renderPage();
    const edit = await startEdit(user);
    await user.clear(edit);
    await user.keyboard("{Enter}");
    expect(screen.getByText("牛乳を買う")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(stored()[0].title).toBe("牛乳を買う");
  });

  it("フォーカスが外れたら確定する", async () => {
    const user = await renderPage();
    await startEdit(user);
    await user.keyboard("パンを買う");
    await user.click(screen.getByRole("textbox", { name: "やること" }));
    expect(screen.getByText("パンを買う")).toBeInTheDocument();
    expect(stored()[0].title).toBe("パンを買う");
  });

  it("Enter で確定したあと、二重に保存されない（blur で再確定しない）", async () => {
    const user = await renderPage();
    await startEdit(user);
    await user.keyboard("A{Enter}");
    await user.click(screen.getByRole("textbox", { name: "やること" }));
    expect(stored().map((t) => t.title)).toEqual(["A", "掃除"]);
  });
});

describe("削除", () => {
  it("削除ボタンですぐ消え、保存され、次の行のチェックにフォーカスが移る", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("A", "B", "C")));
    const user = await renderPage();
    await user.click(await screen.findByRole("button", { name: "『B』を削除" }));
    expect(screen.queryByText("B")).not.toBeInTheDocument();
    expect(stored().map((t) => t.title)).toEqual(["A", "C"]);
    expect(screen.getByRole("checkbox", { name: "『C』を完了にする" })).toHaveFocus();
  });

  it("最後の行を消すと文面の入力欄にフォーカスが移り、空の表示になる", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("A")));
    const user = await renderPage();
    await user.click(await screen.findByRole("button", { name: "『A』を削除" }));
    expect(screen.getByRole("textbox", { name: "やること" })).toHaveFocus();
    expect(screen.getByText(/ToDo はまだありません/)).toBeInTheDocument();
  });

  it("一覧は ul / li で、行ごとに削除できる", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("A", "B")));
    await renderPage();
    const items = await screen.findAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole("button", { name: "『A』を削除" })).toBeInTheDocument();
  });
});

describe("保存の失敗", () => {
  it("保存に失敗したら警告を出し、次に成功したら消す", async () => {
    const user = await renderPage();
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const input = screen.getByRole("textbox", { name: "やること" });
    await user.type(input, "A{Enter}");

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "保存できませんでした。ブラウザの保存容量がいっぱいかもしれません。このまま使えますが、ページを閉じると内容が消えることがあります。",
    );
    expect(screen.getByText("A")).toBeInTheDocument();

    spy.mockRestore();
    await user.type(input, "B{Enter}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("絞り込み", () => {
  const seedMixed = () => {
    const [a, b] = seed("牛乳を買う", "請求書を送る");
    localStorage.setItem(KEY, JSON.stringify([a, { ...b, done: true }]));
  };
  const titles = () =>
    screen.queryAllByRole("checkbox").map((box) => box.getAttribute("aria-label"));

  it("すべて・未完了・完了済みで一覧が変わり、データは変わらない", async () => {
    seedMixed();
    const user = await renderPage();
    await screen.findByText("牛乳を買う");
    const before = stored();
    const all = screen.getByRole("button", { name: "すべて" });
    const active = screen.getByRole("button", { name: "未完了" });
    const done = screen.getByRole("button", { name: "完了済み" });
    expect(screen.getByRole("group", { name: "表示の絞り込み" })).toBeInTheDocument();
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(titles()).toHaveLength(2);

    await user.click(active);
    expect(active).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
    expect(titles()).toEqual(["『牛乳を買う』を完了にする"]);

    await user.click(done);
    expect(titles()).toEqual(["『請求書を送る』を完了にする"]);

    await user.click(all);
    expect(titles()).toHaveLength(2);
    expect(stored()).toEqual(before);
  });

  it("該当がないときは、絞り込みに合わせた文言を出す", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("牛乳を買う")));
    const user = await renderPage();
    await screen.findByText("牛乳を買う");
    await user.click(screen.getByRole("button", { name: "完了済み" }));
    expect(screen.getByText("完了済みの ToDo はありません。")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "すべて" }));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "未完了" }));
    expect(screen.getByText("未完了の ToDo はありません。")).toBeInTheDocument();
  });

  it("未完了の表示中に完了にすると行が消え、次に見えている行へフォーカスが移る", async () => {
    const [a, b, c] = seed("A", "B", "C");
    localStorage.setItem(KEY, JSON.stringify([a, { ...b, done: true }, c]));
    const user = await renderPage();
    await screen.findByText("A");
    await user.click(screen.getByRole("button", { name: "未完了" }));
    await user.click(screen.getByRole("checkbox", { name: "『A』を完了にする" }));
    expect(screen.queryByText("A")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "『C』を完了にする" })).toHaveFocus();
  });

  it("絞り込み中に削除すると、次に見えている行へフォーカスが移る", async () => {
    const [a, b, c] = seed("A", "B", "C");
    localStorage.setItem(KEY, JSON.stringify([a, { ...b, done: true }, c]));
    const user = await renderPage();
    await screen.findByText("A");
    await user.click(screen.getByRole("button", { name: "未完了" }));
    await user.click(screen.getByRole("button", { name: "『A』を削除" }));
    expect(screen.getByRole("checkbox", { name: "『C』を完了にする" })).toHaveFocus();
  });
});

describe("期限日", () => {
  beforeEach(() => {
    // 日本時間の 10/13 の朝。UTC ではまだ 10/12 なので、ローカル日付で判定しているかも確かめられる
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 9, 13, 0, 30));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("昨日が期限の未完了だけ、赤と「（期限切れ）」で示す", async () => {
    const [a, b, c, d] = seed("昨日", "今日", "昨日で完了", "期限なし");
    localStorage.setItem(
      KEY,
      JSON.stringify([
        { ...a, dueDate: "2026-10-12" },
        { ...b, dueDate: "2026-10-13" },
        { ...c, dueDate: "2026-10-12", done: true },
        d,
      ]),
    );
    await renderPage();
    const row = async (title: string) => (await screen.findByText(title)).closest("li")!;

    const overdue = within(await row("昨日")).getByText("期限 2026-10-12（期限切れ）");
    expect(overdue).toHaveClass("text-red-700", "font-bold");
    expect(within(await row("今日")).getByText("期限 2026-10-13")).not.toHaveClass("text-red-700");
    expect(within(await row("昨日で完了")).getByText("期限 2026-10-12")).not.toHaveClass(
      "text-red-700",
    );
    expect(within(await row("期限なし")).queryByText(/期限 /)).not.toBeInTheDocument();
  });
});

describe("件数と一括削除", () => {
  it("ToDo が1件もないときは、件数も一括削除も出さない", async () => {
    await renderPage();
    await screen.findByText(/ToDo はまだありません/);
    expect(screen.queryByText(/残り/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "完了済みを消す" })).not.toBeInTheDocument();
  });

  it("残り件数は全体の未完了の数で、追加・完了で変わり、絞り込みでは変わらない", async () => {
    localStorage.setItem(KEY, JSON.stringify(seed("牛乳を買う")));
    const user = await renderPage();
    expect(await screen.findByText("残り 1 件")).toHaveAttribute("aria-live", "polite");
    await user.type(screen.getByRole("textbox", { name: "やること" }), "掃除{Enter}");
    expect(screen.getByText("残り 2 件")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "『掃除』を完了にする" }));
    expect(screen.getByText("残り 1 件")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "完了済み" }));
    expect(screen.getByText("残り 1 件")).toBeInTheDocument();
  });

  it("完了済みだけをまとめて消し、保存する。完了済みが0件なら押せない", async () => {
    const [a, b, c] = seed("A", "B", "C");
    localStorage.setItem(
      KEY,
      JSON.stringify([{ ...a, done: true }, b, { ...c, done: true }]),
    );
    const user = await renderPage();
    const clear = await screen.findByRole("button", { name: "完了済みを消す" });
    await user.click(clear);
    expect(stored().map((t) => t.title)).toEqual(["B"]);
    expect(screen.queryByText("A")).not.toBeInTheDocument();
    expect(clear).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "やること" })).toHaveFocus();
  });
});
