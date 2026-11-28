# INIT_STATE — 初期設定の作業記憶

> `project-init` スキルの進行状態。承認前に書き換えてよい唯一のファイル。

```yaml
phase: done
approved: true
approved_at: "2026-11-28T22:30+09:00"
plan_hash: "54346b02fab3342ae329830f3f475e57b0fb673ec0cce36763d9e500360631a3"
budgets:
  ask_rounds_used: 3
  search_used: 3
  fetch_used: 3
  plan_revisions: 0
slots:
  - id: domain
    value: "3D・ボクセル系のブラウザ向け Web アプリ"
    state: confirmed
    source: user
    evidence: "ask_user 第1ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: goal
    value: "Vite + React + Babylon.js の最小の土台を作り、ブラウザで表示できる状態から機能を積む"
    state: confirmed
    source: user
    evidence: "ask_user 第1ラウンド（土台だけ）+ 第3ラウンド（文書・設定だけ）"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: success
    value: "ブラウザでワールドが表示され、WASD で移動できる"
    state: confirmed
    source: user
    evidence: "ask_user 第1・3ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: name
    value: "cubic-world"
    state: confirmed
    source: repo
    evidence: "git remote origin = shiratama644/cubic-world"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "リポジトリ名。計画承認で確定"
  - id: non_goals
    value: "マルチプレイ・アカウント（認証・同期）"
    state: confirmed
    source: user
    evidence: "ask_user 第1ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: stack
    value: "Vite 8.4.0 / React 19.3.1 / @vitejs/plugin-react 6.3.0 / @babylonjs/core 9.38.0 / Tailwind CSS 4.3.5 (@tailwindcss/vite 4.3.5) / TypeScript 6.0.3 / Bun 1.4.4（アプリ依存は未導入）"
    state: verified
    source: fetch_page
    evidence: "https://registry.npmjs.org/-/package/@babylonjs/core/dist-tags ほか（2026-11-28 取得）/ https://doc.babylonjs.com/setup/frameworkPackages/es6Support"
    verified_at: "2026-11-28 JST"
    confidence: high
    depends_on: []
    reason: "npm レジストリの dist-tags と Babylon.js 公式 ES6 ドキュメントで確認"
  - id: verify
    value: "bun run check（9 ゲート）+ bun run knip。テストは未導入"
    state: verified
    source: repo
    evidence: "package.json / scripts/check.ts / 実測 PASS"
    verified_at: "2026-11-28 JST"
    confidence: high
    depends_on: []
    reason: "実装済みの入口をローカルで実行して PASS を確認"
  - id: constraints
    value: "サンドボックスに Bun 未導入（npm i -g bun@1.4.4 で導入する）/ ブラウザ・GPU なし（描画の実機確認は人間）/ Cloudflare への公開は人間のアカウントとトークンが必要"
    state: confirmed
    source: repo + user
    evidence: "bash 実測（bun: command not found）/ ask_user 第3ラウンド"
    verified_at: "2026-11-28 JST"
    confidence: high
    depends_on: []
    reason: "実行環境の実測とユーザー回答"
  - id: prune_skills
    value: "削除しない"
    state: confirmed
    source: repo
    evidence: ".agent/skills/index.md"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "既定方針"
  - id: hosting
    value: "Cloudflare Pages（ビルド: bun run build、出力: dist）"
    state: verified
    source: fetch_page
    evidence: "https://developers.cloudflare.com/pages/configuration/build-image/（v3 イメージの Bun 既定 1.4.4）/ https://developers.cloudflare.com/pages/configuration/redirects/（SPA は 200 プロキシ）"
    verified_at: "2026-11-28 JST"
    confidence: high
    depends_on: []
    reason: "ユーザー選択 + 公式ドキュメントで確認"
  - id: deploy_route
    value: "ダッシュボードの Git 連携と GitHub Actions + wrangler の両方を docs に書く"
    state: confirmed
    source: user
    evidence: "ask_user 第3ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: style
    value: "Tailwind CSS 4"
    state: confirmed
    source: user
    evidence: "ask_user 第3ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
  - id: controls
    value: "WASD 移動（カメラ回転だけでは終えない）"
    state: confirmed
    source: user
    evidence: "ask_user 第3ラウンド"
    verified_at: ""
    confidence: high
    depends_on: []
    reason: "ユーザーが選択"
facts:
  - claim: "@babylonjs/core の最新安定版は 9.38.0"
    slot_id: stack
    search_count: 1
    fetch_count: 0
    retry_search: 0
    last_error: ""
    result: verified
  - claim: "Vite 8.4.0 / React 19.3.1 / @vitejs/plugin-react 6.3.0 / Tailwind 4.3.5 が最新安定版"
    slot_id: stack
    search_count: 0
    fetch_count: 0
    retry_search: 0
    last_error: ""
    result: verified
  - claim: "Cloudflare Pages の v3 ビルドイメージは Bun 1.4.4 を既定で含む"
    slot_id: hosting
    search_count: 0
    fetch_count: 1
    retry_search: 0
    last_error: ""
    result: verified
  - claim: "Cloudflare Pages は _redirects の 200 プロキシで SPA フォールバックを書ける"
    slot_id: hosting
    search_count: 0
    fetch_count: 1
    retry_search: 0
    last_error: ""
    result: verified
snapshots:
  - { path: "README.md", sha256: "a682e42dd5fce4edd093c5ced3e3a0e306ac3925ff7d1c91f9fbadb9bcfeced3" }
  - { path: "AGENTS.md", sha256: "115078be6b51d2e681ed6fb415bde3fd3eee12331e27a67e4e52f7fba1fe35dd" }
  - { path: "docs/arch/product.md", sha256: "eb18c647092232659d4f6234d8eb4fa426acf0d5259b478362e06b59efbd586c" }
  - { path: "docs/arch/architecture.md", sha256: "004227853538a8a0da5f784960180f145ed395e22b73bf0fd2283a639a406bf4" }
  - { path: "docs/arch/README.md", sha256: "d1ee93f856c0aa11a612d40b94a6c5124da95522e102abd2ff5341c6dd7a6d6e" }
  - { path: "docs/task-list.md", sha256: "b8974a6f098c06337174d67dfb094fad607dad5a432977efebb93be1bba7d336" }
  - { path: "docs/README.md", sha256: "9cbb1035df2bcb5009bb8a20d673f0104fd203563e278234f8aa9456013a3598" }
  - { path: "docs/ops/index.md", sha256: "89e0c616670002cef8d29a1cbe17dc29f851e6d1e81eadd5712cdea984d9116b" }
  - { path: "docs/ops/GITHUB_SETTINGS.md", sha256: "7907ed88ad2530b24838fa9bb3b834bc412fc605c6e7f107374e4282e340702f" }
  - { path: "docs/planning/README.md", sha256: "45448ebd8f278c84274368357e442188409dc405b9492501776bf5526f49933f" }
  - { path: ".github/SECURITY.md", sha256: "7619b6d9f3c1ac6ccddc4376a660a6bf8f497f133a0a370e72f54b81908b27eb" }
  - { path: "package.json", sha256: "76c3579b4bd1463c4068376e20bc212fcf5c2e5181c00278f12e733d6e98d794" }
  - { path: "bun.lock", sha256: "42a65cc4cc8a04da0a310bed7e1d15a942a9c7d72c4d5131434b3785e51b6e16" }
  - { path: ".agent/rules/project-template.md", sha256: "658d0821c6ac9195de198d65c09a0c8a7f82879075382db67f52658b616f4208" }
  - { path: ".agent/skills/project-overview/SKILL.md", sha256: "cf68477df3a2a1135afef74a47089c54c4a9e78652447c9efb3667068ecedb7a" }
  - { path: ".agent/hooks/pre-task.md", sha256: "f755049739d2c4a0d256ea98e08b2081fbc56b7c5bf5644d4dcf8675571b11ef" }
```

## 現状確認メモ（Phase 0）

| 確認 | 結果 |
| :--- | :--- |
| `README.md` 先頭 | テンプレート名の見出しのまま（未初期化） |
| `AGENTS.md §6.1` | プレースホルダ（「（例）」を含む） |
| `project-overview/SKILL.md` | テンプレート説明のまま |
| `docs/planning/INIT_PLAN.md` | 無い |
| 未コミット変更 | 無い（clean） |
| 現在ブランチ | `arena/d3e01cdb-cubic-world` |
| 環境 | Bun 未導入 → `npm i -g bun@1.4.4` で導入。`bun install --frozen-lockfile` / `bun run check` / `bun run knip` は PASS |

判定: **未初期化** → Phase 1（ヒアリング）→ Phase 2（計画）。
