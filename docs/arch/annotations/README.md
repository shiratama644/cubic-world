# 画面アノテーション（一致度チェックの基準データ）

> 画面の「あるべき姿」を数値にしたファイルを置きます。`bun run fidelity` はここを読み、
> 実装側の実測（`research-assets/actuals/`）と比べて [レポート](../../research/menu-fidelity_REPORT.md) を出します。
> 仕組みと合否基準は [`../../planning/MENU_FIDELITY_PLAN.md`](../../planning/MENU_FIDELITY_PLAN.md) §10.4、
> 色と寸法の正本は [`../theme.md`](../theme.md)、画面上の意味は [`../screens.md`](../screens.md)。

## 1. いまの状態

**アノテーションはまだ 1 件もありません。** 作るには 1.21.11 の実機スクリーンショットから
矩形（位置と大きさ）を読む必要があり、それがまだ取れていません（計画 §10.2）。
推測で矩形を埋めると「実装に合わせた基準」になり、一致度チェックの意味が無くなるので置いていません。

| 画面 | アノテーション | 足りないもの |
| :--- | :--- | :--- |
| `title` | 未作成 | 1.21.11 の撮影（GUI Scale 1・1280×720） |
| `pause` | 未作成 | 同上 |
| `options` | 未作成 | 同上 |
| `options_video` | 未作成 | 同上 |

撮影が済んだら、下の形式で `1.21.11/<screen>.json` を足すだけで比較が始まります（コードは変更しません）。
撮り方は [`../../ops/MENU_CAPTURE_KIT.md`](../../ops/MENU_CAPTURE_KIT.md)（6 枚・GUI Scale 1・1280×720）にまとめてあります。

## 2. ファイルの置き方

```
docs/arch/annotations/
├── README.md          … このファイル（読み飛ばされる）
└── 1.21.11/
    ├── title.json     … 画面 ID がファイル名
    ├── pause.json
    ├── options.json
    └── options_video.json
```

- ファイル名は [`screens.yml`](../screens.yml) の **画面 ID** に合わせます（実測側のファイル名も同じ）。
- ディレクトリは何段でも掘れます（`1.21.11/` は版の区切り）。`_` で始まるファイルは読み飛ばすので、
  下敷きやメモは `_schema.json` のように置けます。

## 3. 形式（`schema_version: 1`）

```json
{
  "schema_version": 1,
  "screen": "pause",
  "viewport": [1280, 720],
  "source_ref": "1.21.11/pause@gu1.png",
  "evidence": "direct",
  "elements": [
    { "id": "game_menu_title", "role": "heading", "rect": [560, 60, 160, 20], "text": "Game Menu" },
    { "id": "back_to_game", "role": "button", "rect": [540, 200, 200, 20], "text": "Back to Game" },
    { "id": "fov_slider", "role": "slider", "rect": [540, 340, 200, 20], "state": "hover" }
  ],
  "probes": [
    { "at": [640, 210], "expect": "#707070", "note": "ボタンの塗り（中央）" }
  ]
}
```

| 項目 | 必須 | 意味 |
| :--- | :--- | :--- |
| `schema_version` | はい | いまは `1`。形を変えたら上げて、読み込み側も分岐する |
| `screen` | はい | 画面 ID。ファイル名と一致していること |
| `viewport` | はい | 撮影した画面の大きさ（論理ピクセル）。撮影条件は 1280×720・GUI Scale 1 |
| `source_ref` | はい | 根拠にした画像。`research-assets/` からの相対パス（画像は Git に入れない） |
| `evidence` | はい | `direct` = 1.21.11 の実画面を読んだ／`indirect` = 1.21.11 以外の画像・wiki・記憶から補った。**`indirect` は合格に数えない**（§5） |
| `elements[]` | はい | 画面に出る部品。空配列は不可 |
| `probes[]` | いいえ | 色の抜き取り箇所（L3 の色差） |

### 3.1 `elements[]`

```json
{ "id": "back_to_game", "role": "button", "rect": [540, 200, 200, 20], "text": "Back to Game", "state": "normal" }
```

