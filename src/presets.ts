import { useSelect } from '@wordpress/data';
import { store as editor } from '@wordpress/editor';
import { useMemo } from '@wordpress/element';

import { variablesFromStyles, type Settings } from './preset-variables';

type Style = { css?: string; isGlobalStyles?: boolean };

export function usePresets() {
	const { styles, settings } = useSelect( ( get ) => {
		const current = get( editor ).getEditorSettings() as { styles?: Style[]; __experimentalFeatures?: Settings };
		return { styles: current.styles, settings: current.__experimentalFeatures };
	}, [] );
	return useMemo( () => {
		// コアが生成する冒頭の2シートは変数とスタイル。3枚目はユーザーの追加 CSS。
		const sheets = Object.values( styles ?? [] ).filter( ( style ) => style.isGlobalStyles ).slice( 0, 2 );
		return variablesFromStyles( sheets.map( ( style ) => style.css ?? '' ), settings );
	}, [ styles, settings ] );
}
