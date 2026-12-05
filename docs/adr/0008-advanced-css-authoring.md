# ADR 0008 · Emmet、Sass、Tailwind CSS の編集支援

2026-12-05 に WordPress 7.1.5 向けの現行実装を基準に調査した。追加 CSS の正本は現在のテーマの `styles.css`。編集支援はモーダルの草稿に作用し、公開に使う CSS は既存の「適用」と WordPress 標準保存を通す。プレビューと保存に渡すのはブラウザーが解釈できる CSS とする。

## 1. Emmet の宣言展開

候補は `emmet` の stylesheet モード。`emmet` 2.4.11 で `m10` が `margin: 10px;`、`m` が値のない `margin: ;` になることを確認した。値のない展開は CodeMirror のスニペットとして編集を続け、値が埋まるまで有効な宣言として扱わない。宣言を入力できる位置に限定し、コメント・文字列・セレクターでは展開しない。曖昧な短縮形は展開結果を選択または確認できるようにする。

最初に検討する。外部依存は Emmet の展開ライブラリと同梱の辞書。明示操作で読み込み、既存の Tab によるインデントや補完確定と干渉しないようにする。1 回の Undo で短縮形に戻ること、展開した宣言がプレビューと標準保存を通ることを確認する。

[Emmet の CSS 短縮形](https://docs.emmet.io/css-abbreviations/) · [曖昧検索の仕様](https://docs.emmet.io/css-abbreviations/fuzzy-search/) · [Emmet のソース](https://github.com/emmetio/emmet)

## 2. Tailwind CSS クラスの補完

候補データは、サイトのビルドで実際に配信する CSS から抽出したクラス一覧か、ビルド時に作成したクラス一覧。CSS から抽出する場合はセレクターの構文解析を使い、エスケープされたクラスを復号して候補に載せる。テーマとビルドを識別できる一覧を優先する。公開されているデフォルトユーティリティの一覧は参照用で、サイトが設定したプレフィックス、テーマ固有のユーティリティ、任意値、バリアントや実際に出力される範囲を確定できない。公式 IntelliSense はプロジェクト構成を前提とするため、ブラウザー用のデータ源にはビルド結果を使う。

2番目に、実際に配信される一覧を提供できるテーマ向けに検討する。セレクター補完ではクラス名を `CSS.escape()` でエスケープし、`.md\\:p-4` のような CSS セレクターとして挿入する。候補の挿入は既存要素を選ぶ操作で、クラスの付与やユーティリティの CSS 生成はテーマ側が担う。`@apply` などの変換が必要な入力を扱うには Tailwind のビルドが別途必要。編集画面と公開ページで同じ候補の存在、エスケープ後の解析、候補未提供時の既存補完を確認する。

[Tailwind CSS のクラス検出](https://tailwindcss.com/docs/detecting-classes-in-source-files) · [Tailwind CSS のビルド](https://tailwindcss.com/docs/installation/tailwind-cli) · [Tailwind CSS 固有のディレクティブ](https://tailwindcss.com/docs/functions-and-directives) · [公式 IntelliSense](https://github.com/tailwindlabs/tailwindcss-intellisense)

## 3. Sass／SCSS の変換

外部依存の候補は Dart Sass の JavaScript API。`sass` 1.108.2 の `compileString()` で、Sass（`syntax: 'indented'`）と SCSS（`syntax: 'scss'`）から同じ CSS を生成でき、解決手段のない `@use` は失敗することを確認した。変数・ミックスイン・補間は変換前の入力に属する。コンパイルに成功した結果だけを CSS の草稿へ戻し、既存の構文診断とプレビューを通す。生成後も残る CSS の `@import` や `url()` は Sass のモジュール解決とは別で、追加 CSS としてプレビュー・公開時に解決できるか確認する。

3番目に、単一入力を明示的に CSS へ変換する方式を検討する。初期案はファイルやネットワークに依存するインポーターを用意せず、出力差分を確認してから CSS 草稿に反映する。ブラウザー用ビルドと長文変換を測定してから導入を判断する。コンパイルエラーなら草稿を維持する。保存済み CSS から Sass ソースは復元できないため、Sass ソースの永続化を扱う場合は別の設計判断が必要。

[Dart Sass の JS API](https://sass-lang.com/documentation/js-api/) · [`compileString()`](https://sass-lang.com/documentation/js-api/functions/compilestring/) · [構文とインポーターの設定](https://sass-lang.com/documentation/js-api/interfaces/stringoptions/)

[グローバルスタイルへの保存方針](0002-global-styles-integration.md) · [Issue #44](https://github.com/Olein-jp/od-css-editor/issues/44)
