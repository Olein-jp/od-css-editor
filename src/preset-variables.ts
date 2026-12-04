import { cssLanguage } from '@codemirror/lang-css';

export const presetTypes = [ 'color', 'gradient', 'font-size', 'font-family', 'spacing', 'shadow', 'layout', 'custom', 'local' ] as const;
export type PresetType = typeof presetTypes[ number ];
export type Variable = { name: string; type: PresetType; value: string; label?: string };

const metadata = {
	color: [ 'color', 'palette' ],
	gradient: [ 'color', 'gradients' ],
	'font-size': [ 'typography', 'fontSizes' ],
	'font-family': [ 'typography', 'fontFamilies' ],
	spacing: [ 'spacing', 'spacingSizes' ],
	shadow: [ 'shadow', 'presets' ],
} as const;

type Entry = { slug: string; name?: string };
type Sources = Record< string, Entry[] >;
export type Settings = Record< string, Record< string, Sources > >;

function presetNames( settings: Settings | undefined ) {
	const labels = new Map< string, string >();
	for ( const [ type, [ category, key ] ] of Object.entries( metadata ) ) {
		for ( const origin of [ 'default', 'theme', 'custom' ] ) {
			for ( const item of settings?.[ category ]?.[ key ]?.[ origin ] ?? [] ) {
				if ( item.name ) {
					labels.set( `--wp--preset--${ type }--${ item.slug }`, item.name );
				}
			}
		}
	}
	return labels;
}

export function variablesFromStyles( generated: string[], settings?: Settings ): Variable[] {
	const variables = new Map< string, Variable >();
	const labels = presetNames( settings );
	for ( const source of generated ) {
		const cursor = cssLanguage.parser.parse( source ).cursor();
		do {
			if ( cursor.name !== 'RuleSet' ) {
				continue;
			}
			const rule = cursor.node;
			const block = rule.getChild( 'Block' );
			if ( ! block || source.slice( rule.from, block.from ).trim() !== ':root' ) {
				continue;
			}
			for ( const declaration of block.getChildren( 'Declaration' ) ) {
				const property = declaration.getChild( 'VariableName' );
				const colon = declaration.getChild( ':' );
				if ( ! property || ! colon ) {
					continue;
				}
				const name = source.slice( property.from, property.to );
				const type = name.startsWith( '--wp--custom--' ) ? 'custom'
					: /^--wp--style--global--(?:content|wide)-size$/.test( name ) ? 'layout'
					: /^--wp--preset--([a-z-]+)--/.exec( name )?.[ 1 ];
				const value = source.slice( colon.to, declaration.to ).trim();
				if ( type && type !== 'local' && value && presetTypes.includes( type as PresetType ) ) {
					variables.set( name, { name, value, type: type as PresetType, label: labels.get( name ) } );
				}
			}
		} while ( cursor.next() );
	}
	return Array.from( variables.values() );
}
