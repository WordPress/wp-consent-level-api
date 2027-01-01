const { test, expect, SINGLE, address } = require( '../utils' );

for ( const [ choice, stored ] of [ [ 'allow', true ], [ 'deny', false ] ] ) {
	test( `comment cookies with preferences "${ choice }"`, async ( { context, php } ) => {
		await php( [ [ 'wp_set_consent', 'preferences', choice ] ] );
		const response = await context.request.post( address( `${ SINGLE }wp-comments-post.php`, { type: 'optin' } ), {
			// The checkbox of core is sent along and must not decide.
			form: { author: 'Visitor', email: 'visitor@example.test', comment: `${ choice } ${ Date.now() }`, comment_post_ID: 1, comment_parent: 0, 'wp-comment-cookies-consent': 'yes' },
			maxRedirects: 0,
		} );
		// The redirect shows that the comment itself was accepted.
		expect( response.status() ).toBe( 302 );
		const names = ( await context.cookies() ).map( ( { name } ) => name ).filter( ( name ) => name.startsWith( 'comment_author_' ) );
		expect( names.length > 0 ).toBe( stored );
	} );
}

test( 'the cookie checkbox is removed from the comment form', async ( { page } ) => {
	await page.goto( `${ SINGLE }?p=1` );
	await expect( page.locator( '#commentform' ) ).toHaveCount( 1 );
	await expect( page.locator( '#commentform input[name="email"]' ) ).toHaveCount( 1 );
	await expect( page.locator( 'input[name="wp-comment-cookies-consent"]' ) ).toHaveCount( 0 );
} );

test( 'the plugin does nothing when core has the API', async ( { php, page, open } ) => {
	const calls = [ [ 'wp_has_consent', 'marketing' ], [ 'wpca_test_plugin_loaded' ] ];
	expect( ( await php( calls, { wpca_core: 1 } ) ).results ).toEqual( [ 'core', [ false, false, false ] ] );
	expect( ( await php( calls ) ).results ).toEqual( [ true, [ true, true, true ] ] );
	await open( { wpca_core: 1 } );
	await expect( page.locator( 'body' ) ).not.toBeEmpty();
	await expect( page.locator( 'script[src*="wp-consent-api"]' ) ).toHaveCount( 0 );
} );

test( 'Site Health lists plugins without support', async ( { php } ) => {
	const health = async ( plugins, filters ) => ( await php( [ [ 'wpca_test_site_health', plugins ] ], { filters } ) ).results[ 0 ];
	const own = 'wp-consent-api/wp-consent-api.php';
	expect( await health( [ own ] ) ).toMatchObject( { status: 'good', actions: '' } );
	expect( await health( [ own, 'a/a.php' ], { 'wp_consent_api_registered_a/a.php': true } ) ).toMatchObject( { status: 'good' } );
	const result = await health( [ own, 'a/a.php', 'b/<img>.php', 'hello.php' ] );
	expect( result.status ).toBe( 'recommended' );
	// The name, or the file when the plugin is not found.
	expect( result.actions ).toContain( '<li>Hello Dolly</li>' );
	expect( result.actions ).toContain( '<li>a/a.php</li>' );
	expect( result.actions ).toContain( 'b/&lt;img&gt;.php' );
	expect( result.actions ).not.toContain( own );
} );
