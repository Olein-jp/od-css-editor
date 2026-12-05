import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CompletionContext } from '@codemirror/autocomplete';
import { css } from '@codemirror/lang-css';
import { EditorState } from '@codemirror/state';
import { cssValue, prepareCSS } from '../../src/css-edits.ts';
import { blockSelectorCompletion, blockSelectorsForCanvas } from '../../src/block-selectors.ts';
import { localVariables, preferredTypes, variableCompletion } from '../../src/completion.ts';
import { diagnose } from '../../src/diagnostics.ts';
import { variablesFromStyles } from '../../src/preset-variables.ts';

const stateFor = ( doc: string ) => EditorState.create( { doc, extensions: [ css() ] } );

test( '編集中の他のスタイルを保持して CSS だけを変更する', () => {
	const existing = { css: 'a {}', color: { text: 'red' }, blocks: { 'core/button': {} } };
	assert.deepEqual( prepareCSS( existing, 'a {}', 'b {}' ), { status: 'ready', styles: { ...existing, css: 'b {}' } } );
	assert.deepEqual( prepareCSS( existing, 'a {}', '' ), { status: 'ready', styles: { color: existing.color, blocks: existing.blocks } } );
	assert.equal( cssValue( { css: 'a {}\r\n' } ), 'a {}\n' );
} );

test( '古い草稿の競合を検知し、編集していない CSS は更新しない', () => {
	assert.equal( prepareCSS( { css: 'external' }, 'original', 'draft' ).status, 'conflict' );
	assert.equal( prepareCSS( { css: 'external' }, 'original', 'original' ).status, 'unchanged' );
	assert.equal( prepareCSS( { css: 'same' }, 'original', 'same' ).status, 'unchanged' );
} );

test( 'コアのグローバル CSS 変数を正規化し、後勝ちで重複を解消する', () => {
	const list = variablesFromStyles( [
		':root{--wp--preset--color--brand: red;--wp--preset--color--brand:blue;--wp--custom--layout--header-height:80px}.example{--wp--preset--color--scoped:black}',
		':root { --wp--style--global--content-size:800px; }',
	], { color: { palette: { theme: [ { slug: 'brand', name: 'Brand' } ] } } } );
	assert.deepEqual( list.map( ( x ) => [ x.name, x.type, x.value, x.label ] ), [
		[ '--wp--preset--color--brand', 'color', 'blue', 'Brand' ],
		[ '--wp--custom--layout--header-height', 'custom', '80px', undefined ],
		[ '--wp--style--global--content-size', 'layout', '800px', undefined ],
	] );
} );

test( 'CSS 変数を構文から抽出しコメントや文字列を除外する', () => {
	const state = stateFor( '/* --fake: red */ :root { --spacing: 1rem; content: "--fake: red"; }' );
	assert.deepEqual( localVariables( state ).map( ( x ) => x.name ), [ '--spacing' ] );
} );

test( 'var() の引数だけを置換して括弧を保持し、文脈に近い候補を優先する', () => {
	const state = stateFor( 'a { padding: var(--old-variable); }' );
	const from = state.doc.toString().indexOf( '--old-variable' );
	const options = variablesFromStyles( [ ':root { --wp--preset--spacing--40: 1rem; --wp--preset--color--ink: black; }' ] );
	const result = variableCompletion( new CompletionContext( state, from + '--old'.length, true ), options );
	assert.ok( result );
	assert.equal( result.from, from );
	assert.equal( result.to, from + '--old-variable'.length );
	assert.equal( result.options[ 0 ].label, '--wp--preset--spacing--40' );
	assert.ok( result.options[ 0 ].boost! > result.options[ 1 ].boost! );
	assert.equal( state.sliceDoc( result.to, result.to! + 1 ), ')' );
	assert.deepEqual( preferredTypes( 'background' ), [ 'gradient', 'color' ] );
} );

test( '閉じ括弧のない var( でも候補を表示する', () => {
	const state = stateFor( 'a { color: var(' );
	const result = variableCompletion( new CompletionContext( state, state.doc.length, true ), variablesFromStyles( [ ':root { --wp--preset--color--ink: black; }' ] ) );
	assert.equal( result?.options[ 0 ]?.label, '--wp--preset--color--ink' );
} );

test( 'キャンバス内の登録済みブロックだけからルートクラスを重複なく取得する', () => {
	const candidateBlocks = [
		{ name: 'core/group', title: 'Group' },
		{ name: 'theme/card', title: 'Card', selectors: { root: '.card' }, supports: { className: false } },
		{ name: 'theme/other-card', title: 'Other Card', selectors: { root: '.card' } },
		{ name: 'core/button', title: 'Button', selectors: { root: '.outer .inner' } },
		{ name: 'core/paragraph', title: 'Paragraph', selectors: { root: 'p' } },
		{ name: 'theme/plain', title: 'Plain', supports: { className: false } },
		{ name: 'core/missing', title: 'Missing' },
		{ name: 'core/image', title: 'Image' },
	];
	const names = [ ...candidateBlocks.slice( 0, -1 ).map( ( block ) => block.name ), 'core/group', 'theme/removed' ];
	assert.deepEqual( blockSelectorsForCanvas( names, candidateBlocks, ( name ) => `wp-block-${ name.split( '/' )[ 1 ] }` ), [
		{ selector: '.wp-block-group', title: 'Group' }, { selector: '.card', title: 'Card' },
	] );
} );

test( 'クラスの補完は既存トークンを置換し、宣言値や引数へ挿入しない', () => {
	const candidates = () => [ { selector: '.wp-block-group', title: 'Group' } ];
	const complete = ( cssText: string ) => {
		const pos = cssText.indexOf( '|' );
		return blockSelectorCompletion( new CompletionContext( stateFor( cssText.replace( '|', '' ) ), pos, true ), candidates );
	};
	const result = complete( '@media (width > 1px) { .foo > .wp-bl|ock-group:hover {} }' );
	assert.ok( result );
	assert.equal( result.from, 30 );
	assert.equal( result.to - result.from, '.wp-block-group'.length );
	assert.deepEqual( result.options.map( ( option ) => option.label ), [ '.wp-block-group' ] );
	assert.equal( complete( '.|' )?.from, 0 );
	for ( const sample of [ '.missing| {}', '/* .wp-| */', 'a { color: .wp-|; }', 'a[data-name=".wp-|"] {}', 'a:not(.wp-|) {}' ] ) {
		assert.equal( complete( sample ), null, sample );
	}
} );

test( 'CSS 診断は不完全な宣言と閉じ忘れを報告し、未知のプロパティや現代的な構文を許容する', () => {
	const messages = { syntax: 'syntax', missing: 'missing', legacy: 'legacy' };
	assert.ok( diagnose( stateFor( 'a { color: ;' ), messages ).some( ( item ) => item.message === 'missing' ) );
	assert.ok( diagnose( stateFor( 'a { color: red;' ), messages ).some( ( item ) => item.message === 'syntax' ) );
	assert.deepEqual( diagnose( stateFor( '@container (width > 600px) { a { novel-property: value; & span { display: grid; } } }' ), messages ), [] );
} );
