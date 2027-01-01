# FAQ

### Does the API block third party scripts?

No. It tells plugins whether there is consent. Blocking an embedded script or iframe is the task of a consent management plugin.

### Why does `wp_has_consent()` always return true?

There is no consent type. Either no consent management plugin is active, or it sets the type in JavaScript and that has not happened yet. See [How it works](How-It-Works).

### Why is my plugin listed in Site Health?

It has not declared support for the API. Add the [`wp_consent_api_registered_{$plugin}`](Filters-and-Actions) filter. Declaring support does not check consent; your code has to do that.

### My plugin sets no cookies. Should I still declare support?

Yes. Site Health lists active plugins that have not declared support, with or without cookies. If your plugin stores nothing on the visitor's device and does not track visitors, [the filter](Cookie-and-Tracking-Plugins#1-declare-that-you-support-the-api) is all you need.

### Do I have to set the consent type in both PHP and JavaScript?

No. If it is the same for every visitor, the PHP filter is enough. See [the guide](Consent-Management-Plugins#2-set-the-consent-type).

### Why is consent gone while the banner does not come back?

The API cookies expired before the cookies of your banner. See [step 4](Consent-Management-Plugins#4-pass-the-choice-on-again-on-every-page-load) and [step 5](Consent-Management-Plugins#5-use-the-same-cookie-lifetime).

### Why does `wp_has_consent()` return the old value right after `wp_set_consent()` in PHP?

The cookie is sent to the browser with the response. PHP reads it from the next request on.

### Where did the cookie checkbox in the comment form go?

The API removes it. The comment cookies follow the consent for `preferences`.

### How do I improve this wiki?

The pages are in [`docs/wiki`](https://github.com/WordPress/wp-consent-level-api/tree/master/docs/wiki) in the repository. Open a pull request there. Changes made in the wiki itself are overwritten.
