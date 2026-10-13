# ToDo アプリ

オーナー1人が PC 1台で使う ToDo アプリ。Next.js（App Router）+ TypeScript。データはブラウザの localStorage に保存する。

Node 24 以上が必要。以下は `app/` で実行する。

```bash
npm install        # 初回だけ
npm run dev        # 開発サーバー（http://localhost:3000）
npm test           # テスト（Vitest）
npm run test:watch # テストを監視モードで実行
npm run lint       # ESLint
npm run build      # 本番ビルド
```

計画書は `../docs/plans/`、実装の手順は `../docs/plans/2026-10-13-todo-app-impl.md` にある。
