# Mod 仕様の本家（Fabric）との突き合わせ — ディープリサーチ計画

> **目的**: こちらの Mod 仕様（[`../arch/mods.md`](../arch/mods.md) v1）を、**本家 Fabric の
> `fabric.mod.json`（schemaVersion 1）と Fabric Loader の解決規則**に照らし、**足りないもの・違うものを洗い出して直す**。
> とくに **ライブラリ Mod（他の Mod が依存する Mod）を作れること**を、仕様として成立させる。
> 判断の理由は [ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)、調査の結果は
> [`../research/mod-spec-parity_RESEARCH.md`](../research/mod-spec-parity_RESEARCH.md)。
> 進捗は [`../task-list.md`](../task-list.md) の T29（調査）・T30（仕様の修正）・T31（実装）。

## 1. なぜやるか

いまの仕様は「Fabric と同じことができること」を目標にしていません（§1）。ただし**作者から見た書き味**は
Fabric に寄せたほうが、既存の Mod 作者が迷いません。今回、利用者から「本家と違うところがある」
「ライブラリ Mod も作れるはず」と指摘があったため、**一度全部並べて比べる**ことにしました。

- 仕様は 2026-11-30 に v1 として凍結（[ADR-0013](../adr/0013-mod-api-v1.md)）。当時は**実装が無い**状態で、
  `depends` / `optional` / `load_after` の**文法と解決規則が決まっていませんでした**（例に `^2.0.0` と書いてあるだけ）。
- ライブラリ Mod は「他の Mod の `depends` に名前が出る Mod」ですが、こちらの仕様には
  **自分の API を他の Mod に配る口**（Fabric の `provides` と公開 API）がありません。
- 版の範囲・読み込み順・循環・欠落時の扱いが曖昧なままだと、実装（T31）で**その場で決めてしまう**危険があります。

## 2. 範囲

| 含む | 含まない |
| :--- | :--- |
| `fabric.mod.json` の全フィールドと検証規則 | Mixin・Access Wideners の中身（JVM のバイトコード書き換え。こちらは JS なので該当しない） |
| バージョン述語の文法（`>=1.0 <2`・`~1.2`・`1.2.x`・`*`） | Fabric Loader の内部実装（SAT ソルバのチューニング） |
| 依存の種類（必須・任意・提供・破壊的）と解決順 | NeoForge / Forge の仕様（本家は Minecraft Java の事実上の標準である Fabric とする） |
| 入口（entrypoints）と環境（client/server） | Mod の配布サービス（Modrinth・CurseForge）の API |
| ライブラリ Mod の成立条件（`provides`・公開 API・版の約束） | Mod の JVM 隔離・署名（こちらは公式配布のみ。[ADR-0014](../adr/0014-official-mod-catalog.md)） |
| こちらの意図的な違い（権限・配布・未知フィールドの拒否）の再確認 | ゲーム本体の実装（画面・設定は T1 以降） |

## 3. 調べる問い

| # | 問い | どこで確かめるか |
| :--- | :--- | :--- |
| Q1 | `fabric.mod.json` には何が書けるか。必須はどれか | Fabric Loader の `V1ModMetadataParser.java`（パーサが正本） |
| Q2 | ID・版・環境の検査はどこまで厳しいか | 同上（`readEnvironment`・`id` の扱い） |
| Q3 | 版の範囲はどう書くか。どう解釈されるか | `VersionPredicateParser.java`（`~`・`^`・`.x`・空白区切りの AND） |
| Q4 | 依存はどう解決するか（必須・任意・提供・破壊） | `ModSolver.java`（制約の作り方）・`ModDependency.Kind` |
| Q5 | 読み込み順はどう決まるか。循環はどうなるか | `ModResolver.java`・`ModPrioSorter.java`・`ModResolutionException` |
| Q6 | ライブラリ Mod はどう成立しているか | Fabric API の分割モジュール（例: `fabric-screen-api-v1`）と、それを `depends` する Mod Menu の実物 |
| Q7 | 未知のフィールドは拒否か警告か | `V1ModMetadataParser` の `default`（`Unsupported root entry` の警告） |
| Q8 | こちらの意図的な違いは何か（権限・配布・隔離） | こちらの [ADR-0012](../adr/0012-two-tier-mod-trust.md)・[ADR-0014](../adr/0014-official-mod-catalog.md) |

