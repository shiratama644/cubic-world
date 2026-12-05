# ADR-0012: Mod を 2 層（信頼済み Mod / サンドボックスパック）に分け、受領仕様は第 2 層の設計図にする

**Date**: 2026-11-30
**Status**: superseded by [ADR-0014](./0014-official-mod-catalog.md)（決定 1・6。配布が公式だけになったため層は 1 つ。**決定 2〜5 は有効**）
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)（決定 9・10: 信頼モデルと範囲外）、[ADR-0011](./0011-mods-provide-own-ui.md)（独自 UI）、受領仕様 [GAME-MOD-SPEC-001](../uploads/threejs_modding_spec.md)（評価: [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)）

## Context

利用者が、Three.js + TypeScript のブラウザゲーム向け Mod システム仕様（`GAME-MOD-SPEC-001`、版 1.0.0-draft）を作成し、
「この仕様書でよいかを判断してほしい」と提示しました。原本は [`../uploads/`](../uploads/README.md) に置いています。

仕様書の前提はこうです。

- Mod は**第三者製で信頼しない**。Mod 1 つにつき Dedicated Worker + QuickJS WASM で隔離する。
- UI は**宣言型コンポーネントツリーのみ**。HTML / 任意 DOM / 任意 CSS は禁止。
- 既存 ID や他 Mod の名前空間の**上書きは禁止**。

一方、こちらの決定はこうです。

- Mod は**利用者が明示的に入れたもの**を同一オリジンで動かす（[ADR-0007](./0007-mod-ready-core.md) 決定 9）。
- Mod は **Sodium 型の独自 UI**（画面まるごと）を持てる（[ADR-0011](./0011-mods-provide-own-ui.md)）。
- 3D は **Babylon.js**（Three.js ではない）。

**正面から衝突する点が 3 つ**あります（Three.js / 宣言型 UI のみ / 全 Mod のサンドボックス）。
とくに「宣言型 UI のみ」「上書き禁止」は、利用者が直前に求めた「Sodium のように独自の UI を提供できる」を**否定します**。

## Decision

1. **Mod を 2 層に分ける。** どちらも同じレジストリ（設定・画面・ウィジェット・キーバインド・翻訳）に登録する。

   | 層 | 何を許すか | 実行 | 信頼 | 期 |
   | :--- | :--- | :--- | :--- | :--- |
   | **第 1 層: 信頼済み Mod** | コード・独自 UI・コア画面の差し替え | メインスレッド（同一オリジン） | 利用者が明示的に入れたものを信頼 | **v1（T18・T19）** |
   | **第 2 層: サンドボックスパック** | データと宣言型 UI のみ | Dedicated Worker + QuickJS WASM | 既定で信頼しない | 後続（T20） |

   Fabric と同程度の拡張（利用者・利用者の友人が作る Mod）は第 1 層、配布された未信頼のパックを安全に動かすのは第 2 層です。
   **Sodium 型の UI は第 1 層でしか作れません**（QuickJS の中に UI 実行環境が無いため）。

2. **3D は Babylon.js のまま**。受領仕様の Three.js 固有の記述は「Mod に 3D オブジェクトを渡さない」という
   **方針だけ**を取り込み、固有名詞は読み替える。

3. **受領仕様の次の規定は、層を問わず取り込む**（信頼モデルと独立に正しい）。
   - Manifest の互換性情報（`schema_version` / `game_compatibility` / `api_compatibility` / `load_after` / `mod_type`）。
   - パッケージの安全性（絶対パス・`..`・シンボリックリンク・暗号化 ZIP・展開量と圧縮率の上限）。
   - 権限は**既定拒否**、ワイルドカードなし、未知の権限名は拒否。
   - ライフサイクルの状態（`failed` / `disabled` / `quarantined`）と `onDisable` / `onUnload`。
   - レート制限・タイムアウトの初期値（実測で調整する前提も含む）。
   - エラーコードの語彙、Mod Manager の必須項目、テスト要件。

4. **独自 UI（[ADR-0011](./0011-mods-provide-own-ui.md)）を維持する。** 第 2 層では提供しない
   （提供できない）。これは**矛盾ではなく層の違い**であり、UI の有無で層を見分けられるようにする
   （Mod 画面に層を表示する）。

5. **上書き（`replace`）は明示的な権限で許可する。** 受領仕様は上書きを禁止しているが、
   第 1 層では「Video Settings を自前画面に差し替える」ことが目的なので、
   `screen.replace`（既定拒否・承認制）で許可する。第 2 層では許可しない。

6. **第 2 層は v1 で作らない。** タスク T20 として登録し、着手条件を「第 1 層の API が固まり、
   ワールド仕様と Entity モデルが決まったとき」とする。受領仕様は第 2 層の**設計の出発点**として保持する。

## Alternatives Considered

### Alternative 1: 受領仕様を全面的に採用する

**却下**。Sodium 型の独自 UI が作れなくなり、利用者の目的（独自 UI）を満たせない。
Babylon.js を捨てて Three.js に移す必要も生じる（移す理由が無い）。

### Alternative 2: 受領仕様を全面的に却下する

**却下**。互換性の判定、パッケージの安全性、権限の既定拒否、状態と隔離、数値の上限、エラー語彙は
こちらの仕様より**明確に良い**。信頼モデルが違っても、これらの規定はそのまま使える。

### Alternative 3: サンドボックスを作らず、すべて信頼済み Mod にする

**却下（今は）**。配布された未信頼のパックを動かす道が無くなる。第 2 層の設計を捨てる必要はなく、
後から足せる（同じレジストリに RPC 越しに登録する形になる）。

### Alternative 4: 2 層を同時に作る

**却下**。サンドボックス（QuickJS WASM・Worker・RPC プロトコル・レート制限）は実装量が大きく、
ゲーム本体がまだ無い段階で作ると、必要な API が固まる前に膨らむ。**第 1 層で API を固めてから**作る。

## Consequences

### Positive

- 利用者の目的（Sodium 型の独自 UI）を満たしつつ、受領仕様の安全策を取り込める。
- 2 層の違いが「信頼できるか」だけで説明できる（利用者にとって分かりやすい）。
- 第 2 層の設計が既に文書化されているので、後から作るときに方針をやり直さなくてよい。

### Negative

- 層が 2 つあるため、Mod 画面・権限画面・ログで「どちらの層か」を常に示す必要がある。
- 第 1 層の Mod は**ゲームと同じ権限で動く**（サンドボックスではない）。利用者への注意書きが要る
  （Mod 画面で「この Mod はゲームと同じ権限で動きます」と表示する）。

### Risks

- **第 2 層をいつまでも作らない**: 受領仕様が「実装されない設計図」になる。→ T20 としてタスクに残し、
  配布機能を作る時点で必ず必要になることを明記する。
- **第 1 層の権限が形骸化する**: 同一オリジンで動く以上、権限は「事故防止」であって「防御」ではない。
  → 権限画面の文言を「何ができるか」で書き、防御と誤解させない。

## Related

- 受領仕様の評価: [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)
- 原本: [`../uploads/threejs_modding_spec.md`](../uploads/threejs_modding_spec.md)
- Mod の仕様: [`../arch/mods.md`](../arch/mods.md)
- タスク: [`../task-list.md`](../task-list.md) の T18・T19・T20
