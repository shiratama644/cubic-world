# docs/arch — 仕様書

`cubic-world` の**何を作るか**（[product.md](./product.md)）と**どう作るか**（[architecture.md](./architecture.md)）を置きます。進捗は [`../task-list.md`](../task-list.md)、個別の計画は [`../planning/`](../planning/README.md)。

cubic-world は、ブラウザで動く 3D・ボクセル系の Web アプリです。Vite + React + Babylon.js を予定し、静的成果物を Cloudflare Pages で公開します。
現在は**入力層（コントロールマップ）の仕様と試作**まで進んでいます。アプリ本体（Vite + React + Babylon.js）のコードはまだ無く、
動くものは単一 HTML の試作 [`../../sandbox/controlmap.html`](../../sandbox/controlmap.html) だけです。

## 実装・変更時に守ること

1. **仕様と実物を一致させる**。構成を変えたら、本ディレクトリと [`../../README.md`](../../README.md)・[`../../AGENTS.md §6`](../../AGENTS.md) を同じ変更で更新する。
2. **存在しないパスや予定を断定で書かない**。未導入の構成は「未導入」「予定」と明示する。
3. **ADR に反する変更をしない**。覆す場合は [`../adr/`](../adr/README.md) に新しい ADR を追加してから変える。
4. **ファイル名は短く正確に**。単語の区切りはハイフン 1 つ（`--` のような連続は使わない）。

## 読み方

| 状況 | 最初に読むもの |
| :--- | :--- |
| 何を作るのかを知りたい | [product.md](./product.md) |
| 操作系（キーボード・マウスと画面コントロール）を知りたい | [input.md](./input.md) |
| 編集画面・デモの使い方を知りたい | [controlmap.md](./controlmap.md) |
| 設定と Esc メニューを作りたい | [settings.md](./settings.md) |
| 画面（タイトル・ポーズ・設定）の構成を知りたい | [screens.md](./screens.md) |
| 文言・翻訳の持ち方を知りたい | [i18n.md](./i18n.md) |
| その仕様の根拠（MojoLauncher・Minecraft の実装）を知りたい | [`../research/`](../research/README.md) |
| Mod で拡張できる作りを知りたい | [mods.md](./mods.md)（依存解決の細部は [mods-dependency.md](./mods-dependency.md)） |
| 構成と責務を知りたい | [architecture.md](./architecture.md) |
| 次にやることを知りたい | [`../task-list.md`](../task-list.md) |
| なぜそう決めたかを知りたい | [`../adr/`](../adr/README.md) |

## 仕様書一覧

| ファイル | 内容 |
| :--- | :--- |
| [product.md](./product.md) | 目的・対象・最初のマイルストーン・非目標・用語 |
| [input.md](./input.md) | 入力モデル。ゲーム本体はキーボード・マウスだけを受け取り、画面コントロールは変換層になる。特殊ボタン、grab 状態と「カーソルを表示する」による判定、既定値、実装上の注意 |
| [controlmap.md](./controlmap.md) | コントロールマップ編集画面とデモ（試作 `sandbox/controlmap.html`）の機能・操作・アクセシビリティ・T12 で変わる点 |
| [screens.md](./screens.md) | 画面の仕様。Minecraft 1.21.11 のタイトル画面・ポーズ画面・設定画面と Essential のメニュー。読み方・1.21.11 の要点・未確認・実装順 |
| [screens.yml](./screens.yml) | 内蔵パックの**索引**。中身は [`content/`](./content/pack.json) に分割してある（設定 8 ファイル・画面 9 ファイルほか全 22 ファイル、119 項目・16 画面） |
| [content/](./content/pack.json) | 内蔵パック本体。`pack.json` の順に読み、`settings` はマージ・`screens` は ID でまとめる。整合は `bun run check` の「内容（YAML）」ゲートが見る |
| [settings.md](./settings.md) | ゲーム全体の設定の正本。保存形式・型・項目（描画・操作・カスタマイズ）と既定値・効かせ方・テスト方針 |
| [theme.md](./theme.md) | 見た目の数値の正本（`--cw-*`）。1.21.11 のスプライトを実測した既定値 [`theme.default.json`](./theme.default.json) と、Mod による 3 段階の差し替え |
| [annotations/README.md](./annotations/README.md) | 一致度チェックの基準データ（画面の部品を矩形と役割で数値にしたもの）。形式 `schema_version: 1`、1.21.11 の撮影待ちで**まだ 0 件**、書き方と判定 |
| [i18n.md](./i18n.md) | 文言の持ち方。ドメイン固有ラベル（インライン）と共通文言（i18n レジストリ）のハイブリッド、キーの規則、解決の順序、言語の切り替え |
| [architecture.md](./architecture.md) | 実在するディレクトリ構成と責務、実行環境 |
| [mods-catalog.md](./mods-catalog.md) | **配布カタログと導入・更新の詳細仕様**（取得と検証・一覧の並びと権限の見せ方・同意の記録と再同意・9 段の導入・差分表示と 1 世代の戻し・エラー 15 件・受入テストベクタ 36 件）。実装はまだ無い（仕様のみ） |
| [mods-dependency.md](./mods-dependency.md) | Mod の**依存解決と公開 API の詳細仕様**（版の文法と比較・範囲の展開・Manifest の全フィールド表・解決の決定手順・`api`/`deps` の契約・エラーコード・受入テストベクタ）。実装はまだ無い（仕様のみ） |
| [mods.md](./mods.md) | Mod API **v1.1** の正本（v1.1 でライブラリ Mod・`provides`・`breaks`・版の文法を追加）。ID・Manifest・5 段階のライフサイクルと 4 フック・5 つのレジストリ・イベント・画面（データ画面・独自画面・差し替え・入口）・設定・保存（IndexedDB）・権限（既定拒否）・失敗と隔離・**公式の配布カタログ**・受領仕様との関係・チェックリスト |
