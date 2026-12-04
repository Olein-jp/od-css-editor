# WordPress 7.1.5 のサイトエディター連携

WordPress 7.1.5 の公式配布 ZIP に含まれる PHP ソースと開発用 JavaScript バンドルを確認した。

| 確認箇所 | 結果 |
|---|---|
| `commands.js` の `useCommand` とコマンドパレット | コマンドの登録・解除とパレットの終了処理を利用できる。 |
| `editor.js` の `PluginSidebar` と `useGlobalStylesUserConfig` | サイドバーを開くアイコンと、編集済みのグローバルスタイルエンティティを扱う既存コードを利用できる。 |
| `editor.js` の `generateGlobalStyles` と `useGlobalStylesRenderer` | 変数とグローバルスタイルの生成済み CSS が、編集中の設定とともにエディターストアへ反映される。 |
| REST グローバルスタイルコントローラー | `edit_css` に基づく権限リンクと、更新時の CSS 検証がある。 |

[WordPress 7.1.5 公式 ZIP](https://wordpress.org/wordpress-7.1.5.zip) · [WordPress 公式リリース一覧](https://wordpress.org/download/releases/)
