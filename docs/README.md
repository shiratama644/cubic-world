# docs — ドキュメントの地図

`cubic-world` の記録は 5 種類に分かれます。**同じ内容を 2 か所に書かない**ため、主題ごとに「正本」を 1 つ決めています。
概要は [README.md](../README.md)、作業規約は [AGENTS.md](../AGENTS.md) を参照してください。

## 1. 正本の一覧

| 主題 | 正本 | 補助（正本ではない） |
| :--- | :--- | :--- |
| いま何をするか・どこまで進んだか | [`task-list.md`](./task-list.md) | [`planning/`](./planning/README.md) |
| 何を作るか（目的・非目標・用語） | [`arch/product.md`](./arch/product.md) | [ADR-0001](./adr/0001-touch-controls-as-input-mapping.md) |
| Mod の仕様（Manifest・ライフサイクル・権限・配布） | [`arch/mods.md`](./arch/mods.md) | [ADR-0013](./adr/0013-mod-api-v1.md)・[ADR-0014](./adr/0014-official-mod-catalog.md)・[ADR-0017](./adr/0017-library-mods-and-dependency-resolution.md) |
| Mod の依存解決と公開 API（版の文法・解決の手順・受入テストベクタ） | [`arch/mods-dependency.md`](./arch/mods-dependency.md) | [`research/mod-spec-parity_RESEARCH.md`](./research/mod-spec-parity_RESEARCH.md)・[ADR-0017](./adr/0017-library-mods-and-dependency-resolution.md) |
| Mod の配布カタログと導入・更新（検証・同意・戻し方） | [`arch/mods-catalog.md`](./arch/mods-catalog.md) | [ADR-0014](./adr/0014-official-mod-catalog.md)・[ADR-0012](./adr/0012-two-tier-mod-trust.md) |
| 操作系（入力モデル） | [`arch/input.md`](./arch/input.md) | [`research/mojolauncher-input_RESEARCH.md`](./research/mojolauncher-input_RESEARCH.md)、[`research/minecraft-controls_RESEARCH.md`](./research/minecraft-controls_RESEARCH.md)、ADR-0003・ADR-0004 |
| コントロールマップ編集画面・デモ（試作） | [`arch/controlmap.md`](./arch/controlmap.md) | [`../sandbox/controlmap.html`](../sandbox/controlmap.html) |
| 画面の構成（タイトル・ポーズ・設定・Essential） | [`arch/screens.yml`](./arch/screens.yml)（索引）・[`arch/content/`](./arch/content/pack.json)（パック本体・機械可読）と [`arch/screens.md`](./arch/screens.md) | [ADR-0006](./adr/0006-minecraft-12111-screens-and-essential-menus.md)、[`research/`](./research/README.md) |
| ゲーム全体の設定の保存と型 | [`arch/settings.md`](./arch/settings.md) | [ADR-0005](./adr/0005-settings-and-menu-before-game.md)、[ADR-0009](./adr/0009-storage-keys-and-versioning.md) |
| 文言・翻訳の持ち方 | [`arch/i18n.md`](./arch/i18n.md) | [ADR-0010](./adr/0010-i18n-inline-labels-with-registry.md) |
| どう作るか（構成・責務・環境） | [`arch/architecture.md`](./arch/architecture.md) | [`ops/`](./ops/index.md) |
| なぜそう決めたか | [`adr/`](./adr/README.md) | [`research/`](./research/README.md) |
| 何を調べたか | [`research/`](./research/README.md) | [`adr/`](./adr/README.md) |
| 見つけた問題・計画との差分 | [`audit/`](./audit/index.md) | [`task-list.md`](./task-list.md) |
| 受け取った原本（改変しない） | [`uploads/`](./uploads/README.md) | 評価は [`research/`](./research/README.md) |
| 手順（デプロイ・設定・検証） | [`ops/`](./ops/index.md) | — |

**迷ったときの原則**: 仕様は `arch/`、理由は `adr/`、根拠（出典・数値）は `research/`、進捗は `task-list.md` に置きます。
同じ説明が必要なときは、正本へリンクして 1 行で要約します。

## 2. 読む順（はじめて触る場合）

1. [`../README.md`](../README.md) — 何のプロジェクトか、セットアップ、デモ
2. この文書 — どの文書が何の正本か
3. [`arch/product.md`](./arch/product.md) — 目的・最初のマイルストーン・非目標・用語
4. [`task-list.md`](./task-list.md) — いま何をするか
5. [`arch/input.md`](./arch/input.md) — 操作系の仕様（このプロジェクトの中心）
6. [`arch/screens.md`](./arch/screens.md) — タイトル・ポーズ・設定画面の仕様（いま作っているところ）
7. [`arch/settings.md`](./arch/settings.md) — 設定の保存と型
8. [`adr/README.md`](./adr/README.md) — 判断の一覧

