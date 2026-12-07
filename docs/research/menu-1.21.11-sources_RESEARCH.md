# 1.21.11 のメニューの一次資料（T24）

> 目的: [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md) の T24（一次資料を集める）。
> 集めたもの・測った値・**まだ取れていないもの**を分けて記録します。
> 取得日: 2026-11-30。対象版: **Java Edition 1.21.11**。

## 1. 取れたもの／取れていないもの

| 種別 | 状態 | 取得方法 | 保存先 | 何が分かる |
| :--- | :--- | :--- | :--- | :--- |
| 画面の構成・項目・既定値 | **取得済み** | `fetch_page` で minecraft.wiki の `Options` を読む | この文書 §2 / [`../arch/screens.yml`](../arch/screens.yml) | 3 区切り（Display / Quality & Performance / Preferences）と項目名 |
| **バニラの GUI スプライト** | **取得済み** | GitHub のアセットミラー `InventivetalentDev/minecraft-assets` の **`1.21.11` ブランチ**を contents API（base64）で取得 | `research-assets/vanilla-gui/1.21.11/`（**Git 管理外**） | ボタン・スライダー・チェックボックス・スクロールバー・区切り線・背景の**実寸と実色** |
| **バニラの `en_us.json`** | **取得済み** | 同上（`assets/minecraft/lang/en_us.json`） | 同上 | 画面見出しとボタンの**正確な英語**（`Game Menu`・`Display` など） |
| 実画面の画像（1.21.11） | **未取得** | `image_search` を試したが、出てくるのは **1.16〜1.20 系**（映像設定がタブ式） | `image-search/`（Git 管理外） | — （1.21.11 のレイアウトの根拠にしない） |
| 実機スクショ（1.21.11・GUI Scale 1） | **未取得（ブロッカー）** | 利用者の環境で撮る必要がある | — | 要素の矩形（配置）・余白・行間 |
| フォントの字形・文字色 | **未取得** | — | — | 文字の見た目（§5） |

### 1.1 版の根拠

- スプライトと `lang` は、**1.21.11 のブランチ**から取得しています。取得時のコミットは
  **`0c2358f50e81e34def33b75af34fc65409893dc0`**（2026-10-08）。この SHA を
  [`../arch/theme.default.json`](../arch/theme.default.json) の `source` に残しています。
- `api.github.com` 以外（`raw.githubusercontent.com`・`minecraft.wiki` の画像 URL）からは**取得できません**（実測 000）。
  画像は「`image_search`」「GitHub の contents API」「利用者のスクショ」の 3 経路だけです。

## 2. minecraft.wiki から確定したこと（画面の構成）

| 論点 | 結論 | 根拠 |
| :--- | :--- | :--- |
| 映像設定の区切り | **Display / Quality & Performance / Preferences** の 3 つ | `Options` の目次と本文、および `lang` の見出しキー |
| 区切りの見出しキー | `options.video.display.header` / `options.video.quality.header` / `options.video.preferences.header` | `en_us.json`（実データ） |
| 画面見出し | `Video Settings`（`options.videoTitle`） | 同上 |
| ポーズ画面の見出し | `Game Menu`（`menu.game`） | 同上 |
| ポーズ画面のボタン | `Back to Game`（`menu.returnToGame`）/ `Save and Quit to Title`（`menu.returnToMenu`）/ `Options...`（`menu.options`） | 同上 |
| タイトル画面のボタン | `Singleplayer` / `Multiplayer` / `Options...` / `Quit Game` | 同上 |
| 閉じるボタン | `Done`（`gui.done`）/ `Back`（`gui.back`）/ `Cancel`（`gui.cancel`） | 同上 |
| 設定項目の一部の正確な名前 | `Max Framerate`（`options.framerateLimit`）/ `Invert Mouse X`・`Invert Mouse Y`（`options.invertMouseX`・`options.invertMouseY`）/ `Chunk Fade Time`（`options.chunkFade`）/ `Cloud Distance`（`options.renderCloudsDistance`）/ `See-Through Leaves`（`options.cutoutLeaves`）/ `Brightness`（`options.gamma`） | 同上 |

