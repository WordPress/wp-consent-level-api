# API stability

Other plugins build on this API. This page says what they can rely on and how something changes.

## What is public

- The functions in [PHP functions](PHP-Functions).
- The functions, variables and events in [JavaScript functions and events](JavaScript-Functions-and-Events).
- The hooks in [Filters and actions](Filters-and-Actions).
- The script handle `wp-consent-api`.

Everything else is internal and can change in any version. That includes the classes, functions that are not in this wiki, the `consent_api` object in JavaScript, and the names and format of the cookies.

Check for a function to find out whether the API is active, not for a class or for `WP_CONSENT_API_VERSION`. The function check also works when the API becomes part of WordPress core.

```php
if ( function_exists( 'wp_has_consent' ) ) {
	// The API is active.
}
```

## What can change in which version

| Version | Changes |
| --- | --- |
| Patch, such as 2.1.1 | Bug fixes |
| Minor, such as 2.2.0 | New functions, hooks and optional parameters; deprecations; corrections of edge cases, listed in the changelog |
| Major, such as 3.0.0 | Removal of deprecated parts and other changes that can break an integration |

A security or privacy problem can require a faster change. The changelog then says so.

## How something is deprecated

1. A minor version adds the replacement. The old name keeps working and passes its call on.
2. The old name gives a notice when `WP_DEBUG` is on, and this wiki names the replacement.
3. A major version can remove the old name, at least 12 months after the deprecation.

The names that were replaced so far are on [Moving to the names of 2.2](Migrating-to-2.2).

## For contributors

- Do not rename or remove anything public without these steps. Add new parameters at the end, with a default value.
- Use the functions of WordPress: `_deprecated_function()`, `_deprecated_argument()`, `apply_filters_deprecated()` and `do_action_deprecated()`. In JavaScript, use `console.warn()`.
- Keep PHP and JavaScript the same: the same name, the same rules for invalid input, and events under the same conditions.
- Add a test for the old and the new name.

New hooks, events and variables get the prefix `wp_consent_api_`. The functions that are meant for WordPress core, such as `wp_has_consent()`, and the filters with the same name keep the prefix `wp_`.
