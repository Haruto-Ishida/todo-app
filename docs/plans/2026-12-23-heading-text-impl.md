# 画面の見出し変更 Implementation Plan

計画書：`docs/plans/2026-12-23-heading-text.md`（Issue #13）。h1 の文字以外は変えない。

- [x] `app/tests/page.test.tsx` の見出しの期待値を「今日やること」にし、失敗を確認する
- [x] `app/app/page.tsx` の h1 の文字を「今日やること」にし、テストの成功を確認する
- [x] `app` で `npm test`、`npm run lint`、`npm run build` を通す