- これらは [`../arch/screens.yml`](../arch/screens.yml) の `label` と一致しています（違うものは T25 で直す）。

## 3. バニラのスプライトを実測した値（1.21.11）

測り方は「PNG を読み、辺・内側・角のピクセルを見る」。**すべて GUI Scale 1 の px（= vp）**です。

### 3.1 ボタン（`widget/button.png`、200×20）

| 位置 | 通常 | ホバー | 無効 |
| :--- | :--- | :--- | :--- |
| 外枠 1px | `#000000` | `#ffffff` | `#000000` |
| 内側の明るい縁（上・左）1px | `#aaaaaa` | `#ffffff` | なし |
| 内側の暗い縁（下・右）1px | `#565656` | `#5c5c5c` | なし |
| 塗り（上から下） | `#6b6b6b` → `#717171` → `#6f6f6f`（本体）→ `#585858` → `#565656` | `#757575` 前後 | `#2c2c2c` 前後 |

- 寸法は **200×20 が既定**（`Button.DEFAULT_WIDTH` 相当）。内側は 198×18。
- 明るい縁と暗い縁で**ベベル**を作っている（グラデーションではない）。

### 3.2 スライダー（`widget/slider.png` 200×20 / `slider_handle.png` 8×20）

| 部品 | 値 |
| :--- | :--- |
| トラックの枠 | 1px `#000000`（ホバー時は `#ffffff`） |
| トラックの塗り | `#2b2b2b` → `#2d2d2d`（中央） → `#292929` |
| つまみ | **8×20**。枠 1px `#000000`、明るい縁 `#aaaaaa`、塗り `#6e6e6e` |

### 3.3 その他の部品

| 部品 | サイズ | 色 |
| :--- | :--- | :--- |
| チェックボックス `checkbox.png` | **20×20** | 枠 1px `#000000`、塗り `#2c2c2c`（選択時は白いチェック） |
| テキスト入力 `text_field.png` | 200×20 | 枠 1px **`#a0a0a0`**（ホバー時 `#ffffff`）、塗り `#000000` |
| スクロールバー `scroller.png` | **6×32**（最小高） | 塗り `#c0c0c0`、下 1px `#808080` |
| スクロールバーの溝 `scroller_background.png` | 6×32 | `#000000`（不透明） |
| 区切り線（上）`header_separator.png` | 32×2 | 1 行目 `#ffffff`（不透明度 20%）、2 行目 `#000000`（75%） |
| 区切り線（下）`footer_separator.png` | 32×2 | 上の行が黒、下の行が白（上下反転） |
| 背景の暗幕 `menu_background.png` | 16×16 を敷き詰め | `#000000`（**不透明度 25%**） |
| 一覧の暗幕 `menu_list_background.png` | 16×16 を敷き詰め | `#000000`（**不透明度 44%**） |
| ワールド内の暗幕 `inworld_menu_background.png` | 16×16 | 同上（25%） |
| ワールド内の一覧 `inworld_menu_list_background.png` | 16×16 | 同上（44%） |
| タブ `tab.png` | 130×24 | 参考（今回の画面では使わない） |
| スロット枠 `slot_frame.png` | 80×80 | 参考（インベントリで使う。今回の画面では使わない） |

- 「不透明度 25%」は**アルファ 64/255**、「44%」は**アルファ 112/255** の実測値です（丸めた言い方）。

## 4. 画像検索で分かったこと（と、使わなかった理由）

- `image_search` で「Minecraft 1.21.11 video settings」を検索すると、**古い版の画面**（映像設定がタブ式、または 2 列の旧 UI）が返ります。
- 古い画面でも **ボタンの絵・暗幕・区切り線は 1.21.11 とほぼ同じ**（スプライトが変わっていないため）。
  そのため「部品の色」の裏取りには使えますが、**要素の配置の根拠には使えません**（1.21.11 で区切りが 3 つに変わっている）。
