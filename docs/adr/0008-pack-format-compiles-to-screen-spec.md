# ADR-0008: 画面の正本はパックの YAML とし、実行時の `ScreenSpec` へコンパイルする

**Date**: 2026-11-30
**Status**: accepted
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)（決定 3: 画面はデータ＋ウィジェットの型で組む）、[ADR-0006](./0006-minecraft-12111-screens-and-essential-menus.md)（決定 8: 並び順の厳密一致は優先度を下げる）

## Context

画面の定義が、**2 つの形式で並存していました**。

| 場所 | 形 | 誰が読む想定だったか |
| :--- | :--- | :--- |
| [`arch/content/screens/*.yml`](../arch/content/pack.json)（16 画面・実データ） | `layout`（自由記述）＋ `sections[].rows` ＋ `rows: [id…]` ＋ `buttons[]` | 人（仕様の正本） |
| [`arch/mods.md`](../arch/mods.md) §7 `ScreenSpec` | `kind` / `titleKey` / `slots` / `elements[]`（`type`・`slot`・`column`・`when`） | レイアウトエンジン（T18・T2） |

[ADR-0007](./0007-mod-ready-core.md) は「画面は `ScreenSpec` で表し、レイアウトエンジンが解釈する」と決めましたが、
**どの時点で誰が `ScreenSpec` を書くのか**を決めていませんでした。次の実装は T18（ローダー）で、ここが決まらないと
ローダーが何を読むのかを書けません。

さらに、実際にデータを突き合わせると**情報の穴**が見つかりました。

- 「2 列」「全幅」「最上部」「左下のアイコン」といった**配置が `layout` の日本語の文章にしか無い**。
  `ScreenSpec` は `slot` と `column` を持つのに、パック側にそれを書く場所が無い。
- 列の詰め方が画面ごとに違う（Options は**行優先**、タイトル画面は**列優先**）。
  並び順の index から列を機械的に推測すると、どちらかが必ず崩れる。
- `title.yml` に `source` が 2 つあり、YAML の後勝ちで**片方が黙って消えていた**（下記「既知の制限」）。

## Decision

1. **パックの YAML を唯一の作者向け形式（＝正本）とする。** 画面は
   [`arch/content/screens/*.yml`](../arch/content/pack.json) に書く。コアも Mod も同じ形式で書く。
2. **`ScreenSpec` はコンパイル結果であり、人が手で書かない。** ローダーの中の**ただ 1 つの変換器**
   (`compileScreen`) が YAML から `ScreenSpec` を作る。コアの内蔵パックも同じ変換器を通す
   （[ADR-0007](./0007-mod-ready-core.md) 決定 2 の「近道を作らない」を画面の形式にも適用する）。
   Mod がコードで画面を組みたい場合は、従来どおり `screens` レジストリに `ScreenSpec` を直接登録できる
   （パック形式はその**別の入口**であって、置き換えではない）。
3. **変換は決定的**にする。同じ入力からは毎回同じ `ScreenSpec` が出る。**ID は保存される**
   （`graphics.fov` → `cubicworld:graphics.fov`）。並び順は YAML の並びをそのまま使う。
4. **配置はデータの並び順＋明示的なキーで書く。** 画面が `columns`（1 か 2。既定 1）と
   `fill`（`row` か `column`。既定 `row`）を持ち、要素は `slot` と `span` を持てる。
   座標を暗黙に計算しない（index から列を推測しない）。
5. **`layout` は仕様メモ**（Minecraft との対応を書いた日本語の説明）として残すが、
   **実行時には捨てる**。`notes` / `source` / `verify` は開発用のメタとして保持し、描画には使わない。
6. **知らないキーはエラー**にする。ゲート（[`scripts/check-content.ts`](../../scripts/check-content.ts)）が
   先に落とし、ローダーも同じ検査をする。書いたつもりの無い項目が黙って無視される状態を作らない。

### 4.1 配置の語彙（パック形式）

