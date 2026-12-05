# 受領仕様 GAME-MOD-SPEC-001 の評価

> 原本: [`../uploads/threejs_modding_spec.md`](../uploads/threejs_modding_spec.md)（文書ID `GAME-MOD-SPEC-001`、版 1.0.0-draft、2026-11-30 受領）
> 採否の決定: [ADR-0012](../adr/0012-two-tier-mod-trust.md)
> こちらの現行仕様: [`../arch/mods.md`](../arch/mods.md)、[ADR-0007](../adr/0007-mod-ready-core.md)、[ADR-0011](../adr/0011-mods-provide-own-ui.md)

## 1. 何をしたか

利用者が作成した Mod システム仕様（Three.js + TypeScript のブラウザゲーム向け）を受け取り、
こちらの既存の決定と突き合わせて、**採用・却下・保留**を分けました。原本は改変せず `docs/uploads/` に置いています。

## 2. 仕様書の要約

- **前提**: Mod は第三者製で**既定では信頼しない**。ゲーム本体（Three.js + TypeScript + Vite）と Mod を分離し、
  Mod は公開 API だけを使う。
- **隔離**: Mod 1 つにつき Dedicated Worker + QuickJS WASM を 1 つ。メインスレッドでは Mod コードを動かさない。
  API 呼び出しは `postMessage` の RPC（Zod で検証、requestId / sessionId、レート制限）。
- **配布**: ZIP ベースの `.gmod`。パストラバーサル・zip bomb・シンボリックリンクを拒否し、サイズ上限を設ける。
- **権限**: `permissions` は要求であり、利用者が許可したものだけ有効。既定拒否、ワイルドカードなし。
- **UI**: **宣言型コンポーネントツリーのみ**（Text / Image / Button / Slider / Toggle / List / Panel）。
  **HTML・任意 DOM・任意 CSS・外部 URL の埋め込みは禁止**（§1.3・§10.9）。
- **上書き**: 同一 ID の重複登録はエラー。**他 Mod の名前空間の上書きは禁止**で、上書きは将来の Override API 待ち（§5.3）。
- **範囲外**: マルチプレイ、ネイティブコード、任意ネットワーク・ファイル・シェーダー。
- **未確定**: Entity / World / Item / UI の具体的な定義項目は「ゲーム本体側で確定する」（§21）。

## 3. こちらの前提（突き合わせの基準）

| 主題 | こちらの決定 |
| :--- | :--- |
| 3D | **Babylon.js**（`@babylonjs/core` 9.38。AGENTS.md §6.1） |
| 信頼モデル | 利用者が**明示的に入れた** Mod だけを同一オリジンで動かす（[ADR-0007](../adr/0007-mod-ready-core.md) 決定 9）。サンドボックスは範囲外（決定 10） |
| Mod の UI | **独自 UI を持てる**（Sodium 型。画面まるごと。[ADR-0011](../adr/0011-mods-provide-own-ui.md)） |
| 画面 | パックの YAML → `compileScreen`（[ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)） |
| 保存 | `cubicworld:settings` / `cubicworld:layout` の 2 キー（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)） |
| 文言 | インライン既定＋ `i18n` レジストリ（[ADR-0010](../adr/0010-i18n-inline-labels-with-registry.md)） |

## 4. そのままは採用できない理由（3 点）

### 4.1 3D が Three.js（§3）

こちらは Babylon.js で進めています。仕様書の Three.js 固有の記述（`GLTFLoader`、`Object3D`、`WebGLRenderer`）は
**そのままは使えません**。ただし「Mod に 3D オブジェクトを渡さない」という方針（§2・§10.8）は
Babylon.js でも同じように成立するので、**方針は採用し、固有名詞だけ読み替えます**。

### 4.2 独自 UI が禁止されている（§1.3・§10.9・§5.3）— こちらの目的と正面衝突

