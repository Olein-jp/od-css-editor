import apiFetch from '@wordpress/api-fetch';
import { Button, Modal, Notice, SelectControl, Spinner, TextareaControl, TextControl } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const path = '/od-css-editor/v1/snippets';

type Snippet = { id: string; name: string; css: string };

export function useSnippets() {
	const [ items, setItems ] = useState< Snippet[] | null >( null );
	const [ loadFailed, setLoadFailed ] = useState( false );
	const [ attempt, setAttempt ] = useState( 0 );

	useEffect( () => {
		const controller = new AbortController();
		apiFetch< Snippet[] >( { path, signal: controller.signal } ).then( ( entries ) => {
			if ( ! controller.signal.aborted ) {
				setItems( entries );
			}
		}, () => {
			if ( ! controller.signal.aborted ) {
				setLoadFailed( true );
			}
		} );
		return () => controller.abort();
	}, [ attempt ] );

	function retry() {
		setLoadFailed( false );
		setAttempt( ( value ) => value + 1 );
	}

	async function save( id: string, name: string, css: string ) {
		const saved = await apiFetch< Snippet >( {
			path: id ? `${ path }/${ id }` : path,
			method: id ? 'PUT' : 'POST',
			data: { name, css },
		} );
		setItems( ( previous ) => id ?
			( previous ?? [] ).map( ( entry ) => entry.id === id ? saved : entry ) :
			[ ...( previous ?? [] ), saved ] );
		return saved;
	}

	async function remove( id: string ) {
		await apiFetch( { path: `${ path }/${ id }`, method: 'DELETE', parse: false } );
		setItems( ( previous ) => previous?.filter( ( entry ) => entry.id !== id ) ?? [] );
	}

	return { items, loadFailed, retry, save, remove };
}

type Props = { library: ReturnType< typeof useSnippets >; close: () => void };

export function SnippetManager( { library, close }: Props ) {
	const { items, loadFailed, retry, save, remove } = library;
	const [ draft, setDraft ] = useState< Snippet >( { id: '', name: '', css: '' } );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( false );
	const nameField = useRef< HTMLInputElement >( null );
	const saved = items?.find( ( entry ) => entry.id === draft.id );
	const unchanged = saved?.name === draft.name && saved?.css === draft.css;
	const canSave = ! busy && ! unchanged && !! draft.name.trim() && !! draft.css.trim();
	const adding = items !== null && draft.id === '';

	useEffect( () => {
		if ( adding ) {
			nameField.current?.focus();
		}
	}, [ adding ] );

	function select( id: string ) {
		setError( false );
		setDraft( items?.find( ( entry ) => entry.id === id ) ?? { id: '', name: '', css: '' } );
	}

	async function change( action: () => Promise< void > ) {
		setBusy( true );
		setError( false );
		try {
			await action();
		} catch {
			setError( true );
		} finally {
			setBusy( false );
		}
	}

	return (
		<Modal title={ __( 'Manage snippets', 'od-css-editor' ) }
			onRequestClose={ () => { if ( ! busy ) { close(); } } }
			isDismissible={ ! busy } shouldCloseOnClickOutside={ false } size="medium">
			{ loadFailed && <>
				<Notice status="error" isDismissible={ false }>{ __( 'Could not load your snippets.', 'od-css-editor' ) }</Notice>
				<Button variant="secondary" onClick={ retry }>{ __( 'Try again', 'od-css-editor' ) }</Button>
			</> }
			{ ! items && ! loadFailed && <Spinner /> }
			{ items && <form className="od-css-editor-snippet-form" onSubmit={ ( event ) => {
				event.preventDefault();
				if ( canSave ) {
					void change( async () => setDraft( await save( draft.id, draft.name, draft.css ) ) );
				}
			} }>
				<SelectControl
					label={ __( 'Snippet', 'od-css-editor' ) }
					value={ draft.id }
					options={ [
						{ value: '', label: __( 'New snippet', 'od-css-editor' ) },
						...items.map( ( entry ) => ( { value: entry.id, label: entry.name } ) ),
					] }
					onChange={ select }
					disabled={ busy }
					__next40pxDefaultSize __nextHasNoMarginBottom
				/>
				<TextControl
					ref={ nameField }
					label={ __( 'Snippet name', 'od-css-editor' ) }
					value={ draft.name }
					onChange={ ( name ) => setDraft( { ...draft, name } ) }
					disabled={ busy }
					__next40pxDefaultSize __nextHasNoMarginBottom
				/>
				<TextareaControl
					label={ __( 'Snippet CSS', 'od-css-editor' ) }
					value={ draft.css }
					onChange={ ( css ) => setDraft( { ...draft, css } ) }
					rows={ 6 } dir="ltr" spellCheck={ false }
					disabled={ busy }
					__nextHasNoMarginBottom
				/>
				{ error && <Notice status="error" isDismissible={ false }>{ __( 'The snippet could not be saved or deleted.', 'od-css-editor' ) }</Notice> }
				<div className="od-css-editor-footer">
					{ draft.id && <Button variant="tertiary" isDestructive disabled={ busy } accessibleWhenDisabled onClick={ () => {
						void change( async () => {
							await remove( draft.id );
							select( '' );
						} );
					} }>{ __( 'Delete snippet', 'od-css-editor' ) }</Button> }
					<Button variant="primary" type="submit" isBusy={ busy } accessibleWhenDisabled disabled={ ! canSave }>
						{ __( 'Save snippet', 'od-css-editor' ) }
					</Button>
				</div>
			</form> }
		</Modal>
	);
}
