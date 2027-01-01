# WP Consent API

The WP Consent API lets WordPress plugins share the visitor's consent. A cookie banner plugin stores the choice, and every other plugin reads it with the same functions.

The API does not show a banner and does not block scripts. It needs a consent management plugin that sets consent, and plugins that check it.

## Where to start

| You are building | Read |
| --- | --- |
| A cookie banner or consent management plugin | [Guide for consent management plugins](Consent-Management-Plugins) |
| A plugin that sets cookies or tracks visitors | [Guide for cookie and tracking plugins](Cookie-and-Tracking-Plugins) |
| Either, and you want the concepts first | [How it works](How-It-Works) |

## Reference

- [Consent categories](Consent-Categories)
- [Service consent](Service-Consent)
- [PHP functions](PHP-Functions)
- [JavaScript functions and events](JavaScript-Functions-and-Events)
- [Filters and actions](Filters-and-Actions)
- [Cookies and multisite](Cookies-and-Multisite)
- [API stability](API-Stability)
- [Moving to the names of 2.2](Migrating-to-2.2)
- [FAQ](FAQ)

## Links

- [Plugin on WordPress.org](https://wordpress.org/plugins/wp-consent-api/)
- [Example plugin](https://github.com/rlankhorst/consent-api-example-plugin)
- [Demo site](https://wpconsentapi.org/)