- §10.9 は UI を**宣言型コンポーネントツリーだけ**に限定し、HTML / 任意 DOM / 任意 CSS を禁止しています。
- §1.3 も「Mod による任意 HTML/DOM/CSS 挿入」を初期リリースの対象外にしています。
- §5.3 は「同一 ID の重複登録はエラー。上書きは将来の Override API 待ち」としており、**既存画面の差し替えもできません**。

Sodium は「Video Settings の遷移先を自前の画面に差し替え、独自のウィジェット群で描く」Mod です。
利用者が求めたのはこの形（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）で、**この仕様書の範囲では作れません**。
これは仕様書の欠陥ではなく、**想定している信頼モデルが違う**ためです（未信頼 Mod を安全に動かすための制約）。

### 4.3 すべての Mod をサンドボックスに置く（§2.6・§7）

メインスレッドで Mod コードを動かさない、という原則は未信頼 Mod には正しいのですが、
**React のコンポーネントを Mod から受け取って描く**ことはできません（QuickJS の中に UI の実行環境が無い）。
また Fabric の Mod は「利用者が入れたコードを信頼して動かす」モデルで、こちらの目標
「Minecraft (Fabric) と同程度に Mod で拡張できる」（[ADR-0007](../adr/0007-mod-ready-core.md)）とも違います。

## 5. 採用する（取り込む価値がある）

| 取り込むもの | 仕様書の節 | 反映先 | 理由 |
| :--- | :--- | :--- | :--- |
| Manifest の互換性情報（`schema_version` / `game_compatibility` / `api_compatibility` / `load_after` / `mod_type`） | §5.4・§12 | [`arch/mods.md`](../arch/mods.md) §3.1 | ゲーム版と API 版を**別々に**判定する考え方が正しい。`api: 1` を `api_compatibility` に一本化した |
| ZIP の安全な展開（絶対パス・`..`・シンボリックリンク・暗号化 ZIP・上限） | §5.5 | `mods.md` §3.2（新設） | フォルダ取り込みだけでも ZIP を受ける以上、同じ攻撃面がある |
| 権限は**既定拒否**・ワイルドカードなし・未知の権限名は拒否 | §8.1 | `mods.md` §10 | こちらの表は一部を「許可」にしていた。既定拒否に寄せる |
| ライフサイクルを状態として持つ（`failed` / `disabled` / `quarantined`）と `onDisable` / `onUnload` | §6・§10.2 | `mods.md` §4・§11 | こちらの 4 段階は「起動」だけで、停止と隔離の状態が無い |
| レート制限・タイムアウトの初期値（1 イベント 4ms/50ms、API 120 回/秒、未完了 RPC 32 件など） | §7.4 | `mods.md` §12（数値として） | 「重い Mod でゲームが止まらない」を数値で決める。実測で調整する前提も明記されている |
| エラーコード（`PERMISSION_DENIED` など 11 個） | §9.2 | `mods.md` §11 | 失敗の理由を Mod 画面とログで同じ語彙にする |
| Mod Manager の必須項目（一覧・有効/無効・権限・依存エラー・ログ・設定・削除時のデータ保持） | §17 | タスク T19 | こちらの T19 に足りない項目（削除時のデータ保持、依存エラーの表示）がある |
| テスト要件（Unit / Integration / Security） | §18 | タスク T18・T19 | 特に「`../` を含むパス」「未知の権限」「アンロード後に購読が残らない」 |
| 「ゲーム固有のモデルが決まるまで API を約束しない」 | §21 | `mods.md` §15 | こちらの「推測で埋めない」と同じ方針。Entity / World API は書かない |

## 6. 却下する