| 項目 | 必須 | 意味 |
| :--- | :--- | :--- |
| `id` | はい | 画面の中で一意。`snake_case`。並び順の比較にも使う（上から下、左から右） |
| `role` | はい | 部品の種類（下の表）。見た目ではなく**役割**で付ける |
| `rect` | はい | `[x, y, 幅, 高さ]`。左上が原点、**論理ピクセル（viewport 基準）** |
| `text` | いいえ | 画面に出る文字。翻訳キーではなく**表示文字列**（`lang/en_us.json` の値）。記号はそのまま |
| `state` | いいえ | `normal`（既定）`hover` `focus` `disabled` `selected`。静止画に写っている状態を書く |

`role` は 13 種です。

| `role` | 使うもの |
| :--- | :--- |
| `button` | 押すと何かが起きるボタン（`Done` など） |
| `slider` | つまみを動かして値を変えるもの（`FOV` など） |
| `toggle` | 押すたびに切り替わるボタン（`VSync` の `ON`/`OFF` など） |
| `checkbox` | 四角のチェック（`Fullscreen` など） |
| `text_field` | 文字を打ち込む欄 |
| `label` | 値や短い説明（`70` など） |
| `heading` | 画面や区切りの見出し（`Game Menu`、`Display`） |
| `section` | 見出しを含む区切り全体を囲む枠 |
| `icon` | 絵だけの部品（`x` の閉じる釦など） |
| `scrollbar` | つまみと溝 |
| `panel` | 背景・暗幕・リストの下地 |
| `decor` | 飾り（区切り線・ロゴなど） |
| `list` | 行が並ぶ一覧（ワールド一覧など） |

### 3.2 `probes[]`

```json
{ "at": [640, 210], "expect": "#707070", "note": "ボタンの塗り（中央）" }
```

`at` は viewport 上の座標、`expect` は期待する色（`#rrggbb`）。実測画像の同じ座標を抜き、
色差（CIEDE2000）が 3 以下なら合格です。**文字の上は避けます**（フォントで変わるため）。
色は [`theme.default.json`](../theme.default.json) の値と揃えてください。

### 3.3 画像から候補を出す（下書き用の道具）

撮った画像があれば、部品の矩形の候補を機械で出せます。

```sh
bun run fidelity:annotate -- research-assets/1.21.11/pause@gu1-1280x720.png --screen pause --draft docs/arch/annotations/1.21.11/pause.json
```

- 探すもの: バニラの寸法（**200×20**・**150×20**・**120×20**・**20×20**）で、**枠が黒か白**（PNG なのでにじまない）・中身が単色のもの。ホバーの白枠・無効（暗い塗り）・スライダーの溝も見つけます。
- 出すもの: 矩形・役割の推測・枠と塗りの色（`probes` の下書きつき）。`--json` で機械向け、`--gu 2` で GUI Scale 2 の画像にも使えます。
- **下書きはそのまま使わない。** `id` を [`screens.yml`](../screens.yml) の id に、`text` を `lang/en_us.json` の値に、`role` を意味に合わせて直します。寸法だけでは `button` / `slider` / `toggle` / `text_field` を区別できません（どれも 200×20）。
- **見つからないもの**（目で見て足す）: 上の寸法に無い部品（タブ・小さいボタン）、枠が灰色のテキスト入力（`#a0a0a0`）、文字だけの見出し・ラベル、半透明の暗幕、スライダーのつまみ（8×20）、スクロールバー。
- 検出はバニラの実スプライト 7 枚（`button`・`button_highlighted`・`button_disabled`・`slider`・`slider_highlighted`・`checkbox`・`checkbox_selected`）で確認済み。`tab`（角が斜め）は四角でないので見つかりません（自己検査にも合成画像での検出を入れてあります）。
- 撮影が GUI Scale 2 なら矩形も 2 倍です。アノテーションは **GUI Scale 1 の画像**で作ってください。

## 4. 実測側（`research-assets/actuals/`）

アプリ側の画面を同じ形式で書き出したものです（`elements` の形は同じ、`probes` は不要）。

### 4.1 アプリ側の取り決め（付ける属性）

| 属性 | 付ける場所 | 意味 |
| :--- | :--- | :--- |
| `data-cw-id` | 測る要素 | アノテーションと同じ id。画面の中で一意 |
| `data-cw-role` | 同上 | 部品の種類（§3.1 の 13 種） |
| `data-cw-state` | 同上（任意） | `normal` / `hover` / `focus` / `disabled` / `selected` |
| `data-cw-text` | 同上（任意） | いま表示している文字（翻訳後） |
| `data-cw-screen` | `<html>` | 画面 ID（`pause` など） |
| `data-cw-theme` | `<html>`（任意） | テーマ名。省略は `default` |

