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
| タイトル画面 | パノラマ・ロゴ・スプラッシュ。2 列のボタン（シングルプレイ / マルチプレイ / Realms、オプション / 終了）、左下にアイコン（言語・アクセシビリティ・フレンド）。左下に版、右下に著作権 |
| ポーズ画面 | 見出しの文字は無い。中央 1 列（ゲームに戻る / 進捗 / 統計）、アイコン（バグ報告・フィードバック・プレイヤー一覧）、サーバーのリンク、オプション、保存してタイトルへ（マルチでは切断） |
| Options | 2 列のボタンと Done。映像・操作・言語・チャット・アクセシビリティ・オンライン・テレメトリ・クレジットなどへの入口 |
| 映像設定 | Display（解像度・GUI Scale・全画面・明るさ・チャンクのフェード）/ Quality & Performance（Preset・描画距離・影・雲など）/ Preferences（自動保存の表示・周辺減光・攻撃インジケーター） |
| 操作 | Mouse Settings... と Key Binds... の下に、スニーク・スプリント・攻撃・使用の Hold/Toggle、自動ジャンプ、スプリント受付時間、終了ショートカット |
| マウス設定 | 感度・スクロール感度・1 段ずつ・左右反転・上下反転・カーソルの形 |
| チャット設定 | 表示・色・リンク・不透明度・文字の大きさ・行間・遅延・幅・高さ・ナレーター・候補など |
| アクセシビリティ | ナレーター・ハイコントラスト・文字の背景・通知時間・揺れ・歪み・視野の変化・被弾の傾き・光沢・空の閃光・単色ロゴ・パノラマ・スプラッシュ・トロッコ |

既定値は [`../arch/screens.yml`](../arch/screens.yml) の `settings.*.default` に 1 つずつ書いています（描画距離 12、処理距離 12、感度 100%、明るさ 50、GUI Scale Auto、最大 120fps など）。

## 4. 確かめられなかったこと

- **FOV の位置**: 現行の Options の記述では FOV が Options 直下に置かれているように読めるが、映像設定の Display にある可能性を否定できない。
- **1.21.11 に無い項目の切り分け**: 現行 wiki は 26.3 時点で、26.x で追加された項目（Graphics API・Menu/Dock Visibility・Improved Fog・Texture Filtering など）が混ざる。1.21.11 にあったかは実機で確認する。
- **ポーズ画面のフレンド・ソーシャル・サーバーリンク**: 26.x の画面と混ざっている可能性がある。
- **既定値の細部**: 画面解像度に依存する値（GUI Scale・描画距離の上限）は環境で変わる。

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
