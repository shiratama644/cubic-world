# Mod 仕様の本家（Fabric）との突き合わせ — 調査

> 計画は [`../planning/MOD_PARITY_PLAN.md`](../planning/MOD_PARITY_PLAN.md)、結論は [ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)、
> 反映先は [`../arch/mods.md`](../arch/mods.md)（v1.1）。
> **調べた日**: 2026-12-06。**推測は「未確認」と書く**（ソースで確かめた事実と分ける）。

## 1. 何を読んだか（一次資料）

| # | 資料 | 場所 | 読んだもの |
| :--- | :--- | :--- | :--- |
| 1 | Fabric Loader の meta パーサ | `FabricMC/fabric-loader` `src/main/java/net/fabricmc/loader/impl/metadata/V1ModMetadataParser.java` | フィールドの全一覧・型・既定値・検証 |
| 2 | 同上（上位） | `.../metadata/ModMetadataParser.java` | 未知フィールドの扱い（`Unsupported root entry`）・`$schema` のみ無視 |
| 3 | 依存の種類 | `.../api/metadata/ModDependency.java` | `DEPENDS` / `RECOMMENDS` / `SUGGESTS` / `CONFLICTS` / `BREAKS` と `isPositive` |
| 4 | 依存の解決 | `.../impl/discovery/ModSolver.java`・`ModResolver.java`・`ModPrioSorter.java` | 制約の作り方・ネスト Mod・並び順 |
| 5 | 版の述語 | `.../impl/util/version/VersionPredicateParser.java` | 演算子・`*`・`.x`・`~`/`^` への変換規則 |
| 6 | 実在の Mod（ライブラリ利用側） | `TerraformersMC/ModMenu` `src/main/resources/fabric.mod.json` | `depends` に **Fabric API の分割モジュール**を列挙・`entrypoints` の任意キー・`environment` |
| 7 | こちらの仕様 | [`../arch/mods.md`](../arch/mods.md) v1・[ADR-0013](../adr/0013-mod-api-v1.md) | 突き合わせる側 |

- Fabric Loader の取得 commit: **`cb9523bc29ef775c50b6aef5e43bc56927cd8e67`**（2026-10-19T18:59:09Z、`gh api repos/FabricMC/fabric-loader/commits/HEAD`）。
- Mod Menu の manifest は**値が Gradle のプレースホルダ**（`"$version"`）です。ビルド時に埋まる前提で、解決時には**展開後の文字列**が入ります（未確認: 展開の実装箇所そのものは読んでいない）。

## 2. `fabric.mod.json` に書けるもの（パーサ準拠）

| フィールド | 型 | 必須 | 備考（ソースの記述） |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | 数値 | **はい** | 1 以外は「Invalid/Unsupported schema version」で**失敗**。重複した場合も値の一致を要求 |
| `id` | 文字列 | **はい** | 3〜64 文字（エラーメッセージの文言）。**文字種の検査はパーサでは見当たらない**（重複 id は解決側で扱う） |
| `version` | 文字列 | **はい** | Fabric の版として解釈（`VersionParser`）。`${...}` の置換はビルド側 |
| `provides` | 文字列の配列 | いいえ | **別名の id**（この Mod が提供するものとして解決に使う） |
| `environment` | `"*"` / `"client"` / `"server"` | いいえ | 大文字小文字は無視。**それ以外は失敗**。省略時は `*` |
| `entrypoints` | オブジェクト（キーは任意） | いいえ | 値は**文字列か `{adapter, value}` の配列**。`adapter` は言語アダプタ（Kotlin など）。空配列も可 |
| `jars` | 配列 | いいえ | **ネストした JAR**（同梱 Mod） |
| `mixins` | 配列 | いいえ | Mixin の設定（文字列 or オブジェクト） |
| `accessWidener` | 文字列 | いいえ | アクセス拡張のファイル |
| `depends` | オブジェクト | いいえ | id → **版の述語**。必須の依存 |
| `recommends` / `suggests` | オブジェクト | いいえ | 任意の依存（2 種。違いは UI の出し方） |
| `conflicts` | オブジェクト | いいえ | **非推奨**（`breaks` を使う） |
| `breaks` | オブジェクト | いいえ | 入っていたら**動かない**組み合わせ（否定の制約） |
| `name` / `description` | 文字列 | いいえ | 表示用 |
| `authors` / `contributors` | 文字列 or オブジェクトの配列 | いいえ | 表示用 |
| `contact` | オブジェクト | いいえ | `homepage`・`sources`・`issues` など |
| `license` | 文字列 or 配列 | いいえ | 表示用 |
| `icon` | 文字列 or サイズ別のオブジェクト | いいえ | 表示用 |
| `languageAdapters` | オブジェクト | いいえ | 言語アダプタの実装 |
| `custom` | オブジェクト | いいえ | 他ツール向けの拡張（名前空間つき） |

