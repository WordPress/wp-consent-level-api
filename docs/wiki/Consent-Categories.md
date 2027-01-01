# Consent categories

| Category | Use it for |
| --- | --- |
| `functional` | Storage that is strictly necessary for a service the visitor asked for, or only for carrying out the transmission of a communication |
| `preferences` | Storing preferences the visitor did not explicitly request, when no other category fits |
| `statistics-anonymous` | Anonymous statistics only, on a first party domain, without the possibility to identify a person |
| `statistics` | Statistics only |
| `marketing` | Creating visitor profiles for advertising, or tracking a visitor on one or more websites for similar purposes |

This applies to cookies and to every other form of local storage.

## Choosing a category

Look at the purpose, not at the function. "Store the IP address" is a function. Whether it is stored for statistics or for advertising is the purpose, and that decides the category. If something has more than one purpose, check consent for each of them.

## Unknown categories

In PHP, a category that is not in the list is treated as `functional`. Since 2.2.0 developers get a notice about this when `WP_DEBUG` is on. JavaScript does not check the name: it looks for a cookie with that name. Use the exact names above.

## Changing the list

The `wp_consent_api_categories` filter changes the list in PHP:

```php
add_filter( 'wp_consent_api_categories', function ( $categories ) {
	return array_values( array_diff( $categories, array( 'preferences' ) ) );
} );
```

A plugin that still asks for a removed category gets the answer for `functional`, so remove categories with care.
