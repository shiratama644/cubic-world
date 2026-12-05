# cubic-world

ブラウザで動く 3D・ボクセル系の Web アプリ。Vite + React + Babylon.js で構成し、静的な成果物を**自前のミニ PC（Docker）**で配信する（[ADR-0016](docs/adr/0016-self-hosted-deployment.md)）。

> 現在は**入力層（コントロールマップ）の仕様と試作**まで進んだ状態です。動くものは単一 HTML の [sandbox/controlmap.html](sandbox/controlmap.html)（編集画面とデモ）だけで、アプリ本体のコードと依存はまだ入っていません。最初の実装タスクは [docs/task-list.md](docs/task-list.md) の T1 にあります。

## 技術構成

| 層 | 採用 | 状態 |
| :--- | :--- | :--- |
| 3D エンジン | [Babylon.js](https://doc.babylonjs.com/) `@babylonjs/core` 9.38.0 | 未導入（T1） |
| UI | React 19.3.1 + Vite 8.4.0（`@vitejs/plugin-react` 6.3.0） | 未導入（T1） |
| スタイル | Tailwind CSS 4.3.5（`@tailwindcss/vite`） | 未導入（T1） |
| 言語 | TypeScript 6.0.3 | 導入済み（検証スクリプト用） |
| パッケージ管理 | Bun 1.4.4（`packageManager` で固定） | 導入済み |
| 検証 | `bun run check`（10 ゲート）と `bun run knip` | 導入済み |
| 公開 | 自前のミニ PC（Docker） | 手順のみ（構成の連絡待ち） |

バージョンは 2026-11-28 時点の npm レジストリの `latest` です。追加するときに最新を確認し、`bun.lock` を同じ変更に含めてください。

## セットアップ

Bun 1.4.4 以降が必要です。

```bash
bun install --frozen-lockfile   # postinstall が .githooks を有効化する
bun run check                   # 10 ゲート。commit 前に必須
bun run knip                    # 未使用コード・依存
```

アプリのコードを追加したあとは `bun run dev`（Vite）と `bun run build`（`dist/` を生成）を使います。両スクリプトは T1 で追加します。

## 検証とよく使うコマンド

| コマンド | 内容 |
| :--- | :--- |
| `bun run check` | 内部リンク・Mermaid・日本語/英語・AGENTS.md・入口整合・POSIX sh・関数長・Biome・型検査の 10 ゲート |
| `bun run knip` | 未使用のコードと依存 |
| `bun run links` / `mermaid` / `lang` / `agents` / `index` / `shell` / `length` | 個別ゲート |
| `bun run format` | Biome で整形 |
| `make check` | `bun run check` と同じ入口 |

## デモ: コントロールマップ編集画面

[`sandbox/controlmap.html`](sandbox/controlmap.html) は、モバイル対応時に使う**コントロールマップのカスタマイズ画面**を単一 HTML で動かす試作です。ビルド不要で、ブラウザで直接開けば動作します（GSAP と iro.js を CDN から読み込みます）。

このゲーム本来の操作は**キーボードとマウス**で、画面コントロールはその後ろに付く**変換層**です（ゲーム本体はタッチを知りません）。操作系の仕様は [`docs/arch/input.md`](docs/arch/input.md)、編集画面とデモの仕様は [`docs/arch/controlmap.md`](docs/arch/controlmap.md)、決定の理由は [ADR-0001](docs/adr/0001-touch-controls-as-input-mapping.md) と [ADR-0004](docs/adr/0004-mojolauncher-input-layer-as-reference.md)、操作の一覧と根拠は [`docs/research/`](docs/research/README.md) にあります。

| 機能 | ひとこと |
| :--- | :--- |
| 編集 | コントロールの配置・見た目・キーバインド（1 ボタン = 1 コンボ）を編集する |
| 保存・読み込み | ブラウザ内に保存し、JSON の読み込みと共有画面（Web Share API）での書き出しに対応する |
| Run demo | 作ったマップをそのまま押せる。押下・解放・スワイプ・トグル・スティック・ホイールをログ窓に記録する |
| Pointer（preview） | ポインタの判定と長押し秒数を試すパネル。**現行は Cursor / Direct の 2 択**で、MojoLauncher 準拠への移行は T12 |

詳細（画面構成・デモの挙動・キーバインドの規則・アクセシビリティ・T12 で変わる点）は [`docs/arch/controlmap.md`](docs/arch/controlmap.md) にまとめています。

## ドキュメント

| 目的 | 文書 |
| :--- | :--- |
| 作業規約（Agent が必ず守る） | [AGENTS.md](AGENTS.md) |
| プロダクトの目的・非目標・用語 | [docs/arch/product.md](docs/arch/product.md) |
| 操作系の仕様（入力モデル） | [docs/arch/input.md](docs/arch/input.md) |
| 編集画面とデモの仕様 | [docs/arch/controlmap.md](docs/arch/controlmap.md) |
| 構成と責務 | [docs/arch/architecture.md](docs/arch/architecture.md) |
| 進捗の正本 | [docs/task-list.md](docs/task-list.md) |
| 設計判断の一覧 | [docs/adr/README.md](docs/adr/README.md) |
| 調査（MojoLauncher・Minecraft） | [docs/research/README.md](docs/research/README.md) |
| 初期設定の記録 | [docs/planning/INIT_PLAN.md](docs/planning/INIT_PLAN.md) |
| デプロイ手順（自前のミニ PC・Docker） | [docs/ops/SELF_HOSTED.md](docs/ops/SELF_HOSTED.md) |
| 一覧の入口 | [docs/README.md](docs/README.md) |

## デプロイ

ビルドコマンドは `bun run build`、出力ディレクトリは `dist` です。その `dist` と配布物（`/mods/`）を、自前のミニ PC の Docker（Compose）で配信します。手順と未確定の項目は [docs/ops/SELF_HOSTED.md](docs/ops/SELF_HOSTED.md)、判断は [ADR-0016](docs/adr/0016-self-hosted-deployment.md) にあります。Cloudflare Pages の手順は残していますが**使いません**（[docs/ops/CLOUDFLARE_PAGES.md](docs/ops/CLOUDFLARE_PAGES.md)）。

## どのツールで読まれるか

指示ファイルの正本は [AGENTS.md](AGENTS.md)（Linux Foundation の Agentic AI Foundation が管理する公開標準）です。`CLAUDE.md` は `AGENTS.md` への symlink、`.claude/` は `.agent/` への symlink なので、Claude Code からも同じ内容が読まれます。詳しい対応は AGENTS.md §8.2 と [.agent/README.md](.agent/README.md) を参照してください。

## ライセンス

[MIT](LICENSE)
