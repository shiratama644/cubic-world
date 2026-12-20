# Cloudflare Pages へのデプロイ（**現在は使わない**）

> **2026-11-30 以降、公開は自前のミニ PC（Docker）に変わりました**（[ADR-0016](../adr/0016-self-hosted-deployment.md)）。
> 手順は履歴として残します。いまの手順は [`SELF_HOSTED.md`](./SELF_HOSTED.md) です。

> 対象: `shiratama644/cubic-world`。ビルドコマンドは `bun run build`、出力ディレクトリは `dist`。
> 事実の出典: [Cloudflare Pages のビルドイメージ](https://developers.cloudflare.com/pages/configuration/build-image/)（v3 の Bun 既定は **1.4.4**）と [Redirects](https://developers.cloudflare.com/pages/configuration/redirects/)（2026-11-28 取得）。

## 前提

| 項目 | 値 | 備考 |
| :--- | :--- | :--- |
| プロジェクト名 | `cubic-world` | Pages のプロジェクト名。URL は `https://cubic-world.pages.dev` |
| ビルドコマンド | `bun run build` | このスクリプトは T1 で追加する（現在は型検査のみ） |
| 出力ディレクトリ | `dist` | Vite の既定 |
| Bun の版 | `1.4.4` | ビルドイメージ v3 の既定と同じ。`BUN_VERSION` で固定する |
| ビルドイメージ | v3 | v1 には Bun が入っていない |

**まだ `bun run build` は Vite のビルドではない**（現在は `tsc --noEmit`）。T1 で `vite build` に切り替えるまで、公開しても表示できるアプリは無い。

## 経路 A: ダッシュボードの Git 連携（推奨）

認証情報をリポジトリに置かないため、まずはこちらを使う。

1. Cloudflare のダッシュボードで **Workers & Pages** → **Create application** → **Pages** → **Import an existing Git repository** を選ぶ。
2. GitHub と連携し、`shiratama644/cubic-world` を選ぶ。
3. ビルド設定を次のとおり入れる。
   - **Framework preset**: `Vite`（無ければ `None`）
   - **Build command**: `bun run build`
   - **Build output directory**: `dist`
   - **Build system version**: `Version 3`
4. **Environment variables** に `BUN_VERSION=1.4.4` を追加する（固定値。`latest` は使わない）。
5. **Save and Deploy** を押す。以後は `main` への push で本番、他のブランチでプレビューが作られる。

## 経路 B: GitHub Actions + wrangler

`main` への反映時に GitHub 側で検証とデプロイをまとめたい場合の手順。**シークレットが未設定だとワークフローが失敗するため、まず GitHub のリポジトリ設定で次を登録する。**

| シークレット | 内容 |
| :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare の API トークン（Pages の編集権限） |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare のアカウント ID |

初回だけ Pages プロジェクトを作る（ダッシュボードで作っていれば不要）。

```bash
bunx wrangler pages project create cubic-world --production-branch=main
```

`main` への push でデプロイするワークフローの雛形は次のとおり。**まだリポジトリに追加していない**（シークレット未設定で CI を赤くしないため）。追加するときは `.github/workflows/deploy-pages.yml` とし、`uses:` は必ずコミット SHA に固定する（CI の zizmor がタグ参照を指摘する）。

```yaml
name: Deploy Cloudflare Pages
on:
  workflow_dispatch:
  push:
    branches:
      - main
permissions:
  contents: read
concurrency:
  group: pages-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
jobs:
  deploy:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@<checkout のフル SHA>
        with:
          persist-credentials: false
      - uses: oven-sh/setup-bun@<setup-bun のフル SHA>
        with:
          bun-version: 1.4.4
      - run: bun install --frozen-lockfile
      - run: bun run check
      - run: bun run build
      - uses: cloudflare/wrangler-action@<wrangler-action のフル SHA>
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=cubic-world
```

追加したら、`docs/ops/main-ruleset.json` の必須チェック名と AGENTS.md §6.1 を同じ変更で更新する。

## SPA のフォールバック（必要になったとき）

クライアント側のルーティングを入れて、`/world` のような URL を直接開きたくなったときは、ビルド出力に `_redirects` を置く。Vite は `public/` の中身をそのまま `dist/` にコピーするので、**T1 以降に `public/_redirects` を作り**、次の 1 行を入れる（200 はプロキシ扱いになる）。

```text
/* /index.html 200
```

## 確認

| 確認 | 方法 |
| :--- | :--- |
| ビルドが通る | ローカルで `bun run build` → `dist/` ができる |
| デプロイが成功した | ダッシュボードの **Deployments** が成功、または Actions のログが成功 |
| 表示できる | `https://cubic-world.pages.dev` を開く（**実機確認は人間が行う**。Agent はブラウザを持たない） |

## つまずいたとき

| 症状 | 原因と対処 |
| :--- | :--- |
| `bun: command not found` | ビルドイメージが v1。ダッシュボードの **Settings → Build → Build system version** を v3 に変える |
| Bun の版が想定と違う | 環境変数 `BUN_VERSION` に `1.4.4` のような固定値を入れる（`latest` は使わない） |
| 画面が真っ白 | 出力ディレクトリの指定（`dist`）と、ビルドコマンドが `bun run build` かを確認する。コンソールのエラーは人間に共有してもらう |
| 直接 URL が 404 | 上の SPA フォールバックを入れる |
