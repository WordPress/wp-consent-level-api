<?php
/**
 * Test helper, installed as a must-use plugin on the test sites only.
 *
 * Request parameters:
 * - wpca_filters: JSON object, hook name => value the filter returns.
 * - wpca_calls:   JSON list of [ function, arg, … ]. Calls the functions and
 *                 answers with { results, actions, wrong, deprecated } as JSON:
 *                 the fired change actions, the functions that were used wrongly,
 *                 and the old names that were used, as old name => new name.
 * - wpca_switch:  blog ID; the calls run inside switch_to_blog().
 * - wpca_personal: also registers a cookie with every optional parameter.
 * - wpca_display: shows notices on the page; the answer is not JSON.
 * - wpca_head:    [ 'property' or 'var', name ]: a banner script in the head that
 *                 sets a consent type before the API loads.
 * - wpca_https:   acts as a request over HTTPS.
 * - wpca_core:    acts as a WordPress version that has the API in core.
 *
 * @package wordpress/consent-api
 */

// phpcs:disable -- Test code, never part of a release.

function wpca_test_param( $name ) {
	return isset( $_GET[ $name ] ) ? json_decode( wp_unslash( $_GET[ $name ] ), true ) : array();
}

if ( ! empty( $_GET['wpca_https'] ) ) {
	$_SERVER['HTTPS'] = 'on';
}

// Must-use plugins load before the plugin, like core does.
if ( ! empty( $_GET['wpca_core'] ) ) {
	function wp_has_consent( $category, $requested_by = null ) {
		return 'core';
	}
	function wp_add_cookie_info() {}
}

add_action( 'wp_head', function () {
	$head = wpca_test_param( 'wpca_head' );
	if ( $head && preg_match( '/^wp_consent_(api_)?type$/', $head[1] ) ) {
		echo '<script>' . ( 'var' === $head[0] ? 'var ' : 'window.' ) . $head[1] . ' = "optin";</script>';
	}
} );

function wpca_test_config( $method ) {
	return WP_Consent_API::$config->$method();
}

function wpca_test_plugin_loaded() {
	return array( class_exists( 'WP_Consent_API' ), defined( 'WP_CONSENT_API_VERSION' ), function_exists( 'wp_set_consent' ) );
}

foreach ( wpca_test_param( 'wpca_filters' ) as $hook => $value ) {
	add_filter( $hook, function () use ( $value ) {
		return $value;
	} );
}

// Consent can be refused for one plugin, through $requested_by.
add_filter( 'wp_has_consent', function ( $has_consent, $category, $requested_by ) {
	return 'refused/refused.php' === $requested_by ? false : $has_consent;
}, 10, 3 );

// The comment tests post more often than a visitor would.
add_filter( 'comment_flood_filter', '__return_false', 99 );
add_filter( 'wp_is_comment_flood', '__return_false', 99 );

function wpca_test_site_health( $active_plugins, $network_plugins = array() ) {
	add_filter( 'pre_option_active_plugins', function () use ( $active_plugins ) {
		return $active_plugins;
	} );
	// WordPress stores these as plugin => activation time.
	add_filter( 'pre_site_option_active_sitewide_plugins', function () use ( $network_plugins ) {
		return array_fill_keys( $network_plugins, 1 );
	} );
	$tests = apply_filters( 'site_status_tests', array( 'direct' => array(), 'async' => array() ) );
	return call_user_func( $tests['direct']['wp-consent-api']['test'] );
}

// Tests read these notices from the response, so keep them out of debug.log.
$GLOBALS['wpca_test_wrong'] = array();
add_filter( 'doing_it_wrong_trigger_error', '__return_false' );
add_action( 'doing_it_wrong_run', function ( $function ) {
	$GLOBALS['wpca_test_wrong'][] = $function;
} );

$GLOBALS['wpca_test_deprecated'] = array();
foreach ( array( 'hook', 'function' ) as $type ) {
	add_filter( "deprecated_{$type}_trigger_error", '__return_false' );
	add_action( "deprecated_{$type}_run", function ( $old, $new ) {
		$GLOBALS['wpca_test_deprecated'][ $old ] = $new;
	}, 10, 2 );
}

add_action( 'init', function () {
	// The plugin is not active yet while the site is installed.
	if ( ! function_exists( 'wp_add_cookie_info' ) ) {
		return;
	}

	wp_add_cookie_info( '_map', 'maps', 'preferences', '1 day', 'Remember the zoom level' );
	wp_add_cookie_info( '_map_ads', 'maps', 'marketing', '1 year', 'Show ads' );
	wp_add_cookie_info( '_stats', 'Site Stats', 'statistics', 'Session', 'Count visits' );
	if ( ! empty( $_GET['wpca_personal'] ) ) {
		wp_add_cookie_info( '_personal', 'maps', 'marketing', 'Session', 'Test', 'IP address', true, true );
	}
	wp_add_cookie_info( '_admin', 'admin-tool', 'functional', 'Session', 'Admin only', '', false, true );

	$calls = wpca_test_param( 'wpca_calls' );
	if ( ! $calls ) {
		return;
	}

	if ( ! empty( $_GET['wpca_display'] ) ) {
		// Show notices on the page without a buffer, like a site with WP_DEBUG_DISPLAY.
		ini_set( 'display_errors', '1' );
		remove_all_filters( 'deprecated_hook_trigger_error' );
		remove_all_filters( 'doing_it_wrong_trigger_error' );
		while ( ob_get_level() ) {
			ob_end_clean();
		}
	}

	$actions = array();
	add_action( 'wp_consent_api_status_change_service', function ( $service, $consented ) use ( &$actions ) {
		$actions[] = array( $service, $consented );
	}, 10, 2 );

	add_action( 'wp_consent_api_status_change', function ( $category, $value ) use ( &$actions ) {
		$actions[] = array( $category, $value );
	}, 10, 2 );

	if ( ! empty( $_GET['wpca_switch'] ) ) {
		switch_to_blog( (int) $_GET['wpca_switch'] );
	}

	$results = array();
	foreach ( $calls as $call ) {
		$function = array_shift( $call );
		if ( 'prefix' === $function ) {
			$results[] = WP_Consent_API::$config->consent_cookie_prefix();
			continue;
		}
		if ( ! preg_match( '/^(wp_|consent_api_|wpca_test_)/', $function ) ) {
			wp_die( 'Function not allowed.' );
		}
		$results[] = call_user_func_array( $function, $call );
	}

	if ( ! empty( $_GET['wpca_display'] ) ) {
		exit( 'done' );
	}

	// The plugin gives its notices on shutdown; collect them for the response.
	foreach ( $GLOBALS['wp_filter']['shutdown']->callbacks[0] ?? array() as $callback ) {
		call_user_func( $callback['function'] );
	}
	remove_all_actions( 'shutdown', 0 );

	wp_send_json( array( 'results' => $results, 'actions' => $actions, 'wrong' => $GLOBALS['wpca_test_wrong'], 'deprecated' => (object) $GLOBALS['wpca_test_deprecated'] ) );
}, 20 );
