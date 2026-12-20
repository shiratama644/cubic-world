# ADR-0017: Mod v1.1 — ライブラリ Mod（`provides`・公開 API）と依存の文法

**Date**: 2026-12-06
**Status**: accepted
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)・[ADR-0012](./0012-two-tier-mod-trust.md)・[ADR-0013](./0013-mod-api-v1.md)・[ADR-0014](./0014-official-mod-catalog.md)
**詳細仕様**: [`../arch/mods-dependency.md`](../arch/mods-dependency.md)（版の文法・解決の手順・`api`/`deps` の契約・受入テストベクタ。**コードはまだ書かない**）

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
2. **`breaks` を足す。** 「この組み合わせでは動かない」の宣言（id → 版の述語）。`depends`・`recommends`・`suggests`・`breaks` は
   **同じ「id → 版の述語」**の形にする。当たったときは **`breaks` を書いた側**を無効化する（Fabric と同じ向き。
   相互に書いていれば両方）。登録を取り消して理由を一覧に出す（全体を止めない。§11 と同じ扱い）。
3. **公開 API を `api` レジストリで配る。** `api.register(name, version, value)` で**名前と semver**をつけて公開し、
   利用側は `deps.require(name, range)` で取り出す。公開できるのは**自分の名前空間だけ**。
   ライブラリ Mod は画面も設定も持たなくてよい（`mod_type: "script"` でよい）。
4. **版の約束**: 破壊的変更はメジャーを上げる。旧メジャーは**別名 id**（例: `example_api_v2`）で併存させ、
   移行のために**メジャー 1 つ分**は残す。公開済みの名前は消さない（非推奨の印だけ付ける）。
5. **版の範囲の文法を定義する**（Fabric と同じ範囲に限定）: `*`・`1.2.3`（`=`）・`>=` `>` `<=` `<`・
   空白区切りの AND・`^1.2`・`~1.2`・`1.2.x`（演算子なしのときだけ）。
6. **表示用のメタデータを足す**: `authors`（配列。`author` は後方互換の別名）・`contact`・`custom`（名前空間つき）。
   カタログ（§18）はこれを使って作者とリンクを出す。
7. **Fabric と違うままにするもの**（意図的な差異。研究 §6 の D5〜D7・D10・D12〜D14）:
   未知フィールドの**拒否**、解決は**決定的な段階処理**（SAT にしない）、`load_after`（Fabric に無い）、
   ネストした Mod（`jars`）は見送り、Mixin 相当は無し、権限（既定拒否）と**公式配布のみ**は維持。
8. **第 2 段（利用者の指示で Fabric の語彙に寄せた）**: 任意依存は `recommends`（無い＝警告）と `suggests`（無視）、
   `environment` を足す（`server` は解決の外）、`conflicts` は受理して無視、入口は `entrypoints` の map 形
   （任意キーは警告して無視）。カタログの `requires` は `depends` に改称。

## Consequences

- **良い**: ライブラリ Mod が「名乗る・配る・壊さない・順序を言える」の 4 点で成立する（研究 §7）。
  既存の Mod 作者が Fabric の書き方（`depends` の範囲・`provides`・`breaks`）で迷わない。
- **悪い**: 解決の実装が増える（`provides` の展開・`breaks` の判定・文法のパーサ）。`task-list.md` の T31（仕様の決定）で
  規則を確定し、実装は T32 に切った。**T32 は利用者の指示があるまで着手しない**（2026-12-06 の指示: プログラムは作らず仕様を決める）。
- **注意**: 版の文法を広げすぎると「通るはずの範囲が通らない」事故になる。**Maven の範囲＋糖衣 3 種**に限定する。
- カタログの `permissions` と manifest の一致検査（T21）は、`provides` を**権限の対象にしない**（名乗りは権限ではない）。
- 解決は**決定的**（同じ入力なら同じ順序・同じ理由）。Fabric の SAT 方式は採らず、段階的な除去とトポロジカルソートにする
  （利用者に見せる理由を 1 つに絞れるため）。

## Alternatives

| 案 | 却下の理由 |
| :--- | :--- |
| ライブラリ Mod を「特別な Mod 種別」にする | 種別を増やすと、コアもカタログも分岐が増える。`provides` と `api` 登録で足りる |
| `entrypoints` の任意キー（Fabric 流）をそのまま入れる | JS では複数の入口を持つ意味が薄い。**呼ばれる側**の口（`api` レジストリ）で足りる |
| 未知フィールドを警告に緩める | 綴り間違いが黙って無視され、作者が「効かない設定」を抱える |
| ネストした Mod（`jars`）も入れる | ライブラリ Mod の成立には不要。配布が公式のみなので、同梱の利点が小さい |
