# 自分用 ToDo アプリ 実装計画（Issue 1〜4）

> **実行する人へ：** `superpowers:executing-plans` で、タスクを順に実行する（この会社では subagent-driven-development は使わない）。手順は `- [ ]` で進み具合を管理する。

**目的：** オーナー1人が PC 1台で使う ToDo アプリを、localStorage 保存・外部サービスなしで作る。

**方針：** Next.js（App Router）の画面はクライアント側だけで動かす。計算（`lib/todos.ts`）・保存（`lib/storage.ts`）・画面（`app/page.tsx` と `components/*`）を分け、計算と保存はテストを先に書く。

**技術：** TypeScript、Next.js 16（App Router）、React 19、Tailwind CSS 4、ESLint、Vitest 5（jsdom）。Node 24。

**計画書（仕様）：** `docs/plans/2026-10-13-todo-app.md`
**画面設計：** `docs/design/2026-10-13-todo-app-screens.md`（`docs/screen-design` ブランチ、PR #5。マージ後に Issue 3・4 で参照する。Issue 1・2 では使わない）

## 全体の制約（計画書から）
- プロジェクトは `app/` に置く。外部サービスは使わない。ログイン・同期・並べ替え・タグ・通知・本番公開は作らない。
- localStorage のキーは `todo-app:todos`。中身は `Todo[]` の JSON。
- `title` は前後の空白を取り除く。空文字は入れない。編集で空にしたら元の文面に戻す。
- 保存データが壊れていたら `[]` で始め、画面は落とさない。保存に失敗したら画面に短い警告を出す。
- `id` は `crypto.randomUUID()`、`createdAt` は ISO 8601、`dueDate` は `"YYYY-MM-DD"`。
- 1 Issue = 1 ブランチ = 1 PR。マージはオーナーが行う。

## レビューで見てほしい点（仕様が黙っている入力）
1. 空白だけ・全角スペースだけの文面 → 追加しない（`trim()` は全角スペースも取り除く）
2. localStorage に JSON でない文字列・配列でない値・一部の項目が欠けた要素が入っている → 壊れた要素は捨てて、読める分だけ使う（全体が壊れていれば `[]`）
3. 期限日が今日と同じ → 赤にしない（過ぎたとき＝今日より前のみ）。完了済みは赤にしない
4. localStorage が使えない（プライベートモード等）／容量超過 → 読み込みは `[]`、保存は失敗を返して警告を出す
5. 同じ文面の ToDo が複数ある → `id` で区別して操作する

## ファイル構成（最終形）
```
app/
  app/layout.tsx, app/page.tsx        画面全体（Issue 3、4）
  components/TodoInput.tsx            入力欄（Issue 3）
  components/TodoItem.tsx             一覧の1行（Issue 3）
  components/TodoFilter.tsx           絞り込み（Issue 4）
  components/TodoFooter.tsx           件数と一括削除（Issue 4）
  lib/todos.ts                        型と計算（Issue 2、4）
  lib/storage.ts                      loadTodos / saveTodos（Issue 2）
  tests/*.test.ts(x)                  Vitest のテスト
  vitest.config.mts                   Vitest 設定（Issue 1）
```
テストは `app/tests/` に、対象と同じ名前で置く（例：`tests/todos.test.ts`）。

---

## Task 1（Issue 1）：Next.js と Vitest の土台
ブランチ：`feat/1-setup`

**ファイル：** `app/` 一式（create-next-app）、`app/vitest.config.mts`、`app/tests/sample.test.ts`、`app/package.json`

- [ ] **手順1：** `npx create-next-app@latest app --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes`（`C:\work\todo-app` で実行。`app/` の中だけに入る）
- [ ] **手順2：** `app/.gitignore` に `/node_modules` と `/.next/` があることを確かめる（ルートの `.gitignore` は触らない）
- [ ] **手順3：** `cd app; npm install -D "@types/node@^24" vitest jsdom`（Vitest 5 は `@types/node` 22 以上を求めるため、create-next-app 既定の ^20 を上げる）
- [ ] **手順4：** `app/vitest.config.mts` を作る（`environment: "jsdom"`、`@` エイリアス、`include: ["**/*.test.{ts,tsx}"]`、`.next` と `node_modules` を除外）。`.ts` だと CJS 扱いの警告が出るので `.mts` にする
- [ ] **手順5：** `npm pkg set scripts.test="vitest run" scripts.test:watch="vitest"`（`npm test` が監視モードで止まらないように `run` にする）
- [ ] **手順6：** `app/tests/sample.test.ts` に、`1 + 1` と jsdom の `localStorage` の読み書きのテストを書く
- [ ] **手順7：** `npm test`、`npm run build`、`npm run lint` が通り、`npm run dev` でトップページが 200 で返ることを確かめる
- [ ] **手順8：** コミット（`feat: Next.js と Vitest の土台を追加 (#1)`）

