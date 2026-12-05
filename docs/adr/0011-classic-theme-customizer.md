# ADR 0011 · クラシックテーマのカスタマイザーでの追加 CSS 編集

2026-12-05 に WordPress 7.1.5 の公式配布物を確認した。クラシックテーマのカスタマイザーでは、既存の追加 CSS 設定値を編集する。ブロックテーマのサイトエディターで使うグローバルスタイルとは編集対象と公開操作が異なる。

## カスタマイザーの標準経路

| 観点 | WordPress 7.1.5 の確認結果 |
| --- | --- |
| 権限 | カスタマイザーは `customize` を要求し、コアの権限マッピングは `edit_theme_options`。標準の追加 CSS 設定 `custom_css[stylesheet]` は追加で `edit_css` を要求する。`edit_css` は `unfiltered_html` にマップされ、マルチサイトと `DISALLOW_UNFILTERED_HTML` の影響を受ける。changeset の作成・編集・公開の可否はコアが確認する。 |
| 読み込みとプレビュー | `WP_Customize_Manager::register_controls()` が標準の設定とコード入力欄を登録する。`wp.customize` で設定を取得し、現在の値を `get()` で読み、`set()` で設定すると既存の入力欄と未公開の設定値を共有できる。標準の `postMessage` と PHP のプレビューフィルターが同じ `stylesheet` の CSS をプレビューへ反映する。 |
| 公開 | カスタマイザーの公開操作がコアの `customize_save` と `customize_changeset` を通る。コアが設定値を検証し、changeset の公開時に `WP_Customize_Custom_CSS_Setting::update()` が実行される。下書き・予約での編集と公開済み CSS はコアの changeset 管理に従う。 |
| 保存先と出力 | `wp_update_custom_css_post()` がテーマの `stylesheet` ごとに、`custom_css` 投稿タイプの `post_content` を更新する。子テーマは親テーマと別の `stylesheet` を持つ。コアは `wp_get_custom_css_post()` / `wp_get_custom_css()` を介して読み出し、フロントエンドにはコアの `wp_custom_css_cb()` が出力する。 |

[WordPress 7.1.5 公式 ZIP](https://wordpress.org/wordpress-7.1.5.zip) · [カスタマイザー JavaScript API](https://developer.wordpress.org/themes/classic-themes/customize-api/the-customizer-javascript-api/) · [標準の CSS 設定クラス](https://developer.wordpress.org/reference/classes/wp_customize_custom_css_setting/) · [保存 API](https://developer.wordpress.org/reference/functions/wp_update_custom_css_post/)

## 編集対象と起動の設計

- カスタマイザーでは `customize_register` で既存の設定を取得し、追加 CSS セクションに拡張エディターを開くカスタムコントロールを登録する。専用の制御用アセットを `customize_controls_enqueue_scripts` で読み込む。初期対応は、管理中の有効なクラシックテーマで、標準設定が登録済みかつ編集できる場合に限定する。試用中の別テーマや設定を取り除いた環境では起動対象にしない。
- 対象を `カスタマイザー + サイト + stylesheet + changeset` で識別し、モーダルは起動時の設定値を草稿へ読み込む。「適用」時に同じセッションと設定を確認し、標準欄での変更と競合していなければ `setting.set()` で CSS の設定値だけを更新する。適用後は標準プレビューが働き、「公開」までは未公開の編集状態を保持する。公開処理を置き換えるために PHP の更新関数を呼ぶ経路は設けない。
- ブロックテーマの対象は `グローバルスタイル + サイト + グローバルスタイル ID`。`root/globalStyles` の `styles.css` とエディターの標準保存を使う。共通化するのは CodeMirror と草稿の UI。対象解決、プリセット、プレビュー、適用は画面ごとのアダプターに持たせる。テーマ種別や画面が変わったときは草稿の対象も切り替わるため、以前の草稿を別の保存先へ適用できないようにする。既存データの自動移行は行わない。

[カスタマイザーのコントロール登録](https://developer.wordpress.org/themes/classic-themes/customize-api/customizer-objects/) · [コントロールのアセットフック](https://developer.wordpress.org/reference/hooks/customize_controls_enqueue_scripts/) · [グローバルスタイルとの連携](0002-global-styles-integration.md)

実装時は、クラシックテーマと子テーマを使い、標準欄から未公開の値を引き継ぎ、拡張側で適用して標準欄とプレビューへ反映されることを確認する。公開前後の `custom_css` と別テーマの値、未保存の他設定、ブロックテーマの `wp_global_styles` を比較する。編集権限不足、標準欄との競合、テーマ・changeset の切り替え、破棄も検証する。

[Issue #49](https://github.com/Olein-jp/od-css-editor/issues/49)

## 投稿・固定ページのブロックエディターから直接起動

WordPress 7.1.5 では投稿・固定ページのブロックエディターで公開コマンド API を利用できる。クラシックテーマにも既存コマンドを登録し、同じモーダルを開く。開いた時点の有効なテーマの `stylesheet`、保存済みの CSS、内容のハッシュを REST で取得する。フロントエンド用のフィルターやカスタマイザーの未公開 changeset は読み込みの対象外とする。

モーダルの「CSS を公開」で、サーバーが `edit_theme_options` と `edit_css` を確認する。有効なテーマと保存済みの値を照合してから `WP_Customize_Custom_CSS_Setting::validate()` と `wp_update_custom_css_post()` を使用する。テーマの変更や先行更新は競合として返し、モーダルに草稿を保持する。子テーマは自身の `stylesheet` に保存する。公開操作は CSS に限り、編集中の投稿から独立させる。

照合時点で保存済みの変更を検出する。照合とコア API の書き込みは別処理のため、複数の公開リクエストが完全に重なった場合は後から保存された値が残ることがある。

[Issue #54](https://github.com/Olein-jp/od-css-editor/issues/54) · [WordPress のコマンド API](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-commands/) · [コアの CSS 検証](https://developer.wordpress.org/reference/classes/wp_customize_custom_css_setting/validate/)