| キー | 値 | 既定 | 意味 |
| :--- | :--- | :--- | :--- |
| `columns` | `1` / `2` | `1` | 画面の列数。Minecraft の画面は 2 列までなので 2 で頭打ち |
| `fill` | `row` / `column` | `row` | 2 列のとき、どちら向きに埋めるか（Options は `row`、タイトル画面は `column`） |
| `slot` | `top` / `main` / `footer` / `overlay-left` / `overlay-right` | `main` | 画面の中の置き場所。`footer` は全幅・縦積み、`overlay-*` は角に浮くアイコン |
| `span` | `1` 以上 `columns` 以下 | `1` | 横に何列ぶん使うか（全幅ボタンは `span: 2`） |

- `sections` を持つ画面（映像設定）は **1 列**とし、`columns` を書かない。`sections[].rows` は
  `section:<id>` スロット（＝区切りの中の縦 1 列）になる。
- 同じスロットの中は **`rows` が先、`buttons` が後**の順に並べる。
- 列の計算には **`status: 対象外` の要素も含める**（1 つ消しても他の要素の位置がずれないため）。

## Alternatives Considered

### Alternative 1: `ScreenSpec` を正本にして YAML 16 ファイルを書き換える

形は 1 つになり、変換器も要らない。**却下**。`rows: [graphics.fov, …]` の簡潔さを失い、119 項目の
行定義が `elements: [{ id, type, slot, column }]` の繰り返しになる。`layout` に書いた Minecraft との
対応（「2 列 5 行」「FOV は最上部」）の置き場所も無くなる。**仕様を読む人にとっての読みやすさ**を
優先し、機械向けの形は実行時に作る。

### Alternative 2: YAML と `ScreenSpec` を両方正本にする（手で同期する）

**却下**。同じ画面を 2 か所で保守することになり、片方だけ直る事故が必ず起きる。
いま `source` が重複して片方が消えていたのも、同じ「二重管理」の症状。

### Alternative 3: 並び順から列を暗黙に計算する（`columns: 2` だけで済ませる）

index から `column = index % 2` で決める案。**却下**。Options は行優先、タイトル画面は列優先で、
**画面ごとに詰め方が違う**。暗黙にすると、片方は必ず Minecraft と違う並びになる。
`fill` を明示すれば 1 行で足りる。

## Consequences

### Positive

- 画面の定義が**1 か所**（`content/screens/*.yml`）に集約される。実装は変換器 1 つを書けば済む。
- コアと Mod が**同じ形式・同じ変換器**を通るので、後から Mod 対応してもコア側の書き換えが要らない。
- 「2 列」「全幅」「最上部」が**文章ではなくデータ**になる。ゲートで検査でき、実装の解釈違いが起きない。
- 利用者の並び替え（`LayoutOverride`）は、変換後の `ScreenSpec` ではなく**パックの並び**に対して行える
  （人が読める差分になる）。

### Negative

- ローダーに変換器と**そのテスト**が必要（T18 の見積もりが少し増える）。
- パック形式と `ScreenSpec` の 2 段構えになるため、「最終的にどう描かれるか」は変換器を読まないと分からない。
  → 変換の写像表を [`mods.md`](../arch/mods.md) §7 に置き、`bun run content` の出力に画面ごとの要素数を出す。

### Risks

- **変換器に特例が増える**: 「この画面だけ 3 列」のような要求が出たとき、変換器に `if` を足したくなる。
  → 列数は 2 で頭打ちにし、それを超える配置は `kind: "custom"` のウィジェットとして登録する（変換器を増やさない）。
- **パック形式が独自仕様になる**: Minecraft の画面と対応が取れない形に育つと、Mod 作者が迷う。
  → `layout` に Minecraft の対応を必ず書き、`screens.md` §7 の突き合わせを更新し続ける。

### 既知の制限

- **YAML の重複キーは後勝ち**になる（`Bun.YAML` に重複検出が無い）。`title.yml` の `source` が
  二重になっていて片方が消えていた。ゲートに**同じ階層で同じキーが 2 回出たらエラー**にする検査を足し、
  重複していた `source` は 1 つに統合した。インライン（`{ … }`）の中の重複までは見ていない。

## Related

- 形式と写像: [`../arch/mods.md`](../arch/mods.md) §7
- 画面の読み方: [`../arch/screens.md`](../arch/screens.md) §3
- 正本のデータ: [`../arch/content/`](../arch/content/pack.json)（索引は [`../arch/screens.yml`](../arch/screens.yml)）
- タスク: [`../task-list.md`](../task-list.md) の T18
