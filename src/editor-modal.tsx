import { Button, DropdownMenu, Modal, Notice } from '@wordpress/components';
import { store as blockEditor } from '@wordpress/block-editor';
import { getBlockDefaultClassName } from '@wordpress/blocks';
import { store as blocks } from '@wordpress/blocks';
import { useDispatch, useRegistry, useSelect } from '@wordpress/data';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { chevronDown, close as closeIcon } from '@wordpress/icons';
import { store as preferencesStore } from '@wordpress/preferences';
import { redo, undo } from '@codemirror/commands';
import { openLintPanel } from '@codemirror/lint';
import { openSearchPanel } from '@codemirror/search';
import { blockSelectorsForCanvas } from './block-selectors';
import { createEditor, defaults, insertMediaQuery, insertSnippet, type Preferences } from './code-editor';
import { useCSSPreview } from './css-preview';
import { type useGlobalStylesAdapter } from './global-styles';
import { usePresets } from './presets';
import { SnippetManager, useSnippets } from './snippets';

const scope = 'od-css-editor';

const layouts = {
	center: { label: () => __( 'Center', 'od-css-editor' ), area: { x: 4, y: 7, width: 16, height: 10 } },
	fullscreen: { label: () => __( 'Fullscreen', 'od-css-editor' ), area: { x: 1, y: 5, width: 22, height: 14 } },
	left: { label: () => __( 'Left half', 'od-css-editor' ), area: { x: 1, y: 5, width: 11, height: 14 } },
	right: { label: () => __( 'Right half', 'od-css-editor' ), area: { x: 12, y: 5, width: 11, height: 14 } },
	'top-left': { label: () => __( 'Top left', 'od-css-editor' ), area: { x: 1, y: 5, width: 11, height: 7 } },
	'top-right': { label: () => __( 'Top right', 'od-css-editor' ), area: { x: 12, y: 5, width: 11, height: 7 } },
	'bottom-left': { label: () => __( 'Bottom left', 'od-css-editor' ), area: { x: 1, y: 12, width: 11, height: 7 } },
	'bottom-right': { label: () => __( 'Bottom right', 'od-css-editor' ), area: { x: 12, y: 12, width: 11, height: 7 } },
};

type Layout = keyof typeof layouts;
type EditorPreferences = Preferences & { layout: Layout };

function layoutIcon( layout: Layout ) {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
			<rect x="1" y="5" width="22" height="14" rx="2" opacity="0.25" />
			<rect { ...layouts[ layout ].area } rx="2" />
		</svg>
	);
}

function usePreferences() {
	const current = useSelect( ( get ) => get( preferencesStore ).get( scope, 'editor' ) as Partial< EditorPreferences > | undefined, [] );
	const { set } = useDispatch( preferencesStore );
	const layout = current?.layout && Object.hasOwn( layouts, current.layout ) ? current.layout : 'center';
	const preferences = { ...defaults, ...current, layout };
	return [ preferences, ( values: Partial< EditorPreferences > ) => set( scope, 'editor', { ...preferences, ...values } ) ] as const;
}

type Props = { title: string; original: string; close: () => void } & ( {
	apply: ReturnType< typeof useGlobalStylesAdapter >[ 'apply' ]; publish?: never;
} | { apply?: never; publish: ( draft: string ) => Promise< void > } );

