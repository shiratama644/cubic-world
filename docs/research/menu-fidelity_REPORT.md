# メニューの一致度レポート

> `bun run fidelity --report` が生成します（手で編集しない）。
> 生成: 2026-12-06T15:43:57.251Z。基準: L2 は ±2vp、L3 は差分 5.0% 以下、色は色差 3 以下。
> 画像はリポジトリに入れません（`research-assets/` は Git 管理外）。数値だけを残します。

## まとめ

| 画面 | 判定 | L1 構造 | L2 配置 | L3 見た目 |
| :--- | :--- | :--- | :--- | :--- |

比べた画面: 0 件。 合格: 0 件。 不合格: 0 件。 保留: 0 件。 未比較: 0 件。

## まだ比較していません

基準（`docs/arch/annotations/<screen>.json`）がまだ 1 件も無いためです。
アノテーションは 1.21.11 の実機スクリーンショットから矩形を読んで作ります（撮影条件は GUI Scale 1・1280×720）。
推測で埋めると「実装に合わせた基準」になり、一致度を測る意味が無くなるので置いていません。

- 形式と書き方: [`../arch/annotations/README.md`](../arch/annotations/README.md)
- 撮影と画像の置き場所: [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md) §10.2
- いま測れるもの: `bun run fidelity:check`（自己検査・形式・L1）
