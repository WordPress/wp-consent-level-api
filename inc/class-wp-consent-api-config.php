<?php // phpcs:ignore -- Ignore the missing class- prefix from file & "\r\n" notice for some machines.

// Check that the file is not accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	die( 'We\'re sorry, but you can not directly access this file.' );
}

if ( ! class_exists( 'WP_Consent_API_Config' ) ) {
	/**
	 * WP_Consent_API_Config definition.
	 *
	 * @since 1.0.0
	 */
	class WP_Consent_API_Config {
		/**
		 * Instance.
		 *
		 * @since 1.0.0
		 *
		 * @var WP_Consent_API_Config|null
		 */
		private static $instance;

		/**
		 * Constructor.
		 *
		 * @since 1.0.0
		 *
		 * @return void
		 */
		public function __construct() {
			if ( isset( self::$instance ) ) {
				// translators: %s the name of the PHP Class used.
				wp_die( esc_html( sprintf( __( '%s is a singleton class and you cannot create a second instance.', 'wp-consent-api' ), get_class( $this ) ) ) );
			}

			self::$instance = $this;
		}

		/**
		 * Get default filterable list of active consent types.
		 *
		 * @since 1.0.0
		 *
		 * @return array
		 */
		public function consent_types(): array {
			$types = array(
				'optin',
				'optout',
			);
			$types = wp_consent_api_apply_old_filter( 'wp_consent_types', $types, 'wp_consent_api_types' );

			return apply_filters( 'wp_consent_api_types', $types );
		}

		/**
		 * Get default filterable cookie prefix.
		 *
		 * The consent cookies are set on path '/'. On a subdirectory multisite
		 * all sites share one domain, so a shared cookie name would apply a
		 * choice made on one site to every other site. Sites that are not the
		 * main site and have a path other than '/' therefore get the prefix
		 * 'wp_consent_{blog_id}'. Single sites, the main site, subdomain sites
		 * and mapped domains keep 'wp_consent'. A network that wants one
		 * consent for all sites can return 'wp_consent' from the
		 * 'wp_consent_api_cookie_prefix' filter.
		 *
		 * The prefix belongs to the site the visitor requested, so it does not
		 * change inside switch_to_blog().
		 *
		 * @since 1.0.2
		 * @since 2.1.1 The default prefix is site-specific on subdirectory multisite sites.
		 *
		 * @return string
		 */
		public function consent_cookie_prefix(): string {
			$prefix = wp_consent_api_apply_old_filter( 'wp_consent_cookie_prefix', $this->default_cookie_prefix(), 'wp_consent_api_cookie_prefix' );

			return apply_filters( 'wp_consent_api_cookie_prefix', $prefix );
		}

		/**
		 * Get the prefix that this site used before it got a site-specific one.
		 *
		 * Used to keep honoring a denial that was stored before 2.1.1.
		 *
		 * @since 2.1.1
		 *
		 * @return string The shared prefix, or an empty string if this site does not use the site-specific default prefix.
		 */
		public function legacy_cookie_prefix(): string {
			$default_prefix = $this->default_cookie_prefix();

			if ( 'wp_consent' === $default_prefix || $this->consent_cookie_prefix() !== $default_prefix ) {
				return '';
			}

			return 'wp_consent';
		}

		/**
		 * Get the cookie prefix for the requested site, before filtering.
		 *
		 * @since 2.1.1
		 *
		 * @return string
		 */
		private function default_cookie_prefix(): string {
			if ( ! is_multisite() ) {
				return 'wp_consent';
			}

			$site_id = $this->requested_site_id();
			$site    = get_site( $site_id );
			if ( is_main_site( $site_id ) || ! $site instanceof WP_Site || '/' === $site->path ) {
				return 'wp_consent';
			}

			return 'wp_consent_' . $site_id;
		}

		/**
		 * Get the ID of the site the visitor requested, also inside switch_to_blog().
		 *
		 * @since 2.1.1
		 *
		 * @return int
		 */
		private function requested_site_id(): int {
			// The first entry of the stack is the site that was active before the first switch.
			if ( ms_is_switched() && ! empty( $GLOBALS['_wp_switched_stack'] ) ) {
				return (int) reset( $GLOBALS['_wp_switched_stack'] );
			}

			return get_current_blog_id();
		}

		/**
		 * Get default filterable list of active consent categories.
		 *
		 * @since 1.0.0
		 *
		 * @return array
		 */
		public function consent_categories(): array {
			$categories = array(
				'functional',
				'preferences',
				'statistics',
				'statistics-anonymous',
				'marketing',
			);
			$categories = wp_consent_api_apply_old_filter( 'wp_consent_categories', $categories, 'wp_consent_api_categories' );

			return apply_filters( 'wp_consent_api_categories', $categories );
		}

		/**
		 * Get default filterable list of possible consent values.
		 *
		 * @since 1.0.0
		 *
		 * @return array $consent_values
		 */
		public function consent_values(): array {
			$values = array(
				'allow',
				'deny',
			);
			$values = wp_consent_api_apply_old_filter( 'wp_consent_values', $values, 'wp_consent_api_values' );

			return apply_filters( 'wp_consent_api_values', $values );
		}

		/**
		 * Get default cookie expiration. Use the filter 'wp_consent_api_cookie_expiration' to change it.
		 *
		 * @since 1.0.0
		 *
		 * @return int Cookie expiration in days.
		 */
		public function cookie_expiration_days(): int {
			return wp_consent_api_apply_old_filter( 'wp_cookie_expiration', 30, 'wp_consent_api_cookie_expiration' );
		}
	}
}
