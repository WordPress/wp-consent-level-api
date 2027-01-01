const { test, expect, SINGLE, CATEGORIES, address } = require( '../utils' );

const has = ( category ) => [ 'wp_has_consent', category ];

for ( const [ type, none, allow, deny ] of [
	[ '', true, true, true ],
	[ 'optin', false, true, false ],
	[ 'optout', true, true, false ],
	[ 'optoutstats', true, true, false ],
	[ 'custom', false, true, false ],
] ) {
	test( `wp_has_consent() with consent type "${ type }"`, async ( { php } ) => {
		const calls = CATEGORIES.map( has );
		expect( ( await php( calls, { type } ) ).results ).toEqual( CATEGORIES.map( () => none ) );
		await php( CATEGORIES.map( ( category ) => [ 'wp_set_consent', category, 'allow' ] ) );
		expect( ( await php( calls, { type } ) ).results ).toEqual( CATEGORIES.map( () => allow ) );
		await php( CATEGORIES.map( ( category ) => [ 'wp_set_consent', category, 'deny' ] ) );
		expect( ( await php( calls, { type } ) ).results ).toEqual( CATEGORIES.map( () => deny ) );
	} );
}

test( 'a choice counts only for its own category', async ( { php } ) => {
	await php( [ [ 'wp_set_consent', 'statistics', 'allow' ] ] );
	expect( ( await php( CATEGORIES.map( has ), { type: 'optin' } ) ).results )
		.toEqual( CATEGORIES.map( ( category ) => category === 'statistics' ) );
} );

test( 'consent can be refused for one plugin', async ( { php } ) => {
	const { results } = await php( [
		[ 'wp_has_consent', 'marketing', 'other/other.php' ],
		[ 'wp_has_consent', 'marketing', 'refused/refused.php' ],
	] );
	expect( results ).toEqual( [ true, false ] );
} );

test( 'service consent goes before the category', async ( { php } ) => {
	const calls = [ [ 'wp_has_service_consent', 'Site Stats' ], [ 'wp_is_service_denied', 'Site Stats' ] ];
	const type = 'optin';
	expect( ( await php( calls, { type } ) ).results ).toEqual( [ false, false ] );
	await php( [ [ 'wp_set_consent', 'statistics', 'allow' ] ] );
	expect( ( await php( calls, { type } ) ).results ).toEqual( [ true, false ] );
	await php( [ [ 'wp_set_service_consent', 'Site Stats', false ] ] );
	expect( ( await php( calls, { type } ) ).results ).toEqual( [ false, true ] );
	await php( [ [ 'wp_set_service_consent', 'Site Stats', true ], [ 'wp_set_consent', 'statistics', 'deny' ] ] );
	expect( ( await php( calls, { type } ) ).results ).toEqual( [ true, false ] );
} );

test( 'a service uses its most private category, an unknown one uses marketing', async ( { php } ) => {
	await php( [ [ 'wp_set_consent', 'marketing', 'allow' ] ] );
	expect( ( await php( [
		[ 'wp_has_service_consent', 'maps' ],
		[ 'wp_has_service_consent', 'unknown' ],
		[ 'wp_has_service_consent', 'Site Stats' ],
	], { type: 'optin' } ) ).results ).toEqual( [ true, true, false ] );
} );

test( 'the service action fires only on a change', async ( { php } ) => {
	const call = [ [ 'wp_set_service_consent', 'maps', true ] ];
	expect( ( await php( call ) ).actions ).toEqual( [ [ 'maps', true ] ] );
	expect( ( await php( call ) ).actions ).toEqual( [] );
	expect( ( await php( [ [ 'wp_set_service_consent', 'maps', false ] ] ) ).actions ).toEqual( [ [ 'maps', false ] ] );
} );

test( 'service choices made in one request are all stored', async ( { php } ) => {
	const type = 'optin';
	const read = [ [ 'wp_has_service_consent', 'Site Stats' ], [ 'wp_is_service_denied', 'maps' ], [ 'wp_has_service_consent', 'earlier' ] ];
	await php( [ [ 'wp_set_service_consent', 'earlier', true ] ] );
	const { results, actions } = await php( [
		[ 'wp_set_service_consent', 'Site Stats', true ],
		[ 'wp_set_service_consent', 'maps', false ],
		...read,
	], { type } );
	// The new choices can be read from the next request on.
	expect( results.slice( 2 ) ).toEqual( [ false, false, true ] );
	expect( actions ).toEqual( [ [ 'Site Stats', true ], [ 'maps', false ] ] );
	expect( ( await php( read, { type } ) ).results ).toEqual( [ true, true, true ] );
} );

test( 'the service action compares with earlier calls in the same request', async ( { php } ) => {
	const allow = [ 'wp_set_service_consent', 'maps', true ];
	const deny = [ 'wp_set_service_consent', 'maps', false ];
	expect( ( await php( [ allow, allow ] ) ).actions ).toEqual( [ [ 'maps', true ] ] );
	expect( ( await php( [ deny, allow ] ) ).actions ).toEqual( [ [ 'maps', false ], [ 'maps', true ] ] );
} );