export default function EditorModal( { title, original, apply, publish, close }: Props ) {
	const registry = useRegistry();
	const [ draft, setDraft ] = useState( original );
	const [ settings, showSettings ] = useState( false );
	const [ managingSnippets, setManagingSnippets ] = useState( false );
	const [ snippetMenuOpen, setSnippetMenuOpen ] = useState( false );
	const snippets = useSnippets();
	const [ confirm, setConfirm ] = useState( false );
	const [ problem, setProblem ] = useState( '' );
	const [ publishing, setPublishing ] = useState( false );
	const publication = useRef( false );
	const [ counts, setCounts ] = useState( { error: 0, warning: 0 } );
	const [ preferences, setPreferences ] = usePreferences();
	const [ systemDark, setSystemDark ] = useState( () => window.matchMedia( '(prefers-color-scheme: dark)' ).matches );
	const host = useRef< HTMLDivElement >( null );
	const confirmation = useRef< HTMLDivElement >( null );
	const editor = useRef< ReturnType< typeof createEditor > | null >( null );
	const presets = usePresets();
	const currentPresets = useRef( presets );
	currentPresets.current = presets;
	const dirty = draft !== original;
	const { layout } = preferences;
	const docked = layout !== 'center' && layout !== 'fullscreen';
	useCSSPreview( original, draft, window.odCSSEditorSettings.isSiteEditor );

	useEffect( () => {
		const query = window.matchMedia( '(prefers-color-scheme: dark)' );
		const change = ( event: MediaQueryListEvent ) => setSystemDark( event.matches );
		query.addEventListener( 'change', change );
		return () => query.removeEventListener( 'change', change );
	}, [] );

	useEffect( () => {
		if ( ! host.current ) {
			return;
		}
		const instance = createEditor( {
			parent: host.current,
			initial: original,
			variables: () => currentPresets.current,
			blockSelectors: () => {
				if ( ! window.odCSSEditorSettings.isSiteEditor ) {
					return [];
				}
				const canvas = registry.select( blockEditor );
				const names = canvas.getBlockNamesByClientId( canvas.getClientIdsWithDescendants() );
				return blockSelectorsForCanvas( names, registry.select( blocks ).getBlockTypes(), getBlockDefaultClassName );
			},
			onChange: setDraft,
			onDiagnostics: ( error, warning ) => setCounts( ( previous ) =>
				previous.error === error && previous.warning === warning ? previous : { error, warning } ),
		} );
		editor.current = instance;
		instance.view.focus();
		return () => {
			instance.view.destroy();
			editor.current = null;
		};
	}, [ original, registry ] );

	const { size, indent, wrapping, theme, completion } = preferences;
	useEffect( () => {
		editor.current?.configure( { size, indent, wrapping, theme, completion }, systemDark );
	}, [ size, indent, wrapping, theme, completion, systemDark ] );

	useEffect( () => {
		if ( confirm ) {
			confirmation.current?.querySelector( 'button' )?.focus();
		}
	}, [ confirm ] );

	function requestClose() {
		if ( publication.current ) {
			return;
		}
		if ( confirm ) {
			resume();
		} else if ( dirty ) {
			setConfirm( true );
		} else {
			close();
		}
	}

	function resume() {
		setConfirm( false );
		editor.current?.view.focus();
	}

	function applyDraft() {
		if ( confirm || ! apply ) {
			return;
		}
		const value = editor.current?.view.state.doc.toString() ?? draft;
		switch ( apply( original, value ) ) {
			case 'conflict':
				setProblem( __( 'Additional CSS changed elsewhere. Copy your draft if needed, then reopen the editor to work from the current CSS.', 'od-css-editor' ) );
				break;
			case 'unavailable':
				setProblem( __( 'Global styles are unavailable or currently saving. Try again when the site editor is ready.', 'od-css-editor' ) );
				break;
			default:
				close();
		}
	}

	async function publishDraft() {
		if ( ! publish || publication.current || confirm ) {
			return;
		}
		const value = editor.current?.view.state.doc.toString() ?? draft;
		if ( value === original ) {
			return;
		}
		publication.current = true;
		setPublishing( true );
		setProblem( '' );
		try {
			await publish( value );
			close();
		} catch ( error ) {
			setProblem( ( error as Error ).message );
			setPublishing( false );
			publication.current = false;
		}
	}

	function run( command: ( view: NonNullable< typeof editor.current >[ 'view' ] ) => void, focus = true ) {
		const view = editor.current?.view;
		if ( view ) {
			command( view );
			if ( focus ) {
				view.focus();
			}
		}
	}

	return (
		<Modal title={ title }
			className={ `od-css-editor-modal is-${ layout }${ docked ? ' is-docked' : '' }` }
			overlayClassName={ docked ? 'od-css-editor-docked-overlay' : undefined }
			onRequestClose={ requestClose } shouldCloseOnClickOutside={ false } shouldCloseOnEsc={ false }
			isDismissible={ false } headerActions={ <Button size="compact" icon={ closeIcon } label={ __( 'Close', 'od-css-editor' ) } onClick={ requestClose } disabled={ publishing } /> }
			onKeyDown={ ( event ) => {
				if ( ! managingSnippets && ! snippetMenuOpen && event.key === 'Escape' && ! event.defaultPrevented && ! event.nativeEvent.isComposing ) {
					event.preventDefault();
					event.stopPropagation();
					requestClose();
				}
			} }>
			<div className="od-css-editor-frame" onKeyDownCapture={ ( event ) => {
				if ( ! managingSnippets && ( event.ctrlKey || event.metaKey ) && event.key.toLowerCase() === 's' ) {
					event.preventDefault();
					event.stopPropagation();
					applyDraft();
				}
			} }>
				<div className="od-css-editor-toolbar" role="group" aria-label={ __( 'Editing tools', 'od-css-editor' ) } inert={ publishing }>
					<Button variant="secondary" onClick={ () => run( undo ) }>{ __( 'Undo', 'od-css-editor' ) }</Button>
					<Button variant="secondary" onClick={ () => run( redo ) }>{ __( 'Redo', 'od-css-editor' ) }</Button>
					<Button variant="secondary" onClick={ () => run( openSearchPanel, false ) }>{ __( 'Search and replace', 'od-css-editor' ) }</Button>
					<DropdownMenu label={ __( 'Insert snippet', 'od-css-editor' ) } text={ __( 'Insert snippet', 'od-css-editor' ) }
						icon={ chevronDown } onToggle={ setSnippetMenuOpen }
						toggleProps={ {
							variant: 'secondary', showTooltip: false,
							onKeyDown: ( event ) => {
								if ( snippetMenuOpen && event.key === 'Escape' && ! event.nativeEvent.isComposing ) {
									event.preventDefault();
									event.stopPropagation();
									event.currentTarget.click();
								}
							},
						} }
						popoverProps={ { inline: true, animate: false } }
						controls={ [
							[
								{ title: __( 'Media query (min-width)', 'od-css-editor' ), onClick: () => run( ( view ) => insertMediaQuery( view, 'min' ) ) },
								{ title: __( 'Media query (max-width)', 'od-css-editor' ), onClick: () => run( ( view ) => insertMediaQuery( view, 'max' ) ) },
							],
							( snippets.items ?? [] ).map( ( entry ) => ( {
								title: entry.name,
								onClick: () => run( ( view ) => insertSnippet( view, entry.css ) ),
							} ) ),
							[ { title: __( 'Manage snippets…', 'od-css-editor' ), onClick: () => setManagingSnippets( true ) } ],
						].filter( ( group ) => group.length ) } />
					<Button variant="tertiary" aria-pressed={ wrapping } onClick={ () => setPreferences( { wrapping: ! wrapping } ) }>{ __( 'Wrap lines', 'od-css-editor' ) }</Button>
					<Button variant="tertiary" aria-expanded={ settings } onClick={ () => showSettings( ! settings ) }>{ __( 'Preferences', 'od-css-editor' ) }</Button>
					<DropdownMenu label={ __( 'Layout', 'od-css-editor' ) } text={ __( 'Layout', 'od-css-editor' ) }
						icon={ layoutIcon( layout ) } toggleProps={ { variant: 'tertiary', showTooltip: false } }
						popoverProps={ { inline: true, animate: false, className: 'od-css-editor-layout-popover' } }
						controls={ ( Object.keys( layouts ) as Layout[] ).map( ( value ) => ( {
							title: layouts[ value ].label(),
							icon: layoutIcon( value ),
							role: 'menuitemradio',
							isActive: value === layout,
							onClick: () => setPreferences( { layout: value } ),
						} ) ) } />
				</div>
				{ settings && <div className="od-css-editor-settings" role="group" aria-label={ __( 'Preferences', 'od-css-editor' ) } inert={ publishing }>
					<label>{ __( 'Font size', 'od-css-editor' ) }
						<select value={ size } onChange={ ( event ) => setPreferences( { size: Number( event.currentTarget.value ) } ) }>
							{ Array.from( { length: 23 }, ( _, i ) => i + 10 ).map( ( value ) =>
								<option key={ value } value={ value }>{ value } px</option> ) }
						</select>
					</label>
					<label>{ __( 'Indentation', 'od-css-editor' ) }
						<select value={ indent } onChange={ ( event ) => setPreferences( { indent: event.currentTarget.value as Preferences[ 'indent' ] } ) }>
							<option value="2">{ __( '2 spaces', 'od-css-editor' ) }</option>
							<option value="4">{ __( '4 spaces', 'od-css-editor' ) }</option>
							<option value="tab">{ __( 'Tab character', 'od-css-editor' ) }</option>
						</select>
					</label>
					<label>{ __( 'Color scheme', 'od-css-editor' ) }
						<select value={ theme } onChange={ ( event ) => setPreferences( { theme: event.currentTarget.value as Preferences[ 'theme' ] } ) }>
							<option value="system">{ __( 'System', 'od-css-editor' ) }</option>
							<option value="light">{ __( 'Light', 'od-css-editor' ) }</option>
							<option value="dark">{ __( 'Dark', 'od-css-editor' ) }</option>
						</select>
					</label>
					<label>
						<input type="checkbox" checked={ completion } onChange={ ( event ) => setPreferences( { completion: event.currentTarget.checked } ) } />
						{ __( 'Autocomplete', 'od-css-editor' ) }
					</label>
				</div> }
				<div ref={ host } className="od-css-editor-host" dir="ltr" inert={ publishing } />
				<div className="od-css-editor-status" inert={ publishing }>
					<span>CSS</span>
					<span>{ indent === 'tab' ? __( 'Tab character', 'od-css-editor' ) : indent === '4' ? __( '4 spaces', 'od-css-editor' ) : __( '2 spaces', 'od-css-editor' ) }</span>
					<Button variant="tertiary" onClick={ () => run( openLintPanel, false ) }>
						{ __( 'Errors', 'od-css-editor' ) } { counts.error } · { __( 'Warnings', 'od-css-editor' ) } { counts.warning }
					</Button>
					<small id="od-css-editor-tab-help">{ __( 'Toggle Tab focus mode with Ctrl+M (Option+Shift+M on Mac), then press Tab to leave the code field.', 'od-css-editor' ) }</small>
				</div>
				{ problem && <Notice status="error" isDismissible={ false }>{ problem }</Notice> }
				{ publish && <small>{ __( 'Publishing applies this CSS to the entire site.', 'od-css-editor' ) }</small> }
				{ confirm && <div ref={ confirmation } role="group" aria-label={ __( 'Discard CSS changes?', 'od-css-editor' ) }>
					<p>{ __( 'Discard CSS changes?', 'od-css-editor' ) }</p>
					<div className="od-css-editor-footer">
						<Button variant="secondary" onClick={ resume }>{ __( 'Continue editing', 'od-css-editor' ) }</Button>
						<Button variant="primary" isDestructive onClick={ close }>{ __( 'Discard changes', 'od-css-editor' ) }</Button>
					</div>
				</div> }
				{ ! confirm && <div className="od-css-editor-footer">
					<Button variant="tertiary" onClick={ requestClose } disabled={ publishing }>{ __( 'Cancel', 'od-css-editor' ) }</Button>
					{ publish
						? <Button variant="primary" disabled={ publishing || ! dirty } isBusy={ publishing } accessibleWhenDisabled onClick={ publishDraft }>{ publishing ? __( 'Publishing…', 'od-css-editor' ) : __( 'Publish CSS', 'od-css-editor' ) }</Button>
						: <Button variant="primary" disabled={ ! dirty } onClick={ applyDraft }>{ __( 'Apply', 'od-css-editor' ) }</Button> }
				</div> }
				{ managingSnippets && <SnippetManager library={ snippets } close={ () => setManagingSnippets( false ) } /> }
			</div>
		</Modal>
	);
}
