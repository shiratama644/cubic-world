# ADR-0017: Mod v1.1 — ライブラリ Mod（`provides`・公開 API）と依存の文法

**Date**: 2026-12-06
**Status**: accepted
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)・[ADR-0012](./0012-two-tier-mod-trust.md)・[ADR-0013](./0013-mod-api-v1.md)・[ADR-0014](./0014-official-mod-catalog.md)

## Context

利用者から「本家（Fabric）の Mod 仕様と違うところがある」「**ライブラリ Mod も作れるはず**」と指摘を受け、
[`../research/mod-spec-parity_RESEARCH.md`](../research/mod-spec-parity_RESEARCH.md) で `fabric.mod.json` と
Fabric Loader の解決規則を突き合わせました（計画は [`../planning/MOD_PARITY_PLAN.md`](../planning/MOD_PARITY_PLAN.md)）。

v1（[ADR-0013](./0013-mod-api-v1.md)）は **実装が無い状態で凍結**したため、次が空いていました。

1. **別名 id**（Fabric の `provides`）が無い。他の Mod は「あるはずの API」を名指しできない。
2. **他の Mod に API を配る口**が無い。`entry` 1 本とフックだけでは、ライブラリ Mod が値を公開できない。
3. **破壊的な組み合わせ**（Fabric の `breaks`）が無い。同じ API の 2 実装が同時に入ると壊れる。
4. **版の範囲の文法**が未定義（例に `^1.0.0` と書いてあるだけ）。解決の実装で解釈が割れる。

## Decision

1. **`provides` を足す。** 自分が名乗る**別名の id** の配列。依存解決では「その id を持つ Mod が居る」と同じに扱う。
   解決結果は起動時に一覧（どの id を誰が提供したか）として出せるようにする。
2. **`breaks` を足す。** 「この組み合わせでは動かない」の宣言（id → 版の述語）。`depends`・`optional`・`breaks` は
   **同じ「id → 版の述語」**の形にする。`breaks` に当たった Mod は**登録を取り消して無効化**し、理由を一覧に出す
   （全体を止めない。§11 と同じ扱い）。
3. **公開 API を `api` レジストリで配る。** `api.register(name, version, value)` で**名前と semver**をつけて公開し、
   利用側は `deps.require(name, range)` で取り出す。公開できるのは**自分の名前空間だけ**。
   ライブラリ Mod は画面も設定も持たなくてよい（`mod_type: "script"` でよい）。
4. **版の約束**: 破壊的変更はメジャーを上げる。旧メジャーは**別名 id**（例: `example_api_v2`）で併存させ、
   移行のために**メジャー 1 つ分**は残す。公開済みの名前は消さない（非推奨の印だけ付ける）。
5. **版の範囲の文法を定義する**（Fabric と同じ範囲に限定）: `*`・`1.2.3`（`=`）・`>=` `>` `<=` `<`・
   空白区切りの AND・`^1.2`・`~1.2`・`1.2.x`（演算子なしのときだけ）。
6. **表示用のメタデータを足す**: `authors`（配列。`author` は後方互換の別名）・`contact`・`custom`（名前空間つき）。
   カタログ（§18）はこれを使って作者とリンクを出す。
7. **Fabric と違うままにするもの**（意図的な差異。研究 §6 の D5・D7〜D14）:
   未知フィールドの**拒否**、任意依存は `optional` 1 種、`environment` を持たない、ネストした Mod（`jars`）は見送り、
   Mixin 相当は無し、権限（既定拒否）と**公式配布のみ**は維持。

## Consequences

- **良い**: ライブラリ Mod が「名乗る・配る・壊さない・順序を言える」の 4 点で成立する（研究 §7）。
  既存の Mod 作者が Fabric の書き方（`depends` の範囲・`provides`・`breaks`）で迷わない。
- **悪い**: 解決の実装が増える（`provides` の展開・`breaks` の否定制約・文法のパーサ）。`task-list.md` の T31 に切った。
- **注意**: 版の文法を広げすぎると「通るはずの範囲が通らない」事故になる。**Maven の範囲＋糖衣 3 種**に限定する。
- カタログの `permissions` と manifest の一致検査（T21）は、`provides` を**権限の対象にしない**（名乗りは権限ではない）。

## Alternatives

| 案 | 却下の理由 |
| :--- | :--- |
| ライブラリ Mod を「特別な Mod 種別」にする | 種別を増やすと、コアもカタログも分岐が増える。`provides` と `api` 登録で足りる |
| `entrypoints` の任意キー（Fabric 流）をそのまま入れる | JS では複数の入口を持つ意味が薄い。**呼ばれる側**の口（`api` レジストリ）で足りる |
| 未知フィールドを警告に緩める | 綴り間違いが黙って無視され、作者が「効かない設定」を抱える |
| ネストした Mod（`jars`）も入れる | ライブラリ Mod の成立には不要。配布が公式のみなので、同梱の利点が小さい |