test( 'the category action fires only on a change', async ( { php } ) => {
	const set = async ( value ) => ( await php( [ [ 'wp_set_consent', 'marketing', value ] ] ) ).actions;
	expect( await set( 'allow' ) ).toEqual( [ [ 'marketing', 'allow' ] ] );
	expect( await set( 'allow' ) ).toEqual( [] );
	expect( await set( 'deny' ) ).toEqual( [ [ 'marketing', 'deny' ] ] );
} );

test( 'an invalid value keeps the stored choice', async ( { php, cookies } ) => {
	await php( [ [ 'wp_set_consent', 'marketing', 'deny' ] ] );
	expect( ( await php( [ [ 'wp_set_consent', 'marketing', 'invalid' ] ] ) ).actions ).toEqual( [] );
	expect( await cookies() ).toEqual( { wp_consent_marketing: 'deny' } );
} );

test( 'an unknown category counts as functional and gives a notice', async ( { php, cookies } ) => {
	const type = 'optin';
	const { wrong } = await php( [ [ 'wp_set_consent', 'statistic', 'allow' ], [ 'wp_add_cookie_info', 'a', 'b', 'statistic', 'c', 'd' ] ], { type } );
	expect( wrong ).toEqual( [ 'wp_set_consent', 'wp_add_cookie_info' ] );
	expect( await cookies() ).toEqual( { wp_consent_functional: 'allow' } );
	expect( await php( [ [ 'wp_has_consent', 'statistic' ] ], { type } ) ).toMatchObject( { results: [ true ], wrong: [ 'wp_has_consent' ] } );
	// Asking whether a category is valid is not wrong.
	expect( await php( [ [ 'wp_validate_consent_category', 'statistic' ], [ 'wp_has_consent', 'statistics' ] ], { type } ) )
		.toMatchObject( { results: [ 'functional', false ], wrong: [] } );
} );

test( 'validation', async ( { php } ) => {
	const { results } = await php( [
		[ 'wp_validate_consent_type', 'optin' ],
		[ 'wp_validate_consent_type', 'nope' ],
		[ 'wp_validate_consent_value', 'deny' ],
		[ 'wp_validate_consent_value', 'nope' ],
		[ 'wp_validate_consent_category', 'marketing' ],
		[ 'wp_validate_consent_category', 'nope' ],
		[ 'wp_validate_consent_service', '<b>maps</b>' ],
	] );
	expect( results ).toEqual( [ 'optin', '', 'deny', '', 'marketing', 'functional', 'maps' ] );
} );

test( 'cookie information', async ( { php } ) => {
	const { results: [ one, all ] } = await php( [ [ 'wp_get_cookie_info', '_stats' ], [ 'wp_get_cookie_info' ] ] );
	expect( one ).toMatchObject( {
		plugin_or_service: 'Site Stats', category: 'statistics', expires: 'Session', function: 'Count visits',
		collected_personal_data: '', member_cookie: false, administrator_cookie: false, type: 'HTTP', domain: 'http://localhost:8891',
	} );
	expect( Object.keys( all ) ).toEqual( [ '_map', '_map_ads', '_stats', '_admin' ] );
} );

test( 'configuration filters', async ( { php, context } ) => {
	await php( [ [ 'wp_set_consent', 'extra', 'maybe' ] ], { filters: {
		wp_consent_api_categories: [ 'functional', 'extra' ],
		wp_consent_api_values: [ 'maybe' ],
		wp_consent_api_cookie_prefix: 'custom',
	} } );
	expect( ( await context.cookies() ).map( ( { name, value } ) => [ name, value ] ) ).toEqual( [ [ 'custom_extra', 'maybe' ] ] );
	const { results } = await php( [ [ 'prefix' ], [ 'wp_validate_consent_type', 'other' ] ],
		{ filters: { wp_consent_api_cookie_prefix: 'custom', wp_consent_api_types: [ 'other' ] } } );
	expect( results ).toEqual( [ 'custom', 'other' ] );
} );

test( 'cookie lifetime', async ( { php, context } ) => {
	const days = async ( filters ) => {
		await php( [ [ 'wp_set_consent', 'marketing', 'allow' ] ], { filters } );
		const cookie = ( await context.cookies() ).find( ( { name } ) => name === 'wp_consent_marketing' );
		expect( cookie.path ).toBe( '/' );
		return Math.round( ( cookie.expires - ( Date.now() / 1000 ) ) / 86400 );
	};
	expect( await days( {} ) ).toBe( 30 );
	expect( await days( { wp_consent_api_cookie_expiration: 365 } ) ).toBe( 365 );
} );

test( 'cookies are Secure on HTTPS only', async ( { context } ) => {
	const wpca_calls = JSON.stringify( [ [ 'wp_set_consent', 'marketing', 'allow' ], [ 'wp_set_service_consent', 'maps', true ] ] );
	const secure = async ( params ) => {
		const response = await context.request.get( address( SINGLE, { wpca_calls, ...params } ) );
		return response.headersArray()
			.filter( ( { name, value } ) => name.toLowerCase() === 'set-cookie' && value.startsWith( 'wp_consent_' ) )
			.map( ( { value } ) => /;\s*secure/i.test( value ) );
	};
	expect( await secure( {} ) ).toEqual( [ false, false ] );
	expect( await secure( { wpca_https: 1 } ) ).toEqual( [ true, true ] );
} );
