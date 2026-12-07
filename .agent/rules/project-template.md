---
paths:
  - "AGENTS.md"
  - ".agent/skills/project-overview/**"
  - ".agent/skills/project-init/**"
---

# Rule 07: プロジェクト固有の遵守事項（cubic-world）

> 優先度: **HIGH** — `AGENTS.md` を編集するとき、または全体像を更新するときに読む。
>
> **手順の正本は [`project-init`](../skills/project-init/SKILL.md)。** 本ルールは §6 と一致しているかを確認するチェックリスト。初期設定は 2026-11-28 に完了しており、決定は [`docs/planning/INIT_PLAN.md`](../../docs/planning/INIT_PLAN.md) にある。

## 現状

`cubic-world` は、ブラウザで動く 3D・ボクセル系の Web アプリ。**アプリのコードと依存はまだ無く**、あるのは作業規約（`AGENTS.md`・`.agent/`）、検証ゲート（`bun run check` の 10 ゲートと `bun run knip`）、Git フック、CI と Dependabot、`docs/` の枠、運用 CLI、Cloudflare Pages のデプロイ手順。最初の実装タスクは [`docs/task-list.md`](../../docs/task-list.md) の T1。

## 1. 環境・ツールチェーン（§6.1相当）

- Bun 1.4.4（`package.json` の `packageManager`）。Node.js は CI の補助経路にだけ使う。
- 依存は `bun install --frozen-lockfile` で固定し、`bun.lock` を commit する。
- 検証は `bun run check`（10 ゲート）と `bun run knip`。テストはまだ無い。追加したら `AGENTS.md §6.1` と `scripts/check.ts` のゲートに同時に載せる。
- 予定スタック（**未導入**）: Vite 8.4.0 / React 19.3.1 / `@vitejs/plugin-react` 6.3.0 / `@babylonjs/core` 9.38.0 / Tailwind CSS 4.3.5 / TypeScript 6.0.3。

## 2. サンドボックス制約（§6.2相当）

| 制約 | 対処 |
|---|---|
| Bun が初期状態で入っていない | `npm install -g bun@1.4.4` で導入してから `bun install` |
| ブラウザ・GPU・WebGL が無い | 描画と操作の実機確認は人間に依頼する。Agent はビルド・型検査・テストを証拠にする |
| Cloudflare のアカウントと API トークンが無い | デプロイは人間が実行する。Agent は手順の文書化まで |
| 到達できる外部ホストが限られる | 依存は npm レジストリ経由。検索と公式ドキュメントは読み取り専用 |

## 3. リポジトリ固有の Git 制約（§6.3相当）

- 作業ブランチはセッション固定。`main` へ直接 push しない（PR 経由）。
- `dist/`・`node_modules/`・生成物は commit しない。

## 4. 実装ルール（§6.4相当）

- Babylon.js は `@babylonjs/core` から必要なモジュールだけ import する。
- React からエンジンを扱うときは、マウントで生成・アンマウントで `dispose()`。1 画面 1 エンジン。
- 依存は実際に import してから commit する（未使用は `bun run knip` が落とす）。
- 実機で見ていない描画を「表示できる」「動く」と書かない。
- 座標は右手系・Y 上、単位は m（Babylon の既定）。

## 5. Lint・フォーマット特有ルール（§6.5相当）

- Biome 2.5.15 が正本（`bun run format` で整形、`bun run check` で検査）。
- 抑制コメントは対象行の直前に理由付きで置く。

## 6. 成果物・表現ルール（§6.6相当）

- 用語は [`docs/arch/product.md`](../../docs/arch/product.md) の用語表に合わせる。
- 未確認の見た目・挙動は未確認と書く。

## 7. ドキュメント運用（§6.7相当）

- 構成・命名規則・運用ルール: [`docs/README.md`](../../docs/README.md)
- タスク進捗管理: [`docs/task-list.md`](../../docs/task-list.md)（唯一の正本）
- 仕様書: [`docs/arch/`](../../docs/arch/README.md) / 計画書: [`docs/planning/`](../../docs/planning/README.md)
- 文書を追加・削除・移動したら `docs/README.md` の目次を同じ変更で更新する。
