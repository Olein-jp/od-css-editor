# OD CSS Editor 開発仕様書

## 1. プロジェクト概要

### 1.1 基本情報

| 項目 | 内容 |
|---|---|
| プラグイン名 | OD CSS Editor |
| プラグインスラッグ | `od-css-editor` |
| Text Domain | `od-css-editor` |
| PHP名前空間 | `OleinDesign\ODCSSEditor` |
| 開発元 | Olein Design |
| ライセンス | GPL-2.0-or-later |
| 初期リリース | 0.1.0 |
| 開発基準 | WordPress 7.1系の最新メンテナンス版 |
| 対象テーマ | ブロックテーマ |
| コードエディター | CodeMirror 6 |
| 配布形態 | WordPressプラグイン |

WordPress 7.1系の最新メンテナンス版を開発・検証基準とする。WordPress 7.2への対応は別タスクで扱う。

最低対応WordPressバージョンおよびPHPバージョンは、利用するAPIの対応状況と検証結果を踏まえて決定する。

### 1.2 開発目的

WordPressのサイトエディターに搭載されている、サイト全体に適用される追加CSSの編集体験を改善する。

標準の追加CSS入力欄には、以下の課題がある。

- 入力エリアの横幅が狭い。
- 長いCSSの編集に適していない。
- Tabキーによるインデント操作ができない。
- シンタックスハイライトがない。
- CSSプロパティや値の入力補完がない。
- WordPress固有のCSSカスタムプロパティを入力する際に補助がない。
- 検索・置換などのコード編集機能が不足している。

これらの課題を解消し、ブロックテーマを利用したウェブサイト制作において、快適かつ効率的にCSSを編集できる環境を提供する。

### 1.3 プロダクトコンセプト

WordPress-native CSS editing experience.

独自のCSS管理システムを提供するのではなく、WordPress標準のCSS管理機能を利用しながら、その編集体験を拡張する。

汎用的なCSSエディターとしての機能に加え、WordPressのデザインシステムと連携した入力補完を特徴とする。

---

## 2. 基本設計原則

以下を本プロジェクトの必須原則とする。

1. WordPressコアを改変しない。
2. Gutenbergプラグインを必須としない。
3. CSSの保存にWordPress標準のグローバルスタイルを利用する。
4. CSS保存用の独自テーブル、投稿タイプ、options、post metaを作成しない。
5. プラグインを停止・削除しても保存済みCSSが維持される。
6. 標準の追加CSS入力欄との互換性を維持する。
7. フロントエンドに独自のCSS出力処理を追加しない。
8. フロントエンドに本プラグインのJavaScriptやCSSを読み込まない。
9. 可能な限りWordPressの公開APIを利用する。
10. 非公開APIやDOM構造への依存を最小限にする。
11. WordPress標準の権限管理およびCSS検証処理を回避しない。
12. 将来的な編集対象の拡張を考慮して設計する。

---

## 3. MVPの開発範囲

MVPでは以下の4フェーズをすべて実装する。

### Phase 1：編集環境とWordPress連携

- 拡張CSSエディターを起動するUI
- 大型編集モーダル
- 全画面編集
- 標準の追加CSSの読み込み
- 標準の追加CSSへの編集内容の反映
- サイトエディターでのプレビュー反映
- WordPress標準の保存処理との連携
- キャンセルおよび未保存変更の管理

### Phase 2：基本的なコード編集機能

- CSSシンタックスハイライト
- 行番号
- Tab・Shift + Tabによるインデント
- 自動インデント
- 括弧の自動補完
- 括弧の対応箇所のハイライト
- コメントアウト操作
- Undo / Redo
- コードの折りたたみ
- 行の折り返し

### Phase 3：高度なコード編集機能

- CSSプロパティの入力補完
- CSSプロパティ値の入力補完
- CSS関数の入力補完
- CSS構文チェック
- エラーおよび警告の表示
- 検索・置換
- キーボードショートカット
- ダーク・ライトテーマへの対応

### Phase 4：WordPress固有の入力補完

- カラーパレット
- グラデーションプリセット
- フォントサイズプリセット
- フォントファミリープリセット
- スペーシングプリセット
- シャドウプリセット
- コンテンツ幅・ワイド幅
- `theme.json` の `settings.custom` に由来するCSSカスタムプロパティ
- 追加CSS内で定義されたCSSカスタムプロパティ

Phase 1からPhase 4までをMVPのリリース条件とする。

---

## 4. MVPの対象外

以下は将来的な機能拡張として扱い、MVPには含めない。

- ブロックタイプ単位の追加CSS編集
- ブロックインスタンス単位の追加CSS編集
- 投稿・固定ページ単位の独自CSS管理
- CSSの自動整形
- Prettierとの連携
- Emmet
- Sass / SCSS
- Tailwind CSSクラスの入力補完
- ブロックセレクターの入力補完
- CSSスニペット管理
- CSSファイルのインポート・エクスポート
- AIによるCSS生成
- 独自のCSSリビジョン管理
- クラシックテーマのカスタマイザーへの対応
- CSSの出力条件を設定する機能

ただし、将来的にこれらを追加する際に、大規模なリファクタリングが必要とならない設計を心がける。

---

## 5. 技術スタック

### 5.1 WordPress関連

原則として以下のWordPressパッケージを使用する。

