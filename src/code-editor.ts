import { autocompletion, clearSnippet, nextSnippetField, snippet } from '@codemirror/autocomplete';
import { indentLess, indentMore, insertTab, isolateHistory } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { indentUnit } from '@codemirror/language';
import { forEachDiagnostic, linter, lintKeymap } from '@codemirror/lint';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { __ } from '@wordpress/i18n';
import { completion, swatch } from './completion';
import { diagnose } from './diagnostics';
import { type Variable } from './preset-variables';
import { type BlockSelector } from './block-selectors';

export type Preferences = { size: number; indent: '2' | '4' | 'tab'; wrapping: boolean; theme: 'light' | 'dark' | 'system'; completion: boolean };
export const defaults: Preferences = { size: 14, indent: '2', wrapping: true, theme: 'system', completion: true };

type Options = {
	parent: HTMLElement;
	initial: string;
	variables: () => Variable[];
	blockSelectors: () => BlockSelector[];
	onChange: ( css: string ) => void;
	onDiagnostics: ( error: number, warning: number ) => void;
};

const messages = () => ( {
	syntax: __( 'Invalid or incomplete CSS syntax.', 'od-css-editor' ),
	missing: __( 'The declaration needs a value.', 'od-css-editor' ),
	legacy: __( 'CSS expressions are obsolete.', 'od-css-editor' ),
} );

const mediaQueries = {
	min: snippet( '@media (min-width: ${1:768px}) {\n\t${0}\n}' ),
	max: snippet( '@media (max-width: ${1:768px}) {\n\t${0}\n}' ),
};

export type MediaQuery = keyof typeof mediaQueries;

export function insertMediaQuery( view: EditorView, query: MediaQuery ) {
	const { state } = view;
	const anchor = state.selection.main.head;
	// CodeMirror の展開は選択範囲を置換するため、一時的な状態で挿入位置だけを渡す。
	mediaQueries[ query ]( {
		state: state.update( { selection: { anchor } } ).state,
		dispatch: ( transaction ) => view.dispatch( {
			changes: transaction.changes,
			selection: transaction.selection,
			effects: transaction.effects,
			scrollIntoView: true,
			annotations: isolateHistory.of( 'full' ),
		} ),
	}, null, anchor, anchor );
}

export function insertSnippet( view: EditorView, cssText: string ) {
	clearSnippet( view );
	const anchor = view.state.selection.main.head;
	const insert = view.state.toText( cssText );
	view.dispatch( {
		changes: { from: anchor, insert },
		selection: { anchor: anchor + insert.length },
		scrollIntoView: true,
		annotations: isolateHistory.of( 'full' ),
	} );
}

export function createEditor( options: Options ) {
	const configuration = new Compartment();
	const finishTab = ( view: EditorView ) => nextSnippetField( view ) ||
		( view.state.selection.main.empty ? insertTab( view ) : indentMore( view ) );
	const phrases = {
		Completions: __( 'Completions', 'od-css-editor' ),
		'Control character': __( 'Control character', 'od-css-editor' ),
		Diagnostics: __( 'Diagnostics', 'od-css-editor' ),
		'Selection deleted': __( 'Selection deleted', 'od-css-editor' ),
		'on line': __( 'on line', 'od-css-editor' ),
		'replaced $ matches': __( 'replaced $ matches', 'od-css-editor' ),
		'replaced match on line $': __( 'replaced match on line $', 'od-css-editor' ),
		to: __( 'to', 'od-css-editor' ),
		unfold: __( 'Unfold', 'od-css-editor' ),
		replace: __( 'Replace current match', 'od-css-editor' ),
		Find: __( 'Find', 'od-css-editor' ),
		Replace: __( 'Replace', 'od-css-editor' ),
		next: __( 'Next match', 'od-css-editor' ),
		previous: __( 'Previous match', 'od-css-editor' ),
		all: __( 'Select all matches', 'od-css-editor' ),
		'replace all': __( 'Replace all', 'od-css-editor' ),
		'match case': __( 'Match case', 'od-css-editor' ),
		regexp: __( 'Regular expression', 'od-css-editor' ),
		'by word': __( 'Whole word', 'od-css-editor' ),
		close: __( 'Close', 'od-css-editor' ),
		'Go to line': __( 'Go to line', 'od-css-editor' ),
		go: __( 'Go', 'od-css-editor' ),
		'No diagnostics': __( 'No diagnostics', 'od-css-editor' ),
		'Toggle tab focus mode': __( 'Toggle Tab focus mode', 'od-css-editor' ),
		'Fold line': __( 'Fold line', 'od-css-editor' ),
		'Unfold line': __( 'Unfold line', 'od-css-editor' ),
		'folded code': __( 'Folded code', 'od-css-editor' ),
	};
	const view = new EditorView( {
		parent: options.parent,
		state: EditorState.create( {
			doc: options.initial,
			extensions: [
				basicSetup,
				css(),
				EditorState.phrases.of( phrases ),
				EditorView.contentAttributes.of( {
					'aria-label': __( 'Additional CSS code', 'od-css-editor' ),
					'aria-describedby': 'od-css-editor-tab-help',
				} ),
				Prec.highest( keymap.of( [ { key: 'Tab', run: finishTab, shift: indentLess }, ...lintKeymap ] ) ),
				linter( ( instance ) => diagnose( instance.state, messages() ) ),
				EditorView.updateListener.of( ( update ) => {
					if ( update.docChanged ) {
						options.onChange( update.state.doc.toString() );
					}
					let errors = 0;
					let warnings = 0;
					forEachDiagnostic( update.state, ( item ) => {
						errors += Number( item.severity === 'error' );
						warnings += Number( item.severity === 'warning' );
					} );
					options.onDiagnostics( errors, warnings );
				} ),
				configuration.of( [] ),
			],
		} ),
	} );

	function configure( preferences: Preferences, systemDark: boolean ) {
		const dark = preferences.theme === 'dark' || ( systemDark && preferences.theme === 'system' );
		const indent = preferences.indent === 'tab' ? '\t' : ' '.repeat( Number( preferences.indent ) );
		view.dispatch( {
			effects: configuration.reconfigure( [
				indentUnit.of( indent ),
				EditorState.tabSize.of( preferences.indent === 'tab' ? 4 : Number( preferences.indent ) ),
				EditorView.theme( { '&': { fontSize: `${ preferences.size }px` } } ),
				...( dark ? [ oneDark ] : [] ),
				...( preferences.wrapping ? [ EditorView.lineWrapping ] : [] ),
				// basicSetup の補完設定より優先して、自動起動とショートカットを切り替える。
				Prec.highest( autocompletion( {
					activateOnTyping: preferences.completion,
					defaultKeymap: preferences.completion,
					override: preferences.completion ? [ completion( options.variables, options.blockSelectors ) ] : [ () => null ],
					addToOptions: [ { position: 20, render: ( item ) => swatch( item, options.variables() ) } ],
				} ) ),
			] ),
		} );
	}
	return { view, configure };
}
