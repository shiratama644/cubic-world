# タスクリスト

> `cubic-world` の進捗の**唯一の正本**です。チャットや Agent の完了報告と矛盾したら本ファイルを確認します。

## 運用ルール

1. **本ファイルを進捗の唯一の正本**にします。チャットや AI の完了報告と矛盾したら本ファイルを確認します。
2. 進行中のタスクは原則 1 件。ID はプロジェクト内で一意にし、一度使った ID を再利用しません。
3. 中止したタスクは消さずに「対象外」とし、理由を残します。完了はテスト結果・成果物・コミット SHA などの証拠で判定します。
4. 詳細な計画が必要なら [`planning/_TEMPLATE.md`](./planning/_TEMPLATE.md) を使います。実環境で未検証なら「完了」ではなく「実環境検証待ち」にします。

**状態**: 未着手 / 調査中 / 実装中 / ローカル検証済み / 実環境検証待ち / 完了 / 保留 / 対象外。

## 未完了サマリー

| ID | 状態 | 次に行うこと |
| :--- | :--- | :--- |
| T1 | 未着手 | Vite + React + Tailwind + Babylon.js を追加し、`bun run dev` で空のキャンバスが出るところまで |
| T2 | 未着手 | 地面グリッドと立方体を置き、ArcRotateCamera で見られるようにする |
| T3 | 未着手 | WASD で地面に沿って移動できるようにする |

## タスク一覧

| ID | タスク | 状態 | 進捗 | 依存 | 完了条件 | 証拠 |
| :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| T0 | 初期設定（README・AGENTS.md §6・docs・Agent 設定を cubic-world 向けに整える） | 完了 | 100% | — | `bun run check` と `bun run knip` が PASS。テンプレート由来のプレースホルダが残らない | `bun run check` 9 ゲート PASS / `bun run knip` PASS（2026-11-28）。計画: [INIT_PLAN.md](./planning/INIT_PLAN.md) |
| T1 | Vite 8 + React 19 + TypeScript + Tailwind 4 + Babylon 9 の土台 | 未着手 | 0% | T0 | 依存と設定が入り、開発サーバーで空のキャンバスが表示される。`bun run check` / `knip` が PASS | — |
| T2 | ボクセル風の静止シーン（地面グリッド + 立方体 + ArcRotateCamera） | 未着手 | 0% | T1 | ブラウザでシーンが表示される（人間が実機確認）。`bun run check` が PASS | — |
| T3 | WASD 移動（地面に沿って移動・当たり判定なし） | 未着手 | 0% | T2 | キー入力でプレイヤーが移動する（人間が実機確認） | — |
| T4 | Cloudflare Pages への初回デプロイ | 未着手 | 0% | T1 | 公開 URL でワールドが表示される。手順は [`ops/CLOUDFLARE_PAGES.md`](./ops/CLOUDFLARE_PAGES.md) | — |
