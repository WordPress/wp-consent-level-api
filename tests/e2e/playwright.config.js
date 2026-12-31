const { defineConfig } = require( '@playwright/test' );

const server = ( name, port ) => ( {
	command: `php -S localhost:${ port } -t .wp/${ name } router.php`,
	url: `http://localhost:${ port }/`,
	stdout: 'ignore',
	stderr: 'ignore',
	reuseExistingServer: false,
} );

module.exports = defineConfig( {
	testDir: './specs',
	globalTeardown: './check-debug-log.js',
	forbidOnly: !! process.env.CI,
	// No retries: a test that passes the second time hides a problem.
	retries: 0,
	workers: 2,
	timeout: 20000,
	reporter: process.env.CI ? [ [ 'list' ], [ 'github' ] ] : 'list',
	use: { trace: 'retain-on-failure' },
	webServer: [ server( 'single', 8891 ), server( 'multi', 8892 ) ],
} );