- 記録: 取得した画像は `image-search/`（Git 管理外）にあり、`evidence` は **`indirect`（部品のみ）**として扱います。

### 4.1 実画面の画像との突き合わせ（部品の色の裏取り）

手元に落ちた画像（1.17.1 + OptiFine の映像設定、1214×740）の色を数え、スプライトの実測値と同じ色が出るかを確かめました。

| スプライトから測った値 | 実画面の画像に存在したか |
| :--- | :--- |
| `#6f6f6f`（ボタンの塗り） | **あり**（画面で最も多い色の 1 つ） |
| `#aaaaaa`（内側の明るい縁） | **あり** |
| `#565656`（内側の暗い縁） | **あり** |
| `#2c2c2c`（無効・スライダーの塗り） | **あり** |

- 結論: **部品の色はスプライトの実測値で正しい**（描画後も同じ値になる）。
- 一方、その画像の**配置は使えません**。1.17.1 + OptiFine で 1.21.11 と構成が違い、GUI Scale も 3 のためです。
  「色は画像で裏が取れるが、**矩形は 1.21.11 のスクショでしか取れない**」ことが、この 1 枚で確かめられました。

## 5. まだ足りないもの（T25 のブロッカー）

1. **実機スクショ（1.21.11・GUI Scale 1・1280×720）** — 要素の矩形を測るのに必須。撮り方は
   [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md) §10.2.3。
2. **文字の色と影** — スプライトからは分からない（コードで描く）。スクショのサンプリングで決める。
3. **行間・余白・列幅** — レイアウト定数。スクショから測る。
4. **遷移とホバーの時間** — 動画フレームが要る（後回し）。

## 6. 再取得の手順（同じ値をもう一度取る）

```bash
# 1. ブランチの SHA を確認（1.21.11 が動かないように固定する）
curl -s https://api.github.com/repos/InventivetalentDev/minecraft-assets/branches/1.21.11

# 2. スプライトを取る（contents API の base64 をデコード）
python3 - <<'PY'
import json, urllib.request, base64
API = "https://api.github.com/repos/InventivetalentDev/minecraft-assets/contents"
req = urllib.request.Request(f"{API}/assets/minecraft/textures/gui/sprites/widget/button.png?ref=1.21.11",
                             headers={"User-Agent": "cubic-world-research"})
open("research-assets/vanilla-gui/1.21.11/widget/button.png", "wb").write(
    base64.b64decode(json.load(urllib.request.urlopen(req))["content"]))
PY

# 3. 色を測る（Pillow）
python3 -c "from PIL import Image; im=Image.open('research-assets/vanilla-gui/1.21.11/widget/button.png').convert('RGBA'); print(im.size, [im.getpixel((100,y)) for y in range(im.size[1])])"
```

- `research-assets/` は **Git 管理外**（[`.gitignore`](../../.gitignore)）。リポジトリに入るのは、
  この文書と [`../arch/theme.default.json`](../arch/theme.default.json) の**数値だけ**です。

## 7. 出典

| 出典 | URL | 取得日 | 何に使ったか |
| :--- | :--- | :--- | :--- |
| Minecraft Wiki「Options」 | <https://minecraft.wiki/w/Options> | 2026-11-30 | 3 区切り・項目・既定値 |
| minecraft-assets（1.21.11） | <https://github.com/InventivetalentDev/minecraft-assets/tree/1.21.11> | 2026-11-30（commit `0c2358f`） | スプライトの実寸・実色、`en_us.json` |
| 利用者の実画面（1.21.10、2026-11-30 提供） | — | 2026-11-30 | [`screens.md`](../arch/screens.md) §7.1 の並びの確定（**1.21.10 のため `indirect`**） |