---

## Task 2（Issue 2）：`todos.ts` と `storage.ts`（テスト先行）
ブランチ：`feat/2-todos-storage`（`main` から。Task 1 のマージ後）

**ファイル：** 作る：`app/lib/todos.ts`、`app/lib/storage.ts`。テスト：`app/tests/todos.test.ts`、`app/tests/storage.test.ts`

**公開する関数の形（後続タスクが使う）：**
```ts
export type Todo = { id: string; title: string; done: boolean; dueDate?: string; createdAt: string };
export type Filter = "all" | "active" | "done";
addTodo(todos: Todo[], title: string, dueDate?: string, now?: Date): Todo[]   // 空の文面なら同じ配列をそのまま返す
toggleTodo(todos: Todo[], id: string): Todo[]
editTodo(todos: Todo[], id: string, title: string): Todo[]                    // 空の文面なら変更しない
deleteTodo(todos: Todo[], id: string): Todo[]
clearCompleted(todos: Todo[]): Todo[]
filterTodos(todos: Todo[], filter: Filter): Todo[]
isOverdue(todo: Todo, today: string): boolean                                // today は "YYYY-MM-DD"
countActive(todos: Todo[]): number
loadTodos(): Todo[]
saveTodos(todos: Todo[]): boolean                                            // 失敗したら false
```
（`filterTodos` `isOverdue` `countActive` `clearCompleted` はここで作り、画面での利用は Task 4。）

- [ ] **手順1（失敗するテスト）：** `tests/todos.test.ts` に次を書く。`addTodo`：追加される／前後の空白と全角スペースを取り除く／空・空白だけなら増えない／`dueDate` は任意／`id` と `createdAt` が入る。`toggleTodo`：該当 `id` だけ反転。`editTodo`：書き換わる／空にしたら元のまま。`deleteTodo`：該当だけ消える。`clearCompleted`：`done` だけ消える。`filterTodos`：3種類。`isOverdue`：昨日の期限＝true、今日＝false、明日＝false、期限なし＝false、完了済み＝false。`countActive`：未完了の数。同じ文面が2件あっても `id` で区別できること
- [ ] **手順2：** `npm test` を実行し、`todos` が無いために失敗することを確かめる
- [ ] **手順3（最小の実装）：** `lib/todos.ts` を書く。要点：
  ```ts
  export function addTodo(todos: Todo[], title: string, dueDate?: string, now = new Date()): Todo[] {
    const t = title.trim();
    if (t === "") return todos;
    const todo: Todo = { id: crypto.randomUUID(), title: t, done: false, createdAt: now.toISOString() };
    if (dueDate) todo.dueDate = dueDate;
    return [...todos, todo];
  }
  export function isOverdue(todo: Todo, today: string): boolean {
    return !todo.done && todo.dueDate !== undefined && todo.dueDate < today;
  }
  ```
  （`"YYYY-MM-DD"` は文字列の比較で日付順になる。残りの関数も同じく、元の配列を書き換えず新しい配列を返す）
- [ ] **手順4：** `npm test` が通ることを確かめる
- [ ] **手順5（失敗するテスト）：** `tests/storage.test.ts`（jsdom の `localStorage` を使う。各テストの前に `localStorage.clear()`）：保存して読むと同じ／何も無ければ `[]`／JSON でない文字列なら `[]`／配列でなければ `[]`／形が合わない要素は捨てて残りを返す／`setItem` が例外を投げたら `saveTodos` は `false`（`vi.spyOn(Storage.prototype, "setItem")`）／`getItem` が例外を投げても `[]`
- [ ] **手順6：** `npm test` で失敗を確かめる
- [ ] **手順7（最小の実装）：** `lib/storage.ts`：キー `todo-app:todos`。`loadTodos` は `try/catch` で囲み、`JSON.parse` の結果が配列でなければ `[]`、各要素は `id`・`title`（文字列）・`done`（真偽値）・`createdAt`（文字列）を持つものだけ残す（`dueDate` は文字列のときだけ残す）。`saveTodos` は `try { setItem; return true } catch { return false }`。`window` が無い（サーバー側）ときも `[]` / `false`
- [ ] **手順8：** `npm test`、`npm run lint`、`npm run build` が通ることを確かめる
- [ ] **手順9：** コミット（`feat: todos.ts と storage.ts を追加 (#2)`）

---

## Task 3（Issue 3）：画面（入力・一覧・編集・完了・削除）
ブランチ：`feat/3-ui`（`main` から。Task 2 と画面設計 PR #5 のマージ後）

**ファイル：** 作る：`components/TodoInput.tsx`、`components/TodoItem.tsx`。変更：`app/page.tsx`（`"use client"`）、`app/layout.tsx`（`lang="ja"`、タイトル）、`app/globals.css`。テスト：`tests/page.test.tsx`

