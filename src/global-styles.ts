import { store as coreData } from '@wordpress/core-data';
import { select, useSelect, useRegistry } from '@wordpress/data';

import { cssValue, prepareCSS, type Styles } from './css-edits';

const entity = [ 'root', 'globalStyles' ] as const;
type GlobalStyles = { styles?: Styles };
type CSSLink = { _links?: Record< string, unknown > };
type SelectCore = ReturnType< typeof select< typeof coreData > >;

function eligible( core: SelectCore, id: number ) {
	const record = core.getEntityRecord( ...entity, id ) as CSSLink | undefined;
	return !! record?._links?.[ 'wp:action-edit-css' ] &&
		core.canUser( 'update', { kind: entity[ 0 ], name: entity[ 1 ], id } ) === true;
}

export function useGlobalStylesAdapter() {
	const registry = useRegistry();
	const state = useSelect( ( get ) => {
		const core = get( coreData );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		const record = id && eligible( core, id ) ? core.getEditedEntityRecord( ...entity, id ) : null;
		return { id, ready: !! record, css: cssValue( ( record as GlobalStyles | null )?.styles ) };
	}, [] );

	function apply( original: string, draft: string ) {
		const core = registry.select( coreData );
		const id = state.id;
		if ( ! id || id !== core.__experimentalGetCurrentGlobalStylesId() || ! eligible( core, id ) ) {
			return 'unavailable';
		}
		const record = core.getEditedEntityRecord( ...entity, id );
		if ( ! record || core.isSavingEntityRecord( ...entity, id ) ) {
			return 'unavailable';
		}
		const edit = prepareCSS( ( record as GlobalStyles ).styles, original, draft );
		if ( edit.status === 'ready' ) {
			void registry.dispatch( coreData ).editEntityRecord( ...entity, id, { styles: edit.styles } );
		}
		return edit.status;
	}
	return { ...state, apply };
}
