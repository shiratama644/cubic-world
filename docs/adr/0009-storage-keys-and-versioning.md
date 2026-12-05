# ADR-0009: 保存は `cubicworld:settings` と `cubicworld:layout` に分け、版はキー名ではなく中身で持つ

**Date**: 2026-11-30
**Status**: superseded by [ADR-0015](./0015-storage-in-indexeddb.md)（保存先のみ。**キー名と版の持ち方は有効**）
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)（決定 8: 保存は名前空間ごとに分ける）、[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md)（並びの上書きはパック形式に対して行う）

## Context

保存の名前が**3 通りに割れていました**。

| 書いてある場所 | キー |
| :--- | :--- |
| [`arch/content/storage.yml`](../arch/content/storage.yml)・[`arch/settings.md`](../arch/settings.md) §2 | `cubic-world.settings.v1` |
| [`arch/mods.md`](../arch/mods.md) §9 | `cubicworld:settings`、`<modid>:<ストア>` |
| [`arch/content/meta.yml`](../arch/content/meta.yml)・`mods.md` §7 | `cubicworld:layout` |

同じ「保存」に 3 つの綴りがあると、実装した瞬間に**片方のデータが読まれない**事故になります。
アプリ本体はまだ無く、保存されたデータも 0 件なので、**いま直せば移行コストはゼロ**です。

利用者から次の方針が示されました。

- プレフィックスは**ハイフンなしの `cubicworld`** に統一する。
- **キー名に `.v1` を含めない**。版は JSON の中の `version` で持つ（将来の更新で古いキーの削除や読み込み分岐が煩雑になるため）。
- **並び（レイアウト）と設定は別のキー**に分けたままにする。

## Decision

1. **キーは `<namespace>:<ストア>`**。コアは 2 つだけ持つ。Mod は `<modid>:<ストア>`。

   | キー | 中身 | 書く頻度 |
   | :--- | :--- | :--- |
   | `cubicworld:settings` | 設定の値（利用者が明示的に変える） | 値の確定時だけ |
   | `cubicworld:layout` | 画面の並びの上書き（並べ替え・非表示） | 並べ替えの操作時だけ |

2. **版はキー名に入れない。** JSON の `version`（整数）で持つ。
   - 版を上げるときは `version` を 1 つ増やし、`storage:migrate`（[ADR-0007](./0007-mod-ready-core.md) 決定 7）で移す。**キーは同じまま**。
   - 将来キー名そのものを変える必要が出たときは、「新しいキーを読む → 無ければ古いキーを読んで新しいキーへ書く → 古いキーを消す」を
     **1 リリースだけ**行う手順をここに残す（いまは旧キーのデータが存在しないので移行コードは書かない）。

3. **設定とレイアウトは別キーにする。** 理由は 3 つ。
   - 書き込みの頻度と契機が違う（設定は値の確定、レイアウトは並べ替え）。同じ JSON にすると、片方の書き込みで他方の破損リスクを負う。
   - 片方が壊れても、もう片方は既定値で動き続けられる（設定が読めなくても並びは保てる）。
   - 利用者が「設定は残して並びだけ初期化する」ことができる。

4. **保存の形**（エンベロープは今決める。`overrides` の中身は
   [`LayoutOverride`](../arch/mods.md) の決定に従う）。

   ```jsonc
   // cubicworld:settings
   { "version": 1, "values": { "cubicworld:graphics.fov": 70, "cubicworld:sound.master": 1 } }

   // cubicworld:layout
   { "version": 1, "overrides": { "cubicworld:options": { /* LayoutOverride。未決 */ } } }
   ```

   - `values` のキーは**名前空間付き ID をフラットに並べる**（`{ "graphics": { "fov": 70 } }` の入れ子にしない）。
     名前空間を跨いだ Mod の項目と、ID の改名・別名（[ADR-0007](./0007-mod-ready-core.md) 決定 1）を同じ扱いで保存できるため。

5. **読み込みの規則**（`storage.yml` の `rules` と同じ）。
   - 欠けた項目は既定値で埋める。範囲外の値は範囲へ丸める。
   - 知らない `version` は**読まず、上書きもしない**（新しい版のデータを壊さない）。
   - 壊れた JSON は既定値を使い、破棄したことをコンソールへ 1 行だけ出す。
   - **知らない ID も保存時に残す**（Mod を外して入れ直しても値が戻る）。

6. **保存できない環境でも動かす。** `localStorage` が使えない（プライベートモード・容量超過・無効化）ときは
   メモリ上のストアで動かし、画面に 1 回だけ知らせる。**起動を止めない**。

## Alternatives Considered

### Alternative 1: 1 つのキーに全部入れる（`cubicworld:data`）

**却下**。上記のとおり、書き込みの契機が違い、片方の破損が他方を巻き込む。分ける手間はキーが 1 つ増えるだけ。

### Alternative 2: キー名に版を入れる（`cubicworld:settings.v1`）

**却下**。利用者の指摘どおり、版を上げるたびにキーが増え、古いキーの削除と読み込み分岐が要る。
版の判定は JSON の中の `version` で足りる。

### Alternative 3: 名前空間ごとにキーを分ける（`cubicworld:settings`・`example_mod:settings`）

Mod の設定をコアと同じ JSON に入れると、Mod を外したときに消すか残すかの判断が要る。
現案（コアのキーに**名前空間付き ID** で同居させ、知らない ID は残す）ほうが単純で、Mod のストアは
「自分のデータを自分で持ちたい」Mod だけが `<modid>:<ストア>` を使う（[ADR-0007](./0007-mod-ready-core.md) 決定 8）。

## Consequences

### Positive

- 「どのキーに何が入るか」が 1 通りになる。実装（T1）で迷わない。
- 版の更新がキーを増やさないので、将来の移行が `storage:migrate` だけで済む。
- 設定と並びを独立に初期化できる（利用者にとっても、障害の切り分けにとっても利点）。

### Negative

- キーが 2 つになるので、**両方を初期化する操作**（設定をすべて既定に戻す）では 2 つを扱う必要がある。
- 版が 2 か所（キーごと）にあるため、片方だけ古いという状態が起こりうる。→ 読み込みはキーごとに独立して判定する（揃っている必要はない）。

### Risks

- **`values` がフラットなため、設定の階層が保存からは見えない**: `graphics.fov` の関係は ID の文字列にしかない。
  → 階層はレジストリ（`SettingDefinition`）側が持つ。保存は ID→値の対応だけにして、構造の二重管理を避ける。
- **容量超過**: 設定 119 項目と並びだけなので現実的には小さいが、Mod が大きいデータを書くと超える。
  → 容量超過を検出したら、その書き込みを捨てて 1 回だけ警告する（他のキーを壊さない）。

## Related

- 保存の形式: [`../arch/content/storage.yml`](../arch/content/storage.yml)
- 保存と型の運用: [`../arch/settings.md`](../arch/settings.md) §2
- 名前空間と知らない ID の扱い: [`../arch/mods.md`](../arch/mods.md) §9
- タスク: [`../task-list.md`](../task-list.md) の T1
