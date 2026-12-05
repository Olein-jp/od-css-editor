import { store as commands, useCommand } from '@wordpress/commands';
import { Button, PanelRow } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { PluginSidebar } from '@wordpress/editor';
import { lazy, Suspense, useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { code } from '@wordpress/icons';
import { registerPlugin } from '@wordpress/plugins';
import { useGlobalStylesAdapter } from './global-styles';
import './style.css';

declare global {
	interface Window {
	odCSSEditorSettings: { isSiteEditor: boolean; isClassic: boolean };
	}
}

const EditorModal = lazy( () => import( /* webpackChunkName: "css-editor" */ './editor-modal' ) );
const ClassicCSSModal = lazy( () => import( /* webpackChunkName: "css-editor" */ './classic-css' ) );

type Target = { kind: 'classic' } | ( { kind: 'global' } & Pick< ReturnType< typeof useGlobalStylesAdapter >, 'css' | 'apply' > );

function EditorLaunchers( { target }: { target: Target } ) {
	const [ session, setSession ] = useState< { original: string } | null >( null );
	const [ commandRequested, setCommandRequested ] = useState( false );
	const paletteOpen = useSelect( ( select ) => select( commands ).isOpen(), [] );
	const { isSiteEditor } = window.odCSSEditorSettings;
	const title = isSiteEditor
		? __( 'OD CSS Editor', 'od-css-editor' )
		: __( 'OD CSS Editor — Site-wide Additional CSS', 'od-css-editor' );
	const css = target.kind === 'global' ? target.css : '';
	const close = () => setSession( null );

	useCommand( {
		name: 'od-css-editor/open',
		label: title,
		icon: code,
		disabled: session !== null || commandRequested,
		callback: ( { close } ) => {
			close();
			setCommandRequested( true );
		},
	} );

	useEffect( () => {
		if ( commandRequested && ! paletteOpen ) {
			// コマンドパレットの終了とフォーカス復帰を待ってからモーダルを開く。
			setCommandRequested( false );
			setSession( { original: css } );
		}
	}, [ commandRequested, paletteOpen, css ] );

	return (
		<>
			{ isSiteEditor && (
				<PluginSidebar name="global-css" title={ title } icon={ code }>
					<PanelRow className="od-css-editor-launcher">
						<Button variant="primary" onClick={ () => setSession( { original: css } ) }>
							{ __( 'Open CSS Editor', 'od-css-editor' ) }
						</Button>
					</PanelRow>
				</PluginSidebar>
			) }
			{ session !== null && (
				<Suspense fallback={ <span className="screen-reader-text" role="status">{ __( 'Loading CSS editor…', 'od-css-editor' ) }</span> }>
					{ target.kind === 'classic'
						? <ClassicCSSModal title={ title } close={ close } />
						: <EditorModal title={ title } original={ session.original } apply={ target.apply } close={ close } /> }
				</Suspense>
			) }
		</>
	);
}

function Launcher() {
	const { id, ready, css, apply } = useGlobalStylesAdapter();
	return ready && id ? <EditorLaunchers key={ id } target={ { kind: 'global', css, apply } } /> : null;
}

registerPlugin( 'od-css-editor', {
	render: window.odCSSEditorSettings.isClassic ? () => <EditorLaunchers target={ { kind: 'classic' } } /> : Launcher,
} );
