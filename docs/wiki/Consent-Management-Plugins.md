# Guide for consent management plugins

Your banner asks the visitor, and the API passes the answer on. These are the steps.

The JavaScript names in step 2 need version 2.2.0 of the API. To support older versions too, see [Moving to the names of 2.2](Migrating-to-2.2).

## 1. Declare that you support the API

```php
$plugin = plugin_basename( __FILE__ );
add_filter( "wp_consent_api_registered_{$plugin}", '__return_true' );
```

Run this in your main plugin file. The Site Health test lists active plugins that have not declared it.

## 2. Set the consent type

**Same type for every visitor.** The PHP filter is enough. The API passes the value to JavaScript.

```php
add_filter( 'wp_get_consent_type', function () {
	return 'optin'; // Or 'optout'.
} );
```

**Type depends on the visitor**, for example because the region is detected in the browser. Tell other plugins to wait:

```php
add_filter( 'wp_consent_api_waitfor_consent_hook', '__return_true' );
```

Then set the type and fire the event on every page load, also for visitors who already made a choice. The API does not fire this event itself.

```js
window.wp_consent_api_type = 'optin'; // Or 'optout'.
document.dispatchEvent( new CustomEvent( 'wp_consent_api_type_defined' ) );
```

Until the type is set, the API acts as if there is no consent management plugin and every category has consent. That is why the wait filter matters.

## 3. Store the choice for every category

Map your own categories to the five [consent categories](Consent-Categories) and set all of them, also when the visitor refuses:

```js
wp_set_consent( 'functional', 'allow' );
wp_set_consent( 'preferences', 'deny' );
wp_set_consent( 'statistics-anonymous', 'allow' );
wp_set_consent( 'statistics', 'deny' );
wp_set_consent( 'marketing', 'deny' );
```

With `optout`, a category without a stored choice counts as consent. A refusal that you do not store is therefore ignored.

## 4. Pass the choice on again on every page load

The API cookies expire after 30 days by default. If your banner remembers the choice for longer, the API forgets it first and the banner does not show again:

- With `optin`, visitors who accepted count as not having consented.
- With `optout`, visitors who refused count as having consented.

To prevent this, call `wp_set_consent()` on every page load with the choice you stored. Do this only for visitors who made a choice. It renews the cookie, and `wp_consent_api_status_change` fires only when the value changes.

This also covers sites on a subdirectory multisite that got their own cookies in 2.1.1. See [Cookies and multisite](Cookies-and-Multisite).

## 5. Use the same cookie lifetime

```php
add_filter( 'wp_consent_api_cookie_expiration', function () {
	return 365; // Days.
} );
```

## 6. Load your script after the API

The API adds its script in the footer, late in `wp_enqueue_scripts`. Before that moment the script is not registered, so `wp_script_is( 'wp-consent-api', 'registered' )` returns false. Check for a PHP function instead, and add the dependency only when the API is active. A missing dependency would stop your own script from loading.

```php
add_action( 'wp_enqueue_scripts', function () {
	$dependencies = function_exists( 'wp_has_consent' ) ? array( 'wp-consent-api' ) : array();
	wp_enqueue_script( 'my-banner', plugins_url( 'banner.js', __FILE__ ), $dependencies, '1.0.0', true );
} );
```

In JavaScript, check that the function exists before you call it:

```js
if ( typeof window.wp_set_consent === 'function' ) {
	wp_set_consent( 'statistics', 'allow' );
}
```

## 7. Consent per service (optional)

If visitors can accept one service, such as a single video embed, see [Service consent](Service-Consent).

## Test your integration

1. Accept everything. All five `wp_consent_*` cookies are `allow`.
2. Delete those cookies and reload. They come back as `allow`, without the banner.
3. Refuse. Every category you do not consider necessary is `deny`.
4. Delete the cookies and reload again. The refusals come back as `deny`.
5. Open a private window and make no choice. No `wp_consent_*` cookies are set.
