# How it works

Two values together decide whether there is consent for a category:

1. **The consent type**, set by the consent management plugin: `optin`, `optout`, or empty.
2. **The visitor's choice** for that category: `allow`, `deny`, or not set.

| Consent type | No choice yet | `allow` | `deny` |
| --- | --- | --- | --- |
| Empty (no consent management plugin) | consent | consent | consent |
| `optin` | no consent | consent | no consent |
| `optout` | consent | consent | no consent |

Without a consent management plugin every category returns true, so a plugin that uses the API keeps working on sites without a banner.

A custom consent type that contains the text `optout` behaves like `optout`. Every other non-empty type behaves like `optin`.

## Who does what

| Role | Task |
| --- | --- |
| Consent management plugin | Sets the consent type and stores the visitor's choice |
| WP Consent API | Keeps the choice in cookies and answers the question "is there consent?" |
| Cookie or tracking plugin | Asks for consent before it sets a cookie or tracks, and listens for changes |

## PHP or JavaScript

Both sides use the same cookies, so a choice stored in one is visible in the other. A page from a page cache runs no PHP for the visitor, so check consent in JavaScript for anything that happens in the browser. Use the PHP functions for cookies that PHP itself sets.

## What WordPress core does with it

The API replaces the "Save my name, email, and website in this browser" checkbox in the comment form. The comment cookies are set only when there is consent for `preferences`.
