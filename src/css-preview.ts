import { store as coreData } from '@wordpress/core-data';
import { useRegistry, useSelect } from '@wordpress/data';
import { store as editorStore } from '@wordpress/editor';
import { useEffect, useRef } from '@wordpress/element';

import { cssValue } from './css-edits';

type Sheet = { css?: string; isGlobalStyles?: boolean; __unstableType?: string };
type Preview = { source: Sheet; replacement: Sheet };

export function useCSSPreview( original: string, draft: string, enabled: boolean ) {
	const registry = useRegistry();
	const active = useRef< Preview | null >( null );
	const { styles, baseCSS } = useSelect( ( select ) => {
		if ( ! enabled ) {
			return {};
		}
		const settings = select( editorStore ).getEditorSettings() as { styles?: Sheet[] };
		const base = select( coreData ).__experimentalGetCurrentThemeBaseGlobalStyles();
		return { styles: settings.styles, baseCSS: base ? cssValue( base.styles ) : undefined };
	}, [ enabled ] );

	useEffect( () => () => {
		const preview = active.current;
		if ( ! preview ) {
			return;
		}
		const settings = registry.select( editorStore ).getEditorSettings() as { styles?: Sheet[] };
		const current = Object.values( settings.styles ?? [] );
		// コアが更新済みのシートは、閉じるときも上書きしない。
		if ( current.includes( preview.replacement ) ) {
			void registry.dispatch( editorStore ).updateEditorSettings( {
				styles: current.map( ( sheet ) => sheet === preview.replacement ? preview.source : sheet ),
			} );
		}
		active.current = null;
	}, [ registry ] );

	useEffect( () => {
		if ( ! enabled || ! styles || baseCSS === undefined ) {
			return;
		}
		const settings = registry.select( editorStore ).getEditorSettings() as { styles?: Sheet[] };
		const current = Object.values( settings.styles ?? [] );
		// WordPress 7.1.5 は変数、グローバルスタイル、追加 CSS、SVG の順で出力する。
		const [ , , sheet, svg ] = current.filter( ( item ) => item.isGlobalStyles );
		if ( typeof sheet?.css !== 'string' || svg?.__unstableType !== 'svgs' ) {
			return;
		}
		const preview = active.current;
		const source = preview && preview.replacement === sheet ? preview.source : sheet;
		const sourceCSS = cssValue( source );
		const matchesOriginal = sourceCSS === original || ( ! original && sourceCSS === baseCSS );
		const nextCSS = matchesOriginal && draft !== original ? draft || baseCSS : source.css;
		if ( nextCSS === sheet.css ) {
			return;
		}
		const replacement = nextCSS === source.css ? source : { ...source, css: nextCSS };
		active.current = replacement === source ? null : { source, replacement };
		void registry.dispatch( editorStore ).updateEditorSettings( {
			styles: current.map( ( item ) => item === sheet ? replacement : item ),
		} );
	}, [ registry, enabled, styles, baseCSS, original, draft ] );
}
