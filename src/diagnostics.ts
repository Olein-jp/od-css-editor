import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import { type Diagnostic } from '@codemirror/lint';
import { type EditorState } from '@codemirror/state';

type Messages = { syntax: string; missing: string; legacy: string };

export function diagnose( state: EditorState, messages: Messages ): Diagnostic[] {
	const result: Diagnostic[] = [];
	const tree = ensureSyntaxTree( state, state.doc.length, 100 ) ?? syntaxTree( state );
	tree.iterate( {
		enter( { type, from, to, node } ) {
			if ( type.isError ) {
				result.push( {
					from: from === to ? Math.max( 0, from - 1 ) : from,
					to,
					severity: 'error',
					message: messages.syntax,
				} );
			}
			if ( type.name === 'Callee' && state.sliceDoc( from, to ).toLowerCase() === 'expression' ) {
				result.push( { from, to, severity: 'warning', message: messages.legacy } );
			}
			if ( type.name !== 'Declaration' ) {
				return;
			}
			const property = node.getChild( 'PropertyName' );
			const colon = node.getChild( ':' );
			if ( property && colon && colon.to === to ) {
				result.push( { from, to, severity: 'error', message: messages.missing } );
			}
		},
	} );
	return result;
}
