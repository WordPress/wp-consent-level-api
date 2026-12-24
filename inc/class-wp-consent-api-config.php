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
			return apply_filters(
				'wp_consent_types',
				array(
					'optin',
					'optout',
				)
			);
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
		 * 'wp_consent_cookie_prefix' filter.
		 *
		 * @since 1.0.2
		 * @since 2.1.1 The default prefix is site-specific on subdirectory multisite sites.
		 *
		 * @return string
		 */
		public function consent_cookie_prefix(): string {
			$prefix = 'wp_consent';

			if ( is_multisite() && ! is_main_site() ) {
				$site = get_site();
				if ( $site instanceof WP_Site && '/' !== $site->path ) {
					$prefix = 'wp_consent_' . get_current_blog_id();
				}
			}

			return apply_filters(
				'wp_consent_cookie_prefix',
				$prefix
			);
		}

		/**
		 * Get default filterable list of active consent categories.
		 *
		 * @since 1.0.0
		 *
		 * @return array
		 */
		public function consent_categories(): array {
			return apply_filters(
				'wp_consent_categories',
				array(
					'functional',
					'preferences',
					'statistics',
					'statistics-anonymous',
					'marketing',
				)
			);
		}

		/**
		 * Get default filterable list of possible consent values.
		 *
		 * @since 1.0.0
		 *
		 * @return array $consent_values
		 */
		public function consent_values(): array {
			return apply_filters(
				'wp_consent_values',
				array(
					'allow',
					'deny',
				)
			);
		}

		/**
		 * Get default filterable cookie expiration.
		 *
		 * @since 1.0.0
		 *
		 * @return int Cookie expiration in days.
		 */
		public function cookie_expiration_days(): int {
			return apply_filters( 'wp_cookie_expiration', 30 ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- This is intended for Core.
		}
	}
}