## 4. 情報源（到達性つき）

| 優先 | 情報源 | 何が分かる | 到達性 |
| :--- | :--- | :--- | :--- |
| 1 | **Fabric Loader のソース**（`FabricMC/fabric-loader`） | フィールド・検査・解決規則の**正本** | `gh api`（認証あり）で取得可 |
| 2 | **実在の Mod の `fabric.mod.json`**（Mod Menu など） | 実際の書き方・モジュール分割・`depends` の使い方 | 同上 |
| 3 | **Fabric のドキュメント**（`fabricmc.net/wiki` / `fabric-docs`） | 用語と推奨の説明 | `fetch_page`。本文のみ（画像は不可） |
| 4 | こちらの仕様と ADR | 突き合わせる側 | リポジトリ内 |

- ソースは**取得時点の commit を控える**（`gh api repos/.../commits/HEAD --jq .sha`）。版が上がったら差分を見直す。
- 推測と事実を分ける。ソースで確かめていないことは「未確認」と書く（[`AGENTS.md`](../../AGENTS.md) §7.3）。

## 5. 手順

| 段 | やること | 成果物 |
| :--- | :--- | :--- |
| 0 | 仕様 v1 の該当箇所を抜き出す（manifest・ID・ライフサイクル・権限・API の版） | 突き合わせ表の左側 |
| 1 | Fabric Loader のパーサ・述語・解決器を読む（Q1〜Q5・Q7） | 調査文書 §2〜§4 |
| 2 | 実在の Mod（ライブラリ Mod とその利用者）を読む（Q6） | 調査文書 §5 |
| 3 | **差分表**を作る（同・欠落・意図的差異。重大度つき） | 調査文書 §6 |
| 4 | 差分のうち**採用するもの**を仕様へ反映し、ADR を書く | `arch/mods.md` v1.1・ADR-0017 |
| 5 | 実装タスクに落とす（依存解決・`provides`・`breaks`・ライブラリ API） | `task-list.md` T31 |

## 6. 受入条件

1. `fabric.mod.json` の**全フィールド**が、こちらの仕様のどこに対応するか（または「使わない理由」）が表になっている。
2. 版の範囲の**文法が BNF 相当の箇条書き**で決まり、`depends`・`optional`・`breaks`・API の版すべてで同じものを使う。
3. **ライブラリ Mod が作れる**ことが、Manifest・公開 API・版の約束・読み込み順の 4 点で説明できる。
4. 依存解決の**失敗時の扱い**（足りない・版が合わない・循環・`breaks` 衝突）が、既存の「失敗したらその Mod だけ無効化」（§11）と矛盾しない。
5. 意図的な違い（権限・公式配布・未知フィールドの拒否・JS）が**理由つきで残っている**。
6. `bun run check` の 10 ゲートと `bun run knip` が通る。

## 7. 決めたこと・決めないこと

- **決める**: 文法・解決規則・ライブラリ Mod の成立条件・`provides`/`breaks` の受け入れ・未知フィールドの扱いの再確認。
- **決めない（今回は見送る）**: ネストした Mod（Fabric の `jars`）の受け入れ、作者・連絡先などの**表示用メタデータの全部**、
  Mod の自動更新、複数の入口キー（`entrypoints` の任意キー）。
  見送る理由は「いま困っていない」ではなく、**v1.1 で入れると実装が増えるわりに、ライブラリ Mod の成立に不要**だから。必要になった時点で T31 の後続に切る。

## 8. 範囲の変更（2026-12-06・利用者の指示）

