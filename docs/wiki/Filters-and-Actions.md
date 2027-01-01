# Filters and actions

## For consent management plugins

| Filter | Default | Purpose |
| --- | --- | --- |
| `wp_get_consent_type` | `''` | The consent type: `optin` or `optout` |
| `wp_consent_api_waitfor_consent_hook` | `false` | Tell scripts to wait for `wp_consent_api_type_defined` |
| `wp_consent_api_cookie_expiration` | `30` | Cookie lifetime in days |
| `wp_set_consent_value` | The value | Change a value before `wp_set_consent()` stores it in PHP |

Some filters had another name before 2.2.0. The old names still work; see [Moving to the names of 2.2](Migrating-to-2.2).

## For every plugin

| Filter | Default | Purpose |
| --- | --- | --- |
| `wp_consent_api_registered_{$plugin}` | `false` | Declare support; `{$plugin}` is the plugin basename |

## Changing the result in PHP

These filters do not affect JavaScript.

| Filter | Parameters |
| --- | --- |
| `wp_has_consent` | `$has_consent, $category, $requested_by` |
| `wp_has_service_consent` | `$has_consent, $service, $requested_by` |
| `wp_is_service_denied` | `$is_denied, $service, $requested_by` |

`wp_has_service_consent` and `wp_is_service_denied` run only when there is a choice for the service. When the category decides, `wp_has_consent` runs instead.

Example: never allow marketing for one plugin.

```php
add_filter( 'wp_has_consent', function ( $has_consent, $category, $requested_by ) {
	if ( 'marketing' === $category && 'my-plugin/my-plugin.php' === $requested_by ) {
		return false;
	}
	return $has_consent;
}, 10, 3 );
```

## Configuration

| Filter | Default |
| --- | --- |
| `wp_consent_api_types` | `optin`, `optout` |
| `wp_consent_api_categories` | The five [consent categories](Consent-Categories) |
| `wp_consent_api_values` | `allow`, `deny` |
| `wp_consent_api_cookie_prefix` | `wp_consent`, or `wp_consent_{blog_id}`; see [Cookies and multisite](Cookies-and-Multisite) |

## Actions

| Action | Parameters | When |
| --- | --- | --- |
| `wp_consent_api_status_change` | `$category, $value` | `wp_set_consent()` changed a value in PHP. Since 2.2.0 |
| `wp_consent_api_status_change_service` | `$service, $consented` | `wp_set_service_consent()` changed a value in PHP |

For JavaScript events, see [JavaScript functions and events](JavaScript-Functions-and-Events).
