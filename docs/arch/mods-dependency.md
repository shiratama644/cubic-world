# Mod の依存解決と公開 API（詳細仕様）

**版**: 1.0（2026-12-06）
**位置づけ**: [`mods.md`](./mods.md) v1.1 の**詳細**。概要は `mods.md`、ここは「実装が 1 つに決まる」ところまで落とした規則。
**根拠**: [ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)（決定）・[`../research/mod-spec-parity_RESEARCH.md`](../research/mod-spec-parity_RESEARCH.md)（本家との差分）・[`../planning/MOD_PARITY_PLAN.md`](../planning/MOD_PARITY_PLAN.md)（調査の計画）
**実装**: この文書は**仕様のみ**（コードはまだ書かない。実装は `task-list.md` の T32）。

この文書は、次の 4 つを**矛盾なく**決めます。

1. 版の文字列（semver の部分集合）と、その比較
2. 版の範囲（述語）の文法と評価
3. 依存の解決（`provides`・`depends`・`recommends`・`suggests`・`breaks`・`load_after`）の決定手順と失敗時の扱い
4. ライブラリ Mod が API を配るための `api` / `deps` の契約

---

## 1. 版の文字列

### 1.1 受け入れる形

```
version  = major "." minor "." patch [ "-" pre ] [ "+" build ]
major    = "0" | 正の数字（先頭に 0 を付けない）
minor    = 同上
patch    = 同上
pre      = 識別子（ "." 区切り、1〜8 個）。識別子は [0-9A-Za-z-] の 1〜16 文字
build    = 識別子（ "." 区切り、1〜8 個）。識別子は [0-9A-Za-z-] の 1〜16 文字
```

- **3 つの数字は必須**。`1.2` や `1` は版として**拒否**します（範囲の `~1.2` は別物。§2.2）。
- 版の文字列は **64 文字以内**。前後の空白は取り除いてから判定します（取り除いた事実は警告に出す）。
- `+build` は**比較に使いません**（同じ版とみなす）。表示には残します。
- 数字は**数値として**比較します（`10 > 9`。文字列比較にしない）。

### 1.2 比較の順序

1. `major` → `minor` → `patch` の順に数値で比べる。
2. 数字が同じなら、**`pre` が無い方が大きい**（`1.2.3 > 1.2.3-rc.1`）。
3. 両方に `pre` があるときは、識別子を左から順に比べる。
   - 両方とも数字だけなら**数値**で比べる（`rc.10 > rc.9`）。
   - 数字だけの識別子は、英字を含む識別子より**小さい**。
   - 英字を含む同士は **ASCII の辞書順**（大文字が小文字より先）。
   - ここまで同じで識別子の数が違うときは、**短い方が小さい**（`1.0.0-a < 1.0.0-a.1`）。
4. `pre` も `build` も無い同士で 1〜3 が同じなら**等しい**。

### 1.3 正規化と表示

- 内部では `{major, minor, patch, pre[], build[]}` に分解して持ち、比較のたびに文字列を読み直さない。
- 表示は**入力の文字列をそのまま**（`v1.2.0` のような接頭辞は受け付けない）。
- 版の比較結果は `-1` / `0` / `1` の 3 値で返す（`localeCompare` を使わない）。

---

## 2. 版の範囲（述語）

`depends`・`recommends`・`suggests`・`breaks`・`api_compatibility`・`deps.require` は**同じ文法**です。
`game_compatibility` だけは形が違います（`{ "min": "0.1.0", "max_exclusive": "1.0.0" }`。v1 のまま。§9）。

### 2.1 文法

```
range      = "*" | "" | term { WS+ term }
term       = comparator | caret | tilde | xrange | exact
comparator = ( ">=" | ">" | "<=" | "<" | "=" ) version
caret      = "^" version
tilde      = "~" version
xrange     = part { "." part } ".x"          ; 演算子を付けない。part は数字
exact      = version
```

- `WS` は空白（半角）のみ。**AND は空白区切り**で、`&&` や `,` は書きません。
- **OR は書きません**（範囲を 2 つに分けたいときは依存を分ける）。
- `*` は単独でのみ。`>=1.0.0 *` は文法エラー。
- 演算子と版の間に空白は入れません（`>= 1.0.0` はエラー）。
- `.x` に付けられる演算子は **`=` だけ**（`=1.2.x` は `1.2.x` と同じ）。`^1.x` や `>=1.x` はエラー（Fabric と同じ）。
- 範囲の文字列は **128 文字以内**、項は **8 個まで**。

