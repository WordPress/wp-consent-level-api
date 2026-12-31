const fs = require( 'fs' );
const path = require( 'path' );

/**
 * Fails the run when the plugin caused a PHP notice, warning or error.
 */
module.exports = () => {
	const lines = [ 'single', 'multi' ].flatMap( ( name ) => {
		const file = path.join( __dirname, '.wp', name, 'wp-content/debug.log' );
		return fs.existsSync( file ) ? fs.readFileSync( file, 'utf8' ).split( '\n' ) : [];
	} ).filter( ( line ) => /plugins\/wp-consent-api\/|PHP Fatal|_doing_it_wrong.*consent/.test( line ) );

	if ( lines.length ) {
		throw new Error( `PHP messages from the plugin:\n${ [ ...new Set( lines ) ].join( '\n' ) }` );
	}
};
