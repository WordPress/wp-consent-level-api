const { test, expect, CATEGORIES } = require( '../utils' );

const results = ( page ) => page.evaluate( ( categories ) => categories.map( ( category ) => window.wp_has_consent( category ) ), CATEGORIES );
const record = ( page ) => page.evaluate( () => {
	window.events = [];
	document.addEventListener( 'wp_consent_api_status_change', ( event ) => window.events.push( [ event.detail.category, event.detail.value ] ) );
	document.addEventListener( 'wp_consent_api_status_change_service', ( event ) => window.events.push( [ event.detail.service, event.detail.value ] ) );
} );

// The source and the minified file must behave the same.
for ( const [ file, params ] of [ [ 'wp-consent-api.js', { wpca_src: 1 } ], [ 'wp-consent-api.min.js', {} ] ] ) {
	test.describe( file, () => {
		test( 'is loaded, once, with the plugin version', async ( { open, page } ) => {
			await open( params );
			const sources = await page.locator( 'script[src*="wp-consent-api"]' ).evaluateAll( ( list ) => list.map( ( { src } ) => src ) );
			expect( sources ).toHaveLength( 1 );
			expect( sources[ 0 ] ).toMatch( new RegExp( `/${ file.replace( /\./g, '\\.' ) }\\?ver=\\d+\\.\\d+` ) );
		} );

		for ( const [ type, none, deny ] of [ [ '', true, true ], [ 'optin', false, false ], [ 'optout', true, false ] ] ) {
			test( `wp_has_consent() with consent type "${ type }"`, async ( { open, page } ) => {
				await open( { type, ...params } );
				expect( await results( page ) ).toEqual( CATEGORIES.map( () => none ) );
				await page.evaluate( ( list ) => list.forEach( ( category ) => window.wp_set_consent( category, 'allow' ) ), CATEGORIES );
				expect( await results( page ) ).toEqual( CATEGORIES.map( () => true ) );
				await page.evaluate( ( list ) => list.forEach( ( category ) => window.wp_set_consent( category, 'deny' ) ), CATEGORIES );
				expect( await results( page ) ).toEqual( CATEGORIES.map( () => deny ) );
			} );
		}

		test( 'events', async ( { open, page } ) => {
			await open( { type: 'optin', ...params } );
			await record( page );
			await page.evaluate( () => {
				window.wp_set_consent( 'marketing', 'allow' );
				window.wp_set_consent( 'marketing', 'allow' );
				window.wp_set_consent( 'marketing', 'invalid' );
				window.wp_set_consent( 'marketing', 'deny' );
				window.wp_set_service_consent( 'maps', true );
				window.wp_set_service_consent( 'maps', true );
				window.wp_set_service_consent( 'maps', false );
			} );
			expect( await page.evaluate( () => window.events ) )
				.toEqual( [ [ 'marketing', 'allow' ], [ 'marketing', 'deny' ], [ 'maps', true ], [ 'maps', false ] ] );
		} );

		test( 'service consent', async ( { open, page } ) => {
			await open( { type: 'optin', ...params } );
			expect( await page.evaluate( () => [ 'maps', 'Site Stats', 'admin-tool', 'unknown' ].map( ( name ) => window.wp_get_service_category( name ) ) ) )
				.toEqual( [ 'marketing', 'statistics', 'marketing', 'marketing' ] );
			const state = () => page.evaluate( () => [ window.wp_has_service_consent( 'Site Stats' ), window.wp_is_service_denied( 'Site Stats' ) ] );
			expect( await state() ).toEqual( [ false, false ] );
			await page.evaluate( () => window.wp_set_consent( 'statistics', 'allow' ) );
			expect( await state() ).toEqual( [ true, false ] );
			await page.evaluate( () => window.wp_set_service_consent( 'Site Stats', false ) );
			expect( await state() ).toEqual( [ false, true ] );
		} );

		test( 'PHP and JavaScript read each other\'s choices', async ( { open, page, php } ) => {
			const name = 'A+B 100% service';
			const type = 'optin';
			await php( [ [ 'wp_set_consent', 'statistics', 'allow' ], [ 'wp_set_service_consent', name, true ], [ 'wp_set_service_consent', 'maps', false ] ] );
			await open( { type, ...params } );
			expect( await page.evaluate( ( service ) => [
				window.wp_has_consent( 'statistics' ), window.wp_has_service_consent( service ), window.wp_is_service_denied( 'maps' ),
			], name ) ).toEqual( [ true, true, true ] );
			await page.evaluate( () => {
				window.wp_set_consent( 'statistics', 'deny' );
				window.wp_set_service_consent( 'maps', true );
			} );
			expect( ( await php( [ [ 'wp_has_consent', 'statistics' ], [ 'wp_has_service_consent', 'maps' ] ], { type } ) ).results ).toEqual( [ false, true ] );
		} );

		test( 'a damaged services cookie is ignored', async ( { open, page, setCookies, php } ) => {
			for ( const value of [ '%7B%ZZ', 'null', '{broken', '[]' ] ) {
				await setCookies( { wp_consent_consented_services: value } );
				await open( { type: 'optin', ...params } );
				expect( await page.evaluate( () => window.wp_has_service_consent( 'maps' ) ) ).toBe( false );
				expect( ( await php( [ [ 'wp_has_service_consent', 'maps' ] ], { type: 'optin' } ) ).results ).toEqual( [ false ] );
			}
		} );

		test( 'a service named like an object method does not break the functions', async ( { open, page, setCookies } ) => {
			await setCookies( { wp_consent_consented_services: '{"hasOwnProperty":1,"maps":true}' } );
			await open( { type: 'optin', ...params } );
			expect( await page.evaluate( () => [
				window.wp_has_service_consent( 'maps' ), window.wp_is_service_denied( 'maps' ), window.wp_has_service_consent( 'unknown' ),
			] ) ).toEqual( [ true, false, false ] );
		} );

		test( 'the consent type can be set in the browser', async ( { open, page } ) => {
			await open( { filters: { wp_consent_api_waitfor_consent_hook: true }, ...params } );
			expect( await page.evaluate( () => {
				const tracked = [];
				const check = () => tracked.push( window.wp_has_consent( 'marketing' ) );
				// The pattern from the readme for tracking plugins.
				if ( window.wp_consent_api_waitfor_consent_hook && typeof window.wp_consent_api_type === 'undefined' ) {
					document.addEventListener( 'wp_consent_api_type_defined', check );
				} else {
					check();
				}
				const before = tracked.length;
				window.wp_consent_api_type = 'optin';
				document.dispatchEvent( new CustomEvent( 'wp_consent_api_type_defined' ) );
				return [ before, ...tracked ];
			} ) ).toEqual( [ 0, false ] );
		} );

		test( 'cookie lifetime and renewal', async ( { open, page, context } ) => {
			const days = async () => Math.round( ( ( await context.cookies() ).find( ( { name } ) => name === 'wp_consent_marketing' ).expires - ( Date.now() / 1000 ) ) / 86400 );
			await open( { type: 'optin', ...params } );
			await page.evaluate( () => window.wp_set_consent( 'marketing', 'allow' ) );
			expect( await days() ).toBe( 30 );
			await open( { type: 'optin', filters: { wp_consent_api_cookie_expiration: 90 }, ...params } );
			await record( page );
			await page.evaluate( () => window.wp_set_consent( 'marketing', 'allow' ) );
			expect( await days() ).toBe( 90 );
			expect( await page.evaluate( () => window.events ) ).toEqual( [] );
		} );
	} );
}
