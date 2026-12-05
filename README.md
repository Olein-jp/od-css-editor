# OD CSS Editor

WordPress のサイト全体の「追加 CSS」を編集するための CodeMirror 6 エディターです。WordPress 7.1.5、PHP 8.2 以上で、ブロックテーマとクラシックテーマに対応します。

## 使い方

1. [GitHub Releases](https://github.com/Olein-jp/od-css-editor/releases) の ZIP をインストールし、プラグインを有効にします。
2. サイトエディターの編集画面で、トップバーの「OD CSS Editor」アイコンを選び、サイドバーの「CSS エディターを開く」を押します。ピン留めを解除した場合は、サイトエディターの「オプション」にある「パネル」からサイドバーを開けます。
3. 「配置」から左右や四隅を選ぶと、モーダルを開いたまま編集中の CSS がサイトエディターに反映される様子を確認できます。
4. 「適用」で編集内容を確定します。公開にはサイトエディター標準の「保存」を使います。

Mac は `⌘K`、Windows／Linux は `Ctrl+K` でコマンドパレットを開き、「OD CSS Editor」を選んで編集モーダルを直接開くこともできます。

投稿・固定ページのブロックエディターでは、コマンドパレットから「OD CSS Editor — サイト全体の追加 CSS」を選びます。

- **ブロックテーマ**では「適用」を押し、WordPress の保存確認に表示される「グローバルスタイル」を保存します。
- **クラシックテーマ**では「CSS を公開」を押します。現在のテーマの CSS がサイト全体に反映され、「外観 → カスタマイズ → 追加 CSS」にも表示されます。

「スニペットを挿入」から、メディアクエリや登録済みの CSS をカーソル位置に挿入できます。「スニペットを管理…」で、今のサイトで自分が使うスニペットを登録できます。

中央・全画面への配置切り替え、検索・置換、入力補完、構文診断に対応しています。追加 CSS は WordPress 標準の保存先に保存され、プラグイン停止後も有効です。

## 開発と検証

Node.js 22.13 以上、PHP 8.2、Composer 2、Docker と Docker Compose v2 を使います。

```sh
npm ci
composer install
npm run build
npm run typecheck
npm test
composer lint
npm run env:start
npx wp-env run tests-cli wp core update-db
npx playwright install chromium
OD_CSS_EDITOR_URL=http://localhost:8889 npm run test:e2e
npm run package
```

`OD_CSS_EDITOR_URL` には wp-env が表示したテストサイトの URL を指定します。E2E は専用サイトのグローバルスタイルを編集します。配布 ZIP は `dist/od-css-editor.zip` に生成されます。

`OD_CSS_EDITOR_CLASSIC=1` を指定すると、設定済みのクラシック親子テーマに切り替えて、公開と標準の追加 CSS との連携を検証します。テスト後は元のテーマに戻ります。

独自プリセットと購読者権限を検証する場合は、テストサイトで次のコマンドを実行します。テスト後に元のテーマへ戻せます。

```sh
npx wp-env run tests-cli wp theme activate od-css-editor-fixture
npx wp-env run tests-cli wp user create od-css-editor-subscriber od-css-editor-subscriber@example.test --role=subscriber --user_pass=css-editor-test
npx wp-env run tests-cli wp user create od-css-editor-post-editor od-css-editor-post-editor@example.test --role=editor --user_pass=css-editor-test
OD_CSS_EDITOR_FIXTURE=1 OD_CSS_EDITOR_SUBSCRIBER=1 OD_CSS_EDITOR_EDITOR=1 OD_CSS_EDITOR_URL=http://localhost:8889 npm run test:e2e
npx wp-env run tests-cli wp theme activate twentytwentyfive
```

翻訳原文は WordPress の翻訳関数で記述します。 `npm run i18n:pot` で POT を更新し、PO を編集した後、 `npm run i18n:build` で WordPress 用の JSON と MO を生成します。

リリース時はプラグインヘッダーと `readme.txt` のバージョンを合わせ、検証済みのコミットに数値タグを付けます。GitHub Actions が配布 ZIP をビルドし、GitHub Releases に公開します。

- [開発仕様書](docs/specification.md)
- [アーキテクチャ](docs/architecture.md)
- [互換性と検証状況](docs/compatibility.md)