- **未知のキーは警告して読み飛ばす**（`Unsupported root entry`）。無視するのは `$schema` だけ。つまり
  **綴り間違いがあっても起動はする**（こちらの「拒否する」と逆）。
- `id` の文字種をパーサは見ていません。**実務上の規則**（小文字・ハイフン可）はドキュメント側の慣習と解釈しています（**未確認**: 実装で検査している箇所があるか）。

## 3. 版の範囲の文法（`VersionPredicateParser`）

- 空白区切りは **AND**（`>=1.0.0 <2.0.0`）。
- 演算子: `>=` `<=` `>` `<` `=`（省略時は `=`）。`*` または空は**任意**。
- **ワイルドカード** `.x` は、演算子を省略したときだけ許され、次のように展開される:
  - `1.x` → 2 要素なので `^1`（次のメジャーまで）
  - `1.2.x` → 3 要素なので `~1.2`（次のマイナーまで）
  - `1.2.3.x` → `>=1.2.3- <1.2.4-`
- `.x` に演算子を付けると**失敗**（"version ranges with wildcards (.X) require using the equality operator"）。
- 参考: こちらの仕様は例に `^1.0.0` `^2.0.0` と書いてあるだけで、**文法も一致規則も未定義**でした。

## 4. 依存の解決（`ModSolver` / `ModResolver`）

- 解決は**充足可能性の問題**として解きます（制約を立て、矛盾なら失敗）。単純なトポロジカルソートではありません。
- 依存の種類は 5 つ（§1-3）。`DEPENDS` と `RECOMMENDS`/`SUGGESTS` は肯定、`BREAKS`/`CONFLICTS` は**否定**の制約。
- **`provides` は「その id を持つ Mod が居る」と同じ扱い**になります。だから 1 つの Mod が複数の id を名乗れ、
  ライブラリ Mod が「API 名」で依存される形が成立します。
- ネストした JAR（`jars`）は、親が選ばれたときだけ**強制**または**可能なら**読み込む制約になります。
- 並び順は **優先度**（root か・ネストの深さ・版）で決まり、`depends` は**順序を保証しません**。
  こちらの `load_after`（順序だけを指定する）に相当するフィールドは**Fabric にはありません**。

## 5. ライブラリ Mod はどう成立しているか（実物）

Mod Menu の manifest（抜粋）:

```json
{
  "id": "modmenu",
  "environment": "client",
  "entrypoints": {
    "client": ["com.terraformersmc.modmenu.ModMenu"],
    "modmenu": ["com.terraformersmc.modmenu.ModMenuModMenuCompat"]
  },
  "depends": {
    "fabric-resource-loader-v1": "*",
    "fabric-screen-api-v1": "*",
    "fabric-key-mapping-api-v1": "*",
    "fabric-lifecycle-events-v1": "*",
    "fabricloader": ">=0.19.2",
    "minecraft": ">=26.3-"
  }
}
```

読み取れること:

1. **Fabric API は 1 つの塊ではなく、機能ごとの小さな Mod の集まり**。利用側は必要なモジュールだけを `depends` に書く
   （`fabric-screen-api-v1` など）。つまり **ライブラリ Mod は「部品ごとに id を持つ」**のが実際の形。
2. **`entrypoints` のキーは任意**。`modmenu` というキーは Mod Menu が**他の Mod に提供する拡張点**で、
   利用側の Mod がそのキーで登録する（＝ ライブラリが「他の Mod のコードを呼ぶ」口）。
3. `environment: "client"` で**クライアント専用**を宣言している。
4. 依存の版は `"*"`（任意）や下限のみ（`>=0.19.2`）が普通。**厳密な範囲は API の安定度に応じて使い分け**ている。

## 6. こちらの v1 との差分

重大度: **A** = ライブラリ Mod が作れない/壊れる、**B** = 作者が迷う・実装で解釈が割れる、**C** = 表示・慣習のみ。

