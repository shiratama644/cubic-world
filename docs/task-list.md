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
| T1 | 未着手 | Vite + React + Tailwind + Babylon.js と**設定ストア**を追加し、`bun run dev` で空のキャンバスが出るところまで |
| T2 | 未着手 | **ポーズ画面・Options・映像設定（表示 / 画質と性能 / 表示の好み）**を作り、スタブシーンで効き目が見えるようにする |
| T3 | 未着手 | **操作・マウス設定・キーバインド**を作り、キーを変えられるようにする |
| T16 | 未着手 | **タイトル画面・言語・アクセシビリティ**を作る |
| T17 | 未着手 | **Essential の列**（タイトル画面とポーズ画面）と Essential の設定画面を作る |
| T4 | 保留 | 配信の整備（自前のミニ PC・Docker）。**当面は WSL 上で動かして確認するため後回し**（2026-11-30 の指示） |
| T14 | 未着手 | WASD で地面に沿って移動できるようにする（キーバインドは設定ストアから読む） |
| T12 | 保留 | デモの入力を MojoLauncher 準拠へ移行する（ゲーム本体への統合時に T13 で行う） |
| T13 | 未着手 | ゲーム本体の上に画面コントロールを重ね、Esc メニューの「カスタマイズ」タブから設定できるようにする |
| T20 | 保留 | 未信頼パックのサンドボックス層（Worker + QuickJS）。**利用者投稿の配布を受けると決めたとき**に着手（[ADR-0014](./adr/0014-official-mod-catalog.md)） |
| T21 | 未着手 | **公式の配布カタログ**（Mod 画面の「配布されている Mod」タブ・権限の同意・手動更新）。配布は公式のみ |
| T22 | 未着手 | **ワールド仕様**（チャンク・ブロック ID・Entity モデル）。Mod の Entity / World API（T23）はこの後 |
| T24 | 実装中 | **1.21.11 の一次資料**。バニラのスプライトと `lang` は取得・実測済み。次は実機スクショ（利用者の撮影待ち） |
| T25 | 保留 | **画面のアノテーション**（画像 → 数値）。1.21.11 の実機スクショ待ち（撮れたら title / pause / options / options_video から） |
| T26 | 実装中 | **テーマトークン**。`theme.md` と `theme.default.json`（スプライト実測値）まで完了。実装は T1 で |
| T27 | 実装中 | **一致度チェック**（`bun run fidelity`。構造 L1・配置 L2・ピクセル L3） |
| T28 | 未着手 | **差分を潰して合格にする**（4 画面 → 全 12 画面。実測値をレポートに残す） |
| T29 | 完了 | **Mod 仕様の本家（Fabric）との突き合わせ**。差分 14 件を整理し、ライブラリ Mod の成立条件を 4 点にまとめた |
| T30 | 完了 | **Mod v1.1 の仕様**。`provides`・`breaks`・`api` レジストリ・版の範囲の文法を `mods.md` と ADR-0017 に反映 |
| T31 | 完了 | **依存解決と公開 API の仕様決定**。版の文法・解決の手順・`api`/`deps` の契約・エラーコード・受入テストベクタを文書で確定（コードは書かない） |
| T32 | 保留 | **依存解決と公開 API の実装**（利用者の指示待ち。仕様は T31 で確定済み） |

## タスク一覧

