import { expect, test, type Page } from '@playwright/test';

const admin = '/wp-admin/site-editor.php?canvas=edit';
const original = 'body { --od-css-editor-e2e: original; }';
const launcher = ( page: Page ) => page.getByRole( 'button', { name: 'OD CSS Editor', exact: true } );
const openButton = ( page: Page ) => page.getByRole( 'button', { name: 'Open CSS Editor', exact: true } );
const dialog = ( page: Page ) => page.getByRole( 'dialog', { name: 'OD CSS Editor' } );
const editor = ( page: Page ) => dialog( page ).getByRole( 'textbox', { name: 'Additional CSS code' } );
const layoutButton = ( page: Page ) => dialog( page ).getByRole( 'button', { name: 'Layout', exact: true } );
const layoutMenu = ( page: Page ) => page.getByRole( 'menu', { name: 'Layout', exact: true } );

async function selectLayout( page: Page, name: string ) {
	await layoutButton( page ).click();
	await layoutMenu( page ).getByRole( 'menuitemradio', { name, exact: true } ).click();
}

async function login( page: Page, user = 'admin', password = 'password' ) {
	await page.goto( '/wp-login.php' );
	await page.getByLabel( 'Username or Email Address' ).fill( user );
	await page.getByLabel( 'Password', { exact: true } ).fill( password );
	await page.getByRole( 'button', { name: 'Log In' } ).click();
	await page.waitForURL( /wp-admin|profile\.php/ );
}

async function enter( page: Page ) {
	await page.goto( admin );
	const start = page.getByRole( 'button', { name: 'Get started', exact: true } );
	await expect( launcher( page ).or( start ).first() ).toBeVisible();
	if ( await start.isVisible() ) {
		await start.click();
	}
	await expect( launcher( page ) ).toBeVisible();
}

async function open( page: Page ) {
	if ( ! await openButton( page ).isVisible() ) {
		await launcher( page ).focus();
		await launcher( page ).press( 'Enter' );
	}
	await openButton( page ).focus();
	await openButton( page ).press( 'Enter' );
	await expect( editor( page ) ).toBeFocused();
}

async function openPublishedDocument( page: Page, type: 'post' | 'page' ) {
	await page.goto( `/wp-admin/edit.php?post_status=publish&post_type=${ type }` );
	await page.locator( 'a.row-title' ).first().click();
	await page.waitForFunction( ( expected ) => ( window as any ).wp?.data?.select( 'core/editor' )?.getCurrentPostType() === expected, type );
	const guide = page.getByRole( 'dialog' ).getByRole( 'button', { name: /^(Close|Get started)$/ } ).first();
	if ( await guide.isVisible() ) {
		await guide.click();
	}
}

async function searchPalette( page: Page ) {
	await page.keyboard.press( 'ControlOrMeta+k' );
	const palette = page.getByRole( 'dialog', { name: 'Command palette' } );
	await palette.getByRole( 'combobox' ).fill( 'OD CSS Editor' );
	return palette;
}

async function setEditedStyles( page: Page, css: string ) {
	return page.evaluate( async ( value ) => {
		const wp = ( window as any ).wp;
		const core = wp.data.select( 'core' );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		const record = core.getEditedEntityRecord( 'root', 'globalStyles', id );
		const color = { ...record.styles?.color, text: '#29475a' };
		await wp.data.dispatch( 'core' ).editEntityRecord( 'root', 'globalStyles', id, {
			styles: { ...record.styles, color, css: value },
		} );
		return color;
	}, css );
}

async function editedStyles( page: Page ) {
	return page.evaluate( () => {
		const core = ( window as any ).wp.data.select( 'core' );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		return core.getEditedEntityRecord( 'root', 'globalStyles', id ).styles;
	} );
}

