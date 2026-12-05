import apiFetch from '@wordpress/api-fetch';
import { Modal, Notice, Spinner } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import EditorModal from './editor-modal';

const path = '/od-css-editor/v1/classic-css';
type Snapshot = { stylesheet: string; css: string; version: string };

function errorMessage( error: unknown, fallback: string ) {
	return error !== null && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
		? error.message
		: fallback;
}

export default function ClassicCSSModal( { title, close }: { title: string; close: () => void } ) {
	const [ snapshot, setSnapshot ] = useState< Snapshot | null >( null );
	const [ problem, setProblem ] = useState( '' );

	useEffect( () => {
		const controller = new AbortController();
		apiFetch< Snapshot >( { path, signal: controller.signal } ).then( setSnapshot, ( error ) => {
			if ( ! controller.signal.aborted ) {
				setProblem( errorMessage( error, __( 'Additional CSS could not be loaded. Close and reopen the editor to try again.', 'od-css-editor' ) ) );
			}
		} );
		return () => controller.abort();
	}, [] );

	if ( ! snapshot ) {
		return <Modal title={ title } onRequestClose={ close } shouldCloseOnClickOutside={ false }>
			{ problem
				? <Notice status="error" isDismissible={ false }>{ problem }</Notice>
				: <div role="status"><Spinner />{ __( 'Loading CSS editor…', 'od-css-editor' ) }</div> }
		</Modal>;
	}

	const { css, stylesheet, version } = snapshot;
	async function publish( draft: string ) {
		try {
			await apiFetch( { path, method: 'POST', data: { stylesheet, version, css: draft } } );
		} catch ( error ) {
			throw new Error( errorMessage( error, __( 'Additional CSS could not be published. Try again.', 'od-css-editor' ) ) );
		}
	}
	return <EditorModal title={ title } original={ css } publish={ publish } close={ close } />;
}