事前に画面設計（`docs/design/2026-10-13-todo-app-screens.md`）を読み、文言・配置・スマホ幅の指定に従う。

- [ ] **手順1：** 画面の動きを確かめるテスト用に `npm install -D @testing-library/react @testing-library/user-event @testing-library/jest-dom`（使い方は Context7 で確認）。`vitest.config.mts` に `plugins: [react()]`（`@vitejs/plugin-react`）が要るか確かめて入れる
- [ ] **手順1b（テストの後片付けと準備）：** Testing Library は `globals: true` でないと自動で後片付けしないので、`afterEach(cleanup)`（`@testing-library/react` の `cleanup`）を `tests/setup.ts` に書く（または `vitest.config.mts` で `globals: true`）。jest-dom を使うなら `tests/setup.ts` で `import "@testing-library/jest-dom/vitest"` し、`vitest.config.mts` の `test.setupFiles: ["./tests/setup.ts"]` で指定する。`tests/page.test.tsx` の `beforeEach` にも `localStorage.clear()` を入れる（テスト間でデータが残らないように）
- [ ] **手順1c（後始末の相談）：** `public/` の svg（`file.svg` `globe.svg` `next.svg` `vercel.svg` `window.svg`）は、画面を作ると使われなくなる。社則で削除はしないので、消さずに残し、PR の「気になる点」に書いてオーナーに整理を相談する。`app/layout.tsx` の `lang="ja"` とタイトル（create-next-app の初期値のまま）もこの Task で直す
- [ ] **手順2（失敗するテスト）：** `tests/page.test.tsx`：文面を入力して追加すると一覧に出る／空の文面では追加されない／チェックで完了に切り替わる／ダブルクリック → 書き換え → Enter で確定／Esc で取り消し／空にして Enter なら元の文面／削除ボタンで消える／操作のたびに `localStorage` に保存される／保存済みデータがあれば再読み込み後に表示される／`saveTodos` が `false` のとき警告が出る
- [ ] **手順3：** 失敗を確かめる
- [ ] **手順4（実装）：** `page.tsx` は `useState<Todo[]>([])` と、マウント後に `loadTodos()` で読み込む `useEffect`（サーバー側の描画と食い違わないようにする）。読み込み完了前に空配列を保存しないよう、`loaded` フラグを持つ。状態を変えるたびに `saveTodos` を呼び、`false` なら警告を state に入れて表示する。`TodoInput`・`TodoItem` は props（値とコールバック）だけで動かす
- [ ] **手順5：** `npm test`、`npm run lint`、`npm run build` が通り、`npm run dev` で画面を目で確かめる
- [ ] **手順6：** コミット（`feat: ToDo の入力・一覧・編集・完了・削除の画面を追加 (#3)`）

---

## Task 4（Issue 4）：絞り込み・期限日・一括削除・件数
ブランチ：`feat/4-filter-due`（`main` から。Task 3 のマージ後）

**ファイル：** 作る：`components/TodoFilter.tsx`、`components/TodoFooter.tsx`。変更：`app/page.tsx`、`components/TodoInput.tsx`（期限日の入力）、`components/TodoItem.tsx`（期限日の表示と赤）。テスト：`tests/page.test.tsx` に追加

- [ ] **手順1（失敗するテスト）：** 「未完了」「完了済み」「すべて」で一覧が変わる／期限切れの未完了は赤のクラスが付く（今日の日付は `vi.useFakeTimers` と `vi.setSystemTime` で固定）／今日が期限・完了済みは赤くならない／「完了済みを削除」で完了済みだけ消える（0件のときは押せない）／残り件数が未完了の数と一致し、追加・完了で変わる
- [ ] **手順2：** 失敗を確かめる
- [ ] **手順3（実装）：** `page.tsx` に `filter` の state を持たせ、一覧は `filterTodos(todos, filter)`、赤い表示は `isOverdue(todo, today)`（`today` はローカル日付の `YYYY-MM-DD`。`toISOString()` は UTC なので使わず、`getFullYear` `getMonth` `getDate` で組み立てる）、件数は `countActive`、一括削除は `clearCompleted` を使う。表示は画面設計に従う
- [ ] **手順4：** スマホ幅（375px）で崩れないことを確かめる。`npm test`、`npm run lint`、`npm run build` が通ることを確かめる
- [ ] **手順5：** コミット（`feat: 絞り込み・期限日・一括削除・件数を追加 (#4)`）

---

## 進め方
- 各 Task の終わりに、コミット・PR の前に確認コマンド（`npm test`、`npm run lint`、`npm run build`）の出力を見てから「通った」と言う。
- PR の本文には「変更内容・確認方法・気になる点」を書き、`Closes #<Issue番号>` を入れる。
- PR のあとは、レビュー役 → 修正 → QA（Playwright で追加・編集・完了・絞り込み・一括削除・再読み込み・スマホ幅）→ オーナーに報告。マージはオーナーが行う。
