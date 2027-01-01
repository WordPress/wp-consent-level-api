const { test, expect, SINGLE, address } = require( '../utils' );

// Version 2.2.0 renamed hooks, functions, events and variables. The new names
// must work, and the old names must keep doing what they did before.

/** Old filter, new filter, two values, a call that shows the filtered value, and the default. */
const FILTERS = [
	[ 'wp_cookie_expiration', 'wp_consent_api_cookie_expiration', 10, 365, [ 'wp_consent_api_cookie_expiration' ], 30 ],
	[ 'wp_consent_types', 'wp_consent_api_types', [ 'one' ], [ 'two' ], [ 'wpca_test_config', 'consent_types' ], [ 'optin', 'optout' ] ],
	[ 'wp_consent_categories', 'wp_consent_api_categories', [ 'one' ], [ 'two' ], [ 'wpca_test_config', 'consent_categories' ],
		[ 'functional', 'preferences', 'statistics', 'statistics-anonymous', 'marketing' ] ],
	[ 'wp_consent_values', 'wp_consent_api_values', [ 'one' ], [ 'two' ], [ 'wpca_test_config', 'consent_values' ], [ 'allow', 'deny' ] ],
	[ 'wp_consent_cookie_prefix', 'wp_consent_api_cookie_prefix', 'one', 'two', [ 'prefix' ], 'wp_consent' ],
];

for ( const [ oldName, newName, first, second, call, initial ] of FILTERS ) {
	test( `filter ${ oldName } is now ${ newName }`, async ( { php } ) => {
		const run = async ( filters ) => {
			const { results, deprecated } = await php( [ call ], { filters } );
			return [ results[ 0 ], deprecated ];
		};
		expect( await run( {} ) ).toEqual( [ initial, {} ] );
		expect( await run( { [ newName ]: second } ) ).toEqual( [ second, {} ] );
		expect( await run( { [ oldName ]: first } ) ).toEqual( [ first, { [ oldName ]: newName } ] );
		// The new name decides, whatever the order.
		expect( await run( { [ oldName ]: first, [ newName ]: second } ) ).toEqual( [ second, { [ oldName ]: newName } ] );
		expect( await run( { [ newName ]: second, [ oldName ]: first } ) ).toEqual( [ second, { [ oldName ]: newName } ] );
	} );
}

test( 'function consent_api_registered() is now wp_consent_api_registered()', async ( { php } ) => {
	const filters = { 'wp_consent_api_registered_a/a.php': true };
	const run = ( name ) => php( [ [ name, 'a/a.php' ], [ name, 'b/b.php' ], [ name, 'wp-consent-api/wp-consent-api.php' ] ], { filters } );
	expect( await run( 'wp_consent_api_registered' ) ).toMatchObject( { results: [ true, false, true ], deprecated: {} } );
	const old = await run( 'consent_api_registered' );
	expect( old.results ).toEqual( [ true, false, true ] );
	expect( old.deprecated ).toEqual( { consent_api_registered: 'wp_consent_api_registered()' } );
} );

for ( const [ what, category, filters ] of [
	[ 'an old filter', 'marketing', { wp_cookie_expiration: 10 } ],
	[ 'an unknown category', 'market', {} ],
] ) {
	test( `a notice about ${ what } on the page does not lose the cookie`, async ( { context, cookies } ) => {
		const response = await context.request.get( address( SINGLE, {
			filters, wpca_display: 1, wpca_calls: JSON.stringify( [ [ 'wp_set_consent', category, 'deny' ] ] ),
		} ) );
		const text = await response.text();
		expect( text ).toContain( 'WP Consent API 2.2.0' );
		expect( text ).not.toContain( 'headers already sent' );
		expect( await cookies() ).toEqual( { [ `wp_consent_${ category === 'market' ? 'functional' : category }` ]: 'deny' } );
	} );
}

test( 'cookie information has the old and the new keys', async ( { php } ) => {
	const { results: [ info ] } = await php( [
		[ 'wp_get_cookie_info', '_personal' ],
	], { wpca_personal: 1 } );
	expect( info ).toMatchObject( { collected_personal_data: 'IP address', member_cookie: true, administrator_cookie: true } );
	expect( info ).toMatchObject( { collectedPersonalData: 'IP address', memberCookie: true, administratorCookie: true } );
} );

