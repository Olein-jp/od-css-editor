import { type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { cssCompletionSource } from '@codemirror/lang-css';
import { syntaxTree } from '@codemirror/language';
import { type EditorState } from '@codemirror/state';
import { blockSelectorCompletion, type BlockSelector } from './block-selectors.ts';
import { type Variable, type PresetType } from './preset-variables.ts';

const localCache = new WeakMap< EditorState[ 'doc' ], Variable[] >();

export function localVariables( state: EditorState ): Variable[] {
	const found = new Map< string, Variable >();
	syntaxTree( state ).iterate( {
		enter( { name, node } ) {
			if ( name !== 'Declaration' ) {
				return;
			}
			const property = node.getChild( 'VariableName' );
			const colon = node.getChild( ':' );
			if ( property && colon ) {
				const variable = state.sliceDoc( property.from, property.to );
				found.set( variable, { name: variable, type: 'local', value: state.sliceDoc( colon.to, node.to ).trim() } );
			}
		},
	} );
	return Array.from( found.values() );
}

export function preferredTypes( property: string ): PresetType[] {
	if ( property === 'background' || property === 'background-image' ) {
		return [ 'gradient', 'color' ];
	}
	if ( /(?:^|-)color$/.test( property ) || property === 'border' ) {
		return [ 'color' ];
	}
	if ( /^(?:margin|padding|gap|row-gap|column-gap)(?:-|$)/.test( property ) ) {
		return [ 'spacing' ];
	}
	if ( /^(?:min-|max-)?(?:width|inline-size)$/.test( property ) ) {
		return [ 'layout' ];
	}
	switch ( property ) {
		case 'font-size':
		case 'font-family':
			return [ property ];
		case 'box-shadow':
			return [ 'shadow' ];
		default:
			return [];
	}
}

function tokenEnd( state: EditorState, pos: number ) {
	const line = state.doc.lineAt( pos );
	return pos + ( /^[\p{L}\p{N}_-]*/u.exec( state.sliceDoc( pos, line.to ) )?.[ 0 ].length ?? 0 );
}

export function variableCompletion( context: CompletionContext, variables: Variable[] ): CompletionResult | null {
	const { state, pos } = context;
	const tree = syntaxTree( state );
	let node = tree.resolveInner( pos, -1 );
	while ( node.name !== 'ArgList' && node.parent ) {
		if ( node.name === 'Comment' || node.name === 'StringLiteral' ) {
			return null;
		}
		node = node.parent;
	}
	const call = node.parent;
	const callee = call?.getChild( 'Callee' );
	if ( node.name !== 'ArgList' || ! callee || state.sliceDoc( callee.from, callee.to ).toLowerCase() !== 'var' ) {
		return null;
	}
	const argument = /^\(\s*([\p{L}\p{N}_-]*)$/u.exec( state.sliceDoc( node.from, pos ) );
	if ( ! argument ) {
		return null;
	}

	let declaration = call?.parent;
	while ( declaration && declaration.name !== 'Declaration' ) {
		declaration = declaration.parent;
	}
	const property = declaration?.getChild( 'PropertyName' );
	const preferred = property ? preferredTypes( state.sliceDoc( property.from, property.to ).toLowerCase() ) : [];
	let local = localCache.get( state.doc );
	if ( ! local ) {
		local = localVariables( state );
		localCache.set( state.doc, local );
	}
	const choices = new Map( [ ...variables, ...local ].map( ( item ) => [ item.name, item ] ) );
	const from = pos - argument[ 1 ].length;
	const to = tokenEnd( state, pos );
	return {
		from,
		to,
		options: Array.from( choices.values(), ( item ): Completion => ( {
			label: item.name,
			detail: [ item.type, item.label, item.value ].filter( Boolean ).join( ' · ' ),
			type: 'variable',
			boost: preferred.includes( item.type ) ? 20 : 0,
		} ) ),
		validFor: /^[\p{L}\p{N}_-]*$/u,
	};
}

export function completion( variables: () => Variable[], blockSelectors: () => BlockSelector[] ) {
	return ( context: CompletionContext ) => variableCompletion( context, variables() ) ??
		blockSelectorCompletion( context, blockSelectors ) ?? cssCompletionSource( context );
}

export function swatch( option: Completion, variables: Variable[] ) {
	const item = variables.find( ( candidate ) => candidate.name === option.label );
	if ( ! item ) {
		return null;
	}
	const { type, value } = item;
	const color = type === 'color' && CSS.supports( 'color', value );
	// グラデーションのプレビューでは URL や変数参照による画像取得を許可しない。
	const gradient = type === 'gradient' && /^(?:repeating-)?(?:linear|radial|conic)-gradient\([\w#%.,+\-\s()/]+\)$/i.test( value ) &&
		! /\b(?:url|var|attr|env|image|image-set)\s*\(/i.test( value ) && CSS.supports( 'background-image', value );
	if ( ! color && ! gradient ) {
		return null;
	}
	const element = document.createElement( 'span' );
	element.className = 'od-css-editor-swatch';
	element.setAttribute( 'aria-hidden', 'true' );
	if ( color ) {
		element.style.backgroundColor = value;
	} else {
		element.style.backgroundImage = value;
	}
	return element;
}
