# INIT_PLAN — 初期設定の承認済み計画

> 承認日: 2026-11-28（JST）
> 手順の正本: [`.agent/skills/project-init/SKILL.md`](../../.agent/skills/project-init/SKILL.md)
> 作業記憶: [`INIT_STATE.md`](./INIT_STATE.md)

## 1. 目的と到達点

`cubic-world` は、ブラウザで動く 3D・ボクセル系の Web アプリである。今回の初期設定では**文書と設定だけ**を整え、製品コードと依存の追加は行わない（重複した依存は knip が未使用として落とすため、追加は実装タスクで行う）。

| 項目 | 決定 |
| :--- | :--- |
| 分野 | 3D・ボクセル系のブラウザ向け Web アプリ |
| 目的 | Vite + React + Babylon.js の最小土台から機能を積む |
| 成功条件 | ブラウザでワールドが表示され、WASD で移動できる |
| 非目標 | マルチプレイ・アカウント（認証・同期） |
| スタック（予定） | Vite 8.4.0 / React 19.3.1 / @vitejs/plugin-react 6.3.0 / @babylonjs/core 9.38.0 / Tailwind CSS 4.3.5 / TypeScript 6.0.3 / Bun 1.4.4 |
| 公開先 | Cloudflare Pages（`bun run build` → `dist`） |
| デプロイ経路 | ダッシュボードの Git 連携と GitHub Actions + wrangler の両方を文書化 |

アプリ依存は**未導入**であり、文書では「予定」と明示する。実在するコマンドとパスだけを書く。

## 2. 変更ファイル（許可リスト）

| # | ファイル | 書くこと |
| ---: | :--- | :--- |
| 1 | `docs/planning/INIT_PLAN.md` | 本ファイル |
| 2 | `README.md` | 概要・技術構成・セットアップ・検証・デプロイ入口 |
| 3 | `AGENTS.md` §6 のみ | 6.1 環境と検証 / 6.2 サンドボックス制約 / 6.3 Git / 6.4 実装ルール / 6.5 Lint / 6.6 表現 / 6.7 ドキュメント運用 |
| 4 | `.agent/rules/project-template.md` | §6 と同内容に整合 |
| 5 | `.agent/skills/project-overview/SKILL.md` | このプロジェクトの全体像 |
| 6 | `docs/arch/product.md` | 目的・対象・非目標・用語 |
| 7 | `docs/arch/architecture.md` | 実在するディレクトリと責務のみ |
| 8 | `docs/arch/README.md` | 仕様書の読み方 |
| 9 | `docs/task-list.md` | 最初の 3 タスク（T1〜T3） |
| 10 | `docs/README.md` | 索引の更新 |
| 11 | `docs/ops/CLOUDFLARE_PAGES.md` | 2 経路のデプロイ手順 |
| 12 | `docs/ops/index.md` | 現状に整合・Pages 手順への参照 |
| 13 | `docs/ops/GITHUB_SETTINGS.md` | リポジトリ URL を `shiratama644/cubic-world` に |
| 14 | `docs/planning/README.md` | 計画書一覧の実状化 |
| 15 | `.github/SECURITY.md` | 対象範囲を明記 |
| 16 | `package.json` | `name` / `description` |
| 17 | `bun.lock` | `name` 変更への追随（`bun install` で再生成） |
| 18 | `.agent/hooks/pre-task.md` | 存在しないコマンドの記述を削除 |
| 19 | `docs/planning/INIT_STATE.md` | 承認の記録 |

触らない: `LICENSE`、`scripts/`、`.github/workflows/`、`.agent/settings.json`、`Makefile`、他の `.agent/skills/`、`docs/adr`・`research`・`audit`、`tsconfig.json`。スキルの削除はしない。

## 3. 最初のタスク

| ID | タスク | 完了条件 |
| :--- | :--- | :--- |
| T1 | Vite 8 + React 19 + TypeScript + Tailwind 4 + Babylon 9 の土台 | `bun run dev` で起動し空のキャンバスが表示される |
| T2 | ボクセル風の静止シーン（地面グリッド + 立方体 + ArcRotateCamera） | ブラウザで表示でき `bun run check` が PASS |
| T3 | WASD 移動（地面に沿って移動・当たり判定なし） | キー入力で移動できる |

## 4. やらないこと

- アプリコードとアプリ依存の追加（T1 で実施）
- デプロイ用 workflow ファイルの追加（シークレット未設定で CI が失敗するため、doc 内のテンプレートに留める）
- マルチプレイ・認証・物理演算・モバイル最適化
- `AGENTS.md` の汎用節（§1〜§5・§7・§8）の変更

## 5. 検証

`bun run check`（9 ゲート）と `bun run knip`。加えて 現用文書（`README.md`・`AGENTS.md`・`docs/`）にテンプレート名が残らないこと（初期設定の記録である `INIT_STATE.md` / 本ファイルは除く）、`git diff --name-only` が許可リストと一致することを確認する。
