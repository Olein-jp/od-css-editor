# 追加 CSS の整形候補と保存の検証

2026-12-05 に、サイト全体の追加 CSS を対象に調査した。WordPress 7.1.5、PHP 8.2.36、Chromium のローカル wp-env で、Prettier を組み込んだ一時ビルドを Playwright から配信して検証した。配布プラグインへの組み込みは次の実装段階で扱う。

[Issue #43](https://github.com/Olein-jp/od-css-editor/issues/43) · [WordPress 7.1.5 公式 ZIP](https://wordpress.org/wordpress-7.1.5.zip)

## 候補の比較

コメント、同じプロパティを使った宣言の順序、`&` と `@media` の入れ子、混在ケース名のカスタムプロパティ、空の値、`var()` を含む CSS を使った。次の例は空白の検証に使った入力の一部。整形後の値はテキストに加え、Chromium の `CSSStyleDeclaration.getPropertyValue( '--case' )` でも比較した。

```css
:root{--empty: ;--case: A  B;--quotes: 'a  b';--tokens: calc(1px + 2px) /**/ var(--Fallback);}
```

| 候補 | 実測した結果 | 導入時の判断 |
| --- | --- | --- |
| Prettier 3.10.2（`standalone`、`plugins/postcss`、`parser: 'css'`） | サンプルの入れ子、コメントの内容と順序、宣言の順序、プロパティ名、空のカスタムプロパティを保持した。`--case` は `A  B` から `A B` に変わり、引用符も正規化された。同じ出力を再整形しても差分はなく、閉じ括弧のない CSS では例外を返した。 | ブラウザーで遅延読み込みでき、カーソル情報を取得できる。元の値を保持できることを確認してから適用する。 |
| Biome 2.6.10（CSS フォーマッターの CLI） | 同じサンプルの入れ子、コメントの内容と順序、宣言の順序、プロパティ名、空の値を保持した。`--case` と引用符の正規化は Prettier と同様だった。再整形で差分が発生せず、閉じ括弧のない CSS は整形を中断した。 | CLI での比較結果。ブラウザー配信とカーソル連携は今回の検証範囲外。 |
| CodeMirror `indentSelection`（`@codemirror/commands` 6.11.2） | 既存の改行を使って行頭を再インデントし、サンプル内のカスタムプロパティ値を保持した。1 行に並ぶ宣言や入れ子はそのまま残った。 | 既存依存で再インデントできる。宣言の改行を含む全体整形には別の処理が必要。 |

[Prettier のブラウザー API](https://prettier.io/docs/browser/) · [カーソル付き整形 API](https://prettier.io/docs/api/#prettierformatwithcursorsource--options) · [Biome の CSS フォーマッター設定](https://biomejs.dev/reference/configuration/#css) · [CodeMirror のコマンドと履歴](https://codemirror.net/docs/ref/#commands)

Prettier 試作の追加チャンクは計約 236 KiB、gzip で約 69 KiB。Chromium のネットワークで2本のチャンクが整形ボタンの初回操作時に読み込まれることを確認した。Node.js 24.22.3 で、1 行に1組のルールと入れ子を置いた 100・1,000・5,000 行の `formatWithCursor` をウォームアップ後に各3回計測した。中央値は 12・107・471 ms。ブラウザーの初回読み込みや端末差は含まない。実装時には長文での入力応答性も計測し、必要なら Worker に移す。

## WordPress 実機で確認したこと

| 操作 | 結果 |
| --- | --- |
| 草稿に追記してから整形 | `isolateHistory.of( 'full' )` を付けた1回の文書変更で整形した。Undo 1回で追記済みの整形前の原文に戻り、もう1回で追記も戻った。Redo は同じ2段階で復元した。出力が同じときは履歴が増えず、構文エラーの場合は草稿を維持した。 |
| 整形後に「適用」 | 整形だけでは `root/globalStyles` に変更が入らず、「適用」で編集済み `styles.css` だけが更新された。同じエンティティにある未保存の色設定は保持された。いずれの操作でも Global Styles REST 更新は0件だった。 |
| WordPress の「保存」と再読み込み | 標準保存で Global Styles REST 更新が1件発生し、応答の `styles.css` と再度開いたモーダルの内容が整形結果に一致した。フロントエンドでは基本の変数と `&`、`@media` 内のカスタムプロパティが適用された。試験後、検証サイトのグローバルスタイルを復元した。 |

実装時は、今回観測したカスタムプロパティの値変化を拒否するケース、整形待ちの間に入力・Undo・モーダル終了が起きるケース、2スペース・4スペース・タブ設定での出力を回帰テストに追加する。

[整形方式の ADR](../adr/0007-css-formatting.md) · [既存のサイトエディター E2E](../../tests/e2e/site-editor.spec.ts)
