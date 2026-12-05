# 調査: Minecraft Java Edition 1.21.11 の画面

**調査日**: 2026-11-28
**対象**: Minecraft Java Edition 1.21.11（2025-12-09 リリース、プロトコル 774、Java 21 以上）
**目的**: タイトル画面・ポーズ画面・設定画面を同じ構成で作るため、項目・並び・既定値を一次情報から写し取る。
**反映先**: [`../arch/screens.yml`](../arch/screens.yml)（正本）と [`../arch/screens.md`](../arch/screens.md)。

## 1. 出典

| 出典 | 版・時点 | 使いどころ |
| :--- | :--- | :--- |
| <https://minecraft.wiki/w/Java_Edition_1.21.11> | 1.21.11 | 変更点（映像設定の再編・プリセット・削除された項目） |
| <https://minecraft.wiki/w/Java_Edition_1.21.11/Development_versions> | 25w41a / 25w44a / 25w46a | 変更のスナップショット単位の記述（改名・追加の順序） |
| <https://minecraft.wiki/w/Options> | 現行（26.3 時点） | 全設定の一覧・説明・既定値。3 つの区切りの構成 |
| <https://minecraft.wiki/w/Options?oldid=3310216> | 2025-12-09 16:24 | 1.21.11 直後の記述（映像設定はまだ旧構成で「needs update」が付いていた） |
| <https://minecraft.wiki/w/Game_Menu> | 現行 | ポーズ画面のボタン |
| <https://minecraft.wiki/w/Title_screen> | 現行 | タイトル画面のボタン |
| <https://minecraft.wiki/w/Graphics_settings> | 現行 | Fast / Fancy / Fabulous! の意味（葉と半透明） |
| <https://minecraft.wiki/w/Controls> | 現行 | キーの既定値（既存の [`minecraft-controls_RESEARCH.md`](./minecraft-controls_RESEARCH.md) に一覧あり） |

## 2. 1.21.11 で変わった点（確認できたもの）

1. **映像設定が 3 つの区切りになった** — Display / Quality & Performance / Interface。25w44a で Interface は **Preferences** に改名。
2. **Graphics の 3 択が Preset スライダーになった** — Fast / Fancy / Fabulous! / Custom。Preset は Quality & Performance の多くの項目をまとめて動かし、1 つでも手で変えると Custom になる。**新しいプレイヤーの既定は Fancy**。
3. **映像設定から 4 項目が外れた** — View Bobbing・Glint Speed・Glint Strength・FOV Effects（アクセシビリティ設定と重複していたため）。
4. **スライダーの操作** — マウスで離すと最寄りの値に吸着する。キーボードの左右は 1px ではなく次の値へ動く。
5. **Music Toast** — 旧 Show Music Toast。Never / Pause Menu / Pause Menu and Toast の 3 状態（25w46a で改名）。
6. **警告画面（パックの警告など）がフェードインする** — フェードイン時間は映像設定から変える。
7. **GUI Scale を `Ctrl` + ホイールで変えられる**。
8. **F3 のボタン名** — `inF3` から `inOverlay` へ（デバッグの画面。このゲームは対象外）。
9. **検索欄の追加** — 言語の一覧（25w44a）、単一バイオームの設定。

## 3. 画面ごとの構成（写し取った内容）

| 画面 | 構成 |
| :--- | :--- |
| タイトル画面 | パノラマ・ロゴ・スプラッシュ。2 列のボタン（シングルプレイ / マルチプレイ / Realms、オプション / 終了）、左下にアイコン（言語（Earth）・アクセシビリティ（Person））。左下に版、右下に著作権。**1.21.11 にフレンドのアイコンは無い**（26.2 で追加。§7.2） |
| ポーズ画面 | 上部に「Game Menu」の見出し。2 列（ゲームに戻る / 保存してタイトルへは全幅、進捗 / 統計、バグ報告 / フィードバック、オプション / **Open to LAN**）。マルチではプレイヤー一覧。**難易度**ボタンあり。**サーバーのリンクとフレンドは 1.21.11 に無い**（§7.2） |
| Options | 2 列のボタンと Done。映像・操作・言語・チャット・アクセシビリティ・オンライン・テレメトリ・クレジットなどへの入口 |
| 映像設定 | Display（解像度・GUI Scale・全画面・明るさ・チャンクのフェード）/ Quality & Performance（Preset・描画距離・雲の距離・Anisotropic Filtering・テクスチャの補間・影など）/ Preferences（自動保存の表示・周辺減光・攻撃インジケーター） |
| 操作 | Mouse Settings... と Key Binds... の下に、スニーク・スプリント・攻撃・使用の Hold/Toggle、自動ジャンプ、スプリント受付時間。**終了ショートカットは 26.3 の後発**（1.21.11 に無い） |
| マウス設定 | 感度・スクロール感度・1 段ずつ・左右反転・上下反転・カーソルの形 |
| チャット設定 | 表示・色・リンク・不透明度・文字の大きさ・行間・遅延・幅・高さ・ナレーター・候補など |
| アクセシビリティ | ナレーター・ハイコントラスト・文字の背景・通知時間・揺れ・歪み・視野の変化・被弾の傾き・光沢・空の閃光・単色ロゴ・パノラマ・スプラッシュ・トロッコ |

