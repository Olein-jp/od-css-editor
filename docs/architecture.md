# OD CSS Editor の構成

PHP がブロックテーマ、サイトエディター、権限を確認し、公開 PluginSidebar を登録するためのアセットを読み込む。サイドバーからモーダルを開くと、CodeMirror のバンドルを遅延ロードする。

- `src/global-styles.ts` が編集対象と REST の権限リンクを確認する。適用時に対象 ID と現在の CSS を再取得し、CSS 以外の編集を保持する。
- `src/editor-modal.tsx` が草稿、破棄確認、適用、設定を扱う。CSS の永続化は WordPress の保存ボタンが行う。
- `src/code-editor.ts` が CodeMirror の拡張を組み立てる。診断と CSS 変数補完は構文ツリーを使う。
- `src/presets.ts` がプレビュー用スタイルを購読し、プリセットの追加や変更を候補に反映する。

[起動方式の ADR](adr/0003-editor-launcher.md) · [グローバルスタイルの ADR](adr/0002-global-styles-integration.md) · [補完の ADR](adr/0005-preset-provider.md)
