<?php
/**
 * This file is part of WP Consent API.
 *
 * Copyright 2020 Rogier Lankhorst and the WordPress Core Privacy team.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see https://www.gnu.org/licenses/.
 *
 * @package wordpress/consent-api
 * @license http://www.gnu.org/licenses/gpl-2.0.html
 */

// Check that the file is not accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	die( 'We\'re sorry, but you can not directly access this file.' );
}

/**
 * Enqueues scripts for the API for the site frontend.
 *
 * We need to ensure this script fires in correct order:
 * 1) all plugins, themes, etc
 * 2) this script
 * 3) consent management script
 *
 * This way we can ensure that plugins can use the JavaScript hooks
 * Consent management plugin should declare dependency on API js
 * API js should load as last, so we give a very high priority.
 *
 * @return void
 */
function wp_consent_api_enqueue_assets(): void {
	$minified = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';
	wp_enqueue_script( 'wp-consent-api', WP_CONSENT_API_URL . "assets/js/wp-consent-api$minified.js", array(), WP_CONSENT_API_VERSION, true );

	// We can pass a default or static consent type to the javascript.
	$consent_type = wp_get_consent_type();

	// When the consenttype (optin or optout) can be set dynamically, we can tell
	// plugins to wait in the javascript until the consenttype has been determined.
	$waitfor_consent_hook = apply_filters( 'wp_consent_api_waitfor_consent_hook', false );

	// The cookie expiration for the front-end consent cookies.
	$expiration = wp_consent_api_cookie_expiration();
	$prefix     = WP_Consent_API::$config->consent_cookie_prefix();

	wp_localize_script(
		'wp-consent-api',
		'consent_api',
		array(
			'consent_type'         => $consent_type,
			'waitfor_consent_hook' => $waitfor_consent_hook,
			'cookie_expiration'    => $expiration,
			'cookie_prefix'        => $prefix,
			'legacy_cookie_prefix' => WP_Consent_API::$config->legacy_cookie_prefix(),
			'services'             => WP_Consent_API::$cookie_info->get_service_info(),
			'debug'                => defined( 'WP_DEBUG' ) && WP_DEBUG,
		)
	);
}
add_action( 'wp_enqueue_scripts', 'wp_consent_api_enqueue_assets', PHP_INT_MAX - 100 );

/**
 * Enqueue style for back-end  to show wp-consent-api unregister plugins list in a better style in site health check page.
 *
 * @param string $hook Hook name.
 */
function wp_consent_api_enqueue_admin_assets( $hook ): void {
	if ( 'site-health.php' !== $hook ) {
		return;
	}

	wp_enqueue_style( 'wp-consent-api-css', WP_CONSENT_API_URL . 'assets/css/wp-consent-api.css', array(), WP_CONSENT_API_VERSION );
}
add_action( 'admin_enqueue_scripts', 'wp_consent_api_enqueue_admin_assets' );

/**
 * Validates consent type.
 *
 * @since 1.0.0
 *
 * @param string $consent_type A consent type.
 *
 * @return string The validated consent type, or `false`.
 */
function wp_validate_consent_type( string $consent_type ): string { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	if ( in_array( $consent_type, WP_Consent_API::$config->consent_types(), true ) ) {
		return $consent_type;
	}

	return '';
}

/**
 * Validates consent value.
 *
 * @since 1.0.0
 *
 * @param string $value A consent value.
 *
 * @return string The validated consent type, or false.
 */
function wp_validate_consent_value( string $value ): string { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	if ( in_array( $value, WP_Consent_API::$config->consent_values(), true ) ) {
		return $value;
	}
	return '';
}

/**
 * Validates consent category.
 *
 * @param string $category A consent category.
 *
 * @return string The validated category, default functional
 * @since 1.0.0
 */
function wp_validate_consent_category( string $category ): string { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	if ( in_array( $category, WP_Consent_API::$config->consent_categories(), true ) ) {
		return $category;
	}

	return 'functional';
}

