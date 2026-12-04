# OD CSS Editor

## 開発環境

Node.js 22.13 以上、npm、PHP 8.2 以上、Composer 2、Docker と Docker Compose v2 を使います。プラグインの動作要件は WordPress 6.7 以上と PHP 8.2 以上です。

```sh
npm ci
composer install
npm run env:start
composer lint
```

WordPress は `npm run env:start` が表示する URL で開けます。既定のポートが使用中の場合は空きポートを選びます。停止するには `npm run env:stop` を実行します。

## 翻訳

テキストドメインは `od-css-editor` です。WordPress の翻訳関数を使って原文を記述します。開発環境を起動してから `npm run i18n:pot` で POT を更新し、`languages/od-css-editor-ja.po` などの PO を編集します。`npm run i18n:mo` で WordPress が読み込む MO を生成できます。配布用の MO はリリース時に生成します。

## リリース

プラグインヘッダーの `Version` をリリースするバージョンと合わせ、そのコミットに `0.0.0` のような数字3組のタグを付けて GitHub にプッシュします。

```sh
git tag 0.0.0
git push origin 0.0.0
```

GitHub Actions が Composer の実行時依存関係と翻訳を含む `od-css-editor.zip` を作り、[GitHub Releases](https://github.com/Olein-jp/od-css-editor/releases) に掲載します。WordPress には Release に添付された ZIP をアップロードします。新しいバージョンを公開すると、WordPress のプラグイン画面から更新できます。
