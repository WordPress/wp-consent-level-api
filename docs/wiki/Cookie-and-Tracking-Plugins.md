# Guide for cookie and tracking plugins

Ask for consent before you set a cookie, use local storage or track a visitor.

The JavaScript names in steps 3 and 4 need version 2.2.0 of the API. To support older versions too, see [Moving to the names of 2.2](Migrating-to-2.2).

## 1. Declare that you support the API

```php
$plugin = plugin_basename( __FILE__ );
add_filter( "wp_consent_api_registered_{$plugin}", '__return_true' );
```

Run this in your main plugin file.

## 2. Check consent in PHP

```php
if ( ! function_exists( 'wp_has_consent' ) || wp_has_consent( 'statistics' ) ) {
	// Set the cookie.
}
```

The `function_exists()` check keeps your plugin working on sites without the API. What should happen on those sites is your decision.

See [Consent categories](Consent-Categories) for the right category.

## 3. Check consent in JavaScript

```js
function maybeTrack() {
	if ( wp_has_consent( 'statistics' ) ) {
		startTracking();
	}
}

// Wait when the consent management plugin sets the consent type in the browser.
if ( window.wp_consent_api_waitfor_consent_hook && typeof window.wp_consent_api_type === 'undefined' ) {
	document.addEventListener( 'wp_consent_api_type_defined', maybeTrack );
} else {
	maybeTrack();
}
```

Without the wait, you may track a visitor before the consent type is known, because every category has consent until then.

Load your script after the API. A missing dependency stops your script from loading, so add it only when the API is active:

```php
add_action( 'wp_enqueue_scripts', function () {
	$dependencies = function_exists( 'wp_has_consent' ) ? array( 'wp-consent-api' ) : array();
	wp_enqueue_script( 'my-tracker', plugins_url( 'tracker.js', __FILE__ ), $dependencies, '1.0.0', true );
} );
```

## 4. Respond to a new choice

```js
document.addEventListener( 'wp_consent_api_status_change', function ( event ) {
	if ( event.detail.category !== 'statistics' ) {
		return;
	}
	if ( event.detail.value === 'allow' ) {
		startTracking();
	} else {
		stopTracking();
	}
} );
```

Handle `deny` too: a visitor can withdraw consent. Make sure `startTracking()` can be called twice without tracking twice.

## 5. Register your cookies (optional)

A consent management plugin can show registered cookies to the visitor.

```php
add_action( 'init', function () {
	if ( function_exists( 'wp_add_cookie_info' ) ) {
		wp_add_cookie_info(
			'my_visitor_id',
			'My Plugin',
			'statistics',
			__( '30 days', 'my-plugin' ),
			__( 'Store a unique visitor ID.', 'my-plugin' )
		);
	}
} );
```

The second parameter is also the service name for [service consent](Service-Consent).

## Test your integration

1. Without a consent management plugin, your plugin works as before.
2. With `optin` and no choice, it sets no cookies.
3. After accepting, it starts without a page reload.
4. After refusing, it stops, and stays off after a reload.