既定値は [`../arch/screens.yml`](../arch/screens.yml) の `settings.*.default` に 1 つずつ書いています（描画距離 12、処理距離 12、感度 100%、明るさ 50、GUI Scale Auto、最大 120fps など）。

## 4. 確かめられなかったこと

2026-11-28 の追加調査（[§7](#7-追加調査2026-11-28版の切り分け)）で、下の 4 件のうち 3 件は解決しました。残っているのは FOV の位置と、既定値の細部です。

2026-11-30 に利用者から 1.21.11 の実行画面（ポーズ画面と Options）の提供を受け、FOV の位置・難易度のボタンの場所・2 項目の存在・Essential の列の位置が確定しました（§8）。

- ~~**FOV の位置**~~（解決）: **Options 画面の最上部（左）**。映像設定には無い。
- ~~**1.21.11 に無い項目の切り分け**~~（解決）: バージョン履歴で 1 項目ずつ追加版を確認した。
- ~~**ポーズ画面のフレンド・ソーシャル・サーバーリンク**~~（解決）: 3 つとも 1.21.11 には無い（§7）。
- **Online... の入口**（新たに判明）: Options 画面にボタンが無いのに、履歴では Online Options は 1.18 で追加されている（§8.3）。
- **既定値の細部**（未解決）: 画面解像度に依存する値（GUI Scale・描画距離の上限）は環境で変わる。

## 5. 調査の方法（再現手順）

1. 現行の `Options` を節ごとに読み、項目名・説明・既定値を表にする。
2. `Java_Edition_1.21.11` と開発版のページで、その版の変更を拾う。
3. 版の時点の記述が要るときは MediaWiki の API で版を探し、`?oldid=` で読む。
   例: `https://minecraft.wiki/api.php?action=query&prop=revisions&titles=Options&rvlimit=10&rvstart=2026-02-15T00:00:00Z&rvdir=older&rvformat=json`
4. 現行 wiki と 1.21.11 の変更点が食い違う項目は、`verify: 未確認` として残す（勝手に断定しない）。

## 6. この調査から決めたこと

- 画面の**並び順と項目名は Minecraft をそのまま使う**（利用者が迷わないため）。
- 1.21.11 の変更（区切り 3 つ・Preset・削除された 4 項目）は**そのまま採る**。
- ブラウザに存在しない機能（解像度の選択・VSync・音声デバイス・Unicode フォント）は `対象外` とし、理由を書く。
- まだ効かせられない項目は `保留`（無効表示）にし、押せるのに何も起きないスイッチを作らない。

## 7. 追加調査（2026-11-28、版の切り分け）

「未確認」を推測で埋めずに一次資料で潰すために、`minecraft.wiki` の**バージョン履歴**（`Options` §History、`Game_Menu` §History、`Java_Edition_26.1`）を 1.21.11 から 26.4 まで通読し、各項目がどの版で入ったかを 1 つずつ確定させました。あわせて `Friends_List`・`Tutorial:Menu_screen/Java_Edition` と、`essential.gg` の配布ページ・ライセンス・Wiki を読みました。

### 7.1 1.21.11 にある（＝そのまま採る）

| 対象 | 追加された版 | 出典 |
| :--- | :--- | :--- |
| 映像設定の 3 区切り（Display / Quality & Performance / Preferences） | 1.21.11（25w41a・25w44a） | `Options` §History |
| Graphics のプリセット（Fast / Fancy / Fabulous!）と Preset スライダー | 1.21.11（25w41a） | 同上 |
| Anisotropic Filtering・Chunk Fade | 1.21.11（25w44a） | 同上 |
| Texture Filtering | 1.21.11-pre1 | 同上 |
| Music Toast の 3 状態 | 1.21.11（25w46a） | 同上 |
| Interface → Preferences の改名 | 1.21.11（25w44a） | 同上 |
| Debug キーバインドカテゴリ | 1.21.11（25w41a） | 同上 |
| Invert Mouse X / Y・Sprint Window・Closed Captions・Allow Cursor Changes・Hide Sky Flashes | 1.21.9（25w31a〜25w35a） | 同上 |
| Cloud Distance | 1.21.6（25w17a） | 同上 |
| ポーズ画面の難易度ボタン | 1.21 以前から（26.1 で World Options に置換） | `Game_Menu` |
| ポーズ画面の Open to LAN | 1.21 以前から（26.3 で World Options に置換） | 同上 |
| ポーズ画面の見出し「Game Menu」 | 1.11（16w39a で大文字化） | `Game_Menu` §History |

### 7.2 1.21.11 に無い（＝26.x の後発。`verify: 後発` にして一覧から外す）

| 対象 | 追加された版 | 扱い |
| :--- | :--- | :--- |
| ポーズ画面の Server Links ボタン | 1.21（24w21a）→ **1.21.6（25w20a）でダイアログに置換** | ボタンを消し、注記に残す |
| ポーズ画面の Friends ボタン | 26.2（snap7） | 同上 |
| タイトル画面のフレンドアイコン（プレイヤーヘッド） | 26.2 とみられる | `verify: 後発` |
| ポーズ画面の World Options／Online ボタン | 26.1（snap3）／26.3（snap6） | 同上 |
| Online の Friends List・Allow Requests・In-Game Notification・Visibility | 26.2（snap7） | 行から外す（Allow Server Listings と News & Invites だけ残す） |
| Quit Shortcuts | 26.3（snap6） | 行から外す |
| Graphics API（OpenGL / Vulkan）・Exclusive Fullscreen・Menu/Dock Visibility | 26.1〜26.2 | 行から外す |
| Improved Fog・Improved Transparency・Raw Input・Touchscreen Mode・macOS Right Click Emulation | 26.2〜26.4 | 行から外す |

### 7.3 Essential

- **1.21.11 に対応する版は 1.5.2**。配布ページに Fabric / Forge / NeoForge の 3 ローダーぶんの 1.21.11 用リンクがある。
- **ソースは公開されているが、ライセンスが「他のプロジェクトの参考にすることを禁止」**している（`essential.gg/wiki/essential-mod-source`）。したがってコードは読まず、公式 Wiki の記述と画面写真だけで構成を判断した。この判断は `screens.yml` の `essential.meta.license_note` にも残した。
- ポーズ画面のボタン列がどちら側に出るかは、公開されている画像だけでは確定できなかった。**推測で埋めずに未確認のまま**にしている。

### 7.4 この調査で分かった「調べ方」

- 現行の記事は 26.x 時点なので、**項目名の一覧は現行記事から、版の切り分けは §History から**取る。この 2 段構えにすると食い違いが減る。
- wiki に 1.21.11 の画面写真は無い（`GameMenu_26.2.png`・`GameMenu_26.3.png` のみ）。**写真が無い項目は写真で断定しない**。
- `?oldid=` で版を固定して読む方法は有効だが、記事が巨大なので `chunk` 指定が要る。

## 8. 利用者の画面で確定したこと（2026-11-30）

1.21.11 の実行画面 2 枚（ポーズ画面と、そこから Options を開いた画面）の提供を受けました。wiki に 1.21.11 の写真が無いため、ここは**実機の観察が一次資料**になります。

### 8.1 ポーズ画面

- 上部中央に「Game Menu」の見出し。
- 全幅 2 つと 2 列 3 組。上から **Back to Game**（全幅）、**Advancements / Statistics**、**Give Feedback / Report Bugs**、**Options... / Open to LAN**、**Save and Quit to Title**（全幅）。
- **難易度のボタンは無い**。26.1 の履歴にある「ポーズ画面の難易度ボタン」という記述は、この版の画面とは一致しない（難易度は Options 側にある）。
- 背景はワールドにぼかしと暗いオーバーレイ。

### 8.2 Options 画面

- 最上部に **FOV のスライダー（左）**と **Difficulty のボタン（右）**。難易度のボタンは「Difficulty: Peaceful」と値を表示し、右端の鍵のアイコンで固定を切り替える。
- その下に 2 列 5 行。**Skin Customization / Music & Sounds**、**Video Settings / Controls**、**Language / Chat Settings**、**Resource Packs / Accessibility Settings**、**Telemetry Data / Credits & Attribution**。
- 最下部に **Done**（全幅）。
- **Online... が無い**（§8.3）。
- 映像設定の中に **See-Through Leaves と Weather Effect Radius がある**（項目の存在が確定。区切りは未確認）。

### 8.3 新しく見つかった矛盾（Online の入口）

`Options` §History には **21w44a（1.18）で「Online Options を独立した画面として追加」**とあり、削除された記録もありません。しかし利用者の 1.21.11 の Options 画面に **Online... はありません**。

考えられるのは、**入口が Options 画面の外にある**（ポーズ画面や、LAN 公開中だけ出るボタンなど）という可能性です。`screens.yml` では `options_online` の `when` を「入口の位置が未確認」に変え、`options` のボタンからは外しました（`対象外` のままなので画面には出ません）。**推測でボタンを戻さない**方針です。

### 8.4 Essential

- ポーズ画面の**右側**に Essential の縦列。**左側**には回転するプレイヤーの 3D モデルがあり、スキン・装飾のカスタマイズ（ワードローブ）へ入るボタンが付く。
- タイトル画面の列の左右は、この確認からの**推定**（右）として残した。

## 9. 全画面の突き合わせ（2026-11-30、12 枚の画面）

利用者から Options 配下の 12 画面（タイトル・Options・リソースパック・映像・サウンド・操作・マウス・キーバインド・チャット・アクセシビリティ 2 枚・映像の続き）の提供を受け、`screens.yml` と 1 行ずつ突き合わせました。

### 9.1 版の注意

**この映像は Minecraft 1.21.10**（タイトル画面の左下に `Minecraft 1.21.10`、リソースパックに `Bare Bones 1.21.9.zip` と `John Smith Legacy 1.21.10`）。1.21.11 とは次の点が違うため、**画面の骨格はそのまま採り、1.21.11 で変わった部分だけ wiki の履歴どおりに上書き**しています。

| 項目 | 1.21.10（映像） | 1.21.11（この仕様） |
| :--- | :--- | :--- |
| 映像設定の構成 | 1 列の平坦なリスト（区切りなし） | Display / Quality & Performance / Preferences の 3 区切り（25w41a・25w44a） |
| Graphics | Fast / Fancy / Fabulous! の 3 択 | Preset スライダー（Fast / Fancy / Fabulous! / Custom） |
| View Bobbing・Glint Speed・Glint Strength・FOV Effects・Distortion Effects | 映像設定にもある | アクセシビリティへ一本化（25w31a 以降） |
| Chunk Fade・Texture Filtering・Anisotropic Filtering・See-Through Leaves・Weather Effect Radius | **無い** | ある（25w44a・pre1・25w41a） |
| Quit Shortcuts・Raw Input | 無い（Raw Input はある） | Quit Shortcuts は 26.3、Raw Input は 26.3 で削除 |

### 9.2 画面ごとの突き合わせ結果

| 画面 | 映像で確認した内容 | 仕様との関係 |
| :--- | :--- | :--- |
| タイトル | ロゴ・スプラッシュ・Singleplayer / Multiplayer / Realms / Options / Quit Game・左下に地球と人のアイコン・左下に版・右下に著作権 | 一致。フレンドのアイコンは無い（26.2 の後発と整合） |
| Options | 上段 **FOV｜Online...**、2 列 5 行（スキン／サウンド、映像／操作、言語／チャット、リソースパック／アクセシビリティ、テレメトリ／クレジット）、**Done** 全幅 | **修正**: 右上はタイトルでは Online...、ワールド内では Difficulty |
| リソースパック | 見出し・案内・入力欄・Available / Selected・Open Pack Folder | **追加**: 画面仕様が抜けていた（`options_resource_packs`） |
| 映像設定 | 解像度・Biome Blend・Graphics・描画距離…Cloud Distance まで 15 段（1 列） | 1.21.10 の並び。3 区切りは 1.21.11 の変更として維持 |
| サウンド | Master → 2 列 9 段 → Device → Closed Captions / Directional Audio / Music Frequency / Show Music Toast → Done | 完全一致（16 行） |
| 操作 | Mouse Settings... / Key Binds...、Sneak・Sprint・Attack・Use の Hold、Auto-Jump、Sprint Window、Operator Items Tab | 完全一致（7 行）。Sprint Window は未設定時 `?` |
| マウス | Sensitivity / Touchscreen Mode / Scroll Sensitivity / Discrete Scrolling / Invert X / Invert Y / Allow Cursor Changes / Raw Input | **修正**: Touchscreen Mode と Raw Input が抜けていた |
| キーバインド | Movement と Miscellaneous の見出し、各行にキーと Reset、下に Reset Keys / Done | **修正**: 語彙が 11 個だけだったので、確認できた行を追加 |
| チャット | Chat → Save Unsent Chats まで 9 段（18 行） | 完全一致（並びも同じ） |
| アクセシビリティ | Narrator / **Controls...** / **Closed Captions** / High Contrast 以下 23 行、Accessibility Guide / Done | **修正**: Closed Captions が抜けていた（サウンドと同じ設定を共有） |
| メニュー背景のぼかし | 映像では `OFF`、アクセシビリティでは `10` と表示 | 同じ設定が 2 画面に出る。0 は OFF 表示として仕様に書いた |

### 9.3 直したこと（まとめ）

1. Options の右上を場面で入れ替わる形に修正（Online... / Difficulty）— 前回「Online の入口が不明」とした件はこれで解決。
2. マウス設定に Touchscreen Mode と Raw Input を追加（設定 117 → 119）。
3. アクセシビリティに Closed Captions を追加。
4. リソースパック画面を追加（画面 15 → 16、対象外として記録）。
5. キーバインドの語彙を 18 個に拡張し、カテゴリ・Reset・Not Bound の見え方を明記。
6. メニュー背景のぼかしの表示（0 = OFF）を明記。

## 10. MojoLauncher をクローンして調べた結果（2026-11-30）

「Android で実際の Minecraft を動かせるアプリなら、中に Minecraft のソースがあるのでは」という見立てで、
`MojoLauncher/MojoLauncher` を `/tmp/mojolauncher` にクローンして中身を確認しました（63MB、main）。

### 10.1 結論: Minecraft のソースも jar も入っていない

- `.java` / `.kt` はランチャー自身のコードだけで、`net.minecraft` を含むのは **文字列 3 箇所のみ**
  （`BTADownloadTask.java` のバージョン JSON にある `mainClass`）。
- jar は `libs/` の 3 つと `assets/components/` の 3 つ（authlib-injector・Cacio・ProGuard）だけ。
  **Minecraft 本体は実行時に Mojang からダウンロードする**方式なので、同梱されていません。
- マッピング（`.tsrg` / `.tiny` / `.mapping`）も無し → クラス名・フィールド名の手がかりも取れません。

→ **MojoLauncher は画面仕様の一次資料にならない**（同じ目的で再調査しない）。

### 10.2 それでも得られたもの

- `app_mojo/src/main/assets/options.txt`（ランチャーが配る既定の `options.txt`）に **`touchscreen:false`** があり、
  1.21.11 の「Touchscreen Mode」が `options.txt` の `touchscreen` キーであることを裏づけました。
- 同じファイルの `chatOpacity` / `chatHeightFocused` / `chatHeightUnfocused` / `chatScale` は、
  チャット設定の保存キー名の参考になります。

## 11. 映像設定の 3 区切りの中身（2026-11-30、wiki の表で確定）

`Options` の Video Settings は、節ごとに表になっていて**どの項目がどの区切りに入るか**が書かれています。
1.21.11 でこの 3 区切りができた（25w41a・25w44a）ので、この並びをそのまま採ります。

| 区切り | 項目（この順） |
| :--- | :--- |
| Display | （1.21.11 は先頭に Fullscreen Resolution）Max Framerate / VSync / Reduce FPS when / GUI Scale / Fullscreen / Brightness |
| Quality & Performance | Preset / Biome Blend / Render Distance / Chunk Builder / Simulation Distance / Smooth Lighting / Clouds / Particles / Mipmap Levels / Entity Shadows / Entity Distance / Menu Background Blur / **Cloud Distance / See-Through Leaves / Weather Effect Radius** / Texture Filtering / Anisotropic Filtering /（26.4 で Improved Fog）/ Improved Transparency |
| Preferences | Autosave Indicator / Show Vignette / Attack Indicator / **Chunk Fade** |

この確認で、当初「Quality & Performance に置いておく」としていた **See-Through Leaves・Weather Effect Radius の区切りが確定**しました。
あわせて **Chunk Fade は Display ではなく Preferences**、**Max Framerate・VSync・Reduce FPS when は Quality ではなく Display** だったことも分かり、
`screens.yml` の 3 区切りを修正しています（Preset の推奨値も表から写しました）。
