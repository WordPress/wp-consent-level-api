# PHP functions

The functions are available from `plugins_loaded`, priority 10. Check with `function_exists()` first.

## Consent

### `wp_has_consent( string $category, ?string $requested_by = null ): bool`

Whether there is consent for a [category](Consent-Categories). `$requested_by` is the basename of the plugin that asks, such as `my-plugin/my-plugin.php`. The `wp_has_consent` filter receives it, so consent can be changed for one plugin.

### `wp_set_consent( string $category, string $value ): void`

Stores `allow` or `deny`. It sends a cookie, so call it before any output. The new value can be read from the next request on, not in the same one. A change fires the [`wp_consent_api_status_change`](Filters-and-Actions) action. Since 2.2.0 an invalid value is ignored; before, it removed the stored choice.

### `wp_get_consent_type(): string`

The active consent type, or an empty string if there is none.

## Service consent

See [Service consent](Service-Consent).

### `wp_has_service_consent( string $service, ?string $requested_by = null ): bool`

Whether there is consent for a service. Falls back to its category.

### `wp_is_service_denied( string $service, ?string $requested_by = null ): bool`

Whether the visitor denied this service.

### `wp_set_service_consent( string $service, bool $consented ): void`

Stores the choice for a service. The same rules apply as for `wp_set_consent()`.

## Cookie information

### `wp_add_cookie_info( … ): void`

Registers a cookie. Call it on every request, for example on `init`.

| Parameter | Type | Default | Meaning |
| --- | --- | --- | --- |
| `$name` | string | | Name of the cookie |
| `$plugin_or_service` | string | | Plugin or service that sets it |
| `$category` | string | | [Consent category](Consent-Categories) |
| `$expires` | string | | Lifetime, as text |
| `$cookie_function` | string | | What the cookie does |
| `$collected_personal_data` | string | `''` | Personal data that is collected |
| `$member_cookie` | bool | `false` | Only relevant for members |
| `$administrator_cookie` | bool | `false` | Only relevant for administrators |
| `$type` | string | `'HTTP'` | `HTTP`, `LOCALSTORAGE` or `API` |
| `$domain` | string | `''` | Domain; the site URL when empty |

### `wp_get_cookie_info( $name = false ): array`

The information for one cookie, or for all cookies. An unknown name also returns all cookies.

The keys are `plugin_or_service`, `category`, `expires`, `function`, `collected_personal_data`, `member_cookie`, `administrator_cookie`, `domain` and `type`. Three of them had [another name](Migrating-to-2.2) before 2.2.0.

## Other

### `wp_consent_api_registered( $plugin ): bool`

Whether a plugin declared support for the API. `$plugin` is the plugin basename. Since 2.2.0; before, the function was called `consent_api_registered()`.

### `wp_consent_api_cookie_expiration(): int`

Lifetime of the consent cookies in days.

### Validation

| Function | Returns for an invalid value |
| --- | --- |
| `wp_validate_consent_type( string $consent_type )` | `''` |
| `wp_validate_consent_value( string $value )` | `''` |
| `wp_validate_consent_category( string $category )` | `'functional'` |
| `wp_validate_consent_service( string $service )` | The sanitized name |

Functions that are not on this page are internal. See [API stability](API-Stability).
