import { type CompletionContext } from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';

type BlockType = {
	name: string;
	title: string;
	selectors?: { root?: unknown };
	supports?: { className?: boolean };
};

export type BlockSelector = { selector: string; title: string };

export function blockSelectorsForCanvas( names: string[], types: BlockType[], defaultClassName: ( name: string ) => string ) {
	const presentTypes = new Set( names );
	const candidates = new Map< string, BlockSelector >();
	for ( const type of types ) {
		if ( ! presentTypes.has( type.name ) || type.name === 'core/missing' ) {
			continue;
		}
		const root = type.selectors?.root ?? ( type.supports?.className === false ? '' : `.${ defaultClassName( type.name ) }` );
		// 複合セレクターやタグ名は、クラス名補完の候補に含めない。
		if ( typeof root === 'string' && /^\.(?:[a-zA-Z_]|-[a-zA-Z_-])[\w-]*$/.test( root ) && ! candidates.has( root ) ) {
			candidates.set( root, { selector: root, title: type.title } );
		}
	}
	return Array.from( candidates.values() );
}

export function blockSelectorCompletion( { state, pos }: CompletionContext, getCandidates: () => BlockSelector[] ) {
	let node = syntaxTree( state ).resolveInner( pos, -1 );
	while ( node.name !== 'ClassSelector' && node.parent && node.name !== 'RuleSet' ) {
		node = node.parent;
	}
	const dot = node.name === 'ClassSelector' ? node.getChild( '.' ) : null;
	if ( ! dot || pos < dot.to || pos > node.to ) {
		return null;
	}
	let root = node.parent;
	while ( root && root.name !== 'RuleSet' ) {
		if ( root.name === 'ArgList' || root.name === 'AttributeSelector' ) {
			return null;
		}
		root = root.parent;
	}
	if ( ! root ) {
		return null;
	}

	const prefix = state.sliceDoc( dot.from, pos );
	const options = getCandidates().filter( ( { selector } ) => selector.startsWith( prefix ) );
	return options.length ? {
		from: dot.from,
		to: node.to,
		// カーソル右側は置換対象に含めるが、候補の絞り込みには使わない。
		filter: false,
		options: options.map( ( { selector, title } ) => ( { label: selector, detail: title, type: 'class' } ) ),
	} : null;
}
