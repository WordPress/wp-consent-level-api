=== WP Consent API ===
Contributors: wordpressdotorg, RogierLankhorst, xkon, aurooba, mujuonly, phpgeekdk, paapst, aahulsebos, pputzer, markwolters, szepeviktor, sjinks, jdbg
Tags: consent, privacy, cookies, api, compliance
Requires at least: 5.0
License: GPL2
License URI: http://www.gnu.org/licenses/gpl-2.0.html
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 2.2.0

Simple Consent API to read and register the current consent category.

== Description ==
WP Consent API is a plugin that standardizes the communication of accepted consent categories between plugins. It requires a cookie banner plugin and, at least, one other plugin that supports the WP Consent API.

With this plugin, all supporting plugins can use the same set of methods to read and register the current consent category, allowing consent management plugins and other plugins to work together, improving compliance with privacy laws.

WARNING: the plugin itself will not handle consent. It will show you how many plugins you have without Consent API support and will improve compliance on your site by ensuring smooth communication between cookie banner plugins and plugins that set cookies or track user data.

= What problem does this plugin solve? =
Currently, it is possible for a consent management plugin to block third-party services like Facebook, Google Maps, Twitter, etc. But if a WordPress plugin places a PHP cookie, a consent management plugin cannot prevent this.

Secondly, some plugins integrate the tracking code on the clientside in javascript files that, when blocked, break the site.

Or, if such a plugin's javascript is minified, causing the URL to be unrecognizable and won't get detected by an automatic blocking script.

Lastly, the blocking approach requires a list of all types of URL's that tracks data. A generic API where plugins adhere to can greatly
facilitate a webmaster in getting a site compliant.

= Does usage of this API prevent third-party services from tracking user data? =

Primary this API is aimed at compliant first-party cookies or tracking by WordPress plugins. If such a plugin triggers, for example, Facebook,
usage of this API will be of help. If a user embeds a Facebook iframe, a blocking tool is needed that initially disables the iframe and or scripts.

Third-party scripts have to blocked by blocking functionality in a consent management plugin. To do this in core would be to intrusive, and is also not applicable to all users: only users with visitors from opt-in regions such as the European Union require such a feature. Such a feature also has a risk of breaking things. Additionally, blocking these and showing a nice placeholder requires even more sophisticated code, all of which should in my opinion not be part of WordPress core, for the same reasons.

= How does it work? =
There are two indicators that together tell if consent is given for a specific consent category, e.g., "marketing":
1) the region based consent_type, which
can be opt-in, opt-out, or other possible consent_types;
2) and the visitor's choice: not set, allow, or deny.

The consent_type is a function that wraps a filter, "wp_get_consent_type". If there's no consent management plugin to set it, it will return false. This will cause all consent categories to return true, allowing cookies to be set on all categories.

If opt-in is set using this filter, a category will only return true if the value of the visitor's choice is "allow".

If the region based consent_type is opt-out, it will return true if the visitor's choice is not set or is "allow".

Clientside, a consent management plugin can dynamically manipulate the consent type and set several cookie categories.

A plugin can use a hook to listen for changes or check the value of a given category.

Categories and most other stuff can be extended with a filter.

= Service-level consent =
In addition to category-based consent, the API supports service-level consent control. This allows consent management plugins to grant or deny consent for specific services (like 'google-analytics' or 'facebook-pixel') independently from their category. When checking service consent with wp_has_service_consent(), the API first checks if explicit consent exists for that service. If no explicit consent is set, it falls back to the consent status of the service's category. This enables fine-grained control: a user might accept statistics cookies in general, but explicitly deny a specific analytics service.

Service consent can be checked and set both server-side (PHP) and client-side (JavaScript):

PHP:
`
//check if a specific service has consent
if ( wp_has_service_consent( 'google-analytics' ) ) {
    //activate google analytics
}

//check if a service is explicitly denied
if ( wp_is_service_denied( 'facebook-pixel' ) ) {
    //service was explicitly denied by user
}

//set service consent
wp_set_service_consent( 'google-analytics', true ); //grant consent
wp_set_service_consent( 'facebook-pixel', false ); //deny consent

//listen for service consent changes
add_action( 'wp_consent_api_status_change_service', function( $service, $consented ) {
    error_log( "Service {$service} consent changed to: " . ( $consented ? 'granted' : 'denied' ) );
}, 10, 2 );
`

JavaScript:
`
//check service consent
if ( wp_has_service_consent( 'youtube' ) ) {
    //activate tracking
}
`

