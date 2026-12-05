# ADR 0005 · 補完のプリセット供給元

- 背景。編集中のグローバルスタイルに実際に出力される変数名と値を補完したい。
- 選択肢。サーバーのテーマ JSON を変換する方法、公開 PHP 関数でスタイルシートを取得する方法、エディターが生成する CSS を参照する方法を検討した。
- 決定。公開 `core/editor` ストアから現在のプレビュー用スタイルを取得し、先頭の WordPress 生成シートからグローバルルートの変数を解析する。設定は候補の表示名のために参照する。
- 理由と制約。名前の正規化、重複、流動的な値と未保存のプリセットを WordPress の出力に合わせられる。コアの生成シートの順序とフラグを参照するため、アップデート時に E2E で確認する。

[WordPress 7.2 RC4 の調査](../research/wordpress-7.2-rc4.md)

## サイトエディターのブロックセレクター補完

WordPress 7.1.5 を対象とする。`core/block-editor` の `getClientIdsWithDescendants()` と `getBlockNamesByClientId()` を使い、現在のキャンバスにある登録済みブロックタイプを特定する。`core/blocks` の `getBlockTypes()` で公開メタデータの `selectors.root` を読み取る。ルート指定がなく標準クラスを利用するブロックでは、公開 `getBlockDefaultClassName()` から候補を作る。

対象は、ブロックテーマのサイトエディターで開いたサイト全体の CSS。単一のクラスだけを候補にし、タグ名、複合セレクター、機能ごとのセレクター、利用者が付けた任意のクラスは対象外とする。候補は現在のキャンバスにあるブロックの公開情報であり、動的ブロックの HTML や、他のテンプレート・公開ページでの一致はコンテンツに依存する。

構文ツリー上のクラスセレクターでだけ候補を出し、カーソル左右にまたがるクラストークンをまとめて置換する。同じクラスの候補は1件にまとめる。存在しないタイプ、宣言・文字列・属性や疑似クラスの引数への誤提示、入力済みトークンの重複はユニットテストとサイトエディター E2E で確認する。

[Block Selectors API](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-selectors/) · [ブロック登録 API](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-blocks/) · [ブロックエディターストア](https://developer.wordpress.org/block-editor/reference-guides/data/data-core-block-editor/) · [Issue #45](https://github.com/Olein-jp/od-css-editor/issues/45)
