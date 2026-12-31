# JavaScript functions and events

The script has the handle `wp-consent-api` and loads in the footer.

## Functions

| Function | Result |
| --- | --- |
| `wp_has_consent( category )` | Whether there is consent for a category |
| `wp_set_consent( category, value )` | Stores `'allow'` or `'deny'`; ignores other values |
| `wp_has_service_consent( service )` | Whether there is consent for a service |
| `wp_is_service_denied( service )` | Whether the visitor denied this service |
| `wp_set_service_consent( service, consented )` | Stores `true` or `false` for a service |
| `wp_get_service_category( service )` | The category of a service, `'marketing'` if unknown |

The PHP filters on the result, such as `wp_has_consent`, do not run in JavaScript.

## Variables

| Variable | Set by | Meaning |
| --- | --- | --- |
| `window.wp_consent_type` | Consent management plugin | The consent type; takes priority over the type from PHP |
| `window.wp_fallback_consent_type` | API | The consent type from the PHP filter |
| `window.waitfor_consent_hook` | API | Whether to wait for `wp_consent_type_defined` |

## Events

All events are fired on `document`.

| Event | Fired by | When | `event.detail` |
| --- | --- | --- | --- |
| `wp_consent_type_defined` | Consent management plugin | The consent type is known | None required |
| `wp_listen_for_consent_change` | API | The value of a category changed | The category as key, `'allow'` or `'deny'` as value |
| `wp_consent_api_status_change_service` | API | The choice for a service changed | `{ service, value }`, with `value` a boolean |

Before 2.2.0, `wp_consent_api_status_change_service` also fired when the choice stayed the same.

`wp_listen_for_consent_change` fires once per category. Read `event.detail` with `for … in`:

```js
document.addEventListener( 'wp_listen_for_consent_change', function ( event ) {
	for ( const category in event.detail ) {
		console.log( category, event.detail[ category ] );
	}
} );
```