### 2.2 項の展開（すべて「下限以上かつ上限未満」に直す）

| 項 | 展開 |
| :--- | :--- |
| `1.2.3` / `=1.2.3` | `>=1.2.3` かつ `<=1.2.3`（`pre` も含めて完全一致） |
| `>=1.2.3` `>1.2.3` `<=1.2.3` `<1.2.3` | そのまま |
| `^1.2.3` | `>=1.2.3 <2.0.0` |
| `^0.3.1` | `>=0.3.1 <1.0.0`（**`^` はいつもメジャー境界**。npm の 0 の特例は入れない） |
| `^0.0.3` | `>=0.0.3 <1.0.0` |
| `~1.2.3` | `>=1.2.3 <1.3.0` |
| `~1.2` | `>=1.2.0 <1.3.0` |
| `~1` | `>=1.0.0 <2.0.0` |
| `1.x` | `>=1.0.0 <2.0.0` |
| `1.2.x` | `>=1.2.0 <1.3.0` |
| `1.2.3.x` | `>=1.2.3 <1.2.4` |
| `*` | 制約なし |

- 上限は**そのままの版**で書き（`<2.0.0`）、`-0` のような sentinel を使いません。
  pre 版は上限に**含めない**（`<2.0.0` は `2.0.0-rc.1` を通す）。これは**意図した単純化**です（§9.2）。
- `^0.x` の扱いだけ npm と違います（npm は `^0.3.1` を `<0.4.0` とする）。**こちらは「メジャーが同じ」で統一**し、
  Fabric に合わせます（0 系でも利用者がメジャーで区切れる）。

### 2.3 評価

1. 範囲を項に分割し、各項を `{lower, lowerInclusive, upper, upperInclusive}` に展開する（`*` は制約なし）。
2. 版 `v` が**すべての項**を満たすときだけ `true`（AND）。
3. 比較は §1.2 の 3 値比較のみ。文字列の前方一致や `startsWith` を使わない。
4. 評価は**純粋関数**（同じ入力なら同じ結果。時計・乱数・ロケールを使わない）。

### 2.4 構文エラー

- 読めない項が 1 つでもあれば、その範囲は**無効**。理由に**項の番号と文字位置**を付ける（例: `項目 2 の 4 文字目: ">=" のあとに版がありません`）。
- 範囲が無効な manifest は、**その Mod を無効化**する（`DEP_RANGE_SYNTAX`）。他の Mod の解決は続ける。

---

## 3. Manifest のフィールド（確定仕様）

### 3.1 共通の型

