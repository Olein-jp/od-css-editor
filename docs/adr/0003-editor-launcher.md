# ADR 0003 · サイトエディターの起動方法

- 背景。トップバーから標準の追加 CSS パネルを経由せず編集を開始したい。
- 選択肢。トップバーの直接起動、`PluginSidebar` の表示を起点とする自動モーダル、サイドバーの明示的なボタンを比較した。
- 決定。7.1 の代替案を採用し、公開 `PluginSidebar` のコードアイコンと、そのサイドバー内のモーダル起動ボタンを使用する。
- 理由と制約。既定のピン留めとユーザーによる解除を利用できる。サイドバーはエディターの状態復元でも表示されるため、その表示自体をモーダル起動として扱うと利用者の操作を区別できない。操作はアイコンと起動ボタンの二段階になる。直接起動は公開拡張点の追加時に再調査する。

[WordPress 7.2 RC4 の調査](../research/wordpress-7.2-rc4.md) · [直接起動の再調査](https://github.com/Olein-jp/od-css-editor/issues/40)

## コマンドパレットからの起動

公開 API の `useCommand` で「OD CSS Editor」を登録する。対象のグローバルスタイルを編集できる場合にコマンドを提供し、パレットが閉じてから共通の編集モーダルを開く。WordPress 標準のフォーカス復帰を利用する。

[WordPress のコマンドパレット API](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-commands/)
