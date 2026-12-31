<?php
/**
 * Router for PHP's built-in server: serves files and sends the rest to
 * WordPress, with the rewrite rules of a subdirectory multisite.
 *
 * @package wordpress/consent-api
 */

// phpcs:disable -- Test code, runs before WordPress.

$root = $_SERVER['DOCUMENT_ROOT'];
$path = parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH );
$path = preg_replace( '#^/[_0-9a-z-]+(/(wp-(content|admin|includes).*|[^/]*\.php))$#', '$1', $path );

if ( '/' === $path || ! is_file( $root . $path ) ) {
	$path = '/index.php';
}

if ( '.php' !== substr( $path, -4 ) ) {
	$types = array( 'js' => 'text/javascript', 'css' => 'text/css' );
	$ext   = pathinfo( $path, PATHINFO_EXTENSION );
	header( 'Content-Type: ' . ( $types[ $ext ] ?? 'application/octet-stream' ) );
	readfile( $root . $path );
	return;
}

$_SERVER['SCRIPT_NAME']     = $path;
$_SERVER['PHP_SELF']        = $path;
$_SERVER['SCRIPT_FILENAME'] = $root . $path;
chdir( dirname( $root . $path ) );
require $root . $path;
