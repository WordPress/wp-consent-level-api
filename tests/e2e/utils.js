const base = require( '@playwright/test' );

const SINGLE = 'http://localhost:8891/';
const MULTI = 'http://localhost:8892/';
const CATEGORIES = [ 'functional', 'preferences', 'statistics-anonymous', 'statistics', 'marketing' ];

/** Builds the address of a page with filters for the helper plugin. */
const address = ( url, { type, filters = {}, ...params } = {} ) => {
	const all = type === undefined ? filters : { wp_get_consent_type: type, ...filters };
	return `${ url }?${ new URLSearchParams( { wpca_filters: JSON.stringify( all ), ...params } ) }`;
};

const test = base.test.extend( {
	/** Calls plugin functions in PHP, with the cookies of the visitor. */
	php: async ( { context }, use ) => {
		await use( async ( calls, { url = SINGLE, ...options } = {} ) => {
			const response = await context.request.get( address( url, { ...options, wpca_calls: JSON.stringify( calls ) } ) );
			base.expect( response.status() ).toBe( 200 );
			return response.json();
		} );
	},
	/** Opens a page and fails the test on a JavaScript error. */
	open: async ( { page }, use ) => {
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		await use( ( { url = SINGLE, ...options } = {} ) => page.goto( address( url, options ) ) );
		base.expect( errors ).toEqual( [] );
	},
	/** The consent cookies as { name: value }. */
	cookies: async ( { context }, use ) => {
		await use( async () => Object.fromEntries( ( await context.cookies() )
			.filter( ( { name } ) => name.startsWith( 'wp_consent' ) )
			.map( ( { name, value } ) => [ name, value ] ) ) );
	},
	/** Sets cookies as an earlier visit would have left them. */
	setCookies: async ( { context }, use ) => {
		await use( ( values ) => context.addCookies( Object.entries( values )
			.map( ( [ name, value ] ) => ( { name, value, domain: 'localhost', path: '/' } ) ) ) );
	},
} );

module.exports = { test, expect: base.expect, SINGLE, MULTI, CATEGORIES, address };
