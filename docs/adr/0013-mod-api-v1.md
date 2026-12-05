# ADR-0013: Mod API v1 を固める（Manifest・ID・ライフサイクル・権限・画面・保存）

**Date**: 2026-11-30
**Status**: accepted
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)・[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md)・[ADR-0009](./0009-storage-keys-and-versioning.md)・[ADR-0010](./0010-i18n-inline-labels-with-registry.md)・[ADR-0011](./0011-mods-provide-own-ui.md)・[ADR-0012](./0012-two-tier-mod-trust.md)

## Context

Mod の仕様は ADR-0007 以降、**決めた順に積み上げて**きました（v1 の枠組み、画面のコンパイル、保存、文言、
独自 UI、受領仕様の採否）。積み上げの結果、次の**未決と食い違い**が残っていました。

- Manifest が `api: 1`（整数）と `api_compatibility`（SemVer）の 2 通りで書かれている。
- `optional` が配列（版の範囲を持てない）で、`depends` と形が違う。
- ライフサイクルが「load → preInit → init → ready」で、Mod 作者が見るフック名（`onLoad` など）と対応していない。
- 権限の語彙に、独自画面の入口（既存画面にボタンを足す）と翻訳の上書きが無い。
- `LayoutOverride` の形が決まっていない（ADR-0009 で「中身は未決」と書いた）。
- 独自画面をどこから開くかが決まっていない。

利用者から「仕様を固めてください」と指示があったため、**v1 の範囲で未決を全部決めて凍結**します。

## Decision

1. **ID の規則を確定する。** `namespace` は英小文字で始まり `[a-z0-9_.-]` の 2〜32 文字（`.` の連続と末尾の `.` は禁止）、
   `path` は `[a-z0-9_]` を `_` で区切り `/` `.` `-` で階層を表す 1〜64 文字。`cubicworld` はコア専用、
   `core`・`minecraft`・`vanilla` は予約。**大文字は使わない**。
2. **Manifest は `api_compatibility` に一本化する。** `api: 1` は廃止し、`schema_version: 1`（manifest 自身の形式）と
   `api_compatibility: "^1.0.0"`（API の版）を持たせる。`optional` も `depends` と同じ**版の範囲つきの map**にする。
   `intercepts`（変換器を使うイベントの宣言）を足す。知らないフィールドは拒否する。
   内蔵パック（`content/pack.json`）も同じ形にする（`mod_type: "data"`）。
3. **ライフサイクルは 5 段階と 4 フックにする。** 内部の段階は
   `検証 → 登録（ステージング）→ 確定 → 接続 → 稼働`、Mod が見るのは `onLoad`（登録のみ）・`onEnable`（購読と配線）・
   `onDisable`（解除）・`onUnload`（アンインストール時の後始末）。各フックは 1 Mod につき 1 回だけ。
   （ADR-0007 決定 5 の 4 段階を、作者から見える名前と停止側の状態を含めて精緻化したもの。
   登録をステージングして巻き戻すという骨格は変えない。）
4. **権限の語彙を確定し、既定をすべて拒否にする。**
   `settings.define` / `settings.write` / `settings.override` / `widget.register` / `ui.custom` /
   `screen.extend` / `screen.replace` / `events.subscribe` / `events.intercept` / `storage` / `assets.read` /
   `audio.play` / `i18n.override`。`network` と `files` は**許可の口を作らない**（常に拒否）。
   未知の権限名は拒否、ワイルドカードなし。
5. **`LayoutOverride` は「結果の並び」を保存する。** `cubicworld:layout` に
   `{ "version": 1, "overrides": { "<screenId>": { "slots": { "<slot>": ["<id>", …] }, "hidden": ["<id>", …] } } }`。
   適用順は「パック＋Mod の既定 → 変換器 → **利用者の並び**」。一覧に無い ID は既定の位置に残し、
   消えた ID は無視する。`slot`・`column`・`span` は変えない（並べ替えだけ）。