- 利用者から「**実際にプログラムは作らず仕様を決定する**」と指示があったため、段 5（実装タスクに落とす）は
  **仕様の確定までで止め**、実装は `task-list.md` の **T32（保留）** として切り離した。
- 段 4 の成果物は [`../arch/mods-dependency.md`](../arch/mods-dependency.md)（版の文法・解決の決定手順・
  `api`/`deps` の契約・エラーコード・**受入テストベクタ 48 件**）。実装しないので、代わりに
  **§7 の表がそのまま試験になる**形にしてある。
- 受入条件 6 件は、6 番目（`check`・`knip`）を含めてこの範囲で満たした。

## 9. リスク

| リスク | 起きること | 備え |
| :--- | :--- | :--- |
| Fabric の版で仕様が変わる | 読んだ内容が古くなる | 取得 commit を控え、見直す手順を調査文書 §8 に書く |
| `provides` の解決を甘くする | 別の Mod が「あるはずの API」を掴めない | 解決結果を**起動時に一覧で出す**（どの id が誰から提供されたか） |
| 版の範囲を広げすぎる | 破壊的変更を見逃す | 文法は**Maven の範囲に限定**し、`^`・`~`・`.x` だけを糖衣にする |
| 未知フィールドを警告に変える | 綴り間違いが黙って無視される | **拒否のまま**（意図的な違いとして明記） |

---

## 10. 第 2 段: Fabric の語彙への寄せ（利用者の指示）

**指示**: 「このゲームは Minecraft の Fabric 版を再現する。Mod API も Fabric な感じにする」。
**スクショ**: 参照画像は **Fabric Loader に Mod を入れずに起動した画面**で示される（見た目はバニラと同じなので
`evidence: reference` として扱う。Mod を入れた画面は従来どおり `research-assets/fabric-reference/` へ分離）。

### 10.1 やること（仕様のみ。コードは書かない）

| 対象 | 変更 | 根拠（Fabric Loader のソースで確認） |
| :--- | :--- | :--- |
| 依存の種類 | `optional` 1 種 → `recommends`（無い＝警告）＋ `suggests`（無い＝無視） | `ModDependency.Kind`: 両方 `soft=true`。`ModSolver`: RECOMMENDS は soft 節、SUGGESTS は default で無視 |
| `conflicts` | 受理するが解決では無視（警告 1 行） | `ModDependency.Kind` に CONFLICTS（非推奨）。`ModSolver` は `TODO: soft negative dep?` で無視 |
| `environment` | フィールドを足す（`*` / `client` / `server`、既定 `*`）。`server` は解決の外へ | `V1ModMetadataParser.readEnvironment`: 空・`*`=UNIVERSAL、`client`、`server`。除外は解決の前 |
| 入口 | `entry` 1 本 → `entrypoints` の map（キー → モジュールの配列）。任意キーは警告して無視 | `fabric.mod.json` の `entrypoints`（`main` / `client` / 任意キー） |
| カタログ | `requires` → `depends`（manifest と同じ語彙）。`environment` を足す（`server` は掲載不可） | Fabric にカタログは無い。語彙は manifest に合わせる |

### 10.2 変えないこと

解決の方式（決定的な段階処理。SAT にしない）・未知フィールドの**拒否**・権限（既定拒否）・**公式配布のみ**・
`load_after`・`jars` と Mixin 無し・2 相ライフサイクル（権限待ちと導入の差し戻しのため `onLoad` / `onEnable` を保つ）。

### 10.3 受入条件

1. 上記が `mods.md`（§3.1・§4・§12.1・§15・§18）・`mods-dependency.md`（§3・§4・§6〜§8）・`mods-catalog.md`
   （§3.2・§4・§6）・[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)・研究 §6 に反映されている。
2. 差異表（`mods-dependency.md` §8・研究 §6）が更新され、「第 2 段で寄せた」ことが分かる。
3. `bun run check` と `bun run knip` が緑。