## 3. 決めごとを変えるときの順序

1. **判断が変わるなら ADR を追加**する（古い ADR は消さずに `superseded by` を付ける）
2. [`arch/`](./arch/README.md) を直す
3. 実装する（[`task-list.md`](./task-list.md) にタスクとして登録してから）
4. `task-list.md` に証拠（コマンド結果・コミット SHA・成果物）を書く
5. 索引（この文書と各ディレクトリの README）を同じ変更で更新する

## 4. 置き場所

| 場所 | 内容 |
| :--- | :--- |
| [`task-list.md`](./task-list.md) | 進捗の唯一の正本。タスク・状態・証拠 |
| [`arch/`](./arch/README.md) | 何を作るか（[product.md](./arch/product.md)）、設定とメニュー（[settings.md](./arch/settings.md)）、操作系（[input.md](./arch/input.md)・[controlmap.md](./arch/controlmap.md)）、どう作るか（[architecture.md](./arch/architecture.md)） |
| [`adr/`](./adr/README.md) | 設計判断を番号順に記録（[ADR-0001](./adr/0001-touch-controls-as-input-mapping.md) 以降） |
| [`research/`](./research/README.md) | 調査結果と採否の記録（[MojoLauncher の入力層](./research/mojolauncher-input_RESEARCH.md)、[Minecraft の操作方法](./research/minecraft-controls_RESEARCH.md)、[受領した Mod 仕様の評価](./research/modding-spec-review_RESEARCH.md)） |
| [`planning/`](./planning/README.md) | 計画書の作り方と [`_TEMPLATE.md`](./planning/_TEMPLATE.md)。メニューの完全再現の計画は [`planning/MENU_FIDELITY_PLAN.md`](./planning/MENU_FIDELITY_PLAN.md)。初期設定の記録は [`planning/INIT_PLAN.md`](./planning/INIT_PLAN.md) と [`planning/INIT_STATE.md`](./planning/INIT_STATE.md) |
| [`audit/`](./audit/index.md) | 発見した問題・差分・品質の記録 |
| [`uploads/`](./uploads/README.md) | 利用者・外部から受け取った原本。**改変しない**（採否は `research/` と `adr/`） |
| [`ops/`](./ops/index.md) | 品質ゲート・CI・Dependabot・Git フックの運用手順 |
| [`ops/MENU_CAPTURE_KIT.md`](./ops/MENU_CAPTURE_KIT.md) | 1.21.11 のメニューを撮る手順（6 枚・GUI Scale 1・1280×720）。置き場所と名前、`bun run fidelity:shots` での確認 |
| [`ops/SELF_HOSTED.md`](./ops/SELF_HOSTED.md) | **自前のミニ PC（Docker）での配信手順**（構成の連絡待ちの項目あり。[ADR-0016](./adr/0016-self-hosted-deployment.md)） |
| [`ops/CLOUDFLARE_PAGES.md`](./ops/CLOUDFLARE_PAGES.md) | Cloudflare Pages へのデプロイ手順（**現在は使わない**。履歴） |
| [`ops/GITHUB_SETTINGS.md`](./ops/GITHUB_SETTINGS.md) | GitHub 側の設定を画面から行う手順と、`main` の ruleset 雛形 [`ops/main-ruleset.json`](./ops/main-ruleset.json) |

## 5. 用語

用語は [`arch/product.md`](./arch/product.md) §5 にまとめています（ワールド・ボクセル・チャンク・変換層・ポインタ・特殊ボタン）。
操作系だけの言い回しは [`arch/input.md`](./arch/input.md) §3 にあります。

## 6. 運用

1. 新しいタスクは [`task-list.md`](./task-list.md) に登録し、証拠（検証結果・コミット SHA・成果物）で完了を判定します。
2. 文書を追加・削除・移動したら、この索引を同じ変更で更新します。
3. 未確認の検証は PASS とせず、理由を task-list の証拠欄に残します。
4. 仕様と実物がずれたら、実物に合わせて [`arch/`](./arch/README.md) を直すか、直せない理由を ADR に残します。
5. 過去の記録（初期設定の計画・調査の途中経過）は消しません。古い場合は「いつ時点の記録か」を書き添えます。
