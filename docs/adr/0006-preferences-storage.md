# ADR 0006 · エディター設定の保存

- 背景。文字の大きさ、インデント、折り返し、配色、補完設定は利用者の編集環境に属する。
- 選択肢。WordPress Preferences API、ブラウザーの localStorage を検討した。
- 決定。`core/preferences` のプラグイン専用スコープに設定を保存する。
- 理由と制約。サイトエディターが用意する利用者ごとの永続化機能を共有できる。CSS はグローバルスタイル、編集草稿はモーダル内の状態で保持する。

[WordPress Preferences API](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-preferences/)
