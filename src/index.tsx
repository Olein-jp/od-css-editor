import { Button, PanelRow } from '@wordpress/components';
import { PluginSidebar } from '@wordpress/editor';
import { lazy, Suspense, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { code } from '@wordpress/icons';
import { registerPlugin } from '@wordpress/plugins';
import { useGlobalStylesAdapter } from './global-styles';
import './style.css';

const EditorModal = lazy( () => import( './editor-modal' ) );

function Launcher() {
	const { id, ready, css, apply } = useGlobalStylesAdapter();
	const [ session, setSession ] = useState< { id: number; css: string } | null >( null );
	const title = __( 'OD CSS Editor', 'od-css-editor' );
	if ( ! ready || ! id ) {
		return null;
	}
	return (
		<PluginSidebar name="global-css" title={ title } icon={ code }>
			<PanelRow className="od-css-editor-launcher" key={ id }>
				<Button variant="primary" onClick={ () => setSession( { id, css } ) }>
					{ __( 'Open CSS Editor', 'od-css-editor' ) }
				</Button>
				{ session?.id === id && (
					<Suspense fallback={ <span role="status">{ __( 'Loading CSS editor…', 'od-css-editor' ) }</span> }>
						<EditorModal original={ session.css } apply={ apply } close={ () => setSession( null ) } />
					</Suspense>
				) }
			</PanelRow>
		</PluginSidebar>
	);
}

registerPlugin( 'od-css-editor', { render: Launcher } );