//check if explicitly denied
`
if ( wp_is_service_denied( 'facebook-pixel' ) ) {
    //service denied
}
`

//set service consent
`
wp_set_service_consent( 'youtube', true );
`

//listen for service consent changes
`
document.addEventListener( 'wp_consent_api_status_change_service', function( e ) {
    console.log( 'Service: ' + e.detail.service + ', consented: ' + e.detail.value );
});
`

## Existing integrations
Categorized, and sorted alphabetically

= Example plugin =
- [Example plugin](https://github.com/rlankhorst/consent-api-example-plugin). The plugin basically consists of a shortcode, with a div that shows a tracking or not tracking message. No actual tracking is done :-)

= Consent Management Providers =
- [Abconsent Sirdata CMP](https://wordpress.org/plugins/sirdata-cmp/).
- [Beautiful Cookie Consent Banner](https://wordpress.org/plugins/beautiful-and-responsive-cookie-consent/).
- [Clickio Consent](https://wordpress.org/plugins/clickio-consent/)
- [Cookie Consent CMP](https://github.com/szepeviktor/cookie-consent-cmp-for-wordpress).
- [Cookie Rocks](https://cookierocks.com/docs/integrations/wp-consent-api/).
- [Complianz GDPR/CCPA](https://wordpress.org/plugins/complianz-gdpr/).
- [Consent Studio](https://consent.studio/).
- [consentmanager](https://wordpress.org/plugins/consent-manager/).
- [Conzent](https://conzent.net/).
- [Cookiebot](https://wordpress.org/plugins/cookiebot/).
- [CookieFirst](https://wordpress.org/plugins/cookiefirst-gdpr-cookie-consent-banner/).
- [CookieHub](https://wordpress.org/plugins/cookiehub/).
- [CookiePilot](https://wordpress.org/plugins/cookiepilot/).
- [CookieTractor](https://wordpress.org/plugins/cookietractor/).
- [CookieYes – Cookie Banner for Cookie Consent](https://wordpress.org/plugins/cookie-law-info/).
- [FrostBanner](https://wordpress.org/plugins/frostbanner/).
- [GDPR Cookie Compliance](https://wordpress.org/plugins/gdpr-cookie-compliance/).
- [GDPR Cookie Consent Plugin - CCPA Ready](https://www.webtoffee.com/product/gdpr-cookie-consent/).
- [GetTerms](https://getterms.io/consent-manager/).
- [HandL UTM Grabber](https://wordpress.org/plugins/handl-utm-grabber/).
- [iubenda | All-in-one Compliance](https://wordpress.org/plugins/iubenda-cookie-law-solution/).
- [KookiOk](https://wordpress.org/plugins/kookiok/).
- [LandexHub Consent](https://wordpress.org/plugins/landexhub-consent/).
- [Lawwwing](https://wordpress.org/plugins/ibamu/).
- [Pressidium Cookie Consent](https://wordpress.org/plugins/pressidium-cookie-consent/).
- [TrustArc Cookie Consent Manager](https://wordpress.org/plugins/trustarc-cookie-consent-manager/)
- [Velo Consent](https://wordpress.org/plugins/velo-consent/).
- [WeePie Cookie Allow](https://weepie-plugins.com/)
- [WyConsent](https://wycan.fr/en/plugin/wyconsent-self-hosted-gdpr-law-25-cookie-consent-plugin/).

= Consent Requiring Plugins =
- [AddToAny](https://wordpress.org/plugins/add-to-any/).
- [AFL UTM Tracker Plugin](https://www.appfromlab.com/product/woocommerce-utm-tracker-plugin/).
- [Burst Statistics](https://wordpress.org/plugins/burst-statistics/).
- [Dealroot](https://wordpress.org/plugins/dealroot/).
- [Google Site Kit](https://wordpress.org/plugins/google-site-kit/).
- [HandL UTM Grabber](https://wordpress.org/plugins/handl-utm-grabber/).
- [Maps Marker Pro](https://www.mapsmarker.com/).
- [Pixel Manager for WooCommerce](https://wordpress.org/plugins/woocommerce-google-adwords-conversion-tracking-tag/).
- [Woo](https://wordpress.org/plugins/woocommerce/).
- [WP Statistics](https://wordpress.org/plugins/wp-statistics/).

## Demo site
[wpconsentapi.org](https://wpconsentapi.org/)
Below are the plugins used to set up the demo site:

- Complianz
- [The example plugin](https://github.com/rlankhorst/consent-api-example-plugin)

The javascript names below need version 2.2.0. The names from before that version keep working, see the [migration page](https://github.com/WordPress/wp-consent-level-api/wiki/Migrating-to-2.2).

= javascript, consent management plugin =
If your plugin sets the consent type server side with the "wp_get_consent_type" filter, the API passes it to the clientside, and nothing more is needed.

If your plugin sets the consent type in javascript, for example after detecting the visitor's region, also enable the "wp_consent_api_waitfor_consent_hook" filter. Until the consent type is set, the API treats it as if there is no consent management plugin, and all consent categories return true. With this filter enabled, tracking plugins wait for the "wp_consent_api_type_defined" event instead.

Set the consent type and dispatch the event on every page load, also for returning visitors who already made a choice.

PHP:
`
//tell tracking plugins to wait until the consent type is set in javascript
add_filter( 'wp_consent_api_waitfor_consent_hook', '__return_true' );
`

JavaScript:
`
//set consent type
window.wp_consent_api_type = 'optin'

//dispatch event when consent type is defined. This is useful if the region is detected server side, so the consent type is defined later during the pageload
let event = new CustomEvent('wp_consent_api_type_defined');
document.dispatchEvent( event );

//consent management plugin sets cookie when consent category value changes
wp_set_consent('marketing', 'allow');
`
= javascript, tracking plugin =
`
//listen to consent change event
document.addEventListener("wp_consent_api_status_change", function (e) {
  if (e.detail.category === 'marketing' && e.detail.value === 'allow') {
    console.log("just given consent, track user")
  }
});

//basic implementation of consent check:
function checkConsent() {
  if (wp_has_consent('marketing')){
    activateMarketing();
    console.log("set marketing stuff now!");
  } else {
    console.log("No marketing stuff please!");
  }
}

//if the consent management plugin sets the consent type in javascript, wait until it is defined
if (window.wp_consent_api_waitfor_consent_hook && typeof window.wp_consent_api_type === 'undefined') {
  document.addEventListener('wp_consent_api_type_defined', checkConsent);
} else {
  checkConsent();
}
`
= PHP =
`
//declare compliance with consent level API
$plugin = plugin_basename( __FILE__ );
add_filter( "wp_consent_api_registered_{$plugin}", '__return_true' );

/**
* Example how a plugin can register cookies with the consent API
 * These cookies can then be shown on the front-end, to the user, with wp_get_cookie_info()
 */

function my_wordpress_register_cookies(){
	if ( function_exists( 'wp_add_cookie_info' ) ) {
		wp_add_cookie_info( 'AMP_token', 'AMP', 'marketing', __( 'Session' ), __( 'Store a unique User ID.' ) );
	}
}
add_action('plugins_loaded', 'my_wordpress_register_cookies');


if (wp_has_consent('marketing')){
//do marketing stuff
}
`
The full documentation is in the [wiki](https://github.com/WordPress/wp-consent-level-api/wiki).

Any code suggestions? We're on [GitHub](https://github.com/WordPress/wp-consent-level-api) as well!

== Installation ==
To install this plugin:

Download the plugin
Upload the plugin to the wp-content/plugins directory,
Go to "plugins" in your WordPress admin, then click activate.

== Frequently asked questions ==
= Does this plugin block third party services from placing cookies? =
No, this plugin provides a framework through which plugins can know if they are allowed to place cookies or track user data.
The plugin requires both a consent management plugin for consent management and a plugin that follows the consent level as can be read from this API.
= How should I go about integrating my plugin? =
For each action that places cookies or tracks user data, you should consider what type of tracking takes place. There are 5 consent categories:
functional, statistics-anonymous, statistics, preferences, marketing. These are explained below. Your code should check if consent has been given for the applicable category. If no cookie banner plugin is active,
the Consent API will always return with consent (true).
Please check out the example plugin, and the above code examples.
= What is the difference between the consent categories? =

Statistics:
Cookies or any other form of local storage that are used exclusively for statistical purposes (Analytics Cookies).

Statistics-anonymous:
Cookies or any other form of local storage that are used exclusively for anonymous statistical purposes (Anonymous Analytics Cookies), that are placed on a first party domain, and that do not allow identification of particular individuals.

Marketing:
Cookies or any other form of local storage required to create user profiles to send advertising or to track the user on a website or across websites for similar marketing purposes.

Functional:
The cookie or any other form of local storage is used for the sole purpose of carrying out the transmission of a communication over an electronic communications network;

OR

The technical storage or access is strictly necessary for the legitimate purpose of enabling the use of a specific service explicitly requested by the subscriber or user. If cookies are disabled, the requested functionality will not be available. This makes them essential functional cookies.

Preferences:
Cookies or any other form of local storage that can not be seen as statistics, statistics-anonymous, marketing or functional, and where the technical storage or access is necessary for the legitimate purpose of storing preferences.

== Changelog ==
= 2.2.0 =
* New: `wp_consent_api_status_change` action hook fires when `wp_set_consent()` changes a category in PHP
* New: developers get a notice when a plugin uses a consent category that does not exist. The result does not change: 'functional' is still used
* New: the prefix of hooks, events and variables is now `wp_consent_api_` everywhere. The old names keep working and give developers a notice where possible. All names: https://github.com/WordPress/wp-consent-level-api/wiki/Migrating-to-2.2
* New: `wp_consent_api_registered()` replaces `consent_api_registered()`
* New: the JavaScript event `wp_consent_api_status_change` replaces `wp_listen_for_consent_change`
* Change: `wp_set_consent()` in PHP ignores an invalid value, like the JavaScript function does. Before, it removed the stored choice
* Change: the JavaScript event `wp_consent_api_status_change_service` fires only when the choice for a service changes, like the PHP action
* Fix: `wp_set_service_consent()` in PHP keeps all choices when it is called for several services in one request
* Improvement: the plugin disables itself when WordPress core has the Consent API
* Improvement: escape plugin names in the Site Health test
* Fix: the Site Health test includes network-activated plugins on multisite
* Improvement: consent cookies set by PHP have the Secure flag on HTTPS, like the ones set by JavaScript
* Fix: a damaged services cookie could stop the JavaScript service functions with an error

= 2.1.1 =
Fix: on subdirectory multisite installs, consent given on one site was applied to every other site. The consent cookies of sites with their own path now use the prefix wp_consent_{blog_id}. A denial stored earlier is still respected. Visitors who accepted earlier count as not having consented on those sites until their consent management plugin passes on their choice again. To share consent across the network again, return 'wp_consent' from the wp_consent_cookie_prefix filter.

Fix: a service choice stored by PHP was not read by the JavaScript functions.

= 2.1.0 =
Change: internally unused wp_set_cookie() function dropped in favor of upcoming WordPress core wp_set_cookie() function.

= 2.0.1 =
Fix: typo in 'preferences' category, causing comment cookies functionality to follow functional category consent, props @sjinks

= 2.0.0 =
* New: Service-level consent API - allows granular consent control per service in addition to category-based consent
* New: `wp_has_service_consent()` function to check if a specific service has consent
* New: `wp_is_service_denied()` function to check if a specific service is explicitly denied
* New: `wp_set_service_consent()` function to set consent for a specific service
* New: `wp_consent_service_changed` action hook fires when service consent changes
* New: JavaScript functions `wp_has_service_consent()`, `wp_is_service_denied()`, and `wp_set_service_consent()`
* New: JavaScript event `wp_consent_api_status_change_service` for service consent changes
* Improvement: Added type hints throughout codebase for better code quality and IDE support
* Improvement: Added `init()` method for cleaner plugin initialization
* Security: escape logged notice in _doing_it_wrong function, props @mujuonly

= 1.0.8 =
* Updated tested up to
* Dropped loading of translations, and loading of plugin_data, to prevent translation loading notices by WordPress 6.7, props @mujuonly
* Dropped obsolete function wp_has_cookie_info, props @szepeviktor

= 1.0.7 =
* Tested up to

= 1.0.6 =
* Tested up to

= 1.0.5 =
* tested up to

= 1.0.4 =
* Improvement: only fire on change event if an actual change was detected on the consent.

= 1.0.3 =
* Fix: wp_has_consent function contained a condition which caused it to always return true on serverside optin consent checks.

= 1.0.2 =
* Fix $collected_personal_data documentation, as $is_personal_data was deprecated (props @jazzsequence, https://github.com/rlankhorst/wp-consent-level-api/issues/54)
* Fix the docblock so it reflects the actual value returned (props @jazzsequence, https://github.com/rlankhorst/wp-consent-level-api/issues/52)
* Styling changes to site health
* Code structure changes
* Removed is_personal_data property, as it's implicitly contained in the personaldata property
* Made cookie prefix filterable props @jazzsequence

= 1.0.1 =
* Cookiebot added as existing integration
* Some small improvements to comply with WordPress coding styles

= 1.0.0 =
* changed consent_api_setcookie into consent_api_set_cookie for naming consistency with the getcookie method
* added prefix in javascript set and get methods, to be compatible with PHP cookies, props @phpgeek
* removed duplicate statistics category, props @phpgeek

== Upgrade notice ==

== Screenshots ==
