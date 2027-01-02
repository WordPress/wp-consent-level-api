const { test, expect, MULTI } = require( '../utils' );

const TWO = `${ MULTI }two/`;
const THREE = `${ MULTI }three/`;
const MAPPED = 'http://mapped.localhost:8892/';
const marketing = [ [ 'wp_has_consent', 'marketing' ] ];

test( 'cookie prefix per site', async ( { php, open, page } ) => {
	const prefix = async ( url, options ) => ( await php( [ [ 'prefix' ] ], { url, ...options } ) ).results[ 0 ];
	expect( [ await prefix( MULTI ), await prefix( TWO ), await prefix( THREE ) ] ).toEqual( [ 'wp_consent', 'wp_consent_2', 'wp_consent_3' ] );
	expect( await prefix( TWO, { filters: { wp_consent_cookie_prefix: 'wp_consent' } } ) ).toBe( 'wp_consent' );
	await open( { url: MAPPED } );
	expect( await page.evaluate( () => window.consent_api.cookie_prefix ) ).toBe( 'wp_consent' );
} );

test( 'a choice stays on its own site', async ( { open, page, php, cookies } ) => {
	const type = 'optin';
	await open( { url: TWO, type } );
	await page.evaluate( () => {
		window.wp_set_consent( 'marketing', 'allow' );
		window.wp_set_service_consent( 'Site Stats', true );
	} );
	expect( Object.keys( await cookies() ).sort() ).toEqual( [ 'wp_consent_2_consented_services', 'wp_consent_2_marketing' ] );
	for ( const [ url, expected ] of [ [ MULTI, false ], [ TWO, true ], [ THREE, false ] ] ) {
		expect( ( await php( [ ...marketing, [ 'wp_has_service_consent', 'Site Stats' ] ], { url, type } ) ).results ).toEqual( [ expected, expected ] );
		await open( { url, type } );
		expect( await page.evaluate( () => [ window.wp_has_consent( 'marketing' ), window.wp_has_service_consent( 'Site Stats' ) ] ) ).toEqual( [ expected, expected ] );
	}
} );

test( 'consent on the main site does not count on a subsite', async ( { php } ) => {
	await php( [ [ 'wp_set_consent', 'marketing', 'allow' ] ], { url: MULTI } );
	expect( ( await php( marketing, { url: MULTI, type: 'optin' } ) ).results ).toEqual( [ true ] );
	expect( ( await php( marketing, { url: TWO, type: 'optin' } ) ).results ).toEqual( [ false ] );
} );

test( 'switch_to_blog() keeps the choice of the requested site', async ( { php } ) => {
	await php( [ [ 'wp_set_consent', 'marketing', 'allow' ] ], { url: TWO } );
	expect( ( await php( [ [ 'prefix' ], ...marketing ], { url: TWO, type: 'optin', wpca_switch: 3 } ) ).results ).toEqual( [ 'wp_consent_2', true ] );
	expect( ( await php( [ [ 'prefix' ], ...marketing ], { url: MULTI, type: 'optin', wpca_switch: 2 } ) ).results ).toEqual( [ 'wp_consent', false ] );
} );

test( 'a denial from before 2.1.1 still counts until there is a new choice', async ( { setCookies, open, page, php } ) => {
	const type = 'optout';
	await setCookies( { wp_consent_marketing: 'deny', wp_consent_statistics: 'allow' } );
	const read = async () => {
		await open( { url: TWO, type } );
		return [ ( await php( marketing, { url: TWO, type } ) ).results[ 0 ], await page.evaluate( () => window.wp_has_consent( 'marketing' ) ) ];
	};
	expect( await read() ).toEqual( [ false, false ] );
	await page.evaluate( () => window.wp_set_consent( 'marketing', 'allow' ) );
	expect( await read() ).toEqual( [ true, true ] );
	// An earlier 'allow' may come from another site, so it never counts.
	expect( ( await php( [ [ 'wp_has_consent', 'statistics' ] ], { url: TWO, type: 'optin' } ) ).results ).toEqual( [ false ] );
	expect( await page.evaluate( () => {
		window.wp_consent_type = 'optin';
		return window.wp_has_consent( 'statistics' );
	} ) ).toBe( false );
} );

for ( const [ writer, value ] of [ [ 'PHP', encodeURIComponent( '{"maps":false,"Site Stats":true}' ) ], [ 'JavaScript', '{"maps":false,"Site Stats":true}' ] ] ) {
	test( `a service denial from before 2.1.1, stored by ${ writer }`, async ( { setCookies, open, page, php } ) => {
		await setCookies( { wp_consent_consented_services: value } );
		await open( { url: TWO, type: 'optout' } );
		expect( await page.evaluate( () => [ window.wp_has_service_consent( 'maps' ), window.wp_is_service_denied( 'maps' ) ] ) ).toEqual( [ false, true ] );
		expect( ( await php( [ [ 'wp_has_service_consent', 'maps' ], [ 'wp_is_service_denied', 'maps' ] ], { url: TWO, type: 'optout' } ) ).results ).toEqual( [ false, true ] );
		expect( ( await php( [ [ 'wp_has_service_consent', 'Site Stats' ] ], { url: TWO, type: 'optin' } ) ).results ).toEqual( [ false ] );
		await php( [ [ 'wp_set_consent', 'marketing', 'allow' ] ], { url: TWO } );
		expect( ( await php( [ [ 'wp_has_service_consent', 'maps' ] ], { url: TWO, type: 'optout' } ) ).results ).toEqual( [ true ] );
	} );
}

test( 'a damaged services cookie from before 2.1.1 does not break the functions', async ( { setCookies, open, page } ) => {
	await setCookies( { wp_consent_consented_services: '{"hasOwnProperty":1,"maps":false}' } );
	await open( { url: TWO, type: 'optout' } );
	expect( await page.evaluate( () => [ window.wp_is_service_denied( 'maps' ), window.wp_is_service_denied( 'unknown' ) ] ) ).toEqual( [ true, false ] );
} );

test( 'Site Health checks network-activated plugins', async ( { php } ) => {
	const health = async ( plugins, network, filters ) => ( await php( [ [ 'wpca_test_site_health', plugins, network ] ], { url: MULTI, filters } ) ).results[ 0 ];
	const own = 'wp-consent-api/wp-consent-api.php';
	expect( await health( [], [ own ] ) ).toMatchObject( { status: 'good', actions: '' } );
	expect( await health( [], [ own, 'a/a.php' ], { 'wp_consent_api_registered_a/a.php': true } ) ).toMatchObject( { status: 'good' } );
	const result = await health( [ 'a/a.php', 'b/b.php' ], [ own, 'b/b.php', 'c/c.php' ] );
	expect( result.status ).toBe( 'recommended' );
	expect( result.actions.match( /\w\/\w\.php/g ) ).toEqual( [ 'a/a.php', 'b/b.php', 'c/c.php' ] );
	expect( result.actions ).not.toContain( own );
} );
