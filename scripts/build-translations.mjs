import { readFile, readdir, writeFile } from 'node:fs/promises';
import gettext from 'gettext-parser';

const directory = new URL( '../languages/', import.meta.url );
for ( const file of await readdir( directory ) ) {
	if ( ! /^od-css-editor-[\w-]+\.po$/.test( file ) ) {
		continue;
	}
	const catalog = gettext.po.parse( await readFile( new URL( file, directory ) ) );
	const { Language: lang, 'Plural-Forms': pluralForms } = catalog.headers;
	const translations = { '': { domain: 'od-css-editor', lang, 'plural-forms': pluralForms } };
	for ( const [ context, messages ] of Object.entries( catalog.translations ) ) {
		for ( const [ text, entry ] of Object.entries( messages ) ) {
			if ( text && entry.msgstr[ 0 ] && ! entry.comments?.flag?.includes( 'fuzzy' ) ) {
				translations[ context ? `${ context }\x04${ text }` : text ] = entry.msgstr;
			}
		}
	}
	await writeFile( new URL( file.replace( /\.po$/, '.mo' ), directory ), gettext.mo.compile( catalog ) );
	await writeFile( new URL( file.replace( /\.po$/, '-od-css-editor.json' ), directory ), JSON.stringify( {
		domain: 'od-css-editor',
		locale_data: { 'od-css-editor': translations },
	} ) + '\n' );
}