| 型 | 規則 |
| :--- | :--- |
| `id` | `^[a-z][a-z0-9_.-]{1,31}$`。`..` と末尾の `.` と `:` を含まない。予約 `cubicworld` `core` `minecraft` `vanilla` は不可（§2 と同じ規則） |
| `range` | §2 の文法。`""` は `*` と同じ（警告を出す） |
| `version` | §1 の文法 |
| `path` | パッケージ内の相対パス。`..`・絶対パス・`\` を含まない。1〜128 文字 |
| `url` | `https:` のみ（`http:` と `data:` は拒否） |
| `text` | 前後の空白を除いて 1 文字以上。制御文字を含まない |

### 3.2 フィールド表

| フィールド | 型 | 必須 | 制約・既定 | 違反したとき |
| :--- | :--- | :--- | :--- | :--- |
| `schema_version` | 整数 | 必須 | `1` のみ | `MANIFEST_SCHEMA`（Mod を無効化） |
| `id` | `id` | 必須 | 上記の規則 | `MANIFEST_ID` |
| `name` | `text` | 必須 | 1〜64 文字 | `MANIFEST_FIELD` |
| `version` | `version` | 必須 | 64 文字以内 | `MANIFEST_VERSION` |
| `mod_type` | 列挙 | 必須 | `data` / `script` / `hybrid` | `MANIFEST_FIELD` |
| `entrypoints` | オブジェクト（キー → `path` の配列） | `script`・`hybrid` で必須（`main` か `client` に 1〜8 本） | キーは `main` / `client` 以外も受理するが**警告して無視**（`ENTRYPOINTS_UNKNOWN`）。`data` では書かない。各配列は重複不可。`main` と `client` は同じタイミングで呼ぶ（クライアント専用のため） | `MANIFEST_ENTRY` |
| `api_compatibility` | `range` | 必須 | 例 `^1.0.0` | `DEP_RANGE_SYNTAX` |
| `game_compatibility` | オブジェクト | 任意 | `{min, max_exclusive}`。両方 `version`。`min < max_exclusive` | `MANIFEST_FIELD` |
| `description` | `text` | 任意 | 1〜500 文字 | `MANIFEST_FIELD` |
| `license` | `text` | 任意 | 1〜64 文字（SPDX の識別子を推奨） | `MANIFEST_FIELD` |
| `authors` | 配列（`text` 1〜48 文字） | 任意 | 0〜8 件。文字列 1 つでも受ける。重複は順序を保って除く | `MANIFEST_FIELD` |
| `author` | `text` | 任意 | `authors` の別名（1 件として足す）。両方あるときは `authors` を優先し**警告** | `MANIFEST_FIELD` |
| `contact` | オブジェクト | 任意 | キーは `homepage` / `sources` / `issues` / `discord` / `email` のみ。値は `url`（`email` は `mailto:` か `@` を含む文字列）。**知らないキーは拒否** | `MANIFEST_FIELD` |
| `icon` | `path` | 任意 | PNG のみ。128 KiB 以内。`assets` に含まれること | `MANIFEST_FIELD` |
| `provides` | 配列（`id`） | 任意 | 0〜8 件。重複不可。自分の `id` と同じ値は不可 | `MANIFEST_FIELD` |
| `depends` | オブジェクト（`id` → `range`） | 任意 | 0〜64 件。キーは `id`。自分自身は不可 | `DEP_SELF` |
| `recommends` | オブジェクト（`id` → `range`） | 任意 | 同上。`depends` と同じ id を両方には書けない。満たされないと**警告**（`RECOMMENDS_MISSING`） | `MANIFEST_FIELD` |
| `suggests` | オブジェクト（`id` → `range`） | 任意 | 同上。満たされなくても**警告しない**（解決では無視。Fabric と同じ） | `MANIFEST_FIELD` |
| `conflicts` | オブジェクト（`id` → `range`） | 任意 | **非推奨**。受理するが解決では無視（`CONFLICTS_DEPRECATED` の警告）。`breaks` を使う | `MANIFEST_FIELD` |
| `environment` | 列挙 | 任意 | `*` / `client` / `server`。既定は `*`。空文字列は `*` と同じ（Fabric と同じ）。`server` は解決の外へ出す（§4.2 手順 2） | `MANIFEST_FIELD` |
| `breaks` | オブジェクト（`id` → `range`） | 任意 | 同上。自分自身は不可（自分を壊す宣言は無意味） | `MANIFEST_FIELD` |
| `load_after` | 配列（`id`） | 任意 | 0〜32 件。重複は除く。自分自身は不可 | `MANIFEST_FIELD` |
| `intercepts` | 配列（イベント名） | 任意 | v1 のまま（§6） | `MANIFEST_FIELD` |
| `permissions` | 配列（列挙） | 任意 | 既知の権限名のみ（§10） | `PERMISSION_DENIED` |
| `settings` | オブジェクト | 任意 | v1 のまま（§8） | `MANIFEST_FIELD` |
| `assets` | 配列（`path`） | 任意 | 0〜64 件。実在するファイルのみ | `MANIFEST_FIELD` |
| `custom` | オブジェクト | 任意 | キーは `名前空間:キー` の形。値は JSON。**全体で 16 KiB 以内**、1 キー 4 KiB 以内。知らない名前空間は**無視**（警告もしない） | `MANIFEST_FIELD` |

- **未知のフィールドは拒否**（`MANIFEST_UNKNOWN`）。トップレベルだけでなく、`depends` などの内側のオブジェクトにも適用します。
- manifest 全体の上限は **64 KiB**。超えたら `MANIFEST_TOO_LARGE`。
- `$schema` だけは例外で**無視**します（エディタの補完用。Fabric と同じ）。

### 3.3 `provides` の id（別名）の予約と衝突

`provides` の id は**名前空間と同じ規則**で、次を満たす必要があります。

1. **自分の `id` ではない**（自分で自分を名乗らない）。
2. **コアの予約 id ではない**（`cubicworld` `core` `minecraft` `vanilla`）。
3. **同じ id を 2 つの Mod が名乗らない**（§4.3 の衝突規則）。

- `provides` の id は**権限を持たない**。名乗っただけでは、その名前空間の登録はできない（登録は §5 の所有者規則）。
- 将来その id の Mod が実物として入った場合、**実物（`id`）が優先**され、名乗りは無視されます（警告 `PROVIDES_SHADOWED`）。

---

## 4. 依存の解決

### 4.1 入力と出力

**入力**: 発見した Mod の集合（`id` → manifest とパッケージ）と、コアの版（`apiVersion`・`gameVersion`）。

**出力**:

| 出力 | 内容 |
| :--- | :--- |
| `order` | 読み込む順の `id` の配列（決定的） |
| `status` | `id` → `enabled` / `failed` / `disabled` / `waiting_permissions` |
| `issues` | 問題の配列（`code`・`modId`・`subject`・`range`・`detail`）。順序は `(modId, code, subject)` の昇順 |
| `providedIds` | 名乗られた id → 提供元の `id`（画面とカタログに出す） |

### 4.2 手順（この順で、各段は前の段の結果だけを見る）

1. **manifest の検証**: §3 の規則で全件を検証。落ちた Mod は `failed`（理由 `MANIFEST_*`）。
2. **`environment` の除外**: `server` 宣言の Mod は解決の**外**へ出す。`failed` にも警告にもしない（Fabric と同じ）。
   一覧にも出さず、コンソールへ 1 行だけ出す。除外された Mod に `depends` した Mod は**普通に** `DEPENDENCY_MISSING` になる
   （Fabric の schema 2 以上と同じ。schema 0〜1 向けの「依存を弱める」工作はしない）。
3. **id の重複**: 同じ `id` が 2 つ以上 → **その id の全員**を `failed`（`DUPLICATE_ID`）。
4. **`provides` の展開**: 生き残りから `providedIds` を作る。
   - 2 つ以上が同じ id を名乗ったら、**名乗った側を全員** `failed`（`PROVIDES_CONFLICT`）。
   - 実在する `id` と同じなら、**実物を優先**し、名乗りは無視（`PROVIDES_SHADOWED` の警告。Mod は動く）。
5. **`depends` の充足**: 生き残りについて、`depends` の各項を「`providedIds` か実在の `id`」で引き、版の範囲を満たすかを見る。
   - 見つからない → `failed`（`DEPENDENCY_MISSING`）。
   - 見つかったが版が合わない → `failed`（`DEP_VERSION`。範囲と実際の版を detail に出す）。
   - **連鎖**: 落ちた Mod に依存していた Mod も落ちる。**変化が無くなるまで繰り返す**（1 周ごとに固定した順で評価するので、結果は入力の並びに依らない）。
6. **`breaks` の評価**: 生き残りについて、`breaks` の各項を引く。
   - 相手が生きていて版が合う → **宣言した側**（`breaks` を書いた Mod）を `failed`（`BREAKS_CONFLICT`）。
   - 相互に `breaks` している（A が B、B が A）→ **両方** `failed`。
   - ここで落ちた Mod がいたら、**5 に戻る**（依存の連鎖をやり直す）。落ちる Mod は増える一方なので必ず止まりますが、
     念のため上限を「Mod の数 + 1」回とし、超えたら `DEP_UNSTABLE`（内部エラーとして報告）。
7. **順序の決定**: 生き残りについて、`depends` と `load_after` の辺で**トポロジカルソート**する。
   - 辺の向きは「依存する側が後」。
   - 同時に並べられる候補が複数あるときは **`id` の昇順**（`<` で比べる。ロケール非依存）。
   - `load_after` の相手が居ない（任意の相手）→ **辺を捨てて警告**（`LOAD_AFTER_MISSING`）。
   - 循環 → **その循環に入っている Mod を全員** `failed`（`DEP_CYCLE`。循環の id を detail に並べる）。
8. **soft な依存と権限**: `recommends` の相手が居ない／版が合わないのは**警告だけ**（`RECOMMENDS_MISSING`。Mod は動く。
   使う側は `deps.peek` で存在を確かめる）。`suggests` は**無視**（警告も出さない。Fabric と同じ）。
   `conflicts` は**無視**（`CONFLICTS_DEPRECATED` の警告だけ）。`permissions` の承認待ちは `waiting_permissions`（他は動く）。

### 4.3 決定性の約束

- 入力の並び（発見順・ファイル名順）は**結果に影響しない**。各段で `id` の昇順に評価する。
- 同じ入力なら `order`・`status`・`issues` は**毎回同じ**（並列度・時刻・ロケールに依らない）。
- 乱数と現在時刻を使わない。`QUARANTINED`（§11）だけは実行中の履歴に依る（入力に含める）。

### 4.4 `breaks` の向き（Fabric と同じ）

- `breaks` は「**自分が**その相手と同時に入ると動かない」宣言。よって**書いた側が無効**になる。
- 「相手を止める」ための宣言ではない。**他人を止めたい**場合は、その相手の側に `breaks` を書いてもらう。
- `breaks` の範囲に `*` を書くと、**その id のどの版とも共存できない**。

### 4.5 無効化の理由の見せ方

- 一覧（Mod 画面）には**その Mod の理由**を 1 行で出し、詳細に「誰が原因か」を出す。
  例: `other_mod が必要です（>=2.0.0）。見つかった版: 1.4.2`。
- 連鎖で落ちた場合は「`dep_lib` が無効になったため」と**原因の id** を出す（深さは 1 段だけ。無限に辿らない）。
- コアの版（`api_compatibility`）が合わない場合は `API_VERSION_MISMATCH` とし、**その Mod だけ**無効（アプリは止めない）。

---

## 5. 公開 API（`api` レジストリ）

### 5.1 名前の文法と所有

```
apiName = segment { "." segment }
segment = ^[a-z][a-z0-9_]*$（2〜32 文字）
```

- 最初の segment を**名前空間**とみなす（`example_api.render` の名前空間は `example_api`）。
- 登録できるのは、**自分の `id` か、自分の `provides` の id** を名前空間に持つ名前だけ。
  他人の名前空間（`other_mod.*`）は登録できない（`PERMISSION_DENIED`）。
- 名前は**大文字を使わない**（ID と同じ理由）。
- 名前の全体は 96 文字以内、segment は 8 個まで。

### 5.2 4 つの操作

| 操作 | 意味 | 失敗したとき |
| :--- | :--- | :--- |
| `api.register(name, version, value, options?)` | 名前と版をつけて公開する。`options.deprecated` で非推奨の印 | 名前の規則違反・他人の名前空間・同じ名前の二重登録 → 例外（`CONFLICT` / `INVALID_ARGUMENT` / `PERMISSION_DENIED`） |
| `deps.require(name, range)` | 宣言した依存の API を取り出す | 宣言が無い（`PERMISSION_DENIED`）／居ない（`NOT_FOUND`）／版が合わない（`API_VERSION_MISMATCH`） |
| `deps.peek(name)` | あれば取り出す（`undefined` を返す） | 例外にしない。宣言が無い名前も `undefined` |
| `api.list()` | 公開されている API の一覧（`name`・`version`・`owner`・`deprecated`） | — |

- `require` の `range` は §2 の文法。省略時は `*`（推奨しない。警告を 1 回出す）。
- **宣言が無い名前は掴めない**（`depends` か `recommends` に名前空間を持つ id が必要）。これで「勝手に他人の API を使う」ことを防ぐ。
- `deprecated: true` の API を `require` したら、**1 回だけ**警告を出す（動く）。

### 5.3 ライフサイクル上の制約

| 時点 | できること |
| :--- | :--- |
| `onLoad` | `api.register` のみ（`deps.require` は不可。他の Mod の登録はまだ見えない） |
| 確定（ステージングのコミット） | 失敗した Mod の登録は**まとめて捨てる** |
| `onEnable` 以降 | `deps.require` / `deps.peek` / `api.list`。**`api.register` は不可**（`INVALID_ARGUMENT`） |
| `onDisable` | その Mod の登録は**自動で取り下げ**（明示の解除は不要） |

- `api.register` は **`onLoad` の間だけ**。動的に差し替えたいときは、`onLoad` で**関数**を公開し、その関数の中で実装を切り替える
  （登録の追加・削除はしない）。これで「依存する側が見える時点」が 1 つに定まる。
- `onLoad` で `deps.require` を呼んだら例外（`INVALID_ARGUMENT`。文面に「onEnable で呼ぶ」と出す）。
- 順序の保証は §4.2 の 6 段目（`depends` と `load_after`）。**`depends` は「先に `onLoad` が終わっている」ことだけを保証**し、`onEnable` の順は保証しない（Fabric と同じ考え方）。
- `api.register` に渡す値は**任意**（関数・オブジェクトを含む）。保存はしない（再起動で消える）。

### 5.4 版の互換と移行

- 版は §1 の semver。**破壊的変更はメジャー**を上げる。
- 旧メジャーは**別名 id**（`provides`）で併存させる（例: `example_api_v2` を `provides` に足す）。**メジャー 1 つ分**は残す。
- 公開済みの名前は**消さない**。消したいときは `deprecated: true` を付けて残し、次のメジャーで消す。
- 同じ名前を**同じメジャー内で別の意味**に変えない（`value` の形を変えるならメジャーを上げる）。
- `deps.require` は**範囲で判定**する（完全一致ではない）。`^1.4.0` は `1.9.0` を通す。

---

## 6. エラーコード（依存と API）

| コード | 起きる場所 | その Mod の状態 | 画面に出す文（要約） |
| :--- | :--- | :--- | :--- |
| `MANIFEST_SCHEMA` | manifest | `failed` | `schema_version` が 1 ではありません |
| `MANIFEST_ID` | manifest | `failed` | id の形が違います |
| `MANIFEST_VERSION` | manifest | `failed` | 版の形が違います |
| `MANIFEST_FIELD` | manifest | `failed` | 「項目名」の値が不正です |
| `MANIFEST_UNKNOWN` | manifest | `failed` | 知らない項目「名前」があります |
| `MANIFEST_TOO_LARGE` | manifest | `failed` | manifest が大きすぎます |
| `MANIFEST_ENTRY` | manifest | `failed` | `entrypoints` の指定が不正です |
| `DUPLICATE_ID` | 解決 2 | `failed` | 同じ id の Mod が 2 つ以上あります |
| `PROVIDES_CONFLICT` | 解決 3 | `failed` | 別名「id」を 2 つ以上の Mod が名乗っています |
| `PROVIDES_SHADOWED` | 解決 3 | `enabled`（警告） | 別名「id」は実在の Mod に譲りました |
| `DEPENDENCY_MISSING` | 解決 4 | `failed` | 「id」が必要ですが見つかりません |
| `DEP_VERSION` | 解決 4 | `failed` | 「id」は「範囲」が必要ですが、版は「実際」です |
| `DEP_SELF` | 解決 1 | `failed` | 自分自身に依存しています |
| `DEP_CYCLE` | 解決 6 | `failed`（循環の全員） | 依存が循環しています（id, id, ...） |
| `DEP_RANGE_SYNTAX` | 解決 1 | `failed` | 版の範囲「...」が読めません（項目 n、m 文字目） |
| `DEP_UNSTABLE` | 解決 5 | `failed` | 依存の解決が安定しません（内部エラー。詳細を添えて報告） |
| `BREAKS_CONFLICT` | 解決 5 | `failed`（宣言側） | 「id」と同時に使えません |
| `RECOMMENDS_MISSING` | 解決 8 | `enabled`（警告） | 推奨の依存「id」は見つかりません（版が合わないときも） |
| `CONFLICTS_DEPRECATED` | 解決 8 | `enabled`（警告） | `conflicts` は非推奨です。`breaks` を使ってください |
| `ENTRYPOINTS_UNKNOWN` | manifest | `enabled`（警告） | `entrypoints` のキー「名前」はこのゲームでは使いません |
| `LOAD_AFTER_MISSING` | 解決 6 | `enabled`（警告） | `load_after` の「id」は居ません |
| `API_VERSION_MISMATCH` | `require` / 解決 1 | `failed` | API「名前」は「範囲」が必要ですが、版は「実際」です |
| `CONFLICT` | `register` | `failed` | 名前「名前」は既に登録されています |
| `NOT_FOUND` | `require` | `failed` | API「名前」は公開されていません |
| `PERMISSION_DENIED` | `register` / `require` | `failed` | 「名前」を使う権限がありません |

- コードは §11 の語彙（`DEPENDENCY_MISSING`・`API_VERSION_MISMATCH` ほか）と**重ならない**ように足しました。
  §11 の語彙は「実行時のエラー」、ここの `MANIFEST_*` / `DEP_*` / `PROVIDES_*` は「読み込み時の判定」です。
- 画面に出す文は i18n のキー（`mod.error.<code>`）で持つ。文面に内部パスやスタックトレースを入れない。

---

## 7. 受入テストベクタ（仕様の合格条件）

実装するときは、この表が**そのままテスト**になります（コードはまだ書かない）。

### 7.1 版の比較

| 左 | 右 | 期待 |
| :--- | :--- | :--- |
| `1.2.3` | `1.2.3` | 等しい |
| `1.2.3` | `1.2.10` | 左が小さい |
| `1.10.0` | `1.9.0` | 左が大きい（数値比較） |
| `1.2.3` | `1.2.3-rc.1` | 左が大きい |
| `1.2.3-rc.1` | `1.2.3-rc.2` | 左が小さい |
| `1.2.3-rc.9` | `1.2.3-rc.10` | 左が小さい（数値） |
| `1.2.3-alpha` | `1.2.3-alpha.1` | 左が小さい（短い方） |
| `1.2.3+build.5` | `1.2.3` | 等しい |

### 7.2 範囲の評価

| 範囲 | 版 | 期待 |
| :--- | :--- | :--- |
| `*` | `0.0.1` | 真 |
| `""` | `9.9.9` | 真（警告） |
| `1.2.3` | `1.2.3` | 真 |
| `1.2.3` | `1.2.4` | 偽 |
| `=1.2.3` | `1.2.3+build` | 真（build は無視） |
| `>=1.2.0 <2.0.0` | `1.9.9` | 真 |
| `>=1.2.0 <2.0.0` | `2.0.0-rc.1` | 真（上限は pre を含めない。§2.2） |
| `^1.2.3` | `1.9.0` | 真 |
| `^1.2.3` | `2.0.0` | 偽 |
| `^0.3.1` | `0.3.9` | 真 |
| `^0.3.1` | `0.4.0` | 真（`^` はメジャー境界。§2.2） |
| `^0.3.1` | `1.0.0` | 偽 |
| `^0.0.3` | `0.0.4` | 真 |
| `^0.0.3` | `1.0.0` | 偽 |
| `~1.2.3` | `1.2.9` | 真 |
| `~1.2.3` | `1.3.0` | 偽 |
| `~1.2` | `1.2.0` | 真 |
| `~1` | `1.9.9` | 真 |
| `1.x` | `1.4.2` | 真 |
| `1.2.x` | `1.3.0` | 偽 |
| `1.2.3.x` | `1.2.3-rc.1` | 偽（下限が `1.2.3`） |
| `>=1.0.0 *` | `1.0.0` | エラー（`*` は単独のみ） |
| `>= 1.0.0` | `1.0.0` | エラー（空白不可） |
| `>=1.0.0 or <2.0.0` | `1.0.0` | エラー（OR なし） |
| `1.2` | `1.2.0` | エラー（3 つの数字が必要） |
| `^1.x` | `1.0.0` | エラー（`.x` に `=` 以外の演算子） |
| `=1.2.x` | `1.2.9` | 真（`1.2.x` と同じ） |

### 7.3 解決のシナリオ

| # | 入力（id: 版・宣言） | 期待 |
| :--- | :--- | :--- |
| S1 | `a` のみ | `order = [a]`、全部 `enabled` |
| S2 | `a: depends b`、`b` あり | `order = [b, a]` |
| S3 | `a: depends b: ^2`、`b: 1.4.2` | `a` は `failed`（`DEP_VERSION`）、`b` は `enabled` |
| S4 | `a: depends b`、`b: depends c`、`c` なし | `a`・`b` とも `failed`（`DEPENDENCY_MISSING`。`a` の detail に `b`） |
| S5 | `lib: provides api`、`use: depends api: ^1` | 両方 `enabled`、`order = [lib, use]`、`providedIds = { api: lib }` |
| S6 | `lib1: provides api`、`lib2: provides api` | 両方 `failed`（`PROVIDES_CONFLICT`） |
| S7 | `impl1` が `breaks other_impl: *`、`other_impl` あり | `impl1` が `failed`（`BREAKS_CONFLICT`）、`other_impl` は `enabled` |
| S8 | `a` と `b` が相互に `breaks` | 両方 `failed` |
| S9 | `a: depends b`、`b: depends a` | 両方 `failed`（`DEP_CYCLE`） |
| S10 | `a: load_after b`、`b` なし | `a` は `enabled`（`LOAD_AFTER_MISSING` の警告） |
| S11 | `a` と `b` が独立、`b` を先に発見 | `order = [a, b]`（id の昇順。発見順に依らない） |
| S12 | `a: depends b`、`b` が循環で `failed` | `a` は `failed`（`DEPENDENCY_MISSING`） |
| S13 | `a: recommends b`、`b` なし | `a` は `enabled`（`RECOMMENDS_MISSING` の警告）、`order = [a]` |
| S14 | `a: suggests b`、`b` なし | `a` は `enabled`。`issues` に何も入らない |
| S15 | `a: environment server`、`b: depends a` | `a` は解決の外（一覧にも出ない）、`b` は `failed`（`DEPENDENCY_MISSING`） |
| S16 | `a: conflicts b: *`、`b` あり | 両方 `enabled`（`a` に `CONFLICTS_DEPRECATED` の警告だけ） |

### 7.4 API のシナリオ

| # | 入力 | 期待 |
| :--- | :--- | :--- |
| A1 | `lib` が `onLoad` で `api.register("example_lib.render", "1.4.0", v)`、`use` が `onEnable` で `require("example_lib.render", "^1.4.0")` | 値が取れる。`order = [lib, use]` |
| A2 | 同上で `use` の `depends` が `example_lib` ではない | `require` が `PERMISSION_DENIED` |
| A3 | `lib` の版が `2.0.0`、`use` が `^1.4.0` | `API_VERSION_MISMATCH`。`use` は `failed` |
| A4 | `other` が `api.register("example_lib.x", ...)` | `PERMISSION_DENIED`（他人の名前空間） |
| A5 | 同じ名前を 2 回 `register` | 2 回目は `CONFLICT` |
| A6 | `use` が `onLoad` で `require` | 例外（`INVALID_ARGUMENT`） |
| A9 | `lib` が `onEnable` で `register` | 例外（`INVALID_ARGUMENT`。§5.3） |
| A7 | `peek` で居ない名前 | `undefined`（例外にしない） |
| A8 | `provides: [example_api]` の Mod が `api.register("example_api.render", ...)` | 成功（別名の名前空間も自分のもの） |

---

## 8. 本家（Fabric）との違い（確定版）

| 項目 | Fabric | こちら | 理由 |
| :--- | :--- | :--- | :--- |
| 解決の方式 | SAT（充足可能かを解く） | 段階的な除去＋トポロジカルソート | 結果を**決定的**にし、理由を 1 つに絞る（[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)） |
| 依存の失敗 | 起動しない | **その Mod だけ**無効 | アプリは落とさない（§11） |
| 未知フィールド | 警告して無視 | **拒否** | 綴り間違いを黙って捨てない |
| `recommends` / `suggests` | 2 種（soft） | **同じ 2 種**（無くても動く。`recommends` は警告・`suggests` は無視） | Fabric の語彙に寄せた（第 2 段） |
| `environment` | あり（`*`/client/server） | **あり**（同じ値。`server` は解決の外へ出す） | Fabric の語彙に寄せた（第 2 段） |
| `jars`（ネスト） | あり | なし | ライブラリ Mod の成立に不要 |
| `entrypoints` | キー → クラスの配列。任意キーも使える | **キー → モジュールの配列**。任意キーは警告して無視 | Fabric の形に寄せた（第 2 段）。API を配る口は `api` レジストリ |
| `mixins` / `accessWidener` | あり | なし | バイトコードを書き換えない |
| `conflicts` | 非推奨で残る（解決では無視） | **同じ**（受理して無視。警告を 1 行） | Fabric と同じ扱い（第 2 段） |
| `breaks` の向き | 書いた側が動かない | **同じ** | 迷わない |
| 範囲の `^0.x` | `^0.3.1` は `<1.0.0`（メジャー境界） | **同じ**（`^0.3.1` は `<1.0.0`） | npm の「0 の特例」は入れない。メジャーで区切る方が説明しやすい |
| 範囲の pre | 除外の規則あり | 単純比較（除外しない） | 述語を小さく保つ。pre を配るときは明示する |
| `version` の `${...}` 展開 | あり（ビルド時） | なし（静的） | 配布は公式。ビルド側で埋める |

---

## 9. 決めたこと・決めなかったこと

### 9.1 これで決まったこと（調査 §9 の未確認 4 件）

| 未確認だったこと | 決定 |
| :--- | :--- |
| `id` の文字種の検査 | §3.1 の `^[a-z][a-z0-9_.-]{1,31}$` と §2 の規則（予約 id を含む） |
| 循環 `depends` を許すか | **許さない**。循環の全員を `failed`（`DEP_CYCLE`）。順序を決められないため |
| `provides` の実物（Fabric API の各モジュール） | 仕様には不要。カタログの表示例としてのみ扱う |
| `version` の `${...}` 展開 | **使わない**。manifest は静的（ビルド側で埋める） |

### 9.2 決めなかったこと（実装時に決める。仕様の外）

- 解決の**実装言語と置き場所**（コアのどこに置くか）・自己検査の書き方
- 画面（Mod 一覧・依存の詳細）の見た目と操作（`screens.md` の担当）
- カタログ API の JSON 形式（`mods.md` §18 と T21）
- `deps.require` の範囲が `*` のときの警告の文面
- pre 版を配るかどうかの運用（配るなら範囲の書き方を追加で決める）

### 9.3 この文書を変えるとき

1. 規則を変えるなら、まず**この文書**を直し、`mods.md`（概要）と ADR-0017（理由）を合わせる。
2. §7 の表に**行を足す**（新しい規則には必ずテストベクタを付ける）。
3. 版を上げる（`1.1` など）。破壊的なら ADR を追加する。
