# CodeMirror と構文診断の調査

CodeMirror 6 は構成要素を選択でき、WordPress のサイトエディターには遅延読み込みで組み込める。CSS 言語、編集コマンド、入力補完、検索、構文ツリー、診断パネルを使用する。CSS パーサーに正規化や整形をさせず、入力テキストをグローバルスタイルに渡す。

Lezer の CSS 文法はエラーノードを返す。空の値は文法上エラーノードを伴わないケースがあるため、通常のプロパティに対して追加で値の欠落を検出する。 CSS Tree を併用すると詳細な文法辞書と値の検証が得られる一方、エディターと別個の解析・更新が必要となる。ブラウザーの CSSOM はエラーの位置を提供しない。MVP では内蔵構文ツリーを採用し、未知のプロパティ名や値を辞書で制限しない。

確認方法はユニットテストのエラー、空の値、未知のプロパティ、ネスティング、コンテナクエリーと、実機の診断パネルからの移動。

[CodeMirror 6 API](https://codemirror.net/docs/ref/) · [診断](https://codemirror.net/examples/lint/) · [Tab キー](https://codemirror.net/examples/tab/) · [CSS Tree](https://github.com/csstree/csstree)
