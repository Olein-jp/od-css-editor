import { useSelect } from '@wordpress/data';
import { store as editor } from '@wordpress/editor';
import { useMemo } from '@wordpress/element';

import { variablesFromStyles, type Settings } from './preset-variables';

type Style = { css?: string; isGlobalStyles?: boolean };

export function usePresets() {
	const { variables, globalStyles, settings } = useSelect( ( get ) => {
		const current = get( editor ).getEditorSettings() as { styles?: Style[]; __experimentalFeatures?: Settings };
		// コアが生成する冒頭の2シートは変数とスタイル。3枚目はユーザーの追加 CSS。
		const [ variablesSheet, stylesSheet ] = Object.values( current.styles ?? [] ).filter( ( style ) => style.isGlobalStyles );
		return { variables: variablesSheet?.css ?? '', globalStyles: stylesSheet?.css ?? '', settings: current.__experimentalFeatures };
	}, [] );
	return useMemo( () => variablesFromStyles( [ variables, globalStyles ], settings ), [ variables, globalStyles, settings ] );
}