- 測る単位は **role の箱**（ボタン・スライダー・見出し・パネルなど）。背景や暗幕も `panel` として測ります。
- 文字は要素の内側に入れ、`data-cw-text` に**表示中の文字列**を出します（アノテーションの `text` と比べるため）。
- 画面を実装するときに一緒に付けるので、あとから測るために作り直す必要はありません。

### 4.2 採取する

アプリを **1280×720・CSS 1px = 1vp**（GUI Scale 1 と同じ条件）で開き、開発者ツールのコンソールで:

```sh
bun run fidelity:actuals --snippet   # 出たコードを貼る
```

要素の矩形（CSS px）を集めて、JSON をクリップボードに入れます（`copy` が無い環境ではログに出ます）。
画面を切り替えたら、その画面のぶんだけもう一度走らせます。

### 4.3 置く（`bun run fidelity:actuals`）

```sh
bun run fidelity:actuals -- <採取した json> [--png <スクショ>] [--out <フォルダ>]
```

- `devicePixelRatio` で割って **vp** にし、**0.5vp 単位**に丸め、**上から下・左から右**に並べ替えます（並び順の比較に効く）。
- 大きさ 0 の要素は落とします。id の重複・不明な role・空の `elements` は**エラー**にします。
- 書き出し先は `research-assets/actuals/<screen>.json`（**Git 管理外**）。`--png` を付けるとスクショも同じ名前で置き、**大きさが viewport と違えば何も書きません**。
- アノテーションがある画面なら、書いたあとに **id の過不足**を表示します（L1 の対象がそろっているかの確認）。
- `theme` が `default` 以外の画面は比較しません（基準が変わるため）。

## 5. 判定

| 段 | 見るもの | 合格 |
| :--- | :--- | :--- |
| L1 構造 | 部品の過不足・`role`・`text`・並び順 | 一致率 100% |
| L2 配置 | `rect` の差（±2vp） | 95% 以上 |
| L3 見た目 | **アノテーションの矩形の内側だけ**のピクセル差分（文字は除く）／`probes` の色差 | 差分 5% 以下・色差 3 以下 |

`evidence` が `indirect` の画面は、数値は出しますが**合格にしません**（1.21.11 で撮り直すまで保留）。
実測が無い画面は「未比較」として表に残します。

L3 が矩形の内側だけを見るのは、**背景（ワールド・パノラマ）は再現できない**ためです。背景の違いを見た目の誤りに混ぜません。
暗幕のような半透明の部品は、後ろのワールドで色が変わるので `probes` の対象にしません（不透明なボタン・スライダーで測ります）。

## 6. コマンド

```sh
bun run fidelity:check   # 自己検査＋形式＋L1（画像が無くても通る。CI で回す）
bun run fidelity         # 上に加えて L2・L3 を測り、レポートを書き出す
bun run fidelity:shots   # 撮影が規約どおりか（名前・大きさ・_meta.json・足りない枚数）
bun run fidelity:annotate -- <png> --screen <id> [--draft <path>]  # 画像から矩形の候補
```

| 引数 | 既定 | 意味 |
| :--- | :--- | :--- |
| `--annotations <dir>` | `docs/arch/annotations` | アノテーションの場所 |
| `--actuals <dir>` | `research-assets/actuals` | 実測（JSON と PNG）の場所 |
| `--tolerance <vp>` | `2` | L2 の許容（論理ピクセル） |
| `--report` / `--report-to <path>` | `docs/research/menu-fidelity_REPORT.md` | レポートの書き出し |

画像が無くても L1 は測れます。スクリーンショットが揃う前でも、構造のずれは今すぐ検出できます。

## 7. 作るときの決まり

1. **推測で埋めない。** 読めない矩形は書かずに `indirect` を付け、`source_ref` に何を見たかを残す。
2. **1.21.11 以外の画像から矩形を取らない。** 版が違う画像は色の裏取りにだけ使う（リサーチ §4.1 の失敗）。
3. **`text` は `lang/en_us.json` の値。** 記憶や wiki の言い回しではなく、1.21.11 の言語ファイルと照合する。
4. **GUI Scale 1 で撮る。** 論理ピクセルと画像のピクセルを 1 対 1 にするため（OS のスケーリングも切る）。
5. **数値を直したら根拠も直す。** `source_ref` と `evidence` が古いままだと、あとで信用できなくなる。