| 却下するもの | 理由 |
| :--- | :--- |
| Three.js を前提にすること（§3） | こちらは Babylon.js。固有名詞の読み替えで対応する（方針は採用） |
| 宣言型 UI だけにする（§10.9） | Sodium 型の独自 UI が作れない。[ADR-0011](../adr/0011-mods-provide-own-ui.md) を維持する |
| 既存画面・他 Mod の ID の上書き禁止（§5.3） | 「Video Settings を自前画面に差し替える」ができない。上書きは**明示的な権限（`screen.replace`）と承認**で許可する |
| すべての Mod を QuickJS + Worker に置く（§2.6・§7） | 信頼済み Mod の独自 UI と両立しない。**層を分ける**（[ADR-0012](../adr/0012-two-tier-mod-trust.md)） |

## 7. 保留（後続で扱う）

| 保留するもの | 扱い |
| :--- | :--- |
| QuickJS WASM + Dedicated Worker のサンドボックス | **第 2 層（未信頼パック）**として T20。**配布は公式のみ**と決めたので v1 では不要（[ADR-0014](../adr/0014-official-mod-catalog.md)）。利用者投稿の配布を受けるときに再開し、仕様書の §7・§9 が出発点になる |
| `.gmod` 形式と SDK / CLI（`@game/mod-sdk`・`@game/mod-cli`） | 保留のまま。配布を広げるとき。v1 はフォルダ（`pack.json` / `mod.json`）で足りる |
| 保存先を IndexedDB にする（§15） | **採用**（[ADR-0015](../adr/0015-storage-in-indexeddb.md)）。キーと版の持ち方は [ADR-0009](../adr/0009-storage-keys-and-versioning.md) のまま |
| 署名・配布レジストリ（§5.5 の末尾） | 保留のまま。v1 の配布は公式カタログ 1 経路で、SHA-256 は破損検出だけに使う（[ADR-0014](../adr/0014-official-mod-catalog.md)）。署名・審査は投稿を受けるときに別 ADR |
| Entity / World / Item API（§10.5〜10.7） | **ワールド仕様を先に書くと決定**（T22 → T23）。§21 と同じ結論 |

## 8. 仕様書の注意点（事実として記録）

- **§2.6 と §10.9 は内部で整合**しています（UI は宣言型、コードは Worker）。矛盾しているのは**こちらの目的との間**です。
- **§7.4 の Watchdog** は「別スレッド相当のメインスレッドタイマーから Worker を停止」とありますが、ブラウザで実行中の
  Worker を止める手段は `terminate()` だけです。QuickJS の割り込みは Worker 内で回す必要があり、
  「Hard Timeout 50ms」はブラウザのスケジューリング遅延を含む**目安**になります（仕様書も「完全なリアルタイム保証ではない」と明記）。
- **§5.4 の `api_compatibility: "^1.0.0"`** とこちらの `api: 1` は表現が違います。SemVer range に寄せます。
- **§17 の「Mod 設定」** をゲーム UI で編集させるには、Mod の設定スキーマをホストが描く必要があり、
  宣言型 UI の範囲が実質的に広がります（`mod.config.define(schema)` のスキーマ語彙を決める必要がある）。
- **§21 が「Entity / World は未確定」**と明言しているため、こちらの未確定のワールド仕様と衝突しません。
  むしろ「能力が存在する場合にのみ公開する」という書き方は、こちらの `status: 保留` の考え方と一致します。

## 9. 結論

**そのまま採用はできないが、約 6 割は取り込む価値がある**。取り込むのは
「互換性の判定」「パッケージの安全性」「権限の既定拒否」「状態と隔離」「数値の上限」「エラー語彙」「Mod Manager の項目」で、
これは信頼モデルに関係なく正しい規定です。

一方で「宣言型 UI だけ」「上書き禁止」「全 Mod をサンドボックス」は、利用者が求めた Sodium 型の独自 UI と両立しません。
そこで **Mod を 2 層（信頼済み Mod / サンドボックスパック）に分け**、v1 は信頼済み Mod だけを作り、
この仕様書は**第 2 層の設計図**として残します（[ADR-0012](../adr/0012-two-tier-mod-trust.md)）。