6. **独自画面の入口は 4 通り**にする。自分の `opens` / `screen.extend`（既存画面にボタン）/
   `screen.replace`（既存の入口の差し替え）/ Options の `Mods...` から開く。
7. **第 1 層の制限値は「目安」**（1 イベント 4 ms で警告・50 ms で打ち切り、API 120 回/秒、未完了 32 件、
   購読 128 件、変換器 16 件）。第 2 層（T20）で同じ値を強制する。
8. **Mod のストアは 1 Mod あたり 5 MiB**、JSON にできる値だけ、キーは `<modid>:<name>`。
9. **失敗の語彙は 11 個のエラーコード**に固定し、3 回失敗した Mod は `quarantined`（そのセッションでは再起動しない）。
10. **v1 で約束しないもの**: Entity / World の API、SDK / CLI、IndexedDB、署名と配布、第 2 層。
    ワールド仕様が決まるまで API を先に約束しない（受領仕様 §21 と同じ判断）。

## Alternatives Considered

### Alternative 1: `api: 1` のままにする

**却下**。ゲームの版と API の版を別々に判定する（受領仕様 §5.4 から採用した考え方）には、
SemVer range で書ける `api_compatibility` の方が素直。整数 1 つでは「1.3 で足した API」を表現できない。

### Alternative 2: `LayoutOverride` を差分（from / to）で持つ

**却下**。差分は適用順で結果が変わり、要素が消えたときの解釈が増える。結果の並びなら、
同じ保存からは同じ画面になり、Mod が要素を足しても利用者の並びが壊れない。

### Alternative 3: 独自画面を Mod 一覧からだけ開く

**却下**。Sodium の価値は「既存の入口（Video Settings ボタン）をそのまま自前の画面にすること」にある。
一覧からしか開けないと、利用者は 2 つの映像設定画面を持つことになる。

### Alternative 4: 権限の既定を「許可」のままにする

**却下**。第 1 層はサンドボックスではないので権限は防御にならないが、
「何をしてよいか」を利用者に見せる意味は残る。既定拒否にしておけば、新しい API を足したときに
**承認なしでできることが増えない**。

## Consequences

### Positive

- 実装（T18・T19）がこの文書だけで書ける（型・名前・既定値・上限・エラー語彙が揃っている）。
- 未決が「第 2 層（T20）」と「Entity / World API」だけになり、**v1 の約束が明確**になる。
- Manifest と権限の形が受領仕様と揃うので、第 2 層を作るときに読み替えが要らない。

### Negative

- `api: 1` を `api_compatibility` に変えたため、`content/pack.json` とゲートを直す必要がある（同じ変更で実施）。
- 権限がすべて既定拒否になったので、コアの内蔵パックも「要求する権限」を明示する必要がある
  （内蔵パックは信頼済みなので承認は要らないが、一覧には出す）。

### Risks

- **フック名の変更で混乱**: ADR-0007 に「preInit / init」と書いてある。→ ADR-0007 は残し、
  ADR-0013 が精緻化したことを両方に明記する（実装はこの文書に従う）。
- **目安の数値が形骸化**: 第 1 層で強制しないため、重い Mod がゲームを止めうる。→ 計測値は Mod 画面に出す
  （どの Mod が 1 フレームに何 ms 使ったか）。問題が出た Mod は利用者が無効化できる。

## Related

- 仕様（正本）: [`../arch/mods.md`](../arch/mods.md)（§2 ID・§3 Manifest・§4 ライフサイクル・§7 画面・§9 保存・§10 権限・§11 失敗）
- 保存のキーと版: [ADR-0009](./0009-storage-keys-and-versioning.md)
- 文言: [`../arch/i18n.md`](../arch/i18n.md)
- 受領仕様の評価: [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)
- タスク: [`../task-list.md`](../task-list.md) の T18・T19・T20