- `@wordpress/scripts`
- `@wordpress/plugins`
- `@wordpress/components`
- `@wordpress/data`
- `@wordpress/core-data`
- `@wordpress/editor`
- `@wordpress/element`
- `@wordpress/i18n`
- `@wordpress/icons`
- `@wordpress/api-fetch`

実際に必要となるパッケージは調査結果に基づいて選定する。

WordPressが提供するパッケージについては、可能な限りWordPress側の依存ライブラリを利用し、重複してバンドルしない。

### 5.2 コードエディター

CodeMirror 6を採用する。

利用候補となるパッケージ：

- `@codemirror/state`
- `@codemirror/view`
- `@codemirror/commands`
- `@codemirror/language`
- `@codemirror/lang-css`
- `@codemirror/autocomplete`
- `@codemirror/search`
- `@codemirror/lint`
- `@codemirror/theme-one-dark`
- `@lezer/common`

必要に応じて追加のCSS構文解析ライブラリを検討する。

CodeMirror 5やMonaco Editorとの併用は行わない。

CodeMirror 6は公式パッケージを直接利用することを基本とし、Reactラッパーへの依存は必要性を検討してから採用する。

### 5.3 開発言語・環境

- PHP
- TypeScript
- React（WordPress Element）
- CSS / SCSS
- npm
- wp-env
- Playwright
- WordPress Coding Standards

ライブラリのバージョンは開発開始時点の最新安定版を確認して採用する。

---

## 6. WordPressとの連携仕様

### 6.1 CSSの保存先

サイト全体に適用される追加CSSは、WordPressのグローバルスタイルにおける以下のデータ構造を対象とする。

```json
{
  "styles": {
    "css": ".example { color: red; }"
  }
}
```

ユーザーによるCSSの変更はWordPress標準のグローバルスタイルエンティティに反映する。

標準の保存先である `wp_global_styles` 投稿タイプへの直接的なデータベース書き込みは行わない。

### 6.2 グローバルスタイルの操作

`@wordpress/core-data` を中心としたWordPress標準のデータ管理機構を利用する。

調査対象となるAPI：

- `getEntityRecord`
- `getEditedEntityRecord`
- `editEntityRecord`
- グローバルスタイルのIDを取得する公開API
- グローバルスタイルの変更状態を取得するAPI

以下は実装イメージであり、確定した実装コードではない。

```js
const entity = select( coreDataStore ).getEditedEntityRecord(
    'root',
    'globalStyles',
    globalStylesId
);

const currentStyles = entity?.styles ?? {};

dispatch( coreDataStore ).editEntityRecord(
    'root',
    'globalStyles',
    globalStylesId,
    {
        styles: {
            ...currentStyles,
            css: nextCss,
        },
    }
);
```

WordPress 7.1系の最新メンテナンス版のサイトエディターにおける実際のグローバルスタイルの更新処理を調査し、同等の処理となるように実装する。

特に、グローバルスタイルのコンテキストとcore-dataの同期方法を確認すること。

### 6.3 データの保護

CSSを更新する際に、以下を変更してはならない。

- カラーパレット
- タイポグラフィ
- スペーシング
- レイアウト
- ブロックタイプ別スタイル
- スタイルバリエーション
- その他のグローバルスタイル設定

ユーザーが編集中の他の未保存設定も維持する。

CSS編集の適用時には、モーダルを開いた時点の古いエンティティを上書きするのではなく、最新の編集済みエンティティを取得してCSSのみを更新する。

### 6.4 保存フロー

保存は以下の2段階とする。

1. 拡張CSSエディターの「適用」ボタンで、サイトエディターの編集状態に反映する。
2. サイトエディター標準の「保存」ボタンで永続化する。

拡張CSSエディターの「適用」ボタンを押した時点では、独自にREST APIへの保存リクエストを送信しない。

WordPress標準の保存確認画面、変更状態管理、エラーハンドリングを利用する。

### 6.5 CSSの読み込み対象

編集対象はユーザーによる追加CSSとする。

テーマの `theme.json` やスタイルバリエーションに記述されているCSSを、意図せずユーザー設定として複製して保存してはならない。

コア・テーマ・ユーザー由来のCSSがどのように表示されるかを調査し、標準の追加CSS入力欄と同等の編集結果となるようにする。

---

## 7. UI / UX仕様

### 7.1 エディターの起動方法

サイトエディターのトップバー右側に、OD CSS Editorを起動するための専用アイコンボタンを配置する。

#### 基本仕様

- アイコンはコードを意味するものを採用する。
- ツールチップは「OD CSS Editor」とする。
- アクセシブルなラベルを設定する。
- デフォルトでトップバーに表示されることを目指す。
- ブロックの選択状態に依存しない。
- 標準の追加CSSパネルを開く必要がない。
- ボタンをクリックすると拡張CSSエディターのモーダルが開く。
- モーダルを閉じた際は起動ボタンへフォーカスを戻す。
- 標準の追加CSSパネルは変更しない。

#### 実装方法の優先順位

1. WordPressが提供する公開APIまたはSlotFillを利用し、トップバーから直接モーダルを起動する。
2. `PluginSidebar` を利用したトップバーアイコンとモーダルの連携を検討する。
3. 直接起動が安定した公開APIのみでは実現できない場合は、プラグインサイドバー内にモーダル起動ボタンを設置する。
4. トップバーのDOM操作や非公開APIへの依存は原則として避ける。