test( '既存 CSS の読込、適用、プレビュー、標準保存とフォーカス復帰', async ( { page } ) => {
	const value = `applied-${ Date.now() }`;
	const draft = `body { --od-css-editor-e2e: ${ value }; }`;
	await login( page );
	await enter( page );
	const savedColor = await setEditedStyles( page, original );
	await open( page );
	await expect( editor( page ) ).toHaveText( original );
	await editor( page ).fill( draft );
	await expect( editor( page ) ).toHaveText( draft );
	await expect( page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' ) ).toHaveCSS( '--od-css-editor-e2e', value );
	expect( ( await editedStyles( page ) ).css ).toBe( original );

	const cssWrites: string[] = [];
	page.on( 'request', ( request ) => {
		if ( /global-styles/.test( request.url() ) && request.method() === 'POST' ) {
			cssWrites.push( request.url() );
		}
	} );
	await editor( page ).press( 'Control+s' );
	await expect( dialog( page ) ).toHaveCount( 0 );
	await expect( openButton( page ) ).toBeFocused();
	expect( ( await editedStyles( page ) ).css ).toBe( draft );
	expect( ( await editedStyles( page ) ).color ).toEqual( savedColor );
	expect( cssWrites ).toEqual( [] );
	await expect( page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' ) ).toHaveCSS( '--od-css-editor-e2e', value );

	const save = page.getByRole( 'button', { name: 'Save', exact: true } );
	await save.first().click();
	const confirmation = page.getByRole( 'button', { name: /Save changes|^Save$/ } ).last();
	if ( await confirmation.isVisible() && await confirmation.isEnabled() ) {
		await confirmation.click();
	}
	await expect.poll( () => cssWrites.length ).toBeGreaterThan( 0 );
	await expect.poll( () => page.evaluate( () => {
		const core = ( window as any ).wp.data.select( 'core' );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		return core.getEntityRecord( 'root', 'globalStyles', id )?.styles?.css;
	} ) ).toBe( draft );

	await page.reload();
	await expect( launcher( page ) ).toBeVisible();
	await open( page );
	await expect( editor( page ) ).toHaveText( draft );
	await page.goto( '/' );
	await expect( page.locator( 'body' ) ).toHaveCSS( '--od-css-editor-e2e', value );
	await expect( page.locator( 'script[src*="od-css-editor"], link[href*="od-css-editor"]' ) ).toHaveCount( 0 );
} );

test( '配置の切り替えと復元、ライブプレビューの変更・削除・破棄', async ( { page } ) => {
	await login( page );
	await enter( page );
	const color = await setEditedStyles( page, original );
	await open( page );
	const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' );
	const draft = 'body { --od-css-editor-e2e: preview; --od-css-editor-added: yes; }';
	await editor( page ).fill( draft );
	await expect( canvas ).toHaveCSS( '--od-css-editor-e2e', 'preview' );
	await expect( canvas ).toHaveCSS( '--od-css-editor-added', 'yes' );

	await layoutButton( page ).press( 'ArrowDown' );
	await expect( layoutMenu( page ).getByRole( 'menuitemradio' ).locator( 'svg[aria-hidden="true"]' ) ).toHaveCount( 8 );
	await expect( layoutMenu( page ).getByRole( 'menuitemradio' ).first() ).toBeFocused();
	await page.keyboard.press( 'Escape' );
	await expect( layoutMenu( page ) ).toBeHidden();
	await expect( layoutButton( page ) ).toBeFocused();
	await expect( dialog( page ).getByRole( 'group', { name: 'Discard CSS changes?' } ) ).toHaveCount( 0 );
	await layoutButton( page ).press( 'ArrowDown' );
	const center = layoutMenu( page ).getByRole( 'menuitemradio', { name: 'Center' } );
	await expect( center ).toBeFocused();
	await page.keyboard.press( 'ArrowDown' );
	await expect( layoutMenu( page ).getByRole( 'menuitemradio', { name: 'Fullscreen' } ) ).toBeFocused();
	await page.keyboard.press( 'Enter' );
	await expect( layoutMenu( page ) ).toBeHidden();
	await expect( dialog( page ) ).toHaveClass( /is-fullscreen/ );

	for ( const [ name, expected ] of Object.entries( {
		'Left half': { x: 0, y: 0, width: 720, height: 980 },
		'Right half': { x: 720, y: 0, width: 720, height: 980 },
		'Top right': { x: 720, y: 0, width: 720, height: 490 },
		'Bottom right': { x: 720, y: 490, width: 720, height: 490 },
		'Bottom left': { x: 0, y: 490, width: 720, height: 490 },
		'Top left': { x: 0, y: 0, width: 720, height: 490 },
		Fullscreen: { x: 0, y: 0, width: 1440, height: 980 },
	} ) ) {
		await selectLayout( page, name );
		await expect.poll( () => dialog( page ).boundingBox() ).toEqual( expected );
	}
	await selectLayout( page, 'Center' );
	await expect( dialog( page ) ).toHaveClass( /is-center/ );
	await selectLayout( page, 'Bottom right' );
	await expect( page.locator( '.od-css-editor-docked-overlay' ) ).toHaveCSS( 'background-color', 'rgba(0, 0, 0, 0)' );
	await page.mouse.click( 50, 50 );
	await expect( dialog( page ) ).toBeVisible();
	await expect( editor( page ) ).toHaveText( draft );
	await dialog( page ).getByRole( 'button', { name: 'Undo', exact: true } ).click();
	await expect( editor( page ) ).toHaveText( original );
	await expect( canvas ).toHaveCSS( '--od-css-editor-e2e', 'original' );

	await page.setViewportSize( { width: 600, height: 640 } );
	await expect.poll( () => dialog( page ).boundingBox() ).toEqual( { x: 0, y: 0, width: 600, height: 640 } );
	await expect( dialog( page ) ).toHaveClass( /is-bottom-right/ );
	await editor( page ).fill( '' );
	await expect( canvas ).toHaveCSS( '--od-css-editor-e2e', '' );
	if ( process.env.OD_CSS_EDITOR_FIXTURE ) {
		await expect( canvas ).toHaveCSS( '--od-css-editor-fixture-inherited', 'theme' );
	}
	expect( await editedStyles( page ) ).toMatchObject( { css: original, color } );
	await page.setViewportSize( { width: 1440, height: 980 } );
	await editor( page ).press( 'Escape' );
	await dialog( page ).getByRole( 'button', { name: 'Discard changes' } ).click();
	await expect( dialog( page ) ).toHaveCount( 0 );
	await expect( canvas ).toHaveCSS( '--od-css-editor-e2e', 'original' );

	await page.reload();
	await open( page );
	await layoutButton( page ).click();
	await expect( layoutMenu( page ).getByRole( 'menuitemradio', { checked: true } ) ).toHaveText( 'Bottom right' );
	await layoutMenu( page ).getByRole( 'menuitemradio', { name: 'Center' } ).click();
} );

test( '検索、診断、全画面、競合、破棄とキーボード操作', async ( { page } ) => {
	await login( page );
	await enter( page );
	await setEditedStyles( page, original );
	await open( page );

	await selectLayout( page, 'Fullscreen' );
	await expect( dialog( page ) ).toHaveClass( /is-fullscreen/ );
	await dialog( page ).getByRole( 'button', { name: 'Search and replace' } ).click();
	await expect( dialog( page ).getByRole( 'textbox', { name: 'Find' } ) ).toBeVisible();
	await dialog( page ).getByRole( 'textbox', { name: 'Find' } ).press( 'Escape' );
	await expect( dialog( page ) ).toBeVisible();
	await expect( dialog( page ).getByRole( 'textbox', { name: 'Find' } ) ).toHaveCount( 0 );

	await editor( page ).fill( '' );
	await editor( page ).press( 'Tab' );
	await expect( editor( page ) ).toHaveText( '  ', { ignoreCase: false } );
	await editor( page ).press( process.platform === 'darwin' ? 'Alt+Shift+m' : 'Control+m' );
	await editor( page ).press( 'Tab' );
	await expect( editor( page ) ).not.toBeFocused();
	await editor( page ).fill( 'a { color: ;' );
	await expect( dialog( page ).getByRole( 'button', { name: /Errors [1-9]/ } ) ).toBeVisible();

	await setEditedStyles( page, 'body { color: green; }' );
	await dialog( page ).getByRole( 'button', { name: 'Apply', exact: true } ).click();
	await expect( dialog( page ).getByText( /Additional CSS changed elsewhere/ ) ).toBeVisible();
	expect( ( await editedStyles( page ) ).css ).toBe( 'body { color: green; }' );
	await editor( page ).press( 'Escape' );
	await expect( dialog( page ).getByRole( 'button', { name: 'Continue editing' } ) ).toBeFocused();
	await dialog( page ).getByRole( 'button', { name: 'Continue editing' } ).press( 'Enter' );
	await expect( editor( page ) ).toBeFocused();
	await dialog( page ).getByRole( 'button', { name: 'Close', exact: true } ).click();
	await dialog( page ).getByRole( 'button', { name: 'Discard changes' } ).click();
	await expect( dialog( page ) ).toHaveCount( 0 );
	await expect( openButton( page ) ).toBeFocused();
} );

test( 'コマンドパレットから直接起動し、変更の破棄確認とフォーカス復帰が機能する', async ( { page } ) => {
	await login( page );
	await enter( page );
	await setEditedStyles( page, original );

	await launcher( page ).focus();
	const palette = await searchPalette( page );
	const search = palette.getByRole( 'combobox' );
	await expect( palette.getByRole( 'option', { name: /OD CSS Editor/ } ) ).toBeVisible();
	await search.press( 'Enter' );

	await expect( palette ).toHaveCount( 0 );
	await expect( editor( page ) ).toBeFocused();
	await expect( editor( page ) ).toHaveText( original );
	await editor( page ).fill( 'body { color: purple; }' );
	await expect( editor( page ) ).toHaveText( 'body { color: purple; }' );
	await dialog( page ).getByRole( 'button', { name: 'Close', exact: true } ).click();
	const discard = dialog( page ).getByRole( 'button', { name: 'Discard changes' } );
	await expect( discard ).toBeVisible();
	await discard.click();

	await expect( dialog( page ) ).toHaveCount( 0 );
	await expect( openButton( page ) ).toHaveCount( 0 );
	await expect( launcher( page ) ).toBeFocused();
	expect( ( await editedStyles( page ) ).css ).toBe( original );
} );

for ( const [ type, label ] of [ [ 'post', '投稿' ], [ 'page', '固定ページ' ] ] as const ) {
	test( `${ label }のコマンドパレットからサイト全体の追加 CSS を編集して標準保存できる`, async ( { page } ) => {
		await login( page );
		await openPublishedDocument( page, type );
		const url = page.url();
		const value = `${ type }-${ Date.now() }`;
		const draft = `body { --od-css-editor-document: ${ value }; }`;
		const label = 'OD CSS Editor — Site-wide Additional CSS';
		const cssWrites: string[] = [];
		page.on( 'request', ( request ) => {
			if ( /global-styles/.test( request.url() ) && request.method() === 'POST' ) {
				cssWrites.push( request.url() );
			}
		} );

		await expect( launcher( page ) ).toHaveCount( 0 );
		const palette = await searchPalette( page );
		await palette.getByRole( 'option', { name: label } ).click();
		const modal = page.getByRole( 'dialog', { name: label } );
		const field = modal.getByRole( 'textbox', { name: 'Additional CSS code' } );
		await expect( field ).toBeFocused();
		const initial = await editedStyles( page );
		await expect( field ).toHaveText( initial?.css ?? '' );
		await field.fill( draft );
		expect( ( await editedStyles( page ) )?.css ).toBe( initial?.css );
		await modal.getByRole( 'button', { name: 'Apply', exact: true } ).click();

		await expect( modal ).toHaveCount( 0 );
		await expect( page ).toHaveURL( url );
		await expect( page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' ) ).toHaveCSS( '--od-css-editor-document', value );
		expect( ( await editedStyles( page ) ).css ).toBe( draft );
		expect( cssWrites ).toEqual( [] );

		await page.getByRole( 'button', { name: 'Save', exact: true } ).first().click();
		const savePanel = page.getByRole( 'dialog' ).filter( { hasText: 'Are you ready to save?' } );
		await expect( savePanel.getByText( 'Global Styles', { exact: true } ) ).toBeVisible();
		await savePanel.getByRole( 'button', { name: 'Save', exact: true } ).click();
		await expect.poll( () => cssWrites.length ).toBeGreaterThan( 0 );
		await expect( savePanel ).toHaveCount( 0 );
		await page.goto( '/' );
		await expect( page.locator( 'body' ) ).toHaveCSS( '--od-css-editor-document', value );
	} );
}

test( '投稿の編集権限だけを持つユーザーに追加 CSS コマンドを提供しない', async ( { page } ) => {
	test.skip( ! process.env.OD_CSS_EDITOR_EDITOR, '専用サイトに E2E 用の編集者を作成して実行する。' );
	await login( page, 'od-css-editor-post-editor', 'css-editor-test' );
	await openPublishedDocument( page, 'post' );
	const palette = await searchPalette( page );
	await expect( palette.getByRole( 'option', { name: /OD CSS Editor/ } ) ).toHaveCount( 0 );
	await expect( page.locator( 'script[src*="od-css-editor"]' ) ).toHaveCount( 0 );
} );

test.describe( 'クラシックテーマの追加 CSS', () => {
	const parent = 'od-css-editor-classic';
	const child = 'od-css-editor-classic-child';
	const classicLabel = 'OD CSS Editor — Site-wide Additional CSS';
	const path = '/od-css-editor/v1/classic-css';
	const modal = ( page: Page ) => page.getByRole( 'dialog', { name: classicLabel } );
	const field = ( page: Page ) => modal( page ).getByRole( 'textbox', { name: 'Additional CSS code' } );
	const publish = ( page: Page ) => modal( page ).getByRole( 'button', { name: 'Publish CSS', exact: true } );
	let previous: string | null;

	async function activate( page: Page, slug: string ) {
		await page.goto( '/wp-admin/themes.php' );
		const theme = page.locator( `.theme[data-slug="${ slug }"]` );
		if ( ! await theme.evaluate( ( entry ) => entry.classList.contains( 'active' ) ) ) {
			const link = await theme.locator( 'a.activate' ).getAttribute( 'href' );
			if ( ! link ) {
				throw new Error( `テスト用テーマを有効化できません。${ slug }` );
			}
			await page.goto( link );
		}
		await expect( theme ).toHaveClass( /\bactive\b/ );
	}

	async function openClassic( page: Page ) {
		const palette = await searchPalette( page );
		await palette.getByRole( 'option', { name: classicLabel } ).click();
		await expect( field( page ) ).toBeFocused();
	}

	async function classicEditorText( page: Page ) {
		return ( await field( page ).locator( '.cm-line' ).allTextContents() ).join( '\n' );
	}

	async function replaceClassicCSS( page: Page, css: string ) {
		await field( page ).press( 'ControlOrMeta+a' );
		await field( page ).press( 'Backspace' );
		await expect.poll( () => classicEditorText( page ) ).toBe( '' );
		await page.keyboard.insertText( css );
		await expect.poll( () => classicEditorText( page ) ).toBe( css );
	}

	async function readSaved( page: Page ) {
		return page.evaluate( ( route ) => ( window as any ).wp.apiFetch( { path: route } ), path ) as Promise< { css: string; stylesheet: string } >;
	}

	test.beforeEach( async ( { page } ) => {
		test.skip( ! process.env.OD_CSS_EDITOR_CLASSIC, '専用サイトにクラシックテーマのフィクスチャを用意して実行する。' );
		previous = null;
		await login( page );
		await page.goto( '/wp-admin/themes.php' );
		previous = await page.locator( '.theme.active' ).getAttribute( 'data-slug' );
		await activate( page, parent );
	} );

	test.afterEach( async ( { page } ) => {
		if ( previous ) {
			await activate( page, previous );
		}
	} );

	test( '投稿・固定ページから起動して公開し、カスタマイザーと親子テーマの保存値を確認する', async ( { page, context } ) => {
		await openPublishedDocument( page, 'post' );
		const initial = await readSaved( page );
		const url = page.url();
		const value = `classic-${ Date.now() }`;
		const css = `body { --od-css-editor-classic: ${ value }; }\n/* 日本語 */`;
		const unsavedTitle = 'CSS の公開とは独立した投稿の草稿';
		const savedTitle = await page.evaluate( async ( title ) => {
			const wp = ( window as any ).wp;
			const saved = wp.data.select( 'core/editor' ).getCurrentPost().title;
			await wp.data.dispatch( 'core/editor' ).editPost( { title } );
			return saved;
		}, unsavedTitle );
		await openClassic( page );
		await expect.poll( () => classicEditorText( page ) ).toBe( initial.css );
		await replaceClassicCSS( page, css );
		await field( page ).press( 'ControlOrMeta+s' );
		await expect( field( page ) ).toBeVisible();
		expect( ( await readSaved( page ) ).css ).toBe( initial.css );
		await publish( page ).click();
		await expect( modal( page ) ).toHaveCount( 0 );
		await expect( page ).toHaveURL( url );
		expect( await page.evaluate( () => {
			const editor = ( window as any ).wp.data.select( 'core/editor' );
			return { saved: editor.getCurrentPost().title, edited: editor.getEditedPostAttribute( 'title' ) };
		} ) ).toEqual( { saved: savedTitle, edited: unsavedTitle } );

		const other = await context.newPage();
		await other.goto( '/' );
		await expect( other.locator( 'body' ) ).toHaveCSS( '--od-css-editor-classic', value );
		await other.goto( '/wp-admin/customize.php?autofocus%5Bsection%5D=custom_css' );
		await expect.poll( () => other.evaluate( ( slug ) => ( window as any ).wp?.customize?.( `custom_css[${ slug }]` )?.get(), parent ) ).toBe( css );
		await other.close();

		await activate( page, child );
		await openPublishedDocument( page, 'page' );
		expect( ( await readSaved( page ) ).stylesheet ).toBe( child );
		await openClassic( page );
		await expect.poll( () => classicEditorText( page ) ).not.toBe( css );
		const childCSS = `body { --od-css-editor-classic: child-${ value }; }`;
		await replaceClassicCSS( page, childCSS );
		await publish( page ).click();
		await expect( modal( page ) ).toHaveCount( 0 );
		expect( ( await readSaved( page ) ).css ).toBe( childCSS );
		await activate( page, parent );
		await openPublishedDocument( page, 'post' );
		expect( ( await readSaved( page ) ).css ).toBe( css );
	} );

	test( '破棄と別画面の先行更新・テーマ変更で保存済み CSS を保護する', async ( { page, context } ) => {
		await openPublishedDocument( page, 'post' );
		const initial = await readSaved( page );
		await openClassic( page );
		const draft = `body { --od-css-editor-classic: draft-${ Date.now() }; }`;
		await replaceClassicCSS( page, draft );
		await modal( page ).getByRole( 'button', { name: 'Cancel', exact: true } ).click();
		await modal( page ).getByRole( 'button', { name: 'Discard changes' } ).click();
		expect( await readSaved( page ) ).toEqual( initial );

		await openClassic( page );
		await replaceClassicCSS( page, draft );
		const other = await context.newPage();
		await openPublishedDocument( other, 'page' );
		await openClassic( other );
		const published = `body { --od-css-editor-classic: newer-${ Date.now() }; }`;
		await replaceClassicCSS( other, published );
		await publish( other ).click();
		await expect( modal( other ) ).toHaveCount( 0 );
		await publish( page ).click();
		await expect( modal( page ).getByText( /Additional CSS changed elsewhere/ ) ).toBeVisible();
		await expect( field( page ) ).toHaveText( draft );
		expect( ( await readSaved( page ) ).css ).toBe( published );

		await activate( other, child );
		await publish( page ).click();
		await expect( modal( page ).getByText( /The active theme changed/ ) ).toBeVisible();
		await expect( field( page ) ).toHaveText( draft );
		await other.close();
	} );

	test( '編集者にはコマンドを表示せず REST での公開も拒否する', async ( { browser, baseURL } ) => {
		test.skip( ! process.env.OD_CSS_EDITOR_EDITOR, '専用サイトに E2E 用の編集者を作成して実行する。' );
		const context = await browser.newContext( { baseURL } );
		try {
			const editorPage = await context.newPage();
			await login( editorPage, 'od-css-editor-post-editor', 'css-editor-test' );
			await openPublishedDocument( editorPage, 'post' );
			const palette = await searchPalette( editorPage );
			await expect( palette.getByRole( 'option', { name: classicLabel } ) ).toHaveCount( 0 );
			const status = await editorPage.evaluate( async ( route ) => {
				try {
					await ( window as any ).wp.apiFetch( { path: route, method: 'POST', data: { css: '', stylesheet: 'od-css-editor-classic', version: '0'.repeat( 64 ) } } );
					return 200;
				} catch ( error ) {
					return ( error as { data?: { status?: number } } ).data?.status;
				}
			}, path );
			expect( status ).toBe( 403 );
		} finally {
			await context.close();
		}
	} );
} );

test( 'コア・テーマ・未保存ユーザーのプリセットとローカル変数を補完する', async ( { page } ) => {
	await login( page );
	await enter( page );
	await page.evaluate( async () => {
		const { data } = ( window as any ).wp;
		const core = data.select( 'core' );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		const record = core.getEditedEntityRecord( 'root', 'globalStyles', id );
		await data.dispatch( 'core' ).editEntityRecord( 'root', 'globalStyles', id, {
			settings: {
				...record.settings,
				color: { ...record.settings?.color, palette: { ...record.settings?.color?.palette, custom: [ { slug: 'od-test-brand', name: 'Test brand', color: '#123456' } ] } },
				custom: { layout: { headerHeight: '80px' } },
			},
		} );
	} );
	await open( page );
	await expect.poll( () => page.evaluate( () => {
		const styles = ( window as any ).wp.data.select( 'core/editor' ).getEditorSettings().styles;
		return styles.some( ( sheet: { css?: string } ) => sheet.css?.includes( '--wp--preset--color--od-test-brand' ) );
	} ) ).toBe( true );
	await editor( page ).fill( ':root { --od-local: red; } a { color: var(--wp--preset--color--od-test); }' );
	await editor( page ).evaluate( ( node ) => {
		const line = node.querySelector( '.cm-line' )!;
		const walker = document.createTreeWalker( line, NodeFilter.SHOW_TEXT );
		while ( walker.nextNode() ) {
			const text = walker.currentNode;
			const offset = text.textContent?.indexOf( '--wp--preset--color--od-test' ) ?? -1;
			if ( offset >= 0 ) {
				window.getSelection()?.collapse( text, offset + '--wp--preset--color--od-test'.length );
				break;
			}
		}
	} );
	await page.keyboard.press( 'Control+Space' );
	await expect( dialog( page ).getByRole( 'option', { name: /--wp--preset--color--od-test-brand/ } ) ).toBeVisible();
	await expect( dialog( page ).locator( '.od-css-editor-swatch' ).first() ).toBeVisible();
	await dialog( page ).getByRole( 'option', { name: /--wp--preset--color--od-test-brand/ } ).click();
	await expect( editor( page ) ).toContainText( 'var(--wp--preset--color--od-test-brand);' );

	await editor( page ).fill( ':root { --od-local: red; } a { height: var(--wp--custom--layout--head' );
	await page.keyboard.press( 'Control+Space' );
	await expect( dialog( page ).getByRole( 'option', { name: /--wp--custom--layout--header-height/ } ) ).toBeVisible();
	await editor( page ).press( 'Escape' );
	await editor( page ).fill( ':root { --od-local: red; } a { color: var(--od-' );
	await editor( page ).press( 'Control+Space' );
	await expect( dialog( page ).getByRole( 'option', { name: /--od-local/ } ) ).toBeVisible();
} );

test( 'キャンバス内のブロックを補完し、既存のクラストークンを置換する', async ( { page } ) => {
	await login( page );
	await enter( page );
	await page.evaluate( () => {
		const wp = ( window as any ).wp;
		wp.blocks.registerBlockType( 'od-css-e2e/absent', {
			apiVersion: 3,
			title: 'Absent',
			category: 'design',
			selectors: { root: '.wp-block-group-absent' },
			edit: () => null,
			save: () => null,
		} );
		wp.data.dispatch( 'core/block-editor' ).insertBlocks( [ wp.blocks.createBlock( 'core/group' ), wp.blocks.createBlock( 'core/group' ) ] );
	} );
	await open( page );
	const options = dialog( page ).getByRole( 'option' );
	const group = options.filter( { hasText: /^\.wp-block-group\s*Group$/ } );
	const text = '.wp-block-gr-existing:hover {}';
	await editor( page ).fill( text );
	await editor( page ).press( 'Home' );
	for ( const _ of '.wp-block-gr' ) {
		await editor( page ).press( 'ArrowRight' );
	}
	await editor( page ).press( 'Control+Space' );
	await expect( group ).toHaveCount( 1 );
	await expect( options.filter( { hasText: '.wp-block-group-absent' } ) ).toHaveCount( 0 );
	await group.click();
	await expect( editor( page ) ).toHaveText( '.wp-block-group:hover {}' );
	await editor( page ).fill( 'a { color: .wp-block-gr; }' );
	await editor( page ).press( 'ArrowLeft' );
	await editor( page ).press( 'ArrowLeft' );
	await editor( page ).press( 'ArrowLeft' );
	await editor( page ).press( 'Control+Space' );
	await expect( group ).toHaveCount( 0 );
} );

test( '100・1,000・5,000 行で入力、検索、補完、構文診断を使える', async ( { page } ) => {
	await login( page );
	await enter( page );
	await open( page );

	for ( const rows of [ 100, 1000, 5000 ] ) {
		const start = Date.now();
		const sample = Array.from( { length: rows - 1 }, ( _, i ) => `.row-${ i } { color: red; }` ).join( '\n' );
		await editor( page ).press( 'ControlOrMeta+a' );
		await editor( page ).evaluate( ( node, text ) => {
			const clipboardData = new DataTransfer();
			clipboardData.setData( 'text/plain', text );
			node.dispatchEvent( new ClipboardEvent( 'paste', { clipboardData, bubbles: true, cancelable: true } ) );
		}, `${ sample }\na { color: var(--wp--preset--color--` );
		await editor( page ).press( '-' );
		await page.keyboard.press( 'Backspace' );
		await page.keyboard.press( 'Control+Space' );
		await expect( dialog( page ).getByRole( 'listbox' ).getByRole( 'option' ).first() ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( dialog( page ).getByRole( 'button', { name: /Errors [1-9]/ } ) ).toBeVisible();
		await dialog( page ).getByRole( 'button', { name: 'Search and replace' } ).click();
		await dialog( page ).getByRole( 'textbox', { name: 'Find' } ).fill( '.row-0' );
		await dialog( page ).getByRole( 'textbox', { name: 'Find' } ).press( 'Enter' );
		await expect( dialog( page ).locator( '.cm-searchMatch' ).first() ).toBeVisible();
		await dialog( page ).getByRole( 'textbox', { name: 'Find' } ).press( 'Escape' );
		console.log( `${ rows } 行の入力・補完・診断・検索: ${ Date.now() - start } ms` );
	}
} );

test( 'テストテーマの各種プリセットと継承 CSS の扱い', async ( { page } ) => {
	test.skip( ! process.env.OD_CSS_EDITOR_FIXTURE, 'wp-env のテストテーマを有効にした構成で実行する。' );
	await login( page );
	await enter( page );
	await page.evaluate( async () => {
		const { data } = ( window as any ).wp;
		const core = data.select( 'core' );
		const id = core.__experimentalGetCurrentGlobalStylesId();
		const { css: _userCSS, ...styles } = core.getEditedEntityRecord( 'root', 'globalStyles', id ).styles ?? {};
		await data.dispatch( 'core' ).editEntityRecord( 'root', 'globalStyles', id, { styles } );
	} );
	await open( page );
	await expect( editor( page ) ).toHaveText( '' );
	await expect( page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' ) ).toHaveCSS( '--od-css-editor-fixture-inherited', 'theme' );
	for ( const name of [
		'--wp--preset--color--fixture-brand',
		'--wp--preset--gradient--fixture-gradient',
		'--wp--preset--font-size--fixture-size',
		'--wp--preset--font-family--fixture-font',
		'--wp--preset--spacing--fixture-space',
		'--wp--preset--shadow--fixture-shadow',
		'--wp--style--global--content-size',
		'--wp--style--global--wide-size',
		'--wp--custom--test-layout--nav-height',
	] ) {
		await editor( page ).fill( `a { color: var(${ name }` );
		await page.keyboard.press( 'Control+Space' );
		await expect( dialog( page ).getByRole( 'option', { name: new RegExp( name ) } ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
	}
} );

test( 'サイトエディター標準の追加 CSS から未保存の編集を引き継ぐ', async ( { page } ) => {
	await login( page );
	await enter( page );
	await page.getByRole( 'button', { name: 'Styles', exact: true } ).click();
	const guide = page.getByRole( 'dialog', { name: 'Welcome to Styles' } );
	const more = page.getByRole( 'button', { name: 'More', exact: true } ).last();
	await expect( guide.or( more ).first() ).toBeVisible();
	if ( await guide.isVisible() ) {
		await guide.getByRole( 'button', { name: 'Close', exact: true } ).click();
	}
	await more.click();
	await page.getByRole( 'menuitem', { name: 'Additional CSS', exact: true } ).click();
	const native = page.getByRole( 'textbox', { name: 'Additional CSS', exact: true } );
	await expect( native ).toHaveValue( ( await editedStyles( page ) ).css ?? '' );
	const nativeDraft = 'body { --od-css-native-css: yes; }';
	await native.fill( nativeDraft );
	await open( page );
	await expect( editor( page ) ).toHaveText( nativeDraft );
	await editor( page ).press( 'Escape' );
	await expect( dialog( page ) ).toHaveCount( 0 );
} );

test( 'ピン留め解除を尊重し、オプションメニューから開ける', async ( { page } ) => {
	await login( page );
	await enter( page );
	await launcher( page ).click();
	await page.getByRole( 'button', { name: 'Unpin from toolbar' } ).click();
	await expect( launcher( page ) ).toHaveCount( 0 );
	await page.reload();
	await page.getByRole( 'button', { name: 'Options', exact: true } ).click();
	await page.getByRole( 'group', { name: 'Panels', exact: true } )
		.getByRole( 'menuitemcheckbox', { name: 'OD CSS Editor', exact: true } ).click();
	await expect( openButton( page ) ).toBeVisible();
	await page.getByRole( 'button', { name: 'Pin to toolbar', exact: true } ).click();
	await expect( launcher( page ) ).toBeVisible();
} );

test( '過去のリビジョンから CSS だけを戻し、現在のグローバルスタイルを保持する', async ( { page } ) => {
	await login( page );
	await enter( page );
	const previousCSS = 'body { --od-css-history: previous; }';
	const currentCSS = 'body { --od-css-history: current; }';
	const saved = await page.evaluate( () => {
		const wp = ( window as any ).wp;
		const id = wp.data.select( 'core' ).__experimentalGetCurrentGlobalStylesId();
		return wp.apiFetch( { path: '/wp/v2/global-styles/' + id + '?context=edit', cache: 'no-store' } );
	} );
	const path = '/wp/v2/global-styles/' + saved.id;
	try {
		const revisionCSS = await page.evaluate( async ( { path, saved, previousCSS, currentCSS } ) => {
			const { apiFetch } = ( window as any ).wp;
			await apiFetch( { path, method: 'POST', data: { styles: { ...saved.styles, css: previousCSS, color: { text: '#8a2d2d' } } } } );
			await apiFetch( { path, method: 'POST', data: { styles: { ...saved.styles, css: currentCSS, color: { text: '#315a72' } } } } );
			const list = await apiFetch( { path: path + '/revisions?per_page=10', cache: 'no-store' } );
			const match = list.find( ( revision: any ) => revision.styles?.css === previousCSS );
			const revision = await apiFetch( { path: path + '/revisions/' + match.id, cache: 'no-store' } );
			return { css: revision.styles.css, color: revision.styles.color.text };
		}, { path, saved, previousCSS, currentCSS } );
		expect( revisionCSS ).toEqual( { css: previousCSS, color: '#8a2d2d' } );

		await enter( page );
		await open( page );
		await expect( editor( page ) ).toHaveText( currentCSS );
		const before = await page.evaluate( async ( id ) => {
			const wp = ( window as any ).wp;
			const core = wp.data.select( 'core' );
			const edited = core.getEditedEntityRecord( 'root', 'globalStyles', id );
			const styles = { ...edited.styles, color: { ...edited.styles.color, text: '#274f6c' } };
			const settings = { ...edited.settings, custom: { ...edited.settings.custom, odCssHistory: 'kept' } };
			await wp.data.dispatch( 'core' ).editEntityRecord( 'root', 'globalStyles', id, { styles, settings } );
			return { styles, settings };
		}, saved.id );
		const writes: string[] = [];
		page.on( 'request', ( request ) => {
			if ( /global-styles/.test( request.url() ) && request.method() === 'POST' ) {
				writes.push( request.url() );
			}
		} );
		await editor( page ).fill( revisionCSS.css );
		await dialog( page ).getByRole( 'button', { name: 'Apply', exact: true } ).click();
		await expect( dialog( page ) ).toHaveCount( 0 );
		expect( await editedStyles( page ) ).toEqual( { ...before.styles, css: previousCSS } );
		expect( writes ).toHaveLength( 0 );
		await expect( page.frameLocator( 'iframe[name="editor-canvas"]' ).locator( 'body' ) ).toHaveCSS( '--od-css-history', 'previous' );
		await page.getByRole( 'button', { name: 'Save', exact: true } ).first().click();
		const confirmation = page.getByRole( 'button', { name: /Save changes|^Save$/ } ).last();
		if ( await confirmation.isVisible() && await confirmation.isEnabled() ) {
			await confirmation.click();
		}
		await expect.poll( () => page.evaluate( async ( path ) => {
			const { styles, settings } = await ( window as any ).wp.apiFetch( { path: path + '?context=edit', cache: 'no-store' } );
			return { styles, settings };
		}, path ) ).toEqual( { styles: { ...before.styles, css: previousCSS }, settings: before.settings } );
		expect( writes ).toHaveLength( 1 );
	} finally {
		await page.evaluate( async ( { path, saved } ) => {
			await ( window as any ).wp.apiFetch( { path, method: 'POST', data: { styles: saved.styles, settings: saved.settings } } );
		}, { path, saved } );
	}
} );

test( '追加 CSS を編集できないアカウントにはアセットも起動ボタンも表示されない', async ( { page } ) => {
	test.skip( ! process.env.OD_CSS_EDITOR_SUBSCRIBER, '専用サイトに E2E 用の購読者を作成して実行する。' );
	await login( page, 'od-css-editor-subscriber', 'css-editor-test' );
	await page.goto( admin );
	await expect( launcher( page ) ).toHaveCount( 0 );
	await expect( page.locator( 'script[src*="od-css-editor"], link[href*="od-css-editor"]' ) ).toHaveCount( 0 );
	expect( await page.evaluate( () => ( window as any ).wp?.data?.select( 'core/commands' )?.getCommands()
		.some( ( command: { name: string } ) => command.name === 'od-css-editor/open' ) ?? false ) ).toBe( false );
	const response = await page.request.get( '/?rest_route=/wp/v2/global-styles/themes/twentytwentyfive&context=edit' );
	expect( [ 401, 403 ] ).toContain( response.status() );
} );

test( 'WordPress が CSS の保存を拒否した場合は草稿と保存済みの値を保持する', async ( { page } ) => {
	await login( page );
	await enter( page );
	await open( page );
	await editor( page ).fill( '<' );
	await dialog( page ).getByRole( 'button', { name: 'Apply', exact: true } ).click();
	const state = await page.evaluate( async () => {
		const { data } = ( window as any ).wp;
		const core = data.select( 'core' );
		const entity = [ 'root', 'globalStyles', core.__experimentalGetCurrentGlobalStylesId() ];
		const original = core.getEntityRecord( ...entity )?.styles?.css;
		await data.dispatch( 'core' ).saveEditedEntityRecord( ...entity );
		return {
			error: core.getLastEntitySaveError( ...entity )?.code,
			saved: core.getEntityRecord( ...entity )?.styles?.css,
			edited: core.getEditedEntityRecord( ...entity )?.styles?.css,
			original,
		};
	} );
	expect( state.error ).toBe( 'rest_custom_css_illegal_markup' );
	expect( state.saved ).toBe( state.original );
	expect( state.edited ).toBe( '<' );
} );

const snippetButton = ( page: Page ) => dialog( page ).getByRole( 'button', { name: 'Insert snippet', exact: true } );
const snippetMenu = ( page: Page ) => page.getByRole( 'menu', { name: 'Insert snippet', exact: true } );

async function manageSnippets( page: Page ) {
	await snippetButton( page ).click();
	await snippetMenu( page ).getByRole( 'menuitem', { name: 'Manage snippets…', exact: true } ).click();
	const manager = page.getByRole( 'dialog', { name: 'Manage snippets', exact: true } );
	await expect( manager.getByRole( 'combobox', { name: 'Snippet', exact: true } ) ).toBeVisible();
	return manager;
}

test( '組み込みスニペットを挿入し、幅を編集してから Tab でブロック内へ移る', async ( { page } ) => {
	await login( page );
	await enter( page );
	await open( page );
	const code = editor( page );
	await code.fill( '/* 既存 */' );
	await code.press( 'End' );
	await code.press( 'Enter' );
	const preferences = dialog( page ).getByRole( 'button', { name: 'Preferences', exact: true } );
	await preferences.click();
	await dialog( page ).getByLabel( 'Indentation' ).selectOption( '4' );
	await preferences.click();

	await snippetButton( page ).press( 'Enter' );
	await expect( snippetMenu( page ) ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await expect( snippetMenu( page ) ).toHaveCount( 0 );
	await expect( dialog( page ) ).toBeVisible();
	await expect( code.locator( '.cm-line' ) ).toHaveCount( 2 );

	await snippetButton( page ).press( 'ArrowDown' );
	await expect( snippetMenu( page ).getByRole( 'menuitem', { name: 'Media query (min-width)' } ) ).toBeFocused();
	await page.keyboard.press( 'Enter' );
	await expect( code ).toBeFocused();
	await page.keyboard.insertText( '900px' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.insertText( '/* 内側 */' );
	await expect( code.locator( '.cm-line' ) ).toHaveText( [
		'/* 既存 */', '@media (min-width: 900px) {', '/* 内側 */', '}',
	] );
	expect( await code.locator( '.cm-line' ).nth( 2 ).textContent() ).toBe( '    /* 内側 */' );

	await code.press( 'ControlOrMeta+a' );
	await snippetButton( page ).click();
	await snippetMenu( page ).getByRole( 'menuitem', { name: 'Media query (max-width)' } ).click();
	await expect( code ).toBeFocused();
	await page.keyboard.insertText( '600px' );
	await page.keyboard.press( 'Tab' );
	await page.keyboard.insertText( '/* 最大幅 */' );
	await expect( code ).toContainText( '/* 既存 */' );
	await expect( code ).toContainText( '@media (max-width: 600px) {' );
	await expect( code ).toContainText( '/* 最大幅 */' );

	await code.press( 'End' );
	await code.press( 'Enter' );
	const before = await code.locator( '.cm-line' ).allTextContents();
	await snippetButton( page ).click();
	await snippetMenu( page ).getByRole( 'menuitem', { name: 'Media query (min-width)' } ).click();
	await dialog( page ).getByRole( 'button', { name: 'Undo', exact: true } ).click();
	expect( await code.locator( '.cm-line' ).allTextContents() ).toEqual( before );
} );

test( '個人スニペットを登録・編集・削除し、草稿と標準保存を独立して扱う', async ( { page } ) => {
	const name = `個人スニペット ${ Date.now() }`;
	const updatedName = `${ name } 更新`;
	const css = String.raw`/* 日本語とバックスラッシュ */
body { --od-snippet-e2e: "\2605"; }`;
	await login( page );
	await enter( page );
	const color = await setEditedStyles( page, original );
	await open( page );
	const cssWrites: string[] = [];
	page.on( 'request', ( request ) => {
		if ( /global-styles/.test( request.url() ) && request.method() === 'POST' ) {
			cssWrites.push( request.url() );
		}
	} );
	let manager = await manageSnippets( page );
	await manager.getByRole( 'textbox', { name: 'Snippet name' } ).fill( name );
	await manager.getByRole( 'textbox', { name: 'Snippet CSS' } ).fill( css );
	await manager.getByRole( 'button', { name: 'Save snippet' } ).click();
	await expect( manager.getByRole( 'button', { name: 'Delete snippet' } ) ).toBeEnabled();

	await page.reload();
	await expect( launcher( page ) ).toBeVisible();
	await setEditedStyles( page, original );
	await open( page );
	manager = await manageSnippets( page );
	const choices = manager.getByRole( 'combobox', { name: 'Snippet', exact: true } );
	await choices.selectOption( { label: name } );
	await expect( manager.getByRole( 'textbox', { name: 'Snippet CSS' } ) ).toHaveValue( css );
	await manager.getByRole( 'textbox', { name: 'Snippet name' } ).fill( updatedName );
	const saveSnippet = manager.getByRole( 'button', { name: 'Save snippet' } );
	await saveSnippet.click();
	await expect( choices.getByRole( 'option', { name: updatedName, exact: true } ) ).toHaveCount( 1 );
	await page.keyboard.press( 'Escape' );
	await expect( manager ).toHaveCount( 0 );
	await expect( dialog( page ) ).toBeVisible();

	const code = editor( page );
	await code.press( 'End' );
	await code.press( 'Enter' );
	await snippetButton( page ).click();
	await snippetMenu( page ).getByRole( 'menuitem', { name: updatedName, exact: true } ).click();
	await expect( code ).toBeFocused();
	expect( await code.locator( '.cm-line' ).allTextContents() ).toEqual( [ original, ...css.split( '\n' ) ] );
	expect( ( await editedStyles( page ) ).css ).toBe( original );

	manager = await manageSnippets( page );
	await manager.getByRole( 'combobox', { name: 'Snippet', exact: true } ).selectOption( { label: updatedName } );
	await expect( manager.getByRole( 'textbox', { name: 'Snippet CSS' } ) ).toHaveValue( css );
	await manager.getByRole( 'button', { name: 'Delete snippet' } ).click();
	await expect( manager.getByRole( 'option', { name: updatedName, exact: true } ) ).toHaveCount( 0 );
	await page.keyboard.press( 'Escape' );
	await dialog( page ).getByRole( 'button', { name: 'Apply', exact: true } ).click();
	expect( ( await editedStyles( page ) ).css ).toBe( `${ original }\n${ css }` );
	expect( ( await editedStyles( page ) ).color ).toEqual( color );
	expect( cssWrites ).toEqual( [] );

	const save = page.getByRole( 'button', { name: 'Save', exact: true } );
	await save.first().click();
	const confirmation = page.getByRole( 'button', { name: /Save changes|^Save$/ } ).last();
	if ( await confirmation.isVisible() && await confirmation.isEnabled() ) {
		await confirmation.click();
	}
	await expect.poll( () => cssWrites.length ).toBeGreaterThan( 0 );
	await expect( save.first() ).toBeDisabled();
	await page.reload();
	await expect( launcher( page ) ).toBeVisible();
	await open( page );
	await expect( editor( page ) ).toContainText( '--od-snippet-e2e' );
	manager = await manageSnippets( page );
	await expect( manager.getByRole( 'option', { name: updatedName, exact: true } ) ).toHaveCount( 0 );
} );
