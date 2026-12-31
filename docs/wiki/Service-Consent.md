# Service consent

A visitor can allow or deny one service, separately from its category. An example is a visitor who refuses marketing but wants to watch one YouTube video.

## How the answer is decided

1. If there is a choice for the service, that choice counts.
2. Otherwise the consent for the category of the service counts.

The category comes from the cookies registered with `wp_add_cookie_info()`. If a service has cookies in several categories, the category with the most impact on privacy is used. **A service without registered cookies falls back to `marketing`.**

JavaScript does not know services that only have administrator cookies, so it uses `marketing` for those too.

## Check a service

```php
if ( wp_has_service_consent( 'youtube' ) ) {
	// Show the video.
}

if ( wp_is_service_denied( 'youtube' ) ) {
	// The visitor denied this service.
}
```

The JavaScript functions have the same names:

```js
if ( wp_has_service_consent( 'youtube' ) ) {
	loadVideo();
}
```

`wp_is_service_denied()` is true only when the visitor denied this service. It stays false when the visitor denied the category.

## Store a choice

```js
wp_set_service_consent( 'youtube', true );  // Allow.
wp_set_service_consent( 'youtube', false ); // Deny.
```

PHP has the same function. It sets a cookie, so call it before any output is sent.

## Respond to a change

```js
document.addEventListener( 'wp_consent_api_status_change_service', function ( event ) {
	console.log( event.detail.service, event.detail.value );
} );
```

```php
add_action( 'wp_consent_api_status_change_service', function ( $service, $consented ) {
	// $consented is true or false.
}, 10, 2 );
```

The PHP action runs only for a change made in PHP, and the JavaScript event only for a change made in JavaScript. Both fire only when the choice changes. Before 2.2.0, the JavaScript event also fired when it stayed the same.

## Service names

There is no fixed list of names. Both plugins must use exactly the same name, so use the name under which the service registered its cookies.