WordPress標準のピン留め機構が利用される場合は、ユーザーによるピン留め解除を尊重する。ピン留め解除後も強制的に再表示するような実装は行わない。

#### 表示対象

MVPでは、グローバルスタイルの編集および保存フローと安全に連携できるサイトエディター内の編集画面を対象とする。

MVP後の拡張として、通常の投稿・固定ページのブロックエディターにも、コマンドパレットからサイト全体の追加 CSS を編集する入口を提供する。ブロックテーマではサイトエディターと同じグローバルスタイルを編集する。

クラシックテーマでは、モーダルの「CSS を公開」で有効なテーマの標準の追加 CSS に保存する。子テーマでは子テーマ自身を対象とし、カスタマイザーと公開済みの値を共有する。公開前に対象と保存値を照合し、先行更新やテーマの変更があれば草稿を保持して知らせる。[クラシックテーマの保存経路](adr/0011-classic-theme-customizer.md#投稿固定ページのブロックエディターから直接起動)

#### 事前調査

WordPress 7.1系の最新メンテナンス版の公式ソースコードを対象として、以下を調査する。

- トップバーの公開SlotFill
- `PluginSidebar` の実装
- ピン留め状態の管理
- モーダルの起動方法
- サイトエディターの画面遷移に伴うコンポーネントのライフサイクル
- 権限に応じた起動ボタンの表示制御
- グローバルスタイルの編集状態へのアクセス

調査結果を `docs/research/` に記録し、採用する方式をADRとして文書化する。

公開APIによって直接モーダルを起動する方法が実現できない場合は、その制約と代替案を記録する。

#### 完了条件

- サイトエディターのトップバーからOD CSS Editorを起動できる。
- グローバルスタイルの追加CSSパネルを開く必要がない。
- WordPress標準のUIと調和している。
- キーボード操作で起動できる。
- 権限のないユーザーには編集機能を提供しない。
- WordPress標準の保存処理との互換性が維持されている。
- プラグイン停止時に標準UIへ影響を残さない。
- WordPress 7.1系の最新メンテナンス版の実機環境でE2Eテストが通過している。

### 7.2 編集モーダル

WordPressの `Modal` コンポーネントを利用することを基本とする。

通常表示時は以下を目安とする。

- 横幅：ビューポートの90%
- 高さ：ビューポートの85%
- 最大横幅：1600px程度
- 中央・全画面・左右半分・四隅への切り替えに対応し、選んだ配置をユーザー設定に記憶する
- 画面が狭く編集領域を確保できない場合は、全画面で表示する
- サイトエディターでは、編集中の草稿をモーダルの外に見えるキャンバスで確認できる。草稿は「適用」で WordPress の編集値に反映される

画面構成：

```text
+--------------------------------------------------+
| OD CSS Editor                                  [×] |
+--------------------------------------------------+
| Undo Redo | 検索・置換 | 折り返し | 設定 | 配置     |
+--------------------------------------------------+
|                                                  |
|  1  /* Custom CSS */                             |
|  2                                               |
|  3  .site-header {                               |
|  4    background: var(--wp--preset--color--...);   |
|  5  }                                            |
|                                                  |
+--------------------------------------------------+
| CSS | Spaces: 2 | エラー: 0 | 警告: 0              |
+--------------------------------------------------+
|                              [キャンセル] [適用]   |
+--------------------------------------------------+
```

デザインはWordPress標準UIとの調和を優先する。

独自性を過度に主張するデザインは採用しない。

### 7.3 エディターの状態管理

以下の状態を分離して管理する。

- WordPress側の現在のCSS
- モーダルを開いた時点のCSS
- CodeMirror内で編集中のCSS
- モーダル内の変更状態
- WordPress側の未保存変更状態
- CSS診断結果

モーダル内での入力は一時的な編集状態として管理する。

「適用」するまではWordPress側のグローバルスタイルを変更しない。

### 7.4 キャンセル処理

変更がない場合は、そのままモーダルを閉じる。

変更がある場合は、破棄の確認ダイアログを表示する。

- 編集を続ける
- 変更を破棄する

Escapeキーおよびモーダルの閉じるボタンにも同等の処理を適用する。

### 7.5 競合への対応

モーダルを開いた後に、別のUIなどから追加CSSが変更された場合は、適用時に競合を検知する。

ユーザーの確認なしに他の変更を上書きしない。

MVPでは自動マージ機能までは必要としない。

### 7.6 プレビュー

「適用」後は、WordPress標準のグローバルスタイル更新機構を通してサイトエディターのプレビューに反映する。

独自の `<style>` 要素をサイトエディターのiframeに注入して恒久的なプレビュー機構を作ることは避ける。

入力中のリアルタイムプレビューや分割画面プレビューはMVPの必須要件としない。

---

## 8. コード編集機能

### 8.1 基本機能

CodeMirror 6を利用して以下を提供する。

- CSSシンタックスハイライト
- 行番号
- 現在行のハイライト
- 自動インデント
- 括弧の自動補完
- 括弧の対応箇所の表示
- 選択範囲のインデント
- Undo / Redo
- コメントアウト
- コードの折りたたみ
- 行の折り返し
- 検索・置換

### 8.2 インデント

デフォルトは半角スペース2文字とする。

設定で以下を選択可能にする。

- 半角スペース2文字
- 半角スペース4文字
- タブ文字

Tabキーでインデントを追加する。

Shift + Tabでインデントを解除する。

キーボードのみを利用するユーザーがエディターからフォーカスを移動できるようにし、キーボードトラップを発生させないこと。

### 8.3 キーボードショートカット

| 操作 | Windows / Linux | macOS |
|---|---|---|
| Undo | Ctrl + Z | Cmd + Z |
| Redo | Ctrl + Shift + Z | Cmd + Shift + Z |
| 検索 | Ctrl + F | Cmd + F |
| コメント切替 | Ctrl + / | Cmd + / |
| 入力補完の起動 | Ctrl + Space | Ctrl + Space |
| 編集内容の適用 | Ctrl + S | Cmd + S |
| モーダルを閉じる | Escape | Escape |

CodeMirrorおよびWordPress標準のショートカットと競合しないように実装する。

拡張エディター内のCtrl / Cmd + Sは、モーダル内の変更の適用とし、データベースへの直接保存とはしない。

### 8.4 CSS入力補完

`@codemirror/lang-css` が提供する標準的なCSS補完機能を利用する。

入力補完の対象：

- CSSプロパティ
- CSSプロパティ値
- CSS関数
- CSSキーワード
- サポートされているat-rule

以下のようなモダンCSSの編集を妨げないこと。

```css
@media (width < 768px) {
  .site-header {
    padding-inline: 1rem;
  }
}

@container (width > 600px) {
  .card {
    display: grid;
  }
}

@supports (display: grid) {
  .layout {
    display: grid;
  }
}
```

CSSネスティングについても、CodeMirror側の対応状況とWordPress標準の保存処理を検証する。

WordPressが保存時に受け入れない構文を、独自の処理によって強制的に保存することは行わない。

---

## 9. CSS構文チェック

### 9.1 目的

入力中のCSSに構文上の問題が存在する場合に、ユーザーが容易に問題箇所を把握できるようにする。

### 9.2 検出対象

最低限、以下を検出対象とする。

- 括弧の閉じ忘れ
- 不完全なCSS宣言
- 不正なトークン
- 構文上の問題
- 利用する解析ライブラリが検出可能なエラー

### 9.3 実装方法

CodeMirror 6のlint機構とCSS構文解析機能を利用する。

以下を事前に比較・検証する。

- CodeMirrorの構文ツリーに含まれるエラーノードの利用
- `css-tree` などのCSS構文解析ライブラリの併用
- その他の軽量なCSS検証方法

CodeMirrorのlintパッケージを導入するだけではCSS構文診断が完成しないことに注意する。

### 9.4 診断結果の表示

- 問題箇所への下線表示
- エラー内容のツールチップ
- エラー件数
- 警告件数
- 問題箇所への移動

新しいCSS仕様や未知のプロパティを、古い辞書を根拠に一律エラーとして扱わないこと。

ブラウザー側の診断は入力補助として扱い、最終的な保存可否はWordPress標準の検証処理に委ねる。

---

## 10. WordPress固有の入力補完

本機能をOD CSS Editorの主要な特徴として位置付ける。

### 10.1 基本仕様

現在有効なテーマとグローバルスタイルから利用可能なCSSカスタムプロパティを取得し、CodeMirrorの入力補完候補として提供する。

固定のCSS変数一覧をハードコードするのではなく、実際のWordPress環境に応じて候補を動的に生成する。

### 10.2 補完対象

| 種類 | CSSカスタムプロパティ例 |
|---|---|
| カラー | `--wp--preset--color--brand` |
| グラデーション | `--wp--preset--gradient--primary` |
| フォントサイズ | `--wp--preset--font-size--large` |
| フォントファミリー | `--wp--preset--font-family--body` |
| スペーシング | `--wp--preset--spacing--40` |
| シャドウ | `--wp--preset--shadow--natural` |
| コンテンツ幅 | `--wp--style--global--content-size` |
| ワイド幅 | `--wp--style--global--wide-size` |
| カスタム設定 | `--wp--custom--layout--header-height` |
| ユーザー定義 | `--site-header-height` |

存在しないプリセットやCSSカスタムプロパティを、実際に利用可能なものとして表示しないこと。

### 10.3 プリセット取得方法

以下の情報取得方法を調査する。

- WordPressのグローバル設定
- 現在のグローバルスタイルエンティティ
- テーマ由来の設定
- コア由来の設定
- ユーザー由来の設定
- サイトエディター内のデザイン設定
- `wp_get_global_settings()`
- `wp_get_global_stylesheet()`

優先的にWordPressの公開APIを利用する。

PHP側で取得した初期情報だけに依存せず、可能な限りサイトエディター内で行われた未保存のプリセット変更にも対応する。

### 10.4 CSSカスタムプロパティの生成規則

WordPressコアが実際にCSSカスタムプロパティを生成する規則を調査する。

特に以下を確認する。

- プリセットのslugの扱い
- コア・テーマ・ユーザー由来のプリセットの優先順位
- `settings.custom` のネスト構造の変換規則
- camelCaseやkebab-caseの変換
- ブロックスコープとグローバルスコープの違い
- 同一slugの重複処理

単純な文字列連結のみで変数名を生成するのではなく、WordPressコアの出力と一致することをテストする。

### 10.5 補完の動作

以下の入力状態で候補を表示する。

```css
color: var(--wp--
```

```css
padding: var(--wp--preset--spacing--
```

```css
font-family: var(
```

候補選択時は、入力済みの文字列や括弧の状態を考慮し、構文が重複しないようにする。

例えば次のような不正な挿入結果を発生させないこと。

```css
color: var(var(--wp--preset--color--brand));
```

CSSの通常のプロパティ補完とWordPress固有の補完を共存させる。

### 10.6 補完候補の内部データ構造

以下のような共通データ構造を設計する。

```ts
type PresetType =
    | 'color'
    | 'gradient'
    | 'font-size'
    | 'font-family'
    | 'spacing'
    | 'shadow'
    | 'layout'
    | 'custom'
    | 'local';

interface CSSVariableSuggestion {
    name: string;
    label: string;
    value?: string;
    type: PresetType;
    origin?: 'default' | 'theme' | 'custom' | 'local';
    description?: string;
}
```

この型定義は初期案である。

WordPressコアのデータ構造を確認した上で、必要に応じて調整する。

### 10.7 候補の表示内容

補完候補には可能な範囲で以下を表示する。

- CSSカスタムプロパティ名
- プリセットの表示名
- 実際の値
- プリセットの種類
- カラースウォッチ
- グラデーションプレビュー

表示例：

```text
--wp--preset--color--brand
  Brand / #01273e

--wp--preset--spacing--40
  Medium / 1rem

--wp--preset--font-size--large
  Large / clamp(...)

--wp--style--global--content-size
  Content size / 800px
```

カラーの場合は色見本を表示する。

グラデーションの場合は、安全に表示可能であれば簡易プレビューを表示する。

補完候補のDOM生成において、取得した値を未検証のHTMLとして挿入しないこと。

### 10.8 文脈に応じた候補の優先順位

現在入力しているCSSプロパティから、関連するプリセットを優先的に表示する。

| CSSプロパティ | 優先する候補 |
|---|---|
| `color` | カラー |
| `background-color` | カラー |
| `background` | カラー・グラデーション |
| `border-color` | カラー |
| `font-size` | フォントサイズ |
| `font-family` | フォントファミリー |
| `margin` | スペーシング |
| `padding` | スペーシング |
| `gap` | スペーシング |
| `box-shadow` | シャドウ |
| `width` | レイアウト |
| `max-width` | レイアウト |

関連性の高い候補を優先するが、それ以外の候補を完全に除外しない。

MVPでは単純な優先順位付けで十分とする。

### 10.9 ユーザー定義CSS変数

編集中のCSSに次の記述がある場合、

```css
:root {
  --site-header-height: 80px;
}
```

他の箇所で `var(--site-` と入力した際に、候補として表示する。

文字列やコメント内の見かけ上のCSS変数を誤検出しないように、可能な限り構文解析結果を利用する。

他のCSSファイルやサードパーティープラグインが定義するすべてのCSS変数の収集はMVPの対象外とする。

---

## 11. エディターの設定

MVPでは以下の設定を提供する。

- フォントサイズ
- インデント幅
- インデント方式
- 行の折り返し
- ライト / ダーク / システムテーマ
- 入力補完の有効・無効

設定は編集環境に関するユーザー個人の設定として扱う。

WordPressのPreferences APIを第一候補とし、適合しない場合はブラウザーのlocalStorageなどを検討する。

CSS本体をlocalStorageに永続化してはならない。

---

## 12. アーキテクチャ

コードエディター本体とWordPress固有の連携処理を分離する。

概念上のレイヤー構成：

```text
WordPress Site Editor
        |
        v
Editor Launcher / SlotFill
        |
        v
Editor Modal
        |
        +---- CodeMirror Editor
        |       |
        |       +---- CSS Language
        |       +---- Keymaps
        |       +---- Diagnostics
        |       +---- Completion
        |
        +---- WordPress Preset Provider
        |
        +---- Global Styles Adapter
                    |
                    v
             WordPress Core Data
```

### 12.1 Editor Adapter

編集対象との読み込み・更新処理を抽象化する。

概念的なインターフェース：

```ts
interface CSSEditorAdapter {
    getCSS(): string;
    applyCSS(css: string): Promise<void> | void;
    canEdit(): boolean;
}
```

MVPでは `GlobalStylesAdapter` のみを実装する。

将来的に以下のような拡張を可能とする。

```text
CSSEditorAdapter
  ├── GlobalStylesAdapter
  ├── BlockTypeStylesAdapter
  └── BlockInstanceStylesAdapter
```

ただし、MVP段階で未使用のアダプターを実装する必要はない。

過剰な抽象化は避けること。

---

## 13. ディレクトリ構成案

```text
od-css-editor/
├── od-css-editor.php
├── readme.txt
├── README.md
├── LICENSE
├── AGENTS.md
├── package.json
├── package-lock.json
├── composer.json
├── tsconfig.json
├── phpcs.xml.dist
├── .wp-env.json
├── .gitignore
├── includes/
│   ├── class-plugin.php
│   ├── class-assets.php
│   └── class-permissions.php
├── src/
│   ├── index.tsx
│   ├── components/
│   │   ├── editor-launcher/
│   │   ├── editor-modal/
│   │   ├── editor-toolbar/
│   │   ├── editor-status-bar/
│   │   ├── code-editor/
│   │   └── editor-preferences/
│   ├── editor/
│   │   ├── create-editor.ts
│   │   ├── extensions.ts
│   │   ├── keymaps.ts
│   │   ├── diagnostics/
│   │   └── completion/
│   │       ├── css-completion.ts
│   │       ├── wp-preset-completion.ts
│   │       └── local-variable-completion.ts
│   ├── adapters/
│   │   ├── types.ts
│   │   └── global-styles-adapter.ts
│   ├── wordpress/
│   │   ├── global-styles.ts
│   │   ├── presets.ts
│   │   ├── permissions.ts
│   │   └── preferences.ts
│   ├── hooks/
│   ├── utils/
│   ├── types/
│   └── styles/
├── build/
├── languages/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/
├── docs/
│   ├── specification.md
│   ├── architecture.md
│   ├── compatibility.md
│   ├── research/
│   └── adr/
├── assets/
│   └── screenshots/
└── .github/
    └── workflows/
```

上記は初期構成案であり、開発開始時の技術調査に応じて調整してよい。

---

## 14. アセットの読み込み

本プラグインのJavaScriptおよびCSSは、サイトエディターと、通常の投稿・固定ページのブロックエディターで、追加 CSS を編集できる場合に読み込む。

原則として以下では読み込まない。

- フロントエンド
- クラシックエディター
- カスタム投稿タイプのエディター
- WordPressダッシュボード
- その他の管理画面
- クラシックテーマのカスタマイザー

`enqueue_block_editor_assets` などの適切なフックと画面判定を組み合わせて実装する。

CodeMirror関連のモジュールについては、可能であればモーダルを初めて開く際の遅延読み込みを検討する。

ただし、ビルドおよび配布の複雑化とのバランスを考慮する。

CDNから外部ライブラリを読み込む方式は採用しない。

---

## 15. セキュリティ

### 15.1 権限管理

WordPress標準の追加CSS編集権限を尊重する。

`edit_css` およびグローバルスタイルの編集に必要な権限について、対象バージョンのWordPressコアを調査する。

追加CSSを編集できないユーザーには、本プラグインによる編集操作を提供しない。

クライアント側でのUI非表示のみをセキュリティ対策としない。

最終的な保存時の権限確認はWordPress標準の処理に委ねる。

### 15.2 CSSの保存

以下を禁止する。

- データベースへの直接書き込み
- 権限チェックを回避する保存処理
- WordPressのCSS検証処理の無効化
- 独自のサニタイズ処理によるコアの検証の迂回
- グローバルスタイルのエンティティ全体の不必要な上書き

### 15.3 外部通信

MVPでは外部サービスとの通信を一切行わない。

以下は実装しない。

- テレメトリー
- アクセス解析
- CSSの外部送信
- AIサービスとの通信
- 外部CDNへの依存

---

## 16. アクセシビリティ

WordPress標準のアクセシビリティ方針を尊重する。

以下を確認する。

- キーボードのみでエディターを操作できる。
- モーダルを閉じた際に起動元へフォーカスが戻る。
- Tabキーによるインデントがフォーカストラップにならない。
- ボタンの目的をスクリーンリーダーで理解できる。
- エラーと警告を色だけに依存して表示しない。
- ライト・ダークの両方で十分な視認性がある。
- モーダルおよび検索機能のEscapeキー操作が競合しない。
- 入力補完をキーボードで操作できる。

---

## 17. 国際化

ユーザー向けの文字列はすべて翻訳可能とする。

- PHP：WordPress標準の翻訳関数
- JavaScript / TypeScript：`@wordpress/i18n`

Text Domainは `od-css-editor` を使用する。

ソースコード上のUI文字列は英語を基本とする。

日本語翻訳をMVPに含める。

WordPressプリセットの名称は、取得した環境における表示名を尊重する。

---

## 18. テスト仕様

### 18.1 ユニットテスト

最低限、以下を対象とする。

- プリセットデータの正規化
- CSSカスタムプロパティ名の生成
- 重複候補の排除
- 補完候補の優先順位付け
- `var()` 内の文字列置換
- 括弧の重複防止
- ユーザー定義CSS変数の抽出
- CSS構文診断
- グローバルスタイル内のCSS更新処理
- 他のスタイル設定の保持
- 変更状態の判定
- 競合の検知

### 18.2 E2Eテスト

Playwrightを利用し、以下のシナリオを検証する。

#### 基本動作

1. プラグインを有効化する。
2. サイトエディターを開く。
3. 拡張CSSエディターを起動する。
4. 既存の追加CSSが読み込まれる。
5. CSSを変更する。
6. 「適用」を押す。
7. サイトエディターのプレビューに反映される。
8. WordPress標準の保存処理を実行する。
9. フロントエンドにCSSが反映される。

#### データの永続性

1. 拡張CSSエディターでCSSを保存する。
2. サイトエディターを再読み込みする。
3. 保存したCSSが表示される。
4. 標準の追加CSS入力欄にも同じ編集内容が表示される。
5. プラグインを停止する。
6. フロントエンドでCSSが維持される。
7. プラグインを削除する。
8. 保存済みCSSが維持される。

#### 標準機能との互換性

- 標準の追加CSS入力欄からCSSを変更できる。
- 標準の入力欄から変更したCSSを拡張エディターで編集できる。
- 未保存のグローバルスタイル設定を消失させない。
- WordPress標準の変更確認画面が機能する。
- テーマ切り替え時に別テーマのCSSを上書きしない。
- スタイルバリエーション変更時に不必要な設定変更を発生させない。

#### WordPress固有の入力補完

- デフォルトプリセットが候補に表示される。
- テーマの独自プリセットが候補に表示される。
- ユーザーが追加したプリセットが候補に表示される。
- コアとテーマで同一slugが存在する場合に正しく処理される。
- カスタムプロパティが正しい名前で表示される。
- 補完候補が正しい位置に挿入される。
- `var()` が二重に挿入されない。
- ユーザー定義変数が候補に表示される。
- プリセットの変更が適切に反映される。

#### 異常系

- CSSの保存に失敗した場合
- REST APIのエラー
- 権限不足
- グローバルスタイルの取得失敗
- 不正なCSS
- 編集中の競合
- グローバルスタイルが未作成の場合
- 追加CSSが空の場合

### 18.3 テスト環境

- WordPress 7.1系の最新メンテナンス版
- Gutenbergプラグイン無効
- Gutenbergプラグイン有効（追加互換性検証）
- WordPress公式ブロックテーマ
- 独自の `theme.json` を持つテスト用ブロックテーマ

独自プリセットの検証に必要な最小限のテストテーマを `tests/fixtures/` に用意する。

### 18.4 パフォーマンステスト

以下の規模のCSSで編集操作を検証する。

- 100行
- 1,000行
- 5,000行

入力、検索、補完、構文診断によって著しい操作遅延が発生しないことを確認する。

フロントエンドにプラグイン由来の追加アセットが読み込まれないことも検証する。

---

## 19. 開発ワークフロー

### 19.1 GitHubによるタスク管理

開発作業はGitHub Issuesを利用して管理する。

以下をマイルストーンとして作成する。

- Technical Research
- Phase 1 — WordPress Integration
- Phase 2 — Code Editor
- Phase 3 — Advanced Editing
- Phase 4 — WordPress Autocomplete
- MVP Release

依存関係を考慮し、原則として順番に進める。

### 19.2 初期Issue一覧

| ID | 内容 |
|---|---|
| R-01 | WordPress 7.2の追加CSS実装を調査 |
| R-02 | グローバルスタイルの読み込み・更新APIを調査 |
| R-03 | サイトエディターのUI拡張ポイントを調査 |
| R-04 | CodeMirror 6の必要機能と依存関係を調査 |
| R-05 | CSS診断ライブラリの選定 |
| R-06 | WordPressプリセットの取得・変換規則を調査 |
| R-07 | 権限・互換性・ライセンスを調査 |
| P1-01 | プロジェクトの初期セットアップ |
| P1-02 | wp-envによる開発環境構築 |
| P1-03 | 拡張エディター起動UIの実装 |
| P1-04 | 編集モーダルの実装 |
| P1-05 | Global Styles Adapterの実装 |
| P1-06 | 標準保存フローとの連携 |
| P1-07 | 変更状態・キャンセル・競合管理 |
| P1-08 | WordPress連携のE2Eテスト |
| P2-01 | CodeMirror 6の導入 |
| P2-02 | 基本的なコード編集機能の実装 |
| P2-03 | キーボード操作・インデントの実装 |
| P2-04 | 編集ツールバー・ステータスバーの実装 |
| P3-01 | CSS標準入力補完の実装 |
| P3-02 | CSS構文診断の実装 |
| P3-03 | 検索・置換の実装 |
| P3-04 | エディター設定・テーマ切り替えの実装 |
| P4-01 | WordPressプリセット取得処理の実装 |
| P4-02 | CSSカスタムプロパティ候補の生成 |
| P4-03 | WordPress固有の入力補完の実装 |
| P4-04 | 候補の詳細表示・カラースウォッチの実装 |
| P4-05 | 文脈に応じた優先順位付け |
| P4-06 | ユーザー定義CSS変数の補完 |
| P4-07 | プリセット変更への追従 |
| P4-08 | WordPress補完機能のE2Eテスト |
| REL-01 | アクセシビリティ検証 |
| REL-02 | セキュリティ・権限検証 |
| REL-03 | パフォーマンス検証 |
| REL-04 | 日本語翻訳 |
| REL-05 | README・readme.txtの整備 |
| REL-06 | 配布用ZIPの生成 |
| REL-07 | MVPリリース前の総合検証 |

実際のIssue番号はGitHub上で作成された番号を利用する。

各Issueには以下を記述する。

- 背景
- 目的
- 実装内容
- 完了条件
- 依存するIssue
- 参考となる一次情報
- 検証方法

### 19.3 技術的な判断の記録

重要な技術的判断はADRとして記録する。

```text
docs/adr/
├── 0001-editor-library.md
├── 0002-global-styles-integration.md
├── 0003-editor-launcher.md
├── 0004-css-diagnostics.md
├── 0005-preset-provider.md
└── 0006-preferences-storage.md
```

それぞれに背景、選択肢、決定内容、判断理由、制約を記載する。

---

## 20. MVPの完了条件

以下のすべてを満たした時点でMVPを完成とする。

- [ ] サイトエディターから拡張エディターを起動できる。
- [ ] 十分なサイズの編集モーダルが利用できる。
- [ ] 全画面編集ができる。
- [ ] 標準の追加CSSを読み込める。
- [ ] 編集内容を標準の追加CSSへ反映できる。
- [ ] WordPress標準の保存処理を利用できる。
- [ ] サイトエディターのプレビューに反映される。
- [ ] プラグインを削除してもCSSが残る。
- [ ] 他のグローバルスタイル設定が失われない。
- [ ] シンタックスハイライトが機能する。
- [ ] 行番号が表示される。
- [ ] Tabによるインデントができる。
- [ ] CSSの入力補完が機能する。
- [ ] 括弧の自動補完が機能する。
- [ ] 構文上の問題が診断される。
- [ ] 検索・置換ができる。
- [ ] Undo / Redoが機能する。
- [ ] WordPressのカラープリセットが補完される。
- [ ] その他のWordPressプリセットが補完される。
- [ ] `settings.custom` 由来のCSS変数が補完される。
- [ ] ユーザー定義CSS変数が補完される。
- [ ] カラースウォッチが表示される。
- [ ] 文脈に応じて候補の優先順位が調整される。
- [ ] 編集権限が適切に管理される。
- [ ] 日本語表示に対応している。
- [ ] フロントエンドに追加アセットが読み込まれない。
- [ ] ユニットテストが通過する。
- [ ] E2Eテストが通過する。
- [ ] 配布用ZIPを生成できる。

---

## 21. 参照する一次情報

### WordPress

- https://developer.wordpress.org/rest-api/reference/wp_global_styles/
- https://developer.wordpress.org/block-editor/reference-guides/packages/packages-core-data/
- https://developer.wordpress.org/block-editor/reference-guides/data/data-core/
- https://developer.wordpress.org/block-editor/reference-guides/packages/packages-plugins/
- https://developer.wordpress.org/block-editor/reference-guides/packages/packages-editor/
- https://developer.wordpress.org/block-editor/reference-guides/slotfills/plugin-sidebar/
- https://developer.wordpress.org/block-editor/explanations/architecture/entities/
- https://developer.wordpress.org/reference/functions/wp_get_global_settings/
- https://developer.wordpress.org/reference/functions/wp_get_global_styles/
- https://developer.wordpress.org/reference/functions/wp_get_global_stylesheet/
- https://developer.wordpress.org/reference/classes/wp_rest_global_styles_controller/
- https://developer.wordpress.org/block-editor/reference-guides/packages/packages-scripts/
- https://make.wordpress.org/core/2023/03/06/custom-css-for-global-styles-and-per-block/

### WordPressソースコード

- https://github.com/WordPress/wordpress-develop
- https://github.com/WordPress/gutenberg

### CodeMirror 6

- https://codemirror.net/
- https://codemirror.net/docs/ref/
- https://codemirror.net/examples/
- https://codemirror.net/examples/autocompletion/
- https://codemirror.net/examples/lint/
- https://codemirror.net/examples/tab/
- https://github.com/codemirror/lang-css

### 比較調査対象

- https://wordpress.org/plugins/advanced-editor-for-additional-css/
- https://plugins.svn.wordpress.org/advanced-editor-for-additional-css/

技術的な判断は、原則として公式ドキュメントおよび対象バージョンのソースコードに基づいて行うこと。

Gutenbergのtrunkに存在する機能がWordPress 7.1系に取り込まれているとは限らないため、必ず対象バージョンとの対応関係を確認すること。

---

## 22. Codexへの初期指示

本仕様書をもとに、OD CSS Editorの開発を開始してください。

ただし、最初からすべての機能を一括実装することは避けてください。

初回の作業では以下を実施してください。

1. リポジトリの現状を確認する。
2. 本仕様書を `docs/specification.md` に保存する。
3. プロジェクト管理方針を `AGENTS.md` に記述する。
4. 対応対象のWordPressの公式ソースコードを調査する。
5. 技術調査用Issueを作成する。
6. 開発フェーズごとのマイルストーンを作成する。
7. MVP完成までに必要なIssueを作成する。
8. Issue間の依存関係を整理する。
9. 技術的に未確定の事項を一覧化する。
10. 初期ドキュメントをコミットする。

特に、以下の項目は実装開始前に優先して検証してください。

- 標準追加CSSとの完全なデータ互換性
- グローバルスタイル更新後のプレビューへの反映
- WordPress標準の保存フローとの連携
- 公開APIで利用可能なUI拡張ポイント
- WordPressプリセットの取得方法
- 未保存のプリセット設定への追従方法
- CSS構文診断の実装方法
- WordPress標準の権限管理との互換性

各調査結果は `docs/research/` 内に一次情報のURL、対象バージョン、確認方法、調査結果とともに記録してください。

未検証の技術的な前提を、確定事項として扱わないでください。

仕様上の目的を実現できない場合は、独自のデータ管理や不安定なハックを無断で追加するのではなく、代替案とそのメリット・デメリットを該当Issueに記載してください。

開発の各段階でテストを実施し、Issueの完了条件を満たしてからクローズしてください。

MVPはPhase 4までの完成を目標とし、Phase 5以降の機能は実装しないでください。
