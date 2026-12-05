# 互換性

開発・検証対象は WordPress 7.1.5、PHP 8.2、Gutenberg プラグイン無効の構成。ブロックテーマではサイトエディターと投稿・固定ページ、クラシックテーマでは投稿・固定ページのブロックエディターが対象。WordPress 7.2 への対応は別 Issue で扱う。

現在のグローバルスタイル ID を取得する `core-data` の実験的セレクターと、コアが公開エディターストアに載せるプレビュー用スタイルの構造に依存する。WordPress を更新する際は、権限、標準の保存、プレビューとプリセット補完を確認する。

[WordPress 7.1.5 の調査](research/wordpress-7.1.5.md) · [7.2 正式版の再検証 Issue](https://github.com/Olein-jp/od-css-editor/issues/39) · [WordPress 7.2 RC4 の調査](research/wordpress-7.2-rc4.md)

## 0.2.1 の検証結果

- WordPress 7.1.5・PHP 8.2・Chromium で、コマンドパレット、標準の追加 CSS と保存、テーマのプリセット補完、編集権限を確認した。
- WordPress 7.1.5 の「オプション」メニューでは、「パネル」グループからピン留め解除後のエディターを開ける。公式 Twenty Twenty-Five でも確認した。

## 0.1.0 の検証結果

- WordPress 7.2 RC4・PHP 8.2.36・Chromium。公式 Twenty Twenty-Five で基本の保存・編集・補完を確認し、子テーマのテスト用構成で E2E 9 件が通過した。
- Gutenberg 24.5.0 を有効にした公式テーマ環境でも、標準保存・プレビューと入力補完の E2E 2 件が通過した。
- 配布 ZIP を別の検証用サイトへ導入し、標準保存、日本語表示、プラグインの停止・削除後も保存済み CSS が維持されることを確認した。
- 100・1,000・5,000 行で、貼り付け後の入力、補完、診断、検索を計測した。一連の操作は各規模で約 1.1 秒だった。初回起動まで読み込まない CodeMirror のチャンクは約 440 KiB。
- TypeScript の型検査、WordPress Coding Standards、ユニットテスト 7 件、ZIP の整合性検査が通過した。
- 0.1.0 の対応下限は WordPress 7.2 だった。