for ( const [ file, params ] of [ [ 'wp-consent-api.js', { wpca_src: 1 } ], [ 'wp-consent-api.min.js', {} ] ] ) {
	test.describe( file, () => {
		/** Collects the console warnings of the API. */
		const warnings = ( page ) => {
			const list = [];
			page.on( 'console', ( message ) => message.type() === 'warning' && message.text().startsWith( 'WP Consent API' ) && list.push( message.text() ) );
			return list;
		};
		const warning = ( oldName, newName ) => `WP Consent API: ${ oldName } is deprecated since version 2.2.0. Use ${ newName } instead.`;

		test( 'consent change fires the old and the new event once', async ( { open, page } ) => {
			const list = warnings( page );
			await open( { type: 'optin', ...params } );
			expect( await page.evaluate( () => {
				const events = [];
				document.addEventListener( 'wp_consent_api_status_change', ( { detail } ) => events.push( [ 'new', detail ] ) );
				document.addEventListener( 'wp_listen_for_consent_change', ( { detail } ) => {
					// The loop from the readme before 2.2.0.
					for ( const key in detail ) {
						if ( detail.hasOwnProperty( key ) ) {
							events.push( [ 'old', key, detail[ key ] ] );
						}
					}
				} );
				window.wp_set_consent( 'marketing', 'allow' );
				window.wp_set_consent( 'marketing', 'allow' );
				return events;
			} ) ).toEqual( [ [ 'new', { category: 'marketing', value: 'allow' } ], [ 'old', 'marketing', 'allow' ] ] );
			// Using only new names gives no warning.
			expect( list ).toEqual( [] );
		} );

		for ( const fired of [ 'wp_consent_type_defined', 'wp_consent_api_type_defined' ] ) {
			test( `${ fired } reaches listeners of both names`, async ( { open, page } ) => {
				await open( params );
				const run = () => page.evaluate( ( name ) => {
					const events = [];
					const onNew = ( { detail } ) => events.push( `new ${ detail }` );
					const onOld = ( { detail } ) => events.push( `old ${ detail }` );
					document.addEventListener( 'wp_consent_api_type_defined', onNew );
					document.addEventListener( 'wp_consent_type_defined', onOld );
					document.dispatchEvent( new CustomEvent( name, { detail: 'x' } ) );
					document.removeEventListener( 'wp_consent_api_type_defined', onNew );
					document.removeEventListener( 'wp_consent_type_defined', onOld );
					return events.sort();
				}, fired );
				expect( await run() ).toEqual( [ 'new x', 'old x' ] );
				// A plugin can fire it again, for example after a change of region.
				expect( await run() ).toEqual( [ 'new x', 'old x' ] );
			} );
		}

		for ( const [ setter, getter ] of [ [ 'wp_consent_type', 'wp_consent_api_type' ], [ 'wp_consent_api_type', 'wp_consent_type' ] ] ) {
			test( `consent type set through ${ setter }`, async ( { open, page } ) => {
				const list = warnings( page );
				await open( { filters: { wp_consent_api_waitfor_consent_hook: true }, ...params } );
				expect( await page.evaluate( ( [ set, get ] ) => {
					const before = [ typeof window[ set ], typeof window[ get ], window.wp_has_consent( 'marketing' ) ];
					window[ set ] = 'optin';
					const optin = [ window[ get ], window.wp_has_consent( 'marketing' ) ];
					window[ set ] = 'optout';
					return [ before, optin, [ window[ get ], window.wp_has_consent( 'marketing' ) ] ];
				}, [ setter, getter ] ) ).toEqual( [ [ 'undefined', 'undefined', true ], [ 'optin', false ], [ 'optout', true ] ] );
				// Once, however often the old name is used.
				expect( list ).toEqual( [ warning( 'wp_consent_type', 'wp_consent_api_type' ) ] );
			} );
		}

		for ( const how of [ 'property', 'var' ] ) {
			for ( const name of [ 'wp_consent_type', 'wp_consent_api_type' ] ) {
				test( `${ name } set as ${ how } before the API loads`, async ( { open, page } ) => {
					const list = warnings( page );
					await open( { wpca_head: JSON.stringify( [ how, name ] ), ...params } );
					expect( await page.evaluate( () => [ window.wp_consent_type, window.wp_consent_api_type, window.wp_has_consent( 'marketing' ) ] ) )
						.toEqual( [ 'optin', 'optin', false ] );
					if ( name === 'wp_consent_type' ) {
						expect( list ).toEqual( [ warning( 'wp_consent_type', 'wp_consent_api_type' ) ] );
					}
					// A later change through the same name counts too.
					expect( await page.evaluate( ( set ) => {
						window[ set ] = 'optout';
						return [ window.wp_consent_type, window.wp_consent_api_type, window.wp_has_consent( 'marketing' ) ];
					}, name ) ).toEqual( [ 'optout', 'optout', true ] );
				} );
			}
		}

		test( 'both events keep the order when a listener changes consent', async ( { open, page } ) => {
			await open( { type: 'optin', ...params } );
			expect( await page.evaluate( () => {
				const events = [];
				document.addEventListener( 'wp_consent_api_status_change', ( { detail } ) => {
					events.push( `new ${ detail.value }` );
					if ( detail.value === 'allow' ) {
						window.wp_set_consent( 'marketing', 'deny' );
					}
				} );
				document.addEventListener( 'wp_listen_for_consent_change', ( { detail } ) => events.push( `old ${ detail.marketing }` ) );
				window.wp_set_consent( 'marketing', 'allow' );
				return [ ...events, window.wp_has_consent( 'marketing' ) ];
			} ) ).toEqual( [ 'new allow', 'old allow', 'new deny', 'old deny', false ] );
		} );

		test( 'a banner that fires both type events, more than once', async ( { open, page } ) => {
			await open( params );
			expect( await page.evaluate( () => {
				const count = { wp_consent_type_defined: 0, wp_consent_api_type_defined: 0 };
				const fire = ( name ) => document.dispatchEvent( new CustomEvent( name ) );
				Object.keys( count ).forEach( ( name ) => document.addEventListener( name, () => count[ name ]++ ) );
				const [ oldName, newName ] = Object.keys( count );
				fire( oldName );
				fire( newName );
				fire( oldName );
				return Object.values( count );
			} ) ).toEqual( [ 2, 3 ] );
		} );

		test( 'a script replaces the old variable', async ( { open, page } ) => {
			await open( params );
			expect( await page.evaluate( () => {
				delete window.wp_consent_type;
				window.wp_consent_type = 'optin';
				const afterDelete = window.wp_has_consent( 'marketing' );
				Object.defineProperty( window, 'wp_consent_type', { value: 'optout', configurable: true } );
				return [ afterDelete, window.wp_has_consent( 'marketing' ) ];
			} ) ).toEqual( [ false, true ] );
		} );

		test( 'the variables that the API sets', async ( { open, page } ) => {
			const list = warnings( page );
			await open( { type: 'optout', filters: { wp_consent_api_waitfor_consent_hook: true }, ...params } );
			const read = ( names ) => page.evaluate( ( all ) => all.map( ( name ) => window[ name ] ), names );
			expect( await read( [ 'wp_consent_api_fallback_type', 'wp_consent_api_waitfor_consent_hook' ] ) ).toEqual( [ 'optout', '1' ] );
			expect( list ).toEqual( [] );
			expect( await read( [ 'wp_fallback_consent_type', 'waitfor_consent_hook' ] ) ).toEqual( [ 'optout', '1' ] );
			expect( list ).toEqual( [
				warning( 'wp_fallback_consent_type', 'wp_consent_api_fallback_type' ),
				warning( 'waitfor_consent_hook', 'wp_consent_api_waitfor_consent_hook' ),
			] );
		} );

		test( 'no warnings without WP_DEBUG', async ( { open, page } ) => {
			const list = warnings( page );
			await open( params );
			await page.evaluate( () => {
				window.consent_api.debug = '';
				window.wp_consent_type = 'optin';
				document.dispatchEvent( new CustomEvent( 'wp_consent_type_defined' ) );
			} );
			expect( list ).toEqual( [] );
		} );

		test( 'plugins with old and new names work together', async ( { open, page } ) => {
			await open( { filters: { wp_consent_api_waitfor_consent_hook: true }, ...params } );
			expect( await page.evaluate( () => {
				const checks = [];
				// A tracking plugin with the old names and one with the new names.
				if ( window.waitfor_consent_hook && typeof window.wp_consent_type === 'undefined' ) {
					document.addEventListener( 'wp_consent_type_defined', () => checks.push( [ 'old', window.wp_has_consent( 'marketing' ) ] ) );
				}
				if ( window.wp_consent_api_waitfor_consent_hook && typeof window.wp_consent_api_type === 'undefined' ) {
					document.addEventListener( 'wp_consent_api_type_defined', () => checks.push( [ 'new', window.wp_has_consent( 'marketing' ) ] ) );
				}
				// A banner with the old names.
				window.wp_consent_type = 'optin';
				document.dispatchEvent( new CustomEvent( 'wp_consent_type_defined' ) );
				return checks.sort();
			} ) ).toEqual( [ [ 'new', false ], [ 'old', false ] ] );
		} );
	} );
}
