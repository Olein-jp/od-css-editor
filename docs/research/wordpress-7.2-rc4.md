# WordPress 7.2 RC4 のサイトエディター調査

対象は WordPress 7.2 RC4 の公式配布物に同梱された `wp-includes/js/dist/` の開発用バンドルと PHP ソース。Docker の wp-env で Gutenberg プラグインを無効にして確認した。

| 調査項目 | ソースの確認箇所 | 結果 |
|---|---|---|
| トップバーの拡張点 | `editor.js` の `Header5`、`PluginSidebar`、`ComplementaryArea`。 `edit-site.js` の `Editor` | トップバーのピン留め用 Slot は内部の `PinnedItems`。公開 `PluginSidebar` を使うとアイコンが標準のサイドバー開閉ボタンになる。プラグインがアイコンのクリック処理を差し替えられる公開 API は確認できなかった。 |
| ピン留めとフォーカス | `editor.js` の `isItemPinned` と `ComplementaryArea`。 `components.js` の `Modal` | ピン留めは既定で有効。解除の状態を Preferences が保つ。モーダルからは標準のフォーカス復帰でサイドバーの起動ボタンに戻る。RC4 の標準閉じるボタンはコールバック前に終了アニメーションを実行するため、破棄を確認できる閉じるボタンと Escape の処理を指定した。 |
| 画面遷移 | `edit-site.js` の `LayoutWithGlobalStylesProvider` と編集ルートの `Editor` | `PluginArea` はレイアウト配下にあり、実際の Slot は共通エディター上に配置される。サイドバーの内容がアンマウントされれば草稿も解除される。グローバルスタイル ID が切り替わった場合、開いていた草稿は適用できない。 |
| 権限 | `class-wp-rest-global-styles-controller.php` の `get_available_actions`、`update_item_permissions_check`。 `editor.js` の `useCanEditCSS` | 追加 CSS の UI は REST の `wp:action-edit-css` リンクを参照し、コアはリンクの生成に `edit_css` を用いる。プラグインは PHP で `edit_theme_options` と `edit_css` を要求し、JS でもリンクとエンティティの更新権限を確認する。 |
| 読み込み・更新・保存 | `core-data.js` の `__experimentalGetCurrentGlobalStylesId`。 `editor.js` の `ScreenCSS`、`useGlobalStylesUserConfig` と `useGlobalStylesRenderer` | ユーザーの `root/globalStyles` を読む。標準の追加 CSS 欄は、ユーザーの値が空の場合、継承された CSS を表示する。プラグインはユーザーの値だけを編集し、テーマ CSS の複製を防ぐ。 `editEntityRecord` の編集内容がプレビューと標準保存の対象になる。 |
| プリセットとカスタム変数 | `editor.js` の `mergeGlobalStyles`、`generateCustomProperties`、`generateGlobalStyles`、`useGlobalStylesRenderer` | コアのプレビュー用スタイルに、コア・テーマ・ユーザー由来の変数が優先順に並ぶ。グローバルの `:root` の宣言を取り出し、同じ名前では後の値を優先する。ブロックスコープとユーザーの追加 CSS はこの取得経路から除外する。 |
| CSS の検証 | `block-editor.js` の `AdvancedPanel`、`getCSSValidationError` と REST グローバルスタイルコントローラーの CSS 検証 | 標準欄のブラウザー上の診断は WordPress 内部の処理。プラグインは CodeMirror の構文診断を使い、永続化時は REST の標準検証を通す。 |

[WordPress 7.2 RC4 公式 ZIP](https://wordpress.org/wordpress-7.2-RC4.zip) · [7.2 公開日程](https://make.wordpress.org/core/7-2/) · [PluginSidebar](https://developer.wordpress.org/block-editor/reference-guides/slotfills/plugin-sidebar/) · [core-data](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-core-data/) · [グローバルスタイル REST API](https://developer.wordpress.org/rest-api/reference/wp_global_styles/)
