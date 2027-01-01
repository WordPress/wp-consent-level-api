# Moving to the names of 2.2

Version 2.2.0 gives hooks, events and variables the same prefix: `wp_consent_api_`. The old names keep working, so an integration does not break when a site updates. New code should use the new names.

A later major version can remove the old names, at least 12 months after 2.2.0. See [API stability](API-Stability).

## PHP

| Old name | New name |
| --- | --- |
| `consent_api_registered()` | `wp_consent_api_registered()` |
| Filter `wp_cookie_expiration` | `wp_consent_api_cookie_expiration` |
| Filter `wp_consent_types` | `wp_consent_api_types` |
| Filter `wp_consent_categories` | `wp_consent_api_categories` |
| Filter `wp_consent_values` | `wp_consent_api_values` |
| Filter `wp_consent_cookie_prefix` | `wp_consent_api_cookie_prefix` |

The parameters and return values are the same. If both filters are used, the new one runs last and decides.

These keys in the result of `wp_get_cookie_info()` changed. The result has both.

| Old key | New key |
| --- | --- |
| `collectedPersonalData` | `collected_personal_data` |
| `memberCookie` | `member_cookie` |
| `administratorCookie` | `administrator_cookie` |

## JavaScript

| Old name | New name |
| --- | --- |
| Event `wp_listen_for_consent_change` | `wp_consent_api_status_change` |
| Event `wp_consent_type_defined` | `wp_consent_api_type_defined` |
| `window.wp_consent_type` | `window.wp_consent_api_type` |
| `window.wp_fallback_consent_type` | `window.wp_consent_api_fallback_type` |
| `window.waitfor_consent_hook` | `window.wp_consent_api_waitfor_consent_hook` |

- **Consent change:** both events fire. Listen to one of them, or your code runs twice. The new event has a different `event.detail`: `{ category, value }` instead of the category as key.
- **Consent type:** fire one of the two events, not both. The API fires the other one, so plugins that listen to either name get it.
- **Variables:** both names share one value.

## What did not change

- The functions `wp_has_consent()`, `wp_set_consent()`, `wp_get_consent_type()` and the others with the prefix `wp_`. They are meant for WordPress core.
- The filters with the name of such a function, such as `wp_get_consent_type` and `wp_has_consent`, and `wp_set_consent_value`.
- The names of the cookies. Visitors keep their choice.

## Find the old names in your plugin

Turn on `WP_DEBUG`. The old PHP function and filters give a deprecation notice at the end of the request, and the browser console shows a warning for the old variables and for firing `wp_consent_type_defined`.

There is no warning for listening to an old event or reading an old key of `wp_get_cookie_info()`. Search your code for those names.

## Support older versions of the API too

Not every site updates at once. If your plugin has to work with a version before 2.2.0, keep using the old names for now, or choose the name at runtime.

In PHP, do this on `plugins_loaded` with priority 10 or later:

```php
add_action( 'plugins_loaded', function () {
	$hook = function_exists( 'wp_consent_api_registered' ) ? 'wp_consent_api_categories' : 'wp_consent_categories';
	add_filter( $hook, 'my_plugin_consent_categories' );
} );
```

In JavaScript, load your script [after the API](Consent-Management-Plugins):

```js
const hasNewNames = 'wp_consent_api_fallback_type' in window;

// A plugin that responds to a choice.
document.addEventListener( hasNewNames ? 'wp_consent_api_status_change' : 'wp_listen_for_consent_change', function ( event ) {
	const changes = hasNewNames ? { [ event.detail.category ]: event.detail.value } : event.detail;
	for ( const category in changes ) {
		console.log( category, changes[ category ] );
	}
} );

// A plugin that sets the consent type.
window[ hasNewNames ? 'wp_consent_api_type' : 'wp_consent_type' ] = 'optin';
document.dispatchEvent( new CustomEvent( hasNewNames ? 'wp_consent_api_type_defined' : 'wp_consent_type_defined' ) );
```
