---
name: project-overview
description: cubic-world（Vite + React + Babylon.js の 3D・ボクセル系 Web アプリ）の全体像（目的・構成・検証・進捗管理）を掴む。新規セッションの最初や全体像の確認に使う。プロジェクト固有の規約は AGENTS.md §6、初期設定の記録は docs/planning/INIT_PLAN.md。Use when starting a new session or needing overall context.
---

# Project Overview — cubic-world

> ブラウザで動く 3D・ボクセル系の Web アプリ。Vite + React + Babylon.js で構成し、静的な成果物を Cloudflare Pages で公開する。
> **現在は初期設定だけが完了**した状態で、アプリのコードと依存はまだ無い。次の作業は `docs/task-list.md` の T1。

## 目的

- ブラウザで開くだけで動く 3D の世界を作る。最初の成功条件は「ワールドが表示され、WASD で移動できる」。
- 速く大量に作ることより、**常に復旧可能で、壊れた状態を長時間維持しない**ことを優先する。
- 小さく実行 → 検証 → 修正 → 記録 → 次の作業、のサイクルを守る。

## リポジトリの構成

| パス | 役割 |
| :--- | :--- |
| `AGENTS.md` | Agent が守る作業規約。**§6 がこのプロジェクト固有**（環境・サンドボックス制約・実装ルール） |
| `.agent/` | Agent 設定（rules / skills / hooks / agents / commands） |
| `docs/` | 仕様（`arch/`）・計画（`planning/`）・調査・監査・運用（`ops/`）・進捗（`task-list.md`） |
| `scripts/` | 検証ゲート（`bun run check` の 10 本）と運用 CLI（GitHub 設定・Git レポート・OS 判定） |
| `.githooks/` | `pre-commit`（`bun run check`）と `commit-msg` |
| `.github/` | CI・依存レビュー・Dependabot・`SECURITY.md` |
| `package.json` / `bun.lock` | Bun 1.4.4 の依存とコマンド、その固定 |

アプリ用のディレクトリ（画面・3D シーンなど）は T1 以降に追加し、決まった時点で [`docs/arch/architecture.md`](../../../docs/arch/architecture.md) に書く。

## 技術スタック

| 層 | 採用 | 状態 |
| :--- | :--- | :--- |
| 3D | `@babylonjs/core` 9.38.0 | 未導入（T1） |
| UI | React 19.3.1 + Vite 8.4.0 + `@vitejs/plugin-react` 6.3.0 | 未導入（T1） |
| スタイル | Tailwind CSS 4.3.5（`@tailwindcss/vite`） | 未導入（T1） |
| 言語 | TypeScript 6.0.3 | 導入済み（検証スクリプト） |
| 検証 | `bun run check`（10 ゲート）と `bun run knip` | 導入済み |
| 公開 | Cloudflare Pages（`bun run build` → `dist`） | 手順のみ |

## 検証と環境

- 検証の正本は [`AGENTS.md`](../../../AGENTS.md) §6.1。`bun run check`（内部リンク・内容（YAML）・Mermaid・日本語/英語・AGENTS.md・入口整合・POSIX sh・関数長・Biome・型検査）と `bun run knip`。
- サンドボックスには Bun が最初から入っていない。`npm install -g bun@1.4.4` で導入してから `bun install --frozen-lockfile`。
- ブラウザ・GPU が無いため、描画と操作の実機確認は人間が行う（§6.2）。

## 進捗管理

- 正本は [`docs/task-list.md`](../../../docs/task-list.md)。T0（初期設定）は完了、T1〜T4 が未着手。
- 進行中のタスクは原則 1 件。完了は検証結果・成果物・コミット SHA などの証拠で判定する。
- 初期設定の決定内容と根拠は [`docs/planning/INIT_PLAN.md`](../../../docs/planning/INIT_PLAN.md) にある。

## 関連

- 開発規約: [`AGENTS.md`](../../../AGENTS.md)（§6 がプロジェクト固有）
- 仕様: [`docs/arch/product.md`](../../../docs/arch/product.md) / [`docs/arch/architecture.md`](../../../docs/arch/architecture.md)
- デプロイ: [`docs/ops/CLOUDFLARE_PAGES.md`](../../../docs/ops/CLOUDFLARE_PAGES.md)
- 運用手順: [`docs/ops/index.md`](../../../docs/ops/index.md)
- スキル一覧: [`../index.md`](../index.md)