| ID | タスク | 状態 | 進捗 | 依存 | 完了条件 | 証拠 |
| :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| T0 | 初期設定（README・AGENTS.md §6・docs・Agent 設定を cubic-world 向けに整える） | 完了 | 100% | — | `bun run check` と `bun run knip` が PASS。テンプレート由来のプレースホルダが残らない | `bun run check` 10 ゲート PASS / `bun run knip` PASS（2026-11-28）。計画: [INIT_PLAN.md](./planning/INIT_PLAN.md) |
| T1 | Vite 8 + React 19 + TypeScript + Tailwind 4 + Babylon 9 の土台と**設定ストア** | 未着手 | 0% | T0（T18 のレジストリに載せる形で作る） | 依存と設定が入り、開発サーバーで空のキャンバスが表示される。設定ストアは型・既定値・保存・読込・マイグレーションを持ち、既定値／保存と読込／欠けた項目の補完／範囲の丸め／壊れた JSON／未知の `version` をテストで確かめる。**保存のキーは `cubicworld:settings` と `cubicworld:layout` の 2 つで、版は JSON の中（`version`）に持つ**（[ADR-0009](./adr/0009-storage-keys-and-versioning.md)）。項目と型は [`arch/settings.md`](./arch/settings.md)。`bun run check` / `knip` が PASS | — |
| T2 | **ポーズ画面・Options・映像設定**（Minecraft 1.21.11 の 3 区切り）とスタブシーン（地面グリッド・立方体） | 未着手 | 0% | T1 | ポーズ画面と Options が開閉し、映像設定が「表示 / 画質と性能 / 表示の好み」の 3 区切りで並ぶ（開く経路は Pointer Lock の解除を主にし、実機で確認する）／Preset を動かすと画質の項目がまとめて変わり、1 つ手で変えると Custom になる／視野・描画距離・GUI Scale を変えるとスタブシーンの見え方が変わる／`status: 保留` の項目は無効で理由が出る／happy-dom のテストと Chromium のスクリーンショットで確認。仕様は [`arch/screens.yml`](./arch/screens.yml) の `options`・`options_video`・`pause` | — |
| T3 | **操作・マウス設定・キーバインド**（Minecraft 1.21.11 と同じ並び） | 未着手 | 0% | T2 | 操作画面にマウス設定とキーバインドへの入口があり、Hold/Toggle の項目が並ぶ／マウス設定で感度と左右・上下の反転が効く／キーバインドで 11 のアクションの割り当てを変えて保存でき、既定に戻せる／`Esc`（メニュー）は変更不可／同じキーの重複は拒否される／キーは `KeyboardEvent.code` で保持し、`input.md` §4 の語彙と一致する。仕様は [`arch/screens.yml`](./arch/screens.yml) の `options_controls`・`options_controls_mouse`・`options_controls_keys` | — |
| T4 | 自前のミニ PC（Docker）への初回デプロイ | 保留 | 0% | **ゲームが遊べる状態**（当面は WSL で確認するため、配信は後回し。2026-11-30 の指示）、ミニ PC の構成の連絡（[ADR-0016](./adr/0016-self-hosted-deployment.md)） | `docker compose up -d` で起動し、公開 URL（TLS）でスタブシーンと Esc メニューが動く／`/mods/catalog.json` が同じオリジンで取れる／戻し方（1 世代前の `dist`）が文書にある。手順は [`ops/SELF_HOSTED.md`](./ops/SELF_HOSTED.md) | — |
| T5 | コントロールマップ編集デモ（`sandbox/controlmap.html`）の機能修正 | 完了 | 100% | — | デフォルト設定が現在のマップを切り替えない／マップ切り替えは「読み込み」で行う／削除ラベルが折り返さない／Export が OS の共有画面を開く／キーボードが欠けずに表示される／ボタン名が改行できる | `node --check` と happy-dom のスモーク（デフォルト設定・読み込み・削除・キー割り当て・共有）で確認。**実機での見た目は未確認** |
| T6 | キーバインドのコンボ化と「デモを実行」タブ（`sandbox/controlmap.html`） | 完了 | 100% | — | 1 ボタン = 1 コンボ（4 つ以上可）／押下は優先順位の昇順・解放は逆順／登録時の選択順を無視／Modifier は固定順ソート／Main Key を最後／同じキーの重複不可／ホイールは独立イベント／メニューの "Run demo" で押せるボタン＋入力ログ | `node --check` と happy-dom のスモーク（コンボ登録・正規化・押下/解放順・ホイール・マウスボタン・旧 4 スロット JSON の移行）で確認。**実機での見た目は未確認** |
| T7 | デモ画面の全コンポーネント対応とログウィンドウの操作性（`sandbox/controlmap.html`） | 完了 | 100% | — | ボタン／ドロワー（開閉・サブボタン）／ジョイスティック（ドラッグ・`absoluteTracking`・`forwardLock`）を実機同様に操作可能／`toggleable`・`swipeable`・`mousePassthrough`・`inGame`/`inMenus` の切り替えを反映／ログはドラッグ移動・折りたたみ・リサイズできるフローティング窓 | happy-dom のスモーク（コンポーネント操作・ログ窓の移動/折りたたみ/リサイズ・モード切替・キーコンボ）で確認。**実機での見た目は未確認** |
| T8 | デモ画面の操作感とアクセシビリティ改善（`sandbox/controlmap.html`） | 完了 | 100% | — | デモ中もエディタ画面のまま表示し、歯車の設定メニューを共用（デモ中は "Switch to menus / game" と "Exit demo"）／画面文言は英語に統一／表示倍率はエディタ準拠（`min(1, 高さ/1080)`）でデモだけ拡大しない／空白タップがクリック入力にならない（空白ドラッグ＝マウス移動）／ドロワーは押している間だけ開き、離した位置のサブボタンを確定／`mousePassthrough` は押したままマウス移動／`swipeable` は領域進入で押下・退出で解放／キーボード操作（Tab・Enter・矢印）・`aria` 属性・reduce motion | happy-dom のスモーク（設定メニュー共用・退出/切り替え・倍率・入力スコープ・マウス移動・ドロワー選択・スワイプ進入/退出・パススルー・キーボード操作・ARIA）で確認。**実機での見た目は未確認** |
| T9 | ポインタ設定（カーソル／ダイレクト）のプレビュー（`sandbox/controlmap.html`） | 完了 | 100% | — | ゲーム全体の設定である「カーソルを表示するか」を試せるパネルをデモに置く／Cursor はドラッグで相対移動するカーソルを描き、クリックはカーソル位置で起きる／Direct は触れた点がクリック位置／触れてすぐ離すと左クリック、ほぼ動かさず 400ms（150〜1000ms で変更可）で右クリック、10px を超えて動かすとマウス移動になりクリックしない／ポインタ由来のクリックは `MOUSE_LEFT` / `MOUSE_RIGHT` として通常の入力経路に流す／狭い画面では畳んで開始 | happy-dom の `pointer.mjs`（21 項目）と Chromium の実機確認（保持時間・ドラッグ・カーソル位置・タッチタップ・667×375 での重なり）で確認。**実機（スマホ実機）での確認は未実施** |
| T10 | 入力モデルのドキュメント化 | 完了 | 100% | — | ゲーム本来の操作はキーボード・マウスで、画面コントロールは変換層という前提／ポインタの 2 モードとタップ・長押し・ドラッグの判定規則／既定値（400ms・150〜1000ms・10px）／ゲーム側の実装上の注意（位置ジャンプの抑制・破壊はボタンで補う・Esc と Tab と Enter の扱い・空のマップを既定にできる）を [`arch/input.md`](./arch/input.md) に置き、[ADR-0001](./adr/0001-touch-controls-as-input-mapping.md) と [ADR-0002](./adr/0002-pointer-modes-and-click-rules.md) に判断の理由と代替案を残す | `bun run check` 10 ゲート PASS（内部リンク・Mermaid・日本語/英語を含む）。索引（[`docs/README.md`](./README.md)・[`arch/README.md`](./arch/README.md)・[`adr/README.md`](./adr/README.md)）と product.md・README を同じ変更で更新 |
| T11 | 変換層のバグ修正とジョイスティックのキー出力（`sandbox/controlmap.html`） | 完了 | 100% | — | ジョイスティックに 4 方向のキー割り当てを持たせ、倒した方向のキーを押下・離した方向を解放（斜めは同時押し、デッドゾーン 0.35、`forwardLock` は前後のみ）／キーの参照カウントを入力元ごとに持たせ、物理キーと画面ボタンで同じキーを押しても片方の解放で上がらないようにする／ホイールを含むコンボで押下と同時に他のキーが解放される不具合を修正／ドロワー確定時の押下を 160ms 保持して 1 フレームの取りこぼしを防ぐ／キー録音は Esc・Tab・Enter を記録した直後に自動停止し、キーボードだけで抜けられるようにする／デモは Shift+Esc で必ず抜けられる／サブボタン複製時とドロワー複製時のクランプ、複製座標の丸め | happy-dom の `stick.mjs`（16 項目）を含む 12 スイート全 PASS、Chromium のデモ・エディタ実機確認、`bun run check` 10 ゲート PASS |
| T12 | 入力を MojoLauncher 準拠へ移行（`sandbox/controlmap.html`） | 保留 | 0% | T11 | ポインタは Pointer Lock（デモでは in game / menus）で切り替わり、ゲーム中は相対移動＋静止 300ms で左ボタン保持（150ms 待って離すと右クリック）、メニュー中は絶対座標＋5px でドラッグ＋300ms/50px のタップ＋2 本指スクロール 6px/段／ドロワーはタップで開閉し子は自動整列／特殊ボタンはマウス 3 種とホイール 2 種だけ／修飾キーは状態として保持し全入力に付く／前方ロックでスプリントキーを押す／Cursor・Direct の設定を廃止してゲーム全体の設定「カーソルを表示する」へ置換 | — 保留の理由: 単一 HTML の試作は将来 Vite + React に置き換わる見込みのため、作り直しは統合時（T13）にまとめて行う |
| T13 | 画面コントロールをゲーム本体の上に重ねる（統合） | 未着手 | 0% | T14 以降のゲーム本体 | ゲーム本体（キーボード・マウス）が完成したあと、`sandbox/controlmap.html` の編集内容をアプリへ取り込み、ゲーム中とメニュー中で挙動が切り替わる／ゲーム内の `Esc` メニューに「カスタマイズ」タブがあり、カーソルを表示する・感度・コントロールマップをそこから編集できる／マップ編集画面の歯車は削除し、Options の「カスタマイズ」へ移す（[`arch/screens.yml`](./arch/screens.yml) の `options_customize`） | — |
| T14 | WASD 移動（地面に沿って移動・当たり判定なし） | 未着手 | 0% | T3 | キー入力でプレイヤーが移動する（人間が実機確認）／キーバインドは設定ストアから読み、カスタマイズタブで変えたキーでも動く／感度と上下反転がカメラに効く | — |
| T15 | 画面仕様の文書化（Minecraft 1.21.11 と Essential） | 完了 | 100% | — | タイトル画面・ポーズ画面・設定画面の全項目を YAML にし、型・既定値・並び順・status・verify を持つ／1.21.11 の変更（3 区切り・Preset・削除された 4 項目）を反映する／Essential の導線（タイトル画面とポーズ画面、ソーシャル・ワードローブ・ピクチャ・ホスト・設定・キーバインド）を反映する／未確認は `verify: 未確認` として残す | [`arch/screens.yml`](./arch/screens.yml)（設定 119 項目・画面 16＋Essential 10）、[`arch/screens.md`](./arch/screens.md)、[`research/minecraft-1.21.11-menus_RESEARCH.md`](./research/minecraft-1.21.11-menus_RESEARCH.md)、[`research/essential-menus_RESEARCH.md`](./research/essential-menus_RESEARCH.md)。YAML のパースと参照 id の整合を確認、`bun run check` 10 ゲート PASS（2026-11-30 に `docs/arch/content/` へ 22 ファイルに分割し、内容の整合ゲートを追加）。2026-11-28 に追加調査として `Options`・`Game_Menu` のバージョン履歴を 1.21.11〜26.4 まで通読し、後発 8 項目の切り分けと Essential 1.5.2 の対応を確定。2026-11-30 に利用者の実行画面（ポーズ画面・Options）で FOV の位置・難易度のボタンの場所・See-Through Leaves と Weather Effect Radius の存在・Essential の列の左右を確定（項目レベルの未確認 0 件）。2026-11-30 に Essential のソース（SparkUniverse/Essential-Mod）で列の寸法と並びを確認し、wiki の表で映像設定の 3 区切りの中身を確定、MojoLauncher は Minecraft のソースを含まないことを確認（未確認 0 件）。2026-11-30 に配置（`columns` / `fill` / `slot` / `span`）を文章からデータへ移し、実行時の `ScreenSpec` へのコンパイルを [ADR-0008](./adr/0008-pack-format-compiles-to-screen-spec.md) で決めた（`title.yml` の重複 `source` も統合） |
| T16 | タイトル画面・言語・アクセシビリティ | 未着手 | 0% | T3 | タイトル画面が 2 列のボタンとアイコンで表示され、スプラッシュと版が出る／言語の切り替えが全画面に効く（文言は [`arch/i18n.md`](./arch/i18n.md) の解決順で、インラインの既定と `i18n` の共通文言が切り替わる）／辞書に無いキーでも落ちない／ハイコントラスト・揺れ・スプラッシュの表示が効く | — |
| T17 | Essential の列と設定画面 | 未着手 | 0% | T16 | タイトル画面とポーズ画面に Essential の列が出る／Essential の設定画面でローカル設定を変えられる／ホスト・ソーシャル・ワードローブ・ピクチャは無効で理由が出る | — |
| T18 | Mod 対応のコア（レジストリ・パック・ローダー・画面のコンパイル） | 未着手 | 0% | —（`screens.yml` の `build_order` では T1 より前） | 名前空間付き ID（[ADR-0013](./adr/0013-mod-api-v1.md) の規則）で 5 つのレジストリ（設定・画面・ウィジェット・キーバインド・翻訳）に登録できる／内蔵パック（`content/`）を Mod と同じ経路で読める／manifest（`schema_version`・`game_compatibility`・`api_compatibility`・`depends`・`load_after`・`intercepts`・`permissions`）を検証し、知らないフィールドを拒否する／5 段階（検証→登録→確定→接続→稼働）と `onLoad` / `onEnable` / `onDisable` / `onUnload` が動き、失敗した Mod の登録だけ巻き戻る／権限は既定拒否で、未知の権限名を拒否する／失敗した Mod があってもアプリが起動する／画面側に ID の特例が無い／**パックの YAML を `ScreenSpec` へコンパイルする変換器（`compileScreen`）があり、[ADR-0008](./adr/0008-pack-format-compiles-to-screen-spec.md) の写像と不変条件 5 つをテストで確かめている**（同じ入力なら同じ出力・ID の保存・並びの維持・`column` の範囲・知らないキーで失敗）／**独自画面（`kind: "custom"`）をマウントでき、差し替え（`replace`）で既存 ID の実体を入れ替えられ、描画中の例外はエラーバウンダリで受け止めて元の画面へ戻る**（[ADR-0011](./adr/0011-mods-provide-own-ui.md)） | [`arch/mods.md`](./arch/mods.md)、[`adr/0007-mod-ready-core.md`](./adr/0007-mod-ready-core.md)、[`adr/0008-pack-format-compiles-to-screen-spec.md`](./adr/0008-pack-format-compiles-to-screen-spec.md) |
| T20 | 未信頼パックのサンドボックス層（第 2 層） | 保留 | 0% | **利用者投稿の配布を受けると決めたとき**（[ADR-0014](./adr/0014-official-mod-catalog.md)）。第 1 層（T18・T19）と配布（T21）が前提 | 受領仕様 [GAME-MOD-SPEC-001](./uploads/threejs_modding_spec.md) に沿って、Mod 1 つにつき Worker + QuickJS WASM で動かす／宣言型 UI だけを許可する／RPC を Zod で検証し、requestId・sessionId・レート制限・タイムアウトを実装する／未信頼パックがゲーム内部・DOM・ネットワークに触れられないことをテストで示す。**v1 では作らない**（配布が公式だけなので不要。[ADR-0014](./adr/0014-official-mod-catalog.md)） | [`research/modding-spec-review_RESEARCH.md`](./research/modding-spec-review_RESEARCH.md) |
| T21 | 公式の配布カタログ（Mod 画面の「配布されている Mod」タブ） | 未着手 | 0% | T18・T19 | カタログ JSON（§18.4）を読み、名前・作者・版・対応 API・サイズ・足される画面と設定・要求する権限を出す／権限に同意しないとインストールできない／カタログの `permissions` と manifest が違えば中止する／ZIP を §3.2 の検査にかけ、`files` と `mods` に 1 トランザクションで書く／自動更新はせず「更新あり」を出す／取れないときは写しを使い、最終取得日時を出す。**配布は公式のみ**（[ADR-0014](./adr/0014-official-mod-catalog.md)） | [`arch/mods.md`](./arch/mods.md) §18（カタログ JSON は §18.4 で `schema_version: 2` に確定。`authors`・`provides`・`requires` を追加し、1 の写しも読む）、**詳細仕様は [`arch/mods-catalog.md`](./arch/mods-catalog.md)**（検証・同意・導入 9 段・更新の戻し・受入テストベクタ 36 件。2026-12-06 に仕様を確定）、[`arch/content/additions.yml`](./arch/content/additions.yml) の `options_mods` |
| T22 | ワールド仕様（チャンク・ブロック ID・Entity モデル） | 未着手 | 0% | T1 | チャンクの大きさと座標系・ブロック ID の持ち方（`namespace:path`）・Entity の状態と同期の単位が決まり、仕様書に書かれている／Mod から見える形（読み取り・書き換えのどちらを API にするか）も同じ文書で決める | [`arch/mods.md`](./arch/mods.md) §15（Entity / World API は保留） |
| T23 | Entity / World / Item API（Mod 向け） | 未着手 | 0% | T22・T18 | T22 のワールド仕様に沿って、Mod が Entity・World・Item を読み書きできる API があり、権限（既定拒否）で守られ、API の版（`api_compatibility`）に載っている | [`arch/mods.md`](./arch/mods.md) §15 |
| T24 | 1.21.11 のメニューの一次資料を集める（本文・画像・アセット） | 実装中 | 60% | — | 対象ページ（Options・Game Menu・Title Screen・Video Settings など）の本文を `research/menu-1.21.11-sources_RESEARCH.md` に出典（版・取得日・URL）つきで整理する／GUI の画像を 4 画面ぶん以上 `research-assets/1.21.11/` に集め、各画像のメタデータ（版・GUI Scale・画面サイズ・取得元）を JSON に残す／**画像は Git に入れない** | [`planning/MENU_FIDELITY_PLAN.md`](./planning/MENU_FIDELITY_PLAN.md) §10.1・§10.2  取得物と実測値は [`research/menu-1.21.11-sources_RESEARCH.md`](./research/menu-1.21.11-sources_RESEARCH.md)（スプライト・lang は 1.21.11 ブランチ commit `0c2358f`、2026-11-30。実機スクショは未取得） |
| T25 | 画面のアノテーション（画像 → 数値） | 保留 | 0% | T24 | title / pause / options / options_video の 4 画面について、要素 id・矩形（vp）・色・文字・状態を `docs/arch/annotations/1.21.11/<screen>.json` に書き、スキーマ検証が通る／値の根拠（画像のファイル名と座標）が JSON に残る | 同上 §10.3  **ブロック**: 1.21.11 の実機スクショ（GUI Scale 1）が未取得。撮影手順は計画書 §10.2.3 |
| T26 | 見た目のテーマトークンと既定ウィジェット | 実装中 | 30% | T1・T25 | 色・余白・枠・行高・フォント・9-slice の境界がトークン（`--cw-*`）に集約され、既定テーマの値がアノテーションと一致する／Mod が「トークンの上書き」「ウィジェットの差し替え」「画面まるごと（`kind: "custom"`）」の 3 段階で変えられる | [`arch/mods.md`](./arch/mods.md) §7.5・[ADR-0011](./adr/0011-mods-provide-own-ui.md)  トークン一覧と既定値は [`arch/theme.md`](./arch/theme.md)・[`arch/theme.default.json`](./arch/theme.default.json)（1.21.11 のスプライト実測） |
| T27 | 一致度チェック（`bun run fidelity`） | 実装中 | 90% | T25・T26 | L1（構造: 要素の集合・順序・slot）が CI で回る／L2（配置: 矩形の ±2vp）と L3（ピクセル差分 5% 以下、文字マスク後）が手元で回る／画像やブラウザが無い環境では「スキップした理由」を出して失敗にしない／レポートを `docs/research/menu-fidelity_REPORT.md` に出す | 同上 §10.4 |
| T28 | 差分を潰して合格にする（4 画面 → 全 12 画面） | 未着手 | 0% | T27 | 4 画面が L1 100%・L2 ±2vp・L3 5% 以下になり、実測値がレポートに残る／残りの画面へ広げる手順が文書になっている | 同上 §5 |
| T29 | Mod 仕様の本家（Fabric）との突き合わせ | 完了 | 100% | — | `fabric.mod.json` の全フィールドと解決規則を一次資料で確認し、差分表（重大度つき）とライブラリ Mod の成立条件を書く | [`research/mod-spec-parity_RESEARCH.md`](./research/mod-spec-parity_RESEARCH.md)（fabric-loader `cb9523bc` を読んだ）/ 計画 [`planning/MOD_PARITY_PLAN.md`](./planning/MOD_PARITY_PLAN.md) |
| T30 | Mod v1.1（ライブラリ Mod・`provides`・`breaks`・版の文法） | 完了 | 100% | T29 | 差分のうち A・B の 6 件を仕様へ反映。意図的な差異（権限・公式配布・未知フィールドの拒否・JS）が理由つきで残る | [`arch/mods.md`](./arch/mods.md)（§3.1・§3.4・§4・§5・§12.1・§15）、[ADR-0017](./adr/0017-library-mods-and-dependency-resolution.md) |
| T31 | 依存解決と公開 API の仕様決定 | 完了 | 100% | T30 | `provides` の展開・`breaks` の向き・版の述語の文法と評価・`api`/`deps` の契約・失敗時のコードが、**実装を見ずに 1 つに決まる**。受入テストベクタ（範囲 27・解決 12・API 9）がある | [`arch/mods-dependency.md`](./arch/mods-dependency.md)（§2・§3・§4・§5・§6・§7） |
| T32 | 依存解決と公開 API の実装 | 保留 | 0% | T31 | `provides` の展開・`breaks` の否定・版の述語パーサ・`api`/`deps` の 4 つが動き、自己検査で「ライブラリ Mod を 1 つ入れて利用側から使える」ことを示す | [`arch/mods-dependency.md`](./arch/mods-dependency.md) §7 の表がそのまま試験になる |
| T19 | Mod の管理画面・導入経路・並び替え | 未着手 | 0% | T18 | Mod 画面で一覧・有効化・無効化・権限・ログ・並び替えができる／フォルダから追加できる／**独自画面を持つ Mod を有効化・無効化すると、差し替えた画面が元に戻る**／一覧に**層（信頼済み / サンドボックス）**と権限の状態が出る／削除時に「Mod だけ削除 / データも削除」を選べる／並びの変更が `cubicworld:layout` に**結果の並び**として保存され（§7.4）、内蔵パックの既定より優先される／既存画面への入口の追加（`screen.extend`）と差し替え（`screen.replace`）が承認制で動く | [`arch/screens.yml`](./arch/screens.yml) の `additions.options_mods`、[`arch/mods.md`](./arch/mods.md) §7・§10・§13 |
