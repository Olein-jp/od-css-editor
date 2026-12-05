# サイトエディターのトップバーからの直接起動

2026-12-05 に [Issue #40](https://github.com/Olein-jp/od-css-editor/issues/40) のため、開発基準の WordPress 7.1.5 と調査時点で最新の 7.2 RC5 を確認した。各公式配布物の `wp-includes/js/dist/` にある開発用バンドルと Block Editor Handbook を照合した。調査対象はコア同梱のエディター。7.2 正式版での互換性検証は Issue #39 で扱う。

[7.1.5 公式 ZIP](https://wordpress.org/wordpress-7.1.5.zip) · [7.2 RC5 公式 ZIP](https://wordpress.org/wordpress-7.2-RC5.zip) · [リリースアーカイブ](https://wordpress.org/download/releases/) · [Issue #39](https://github.com/Olein-jp/od-css-editor/issues/39)

| 確認箇所 | 7.1.5 と 7.2 RC5 の結果 |
| --- | --- |
| `edit-site.js` の編集画面と `editor.js` の `Header5` | サイトエディターの編集画面は共通のエディターヘッダーを使う。プラグインのピン留めアイコンは内部の `PinnedItems.Slot`（スコープ `core`）に表示される。独自ボタン用の公開 Fill は確認できなかった。 |
| `editor.js` の `PluginSidebar`、`ComplementaryArea`、`ComplementaryAreaToggle` | `PluginSidebar` はコアの `ComplementaryArea` を使う。ピン留めアイコンにはコアが生成する開閉ボタンが入り、コールバックはサイドバーの表示状態を切り替える。`PluginSidebar` の公開プロパティでそのコールバックを指定する仕組みは確認できなかった。 |
| SlotFill リファレンスと `editor.js` のエクスポート | `PluginMoreMenuItem` と `PluginPreviewMenuItem` は各メニュー内の項目を追加する。`MainDashboardButton` は Handbook で投稿エディター向けの実験的な差し替え用 Slot として案内されている。いずれもサイトエディターのトップバーに独立した起動ボタンを追加する用途には使えない。 |

[SlotFill リファレンス](https://developer.wordpress.org/block-editor/reference-guides/slotfills/) · [PluginSidebar](https://developer.wordpress.org/block-editor/reference-guides/slotfills/plugin-sidebar/) · [PluginPreviewMenuItem](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-editor/#pluginpreviewmenuitem) · [MainDashboardButton](https://developer.wordpress.org/block-editor/reference-guides/slotfills/main-dashboard-button/)

Gutenberg ではヘッダーへの SlotFill 追加を提案する Issue #16988 が公開中。`PluginHeaderToolbar` を追加する PR #52261 はマージされずにクローズされている。

[Gutenberg Issue #16988](https://github.com/WordPress/gutenberg/issues/16988) · [Gutenberg PR #52261](https://github.com/WordPress/gutenberg/pull/52261)

サイドバーの表示状態は復元でも変わるため、それを監視してモーダルを開く方式ではアイコンの操作を判別できない。`PinnedItems` の内部名への依存やトップバーの DOM 操作を避け、明示的な起動ボタンを使う。直接起動を実装できる公開 API が確認できなかったため、Issue #40 の直接起動 E2E は対象外とした。
