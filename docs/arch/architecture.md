# アーキテクチャ

> 現在は**入力層の試作まで**が進んだ状態です。アプリ本体（Vite + React + Babylon.js）のコードはまだ無く、ここには実在するディレクトリと責務だけを書きます。アプリの構成が決まったら、同じ変更でこの文書を更新します。

## 1. 現在の構成

```
cubic-world/
├── AGENTS.md            # Agent が守る作業規約（§6 がこのプロジェクト固有）
├── README.md            # 概要・セットアップ・デプロイの入口
├── .agent/              # Agent 設定（rules / skills / hooks / agents / commands）
├── docs/                # 仕様・計画・調査・監査・運用・進捗
├── sandbox/             # 単一 HTML の試作（controlmap.html = 入力層の編集画面とデモ）
├── scripts/             # 検証ゲート（bun run check の 9 本）と運用 CLI
├── .githooks/           # pre-commit（bun run check）と commit-msg
├── .github/             # CI・依存レビュー・Dependabot・SECURITY.md
├── package.json         # 依存とコマンドの正本（Bun 1.4.4）
├── bun.lock             # 依存の固定
├── tsconfig.json        # 検証スクリプトの型検査
├── biome.json           # 整形と Lint
├── knip.jsonc           # 未使用コード・依存の除外設定
└── Makefile             # bun run への互換入口
```

`sandbox/` は旧 `upload/` です（2026-11-28 に改名）。中身と役割は変わっていません。

## 2. 責務の分担

| 層 | 実体 | 責務 |
| :--- | :--- | :--- |
| 指示 | `AGENTS.md`・`.agent/` | 進め方の規約、分野別の手順、トリガー別のチェック |
| 記録 | `docs/` | 仕様・計画・進捗・判断（`task-list.md` が正本） |
| 試作 | `sandbox/` | ビルド不要の単一 HTML。入力層（コントロールマップ）の編集画面とデモ。仕様は [`input.md`](./input.md) |
| 検証 | `scripts/`・`.githooks/`・`.github/workflows/` | ローカルと CI で同じゲートを通す |
| 依存 | `package.json`・`bun.lock` | 実行環境の再現 |

## 3. 実行環境

| 項目 | 値 |
| :--- | :--- |
| ランタイム | Bun 1.4.4（`packageManager`。Node.js は npm bin の実行経路のみ） |
| 検証 | `bun run check`（9 ゲート）と `bun run knip` |
| 公開 | Cloudflare Pages（ビルド `bun run build`、出力 `dist`）。手順は [`docs/ops/CLOUDFLARE_PAGES.md`](../ops/CLOUDFLARE_PAGES.md) |

## 4. アプリの構成（未導入）

Vite + React + Babylon.js の構成は T1（[`docs/task-list.md`](../task-list.md)）で追加します。
**作る順序は「設定層 → メニュー層 → ゲーム層 → 入力層」**です（[ADR-0005](../adr/0005-settings-and-menu-before-game.md)）。

| 順 | 層 | 中身 | タスク |
| :--- | :--- | :--- | :--- |
| 1 | 設定層 | 設定ストア（型・既定値・保存）。ゲームも変換層もここだけを読む | T1 |
| 2 | メニュー層 | キャンバスの外の UI。Esc メニューと設定タブ。ここで設定を書く | T2・T3 |
| 3 | ゲーム層 | ボクセルの世界とキーボード・マウスの操作。設定を読んで動く | T14 以降 |
| 4 | 入力層 | 画面コントロール（変換層）。ゲームの上に重ねる | T13 |

キャンバスの外の UI を先に作るのは、型が先に決まり、canvas を使わずにテストできるためです。
効き目を確かめられない項目は無効にして「未対応」と表示し、動くスイッチを作りません。

追加時は次の 3 点を同じ変更で記録します。

1. 実際に作ったディレクトリと責務を本節に書く。
2. `package.json` の scripts（開発サーバー・ビルド）と `AGENTS.md §6.1` を一致させる。
3. 依存の方向（UI 層 → 3D 層 → Babylon.js）と、境界をまたぐ import のルールを決めて書く。
