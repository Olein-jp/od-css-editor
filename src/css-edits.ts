export type Styles = Record< string, unknown > & { css?: string };

export function cssValue( styles?: Styles ): string {
	return typeof styles?.css === 'string' ? styles.css.replace( /\r\n?/g, '\n' ) : '';
}

export function prepareCSS( styles: Styles | undefined, original: string, draft: string ) {
	const current = cssValue( styles );
	if ( current === draft || original === draft ) {
		return { status: 'unchanged' } as const;
	}
	if ( original !== current ) {
		return { status: 'conflict' } as const;
	}
	const { css: _previousCSS, ...rest } = styles ?? {};
	return { status: 'ready', styles: draft === '' ? rest : { ...rest, css: draft } } as const;
}
