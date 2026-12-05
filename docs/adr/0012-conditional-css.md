# ADR 0012 · 固定ページとテンプレートを条件にした追加 CSS

2026-12-05 に WordPress 7.1.5、PHP 8.2.36、Twenty Twenty-Five を親に持つ検証テーマで調べた。初期案は、条件から CSS セレクターを生成し、サイト全体の追加 CSS の草稿に取り込めるようにする。CSS は全ページへ標準の方法で配信され、ブラウザーが条件に一致するページで適用する。

## 条件と優先順位

| 項目 | 設計 |
| --- | --- |
| 対象 | 固定ページは投稿 ID。カスタムテンプレートは現在のテーマの一覧から選び、明示的に割り当てられたテンプレートを対象にする。公開 HTML に出力される `page-id-<id>` と `page-template-<slug>` を使う。階層によって自動選択されたテンプレートを割り当て済みテンプレートと同一視しない。 |
| 組み合わせ | 一つの条件グループ内はすべて一致（AND）、複数グループのいずれかが一致（OR）、除外は各グループに適用（NOT）。ページとテンプレートを指定すると、両方を満たすページだけに適用する。未解決の対象や空の条件グループは生成前に知らせる。 |
| 優先順位 | 一致したルールをすべて適用する。条件部分は `body:where(…)` として、ページ指定やテンプレート指定の数が詳細度を増やさないようにする。生成した順序をそのまま保存し、同じカスケード条件・詳細度なら後のルールが勝つ。既存 CSS やテーマのルールとの優先関係は通常の CSS カスケードに従う。 |
| 保存と互換性 | 生成した CSS を確認したうえで、既存の `styles.css` の草稿に挿入する。既存のルールの内容と順序を保持し、「適用」と標準の「保存」で確定する。条件の記録と出力が別々に残る二重管理を避け、保存後も標準の追加 CSS 欄で編集できる。 |

例えば、固定ページ 42 でカスタムテンプレート `page-no-title` を割り当てている場合に適用する条件は `body:where(.page-id-42.page-template-page-no-title)`。同じ `body` に対する除外は `:not()` を条件の中に置く。認証状態やアクセス権によって CSS ファイルの配信自体を切り替える機能は別の設計判断を要する。

[WordPress の body クラス](https://developer.wordpress.org/reference/functions/get_body_class/) · [ブロックテーマのテンプレート階層](https://developer.wordpress.org/themes/templates/template-hierarchy/) · [CSS Selectors Level 4](https://www.w3.org/TR/selectors-4/#zero-matches) · [既存の標準保存](0002-global-styles-integration.md)

## プレビューとキャッシュの検証

Playwright でカスタムテンプレートを割り当てた固定ページ A・B と、既定テンプレートの C を作成した。編集中の標準経路から CSS を保存したあと、ログアウト状態の別ブラウザーコンテキストで A・B・C とホームを開き、HTML と算出スタイルを照合した。検証後は追加 CSS を元に戻し、作成したページを削除した。

| 対象 | 確認結果 |
| --- | --- |
| 条件と優先順位 | A・B はテンプレート条件、A・C はページの OR 条件、A のみがページとテンプレートの AND 条件に一致した。テンプレートを指定して B を除外すると A のみに適用された。同じ詳細度の変数は後のルールが優先された。サイト全体の宣言は全ページに適用された。 |
| サイトエディター | A を編集中の iframe に、対応する `page-id-*` と `page-template-*` がなかった。草稿のサイト全体の宣言は反映されたが、公開ページ用の条件は再現されなかった。初期案では条件付き CSS の確定結果を対象の公開ページで確認する。 |
| WordPress コア | `theme_json` はリクエスト間で永続化しないグループとして登録される。WP-CLI で同一リクエスト中のスタイルシートのキャッシュヒットと、`wp_clean_theme_json_cache()` 後の消去を確認した。Playwright では標準保存後に各 URL の HTML へ同じ条件付き CSS が出力され、A を再度開いても B・C の条件は混入しなかった。 |
| ページキャッシュの模擬 | 保存前の A の HTML を1回返すと新しい CSS は反映されず、その後 WordPress から再取得すると反映された。外部のオブジェクトキャッシュやページキャッシュの実製品はこの環境では使っていない。実製品との互換性確認では、グローバルスタイル更新後に該当 HTML が失効することと、編集・プレビューへのリクエストが公開向けのキャッシュを使わないことを確認する。 |

[コアのスタイルシートキャッシュ](https://developer.wordpress.org/reference/functions/wp_get_global_stylesheet/) · [WordPress のページキャッシュの概要](https://developer.wordpress.org/advanced-administration/performance/optimization/) · [Issue #50](https://github.com/Olein-jp/od-css-editor/issues/50)