/**
 * Gives developers a notice at the end of the request.
 *
 * A notice that is shown on the page counts as output, and a consent cookie
 * can't be set after output. An earlier notice could lose a visitor's choice.
 *
 * @since 2.2.0
 *
 * @param string   $id     Identifies the notice; each notice is given once per request.
 * @param callable $notice Gives the notice.
 *
 * @return void
 */
function wp_consent_api_add_notice( string $id, callable $notice ): void {
	static $added = array();

	if ( isset( $added[ $id ] ) ) {
		return;
	}

	$added[ $id ] = true;
	add_action( 'shutdown', $notice, 0 );
}

/**
 * Applies a filter that has a new name, and tells developers about the new name.
 *
 * Does the same as apply_filters_deprecated(), but with the notice at the end of the request.
 *
 * @since 2.2.0
 *
 * @param string $old_name The old name of the filter.
 * @param mixed  $value    The value to filter; every filter has its own type.
 * @param string $new_name The new name of the filter.
 *
 * @return mixed The filtered value.
 */
function wp_consent_api_apply_old_filter( string $old_name, $value, string $new_name ) {
	if ( ! has_filter( $old_name ) ) {
		return $value;
	}

	wp_consent_api_add_notice(
		$old_name,
		static function () use ( $old_name, $new_name ) {
			_deprecated_hook( esc_html( $old_name ), 'WP Consent API 2.2.0', esc_html( $new_name ) );
		}
	);

	return apply_filters( $old_name, $value ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.DynamicHooknameFound -- The name of an existing filter of this plugin.
}

/**
 * Validates a consent category that a plugin passed on, and warns the developer if it is unknown.
 *
 * @since 2.2.0
 *
 * @param string $category      A consent category.
 * @param string $function_name The function that received the category.
 *
 * @return string The validated category, default functional
 */
function wp_consent_api_check_category( string $category, string $function_name ): string {
	$validated = wp_validate_consent_category( $category );

	if ( $validated !== $category ) {
		wp_consent_api_add_notice(
			$function_name . $category,
			static function () use ( $category, $function_name ) {
				_doing_it_wrong(
					esc_html( $function_name ),
					sprintf(
						/* translators: %s: the name of a consent category. */
						esc_html__( 'The consent category "%s" does not exist. The category "functional" is used instead.', 'wp-consent-api' ),
						esc_html( $category )
					),
					'WP Consent API 2.2.0'
				);
			}
		);
	}

	return $validated;
}

/**
 * Validates consent service.
 * On wide adoption this should validate strictly against registered services. Right now, we fallback to a default sanitizer.
 *
 * @param string $service A consent service.
 *
 * @return string The validated service
 * @since 1.0.8
 */
function wp_validate_consent_service( string $service ): string { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	// check if this service is listed in the registered services list.
	$services = WP_Consent_API::$cookie_info->get_services();
	if ( in_array( $service, $services, true ) ) {
		return $service;
	}

	// as not all services will be registered yet, we'll sanitize loosely currently.
	return sanitize_text_field( $service );
}

/**
 * Retrieves active consent type.
 *
 * @since 1.0.0
 *
 * @return string
 */
function wp_get_consent_type(): string { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	return apply_filters( 'wp_get_consent_type', '' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
}

/**
 * Filterable, to allow for use in combination with consent_type
 * return value of wp_consent$level cookie (false, deny or allow)
 *
 * @since 1.0.0
 *
 * @param string  $category     The consent category.
 * @param ?string $requested_by Plugin name e.g. complianz-gdpr/complianz-gdpr.php. This can be used to disable consent for a plugin specifically.
 *
 * @return bool
 */
function wp_has_consent( string $category, ?string $requested_by = null ): bool { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	$consent_type = wp_get_consent_type();
	$category     = wp_consent_api_check_category( $category, __FUNCTION__ );
	$prefix       = WP_Consent_API::$config->consent_cookie_prefix();
	$cookie_name  = "{$prefix}_{$category}";

	if ( ! $consent_type ) {
		// If consent_type is not set, there's no consent management, we should
		// return true to activate all cookies.
		$has_consent = true;
	} elseif ( strpos( $consent_type, 'optout' ) !== false && ( ! isset( $_COOKIE[ $cookie_name ] ) ) ) {
		// If it's opt out and no cookie is set or it's false, we should also return true,
		// unless the visitor denied this category before the site got its own prefix.
		$has_consent = ! wp_consent_api_has_legacy_denial( $category );
	} elseif ( isset( $_COOKIE[ $cookie_name ] ) && 'allow' === $_COOKIE[ $cookie_name ] ) {
		// All other situations, return only true if value is allow.
		$has_consent = true;
	} else {
		$has_consent = false;
	}

	return apply_filters( 'wp_has_consent', $has_consent, $category, $requested_by ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
}

/**
 * Check if a category was denied under the shared cookie prefix.
 *
 * A subdirectory multisite site got its own cookie prefix in 2.1.1. Only a
 * denial is taken over: an 'allow' may have been given on another site.
 *
 * @since 2.1.1
 *
 * @param string $category The consent category.
 *
 * @return bool
 */
function wp_consent_api_has_legacy_denial( string $category ): bool {
	$legacy_prefix = WP_Consent_API::$config->legacy_cookie_prefix();
	if ( '' === $legacy_prefix ) {
		return false;
	}

	$cookie_name = "{$legacy_prefix}_{$category}";

	return isset( $_COOKIE[ $cookie_name ] ) && 'deny' === $_COOKIE[ $cookie_name ];
}

/**
 * Check if a service was denied under the shared cookie prefix.
 *
 * A choice made on this site for the category of the service is newer, so it
 * replaces the old denial.
 *
 * @since 2.1.1
 *
 * @param string $service The service name.
 *
 * @return bool
 */
function wp_consent_api_has_legacy_service_denial( string $service ): bool {
	$legacy_prefix = WP_Consent_API::$config->legacy_cookie_prefix();
	if ( '' === $legacy_prefix || ! isset( $_COOKIE[ "{$legacy_prefix}_consented_services" ] ) ) {
		return false;
	}

	$prefix   = WP_Consent_API::$config->consent_cookie_prefix();
	$category = WP_Consent_API::$cookie_info->get_service_category( $service );
	if ( isset( $_COOKIE[ "{$prefix}_{$category}" ] ) ) {
		return false;
	}

	$services = json_decode( sanitize_text_field( wp_unslash( $_COOKIE[ "{$legacy_prefix}_consented_services" ] ) ), true );

	return is_array( $services ) && isset( $services[ $service ] ) && ! $services[ $service ];
}

/**
 * Check if a specific service has consent
 *
 * @since 1.0.8
 *
 * @param string  $service      The service name.
 * @param ?string $requested_by Plugin name e.g. complianz-gdpr/complianz-gdpr.php. This can be used to disable consent for a plugin specifically.
 *
 * @return bool
 */
function wp_has_service_consent( string $service, ?string $requested_by = null ): bool { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	$service = wp_validate_consent_service( $service );

	// If service is not valid, return false.
	if ( empty( $service ) ) {
		return false;
	}

	$prefix      = WP_Consent_API::$config->consent_cookie_prefix();
	$cookie_name = "{$prefix}_consented_services";

	// Check if it's in the consented services cookie.
	$consented_services = array();
	if ( isset( $_COOKIE[ $cookie_name ] ) ) {
		$consented_services_json = sanitize_text_field( wp_unslash( $_COOKIE[ $cookie_name ] ) );
		$consented_services      = json_decode( $consented_services_json, true );

		if ( ! is_array( $consented_services ) ) {
			$consented_services = array();
		}
	}

	if ( ! isset( $consented_services[ $service ] ) ) {
		if ( ! wp_consent_api_has_legacy_service_denial( $service ) ) {
			// Default to the category.
			$category = WP_Consent_API::$cookie_info->get_service_category( $service );
			return wp_has_consent( $category, $requested_by );
		}

		$consented_services[ $service ] = false;
	}

	$has_consent = (bool) $consented_services[ $service ];

	return apply_filters( 'wp_has_service_consent', $has_consent, $service, $requested_by ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
}

/**
 * Check if a specific service is denied
 *
 * @since 1.0.8
 *
 * @param string  $service      The service name.
 * @param ?string $requested_by Plugin name e.g. complianz-gdpr/complianz-gdpr.php. This can be used to disable consent for a plugin specifically.
 *
 * @return bool
 */
function wp_is_service_denied( string $service, ?string $requested_by = null ): bool { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	$service = wp_validate_consent_service( $service );

	// If service is not valid, return false.
	if ( empty( $service ) ) {
		return false;
	}

	$prefix      = WP_Consent_API::$config->consent_cookie_prefix();
	$cookie_name = "{$prefix}_consented_services";

	// Check if it's in the consented services cookie.
	$consented_services = array();
	if ( isset( $_COOKIE[ $cookie_name ] ) ) {
		$consented_services_json = sanitize_text_field( wp_unslash( $_COOKIE[ $cookie_name ] ) );
		$consented_services      = json_decode( $consented_services_json, true );

		if ( ! is_array( $consented_services ) ) {
			$consented_services = array();
		}
	}

	if ( ! isset( $consented_services[ $service ] ) ) {
		if ( ! wp_consent_api_has_legacy_service_denial( $service ) ) {
			return false;
		}

		$consented_services[ $service ] = false;
	}

	$is_denied = ! (bool) $consented_services[ $service ];

	return apply_filters( 'wp_is_service_denied', $is_denied, $service, $requested_by ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
}

/**
 * Set consent for a specific service
 *
 * @since 1.0.8
 *
 * @param string $service   The service name.
 * @param bool   $consented Whether consent is given (true) or denied (false).
 *
 * @return void
 */
function wp_set_service_consent( string $service, bool $consented ): void { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	// Choices made in this request, per cookie. $_COOKIE does not have them yet.
	static $new_choices = array();

	$service = wp_validate_consent_service( $service );

	// If service is not valid, bail.
	if ( empty( $service ) ) {
		return;
	}

	$prefix      = WP_Consent_API::$config->consent_cookie_prefix();
	$cookie_name = "{$prefix}_consented_services";
	$expiration  = wp_consent_api_cookie_expiration() * DAY_IN_SECONDS;

	// Get existing services.
	$consented_services = array();
	if ( isset( $_COOKIE[ $cookie_name ] ) ) {
		$consented_services_json = sanitize_text_field( wp_unslash( $_COOKIE[ $cookie_name ] ) );
		$consented_services      = json_decode( $consented_services_json, true );

		if ( ! is_array( $consented_services ) ) {
			$consented_services = array();
		}
	}

	$consented_services = array_replace( $consented_services, $new_choices[ $cookie_name ] ?? array() );

	$previous_value                 = $consented_services[ $service ] ?? null;
	$consented                      = (bool) $consented;
	$consented_services[ $service ] = $consented;

	$new_choices[ $cookie_name ][ $service ] = $consented;

	setcookie( $cookie_name, wp_json_encode( $consented_services ), time() + $expiration, '/' );

	// Don't trigger event if nothing changed.
	if ( $previous_value === $consented ) {
		return;
	}

	do_action( 'wp_consent_api_status_change_service', $service, $consented ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
}

/**
 * Retrieves cookie expiration.
 *
 * @return int Expiration in days.
 */
function wp_consent_api_cookie_expiration(): int { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	return apply_filters( 'wp_consent_api_cookie_expiration', WP_Consent_API::$config->cookie_expiration_days() );
}

/**
 * Set accepted consent category.
 *
 * @since 1.0.0
 * @since 2.2.0 An invalid value is ignored, and a change fires 'wp_consent_api_status_change'.
 *
 * @param string $category The consent category.
 * @param string $value    The value (either 'allow' or 'deny').
 *
 * @return void
 */
function wp_set_consent( string $category, string $value ): void { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	// Choices made in this request, per cookie. $_COOKIE does not have them yet.
	static $new_choices = array();

	$value = apply_filters( 'wp_set_consent_value', $value ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.

	$category = wp_consent_api_check_category( $category, __FUNCTION__ );
	$value    = wp_validate_consent_value( $value );

	// If the value is not valid, bail. The stored choice stays as it is.
	if ( '' === $value ) {
		return;
	}

	$expiration     = wp_consent_api_cookie_expiration() * DAY_IN_SECONDS;
	$prefix         = WP_Consent_API::$config->consent_cookie_prefix();
	$cookie_name    = "{$prefix}_{$category}";
	$previous_value = $new_choices[ $cookie_name ] ?? ( isset( $_COOKIE[ $cookie_name ] ) ? sanitize_text_field( wp_unslash( $_COOKIE[ $cookie_name ] ) ) : '' );

	setcookie( $cookie_name, $value, time() + $expiration, '/' );

	// Don't trigger event if nothing changed.
	if ( $previous_value === $value ) {
		return;
	}

	$new_choices[ $cookie_name ] = $value;

	/**
	 * Fires when the choice for a consent category changed in PHP.
	 *
	 * @since 2.2.0
	 *
	 * @param string $category The consent category.
	 * @param string $value    The new value, 'allow' or 'deny'.
	 */
	do_action( 'wp_consent_api_status_change', $category, $value );
}

/**
 * Check if a plugin is registered for the WP Consent API.
 *
 * @since 2.2.0
 *
 * @param string $plugin The plugin basename.
 *
 * @return bool $registered
 */
function wp_consent_api_registered( $plugin ) {
	// We consider this plugin to comply ;).
	if ( strpos( $plugin, 'wp-consent-api.php' ) !== false ) {
		return true;
	}

	return apply_filters( "wp_consent_api_registered_{$plugin}", false );
}

/**
 * Check if a plugin is registered for the WP Consent API.
 *
 * @since 1.0.0
 * @deprecated 2.2.0 Use wp_consent_api_registered().
 *
 * @param string $plugin The plugin basename.
 *
 * @return bool $registered
 */
function consent_api_registered( $plugin ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Kept for plugins that use the old name.
	wp_consent_api_add_notice(
		__FUNCTION__,
		static function () {
			_deprecated_function( 'consent_api_registered', 'WP Consent API 2.2.0', 'wp_consent_api_registered()' );
		}
	);

	return wp_consent_api_registered( $plugin );
}

/**
 * Wrapper function for the registration of a cookie with WordPress.
 *
 * @param string $name                    The name of the cookie.
 * @param string $plugin_or_service       Plugin or service that sets cookie (e.g. Google Maps).
 * @param string $category                One of 'functional', 'preferences', 'statistics-anonymous', 'statistics', or 'marketing'.
 * @param string $expires                 Time until the cookie expires.
 * @param string $cookie_function                What the cookie is meant to do (e.g. 'Store a unique User ID').
 * @param string $collected_personal_data Type of personal data that is collected. If no personal data is collected, set to false.
 * @param bool   $member_cookie           Whether the cookie is relevant for members of the site only.
 * @param bool   $administrator_cookie    Whether the cookie is relevant for administrators only.
 * @param string $type                    One of 'HTTP', 'LOCALSTORAGE', or 'API'.
 * @param string $domain             Optional. Domain on which the cookie is set. Defaults to the current site URL.
 */
function wp_add_cookie_info( string $name, string $plugin_or_service, string $category, string $expires, string $cookie_function, string $collected_personal_data = '', bool $member_cookie = false, bool $administrator_cookie = false, string $type = 'HTTP', string $domain = '' ): void { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	WP_Consent_API::$cookie_info->add_cookie_info( $name, $plugin_or_service, $category, $expires, $cookie_function, $collected_personal_data, $member_cookie, $administrator_cookie, $type, $domain );
}

/**
 * Wrapper function to get cookie info for one specific cookie, or for all cookies registered.
 *
 * @param string|bool $name Optional. The cookie name. Default false, which returns all cookies.
 *
 * @return array
 */
function wp_get_cookie_info( $name = false ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- This is intended for Core.
	return WP_Consent_API::$cookie_info->get_cookie_info( $name );
}