| # | 項目 | Fabric | こちら v1 | 重大度 | 判断 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| D1 | 別名 id（`provides`） | あり（解決に効く） | **無い** | A | **採用**（`provides` を追加） |
| D2 | 他の Mod に API を配る口 | `entrypoints` の任意キー＋クラスパス | `entry` 1 本・フックのみ | A | **採用**（`api` レジストリで公開 API を登録。§7） |
| D3 | 破壊的な組み合わせ（`breaks`） | あり（否定の制約。**書いた側が動かない**） | **無い** | A | **採用**（`breaks` を追加。向きも Fabric に合わせた。詳細仕様 §4.4） |
| D4 | 版の範囲の文法 | 空白 AND・`>=` ほか・`.x`・`*` | **未定義**（例だけ） | B | **採用**（同じ文法に限定して定義） |
| D5 | 解決の失敗時の扱い | 解決全体が失敗（起動しない） | 「その Mod だけ無効化」（§11） | B | **こちらを維持**（理由を明記） |
| D6 | 読み込み順 | 優先度で並ぶ（依存は順序を保証しない） | `depends` + `load_after` | B | **こちらを維持し、規則を明文化**（循環はエラー） |
| D7 | 未知フィールド | **警告して読み飛ばす** | **拒否** | B | **こちらを維持**（綴り間違いを黙って無視しない） |
| D8 | 任意依存の種類 | `recommends` と `suggests` の 2 種（soft） | **同じ 2 種** | C | **採用（第 2 段）**（`recommends` 無い＝警告・`suggests` は無視。`ModDependency.Kind` と `ModSolver` の挙動どおり。詳細仕様 §4.2 手順 8） |
| D9 | 環境（`environment`） | `*`/client/server | **同じ**（`server` は解決の外へ出す） | C | **採用（第 2 段）**（フィールドを足した。`V1ModMetadataParser.readEnvironment` と同じ値・既定 `*`） |
| D10 | ネストした Mod（`jars`） | あり | 無い | C | **見送り**（T31 の後続。§7 の「決めない」） |
| D11 | 表示用メタデータ | `authors`・`contributors`・`contact`・`icon`・`custom` | `author` 1 つ・`assets` | C | **一部採用**（`contact` と `custom`。作者は `authors` 配列にする） |
| D12 | 権限 | 無し（全部信頼） | 宣言＋既定拒否 | C | **維持**（[ADR-0012](../adr/0012-two-tier-mod-trust.md)） |
| D13 | 配布 | どこからでも | 公式のみ | C | **維持**（[ADR-0014](../adr/0014-official-mod-catalog.md)） |
| D14 | Mixin・Access Wideners | あり | 無い（JS） | C | **維持**（バイトコードを書き換えない。§15） |
| D15 | 非推奨の `conflicts` | 受理するが解決では無視 | **同じ**（受理して無視。警告 1 行） | C | **採用（第 2 段）**（`ModSolver` は `TODO: soft negative dep?` で無視） |
| D16 | `entrypoints` の map 形 | キー → 配列。任意キーも使える | **同じ形**（任意キーは警告して無視） | C | **採用（第 2 段）**（`entry` 1 本から置き換え。API を配る口は `api` レジストリのまま） |

## 7. ライブラリ Mod を成立させる 4 点（今回の結論）

1. **名乗る**: `provides` で「この id を提供する」と宣言できる。利用側は `depends` にその id を書く。
2. **配る**: `api` レジストリに**名前と版**をつけて値を登録する（`api.register("example_api", "1.2.0", value)`）。
   利用側は `deps.require("example_api", "^1.2.0")` で取り出す。**画面や設定を持たなくてよい**。
3. **壊さない**: 版は semver。破壊的変更はメジャーを上げ、**別 id（`example_api_v2`）を併存**させて移行期間を作る。
   相手の名前空間の API は上書きできない（§2）。
4. **順序を言える**: `load_after` で「依存ではないが先に読み込んでほしい」を指定できる（Fabric に無い、こちらの追加）。

## 8. 見直す手順（版が上がったとき）

1. `gh api repos/FabricMC/fabric-loader/commits/HEAD --jq .sha` で commit を確認し、§1 の値と比べる。
2. 変わっていたら、`V1ModMetadataParser`・`VersionPredicateParser`・`ModSolver` の 3 つを差分で読む。
3. 差分が §6 の表に効くかを判断し、効くなら本ファイルと [`../arch/mods.md`](../arch/mods.md) を同時に直す。
4. 判断が変わるときは ADR を追加する（古い ADR は消さない）。

## 9. 未確認

4 件とも [`../arch/mods-dependency.md`](../arch/mods-dependency.md) §9.1 で**決定済み**（2026-12-06）。
以下は調査時点の記録として残す。

- `id` の文字種を**どこかで検査しているか**（パーサには見当たらない）。
- 循環した `depends`（A→B→A）を Fabric が実際に許すか（解決は SAT なので**充足はする**と読めるが、実機で試していない）。
- Fabric API の各モジュールの `provides` の実物（`fabric-screen-api-v1` の manifest は取得できなかった。リポジトリ構成が変わった可能性）。
- `version` の `${...}` プレースホルダの展開箇所。
