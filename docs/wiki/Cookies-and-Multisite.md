# Cookies and multisite

## Cookies

| Cookie | Value |
| --- | --- |
| `wp_consent_functional` | `allow` or `deny` |
| `wp_consent_preferences` | `allow` or `deny` |
| `wp_consent_statistics-anonymous` | `allow` or `deny` |
| `wp_consent_statistics` | `allow` or `deny` |
| `wp_consent_marketing` | `allow` or `deny` |
| `wp_consent_consented_services` | JSON with a boolean per service |

They are first party cookies on path `/`. They last 30 days unless a [filter](Filters-and-Actions) changes that. A cookie exists only after a choice was stored.

Do not read the cookies yourself. The prefix can differ per site, and PHP and JavaScript write the services cookie in different formats. Use the functions.

## Multisite

On a subdirectory multisite all sites share one domain. Since 2.1.1 sites with their own path have their own prefix, so a choice on one site does not apply to another.

| Site | Prefix |
| --- | --- |
| Single site | `wp_consent` |
| Main site of a network | `wp_consent` |
| Site on its own domain or subdomain | `wp_consent` |
| Site with its own path, such as `example.com/shop/` | `wp_consent_{blog_id}` |

The prefix belongs to the site the visitor requested, also inside `switch_to_blog()`.

### After updating from an older version

On sites with their own path:

- A denial stored under the shared prefix still counts, until the visitor makes a choice on that site.
- An earlier `allow` is not used, because it may have been given on another site. Those visitors count as not having made a choice until the consent management plugin passes their choice on again. See [step 4 of the guide](Consent-Management-Plugins#4-pass-the-choice-on-again-on-every-page-load).

The main site uses the same prefix as before, so a denial on the main site also counts on a site with its own path where the visitor has not chosen yet.

### Share consent across the network

```php
add_filter( 'wp_consent_api_cookie_prefix', function () {
	return 'wp_consent';
} );
```

This works for sites on the same domain. Cookies are not shared between subdomains or domains. Put the filter in a must-use plugin so that it runs on every site.
