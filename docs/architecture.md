# OD CSS Editor の構成

PHP がテーマ、画面、権限を確認してアセットを読み込む。サイトエディターでは公開 PluginSidebar を登録し、投稿・固定ページではコマンドパレットで起動する。モーダルを開くと、CodeMirror のバンドルを遅延ロードする。

- `src/global-styles.ts` が編集対象と REST の権限リンクを確認する。適用時に対象 ID と現在の CSS を再取得し、CSS 以外の編集を保持する。
- `src/editor-modal.tsx` が草稿、破棄確認、適用、公開、設定を扱う。ブロックテーマでは WordPress の標準保存を使う。
- `src/classic-css.tsx` がクラシックテーマの公開済み CSS を取得し、モーダルの公開操作を WordPress 標準の追加 CSS の保存に接続する。
- `src/code-editor.ts` が CodeMirror の拡張を組み立てる。診断と CSS 変数補完は構文ツリーを使う。
- `src/presets.ts` がプレビュー用スタイルを購読し、プリセットの追加や変更を候補に反映する。

[起動方式の ADR](adr/0003-editor-launcher.md) · [グローバルスタイルの ADR](adr/0002-global-styles-integration.md) · [補完の ADR](adr/0005-preset-provider.md)
