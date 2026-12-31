# Tests

The tests run in two real WordPress sites, a single site and a subdirectory multisite. They call the PHP functions over HTTP and the JavaScript functions in a browser. GitHub runs them on every pull request.

To run them yourself you need PHP, WP-CLI, Node and a MySQL or MariaDB server:

```bash
npm install
npx playwright install chromium
npm run setup
npm test
```

`npm run setup` drops and recreates the databases `wpca_test_single` and `wpca_test_multi`. Set `DB_HOST`, `DB_USER`, `DB_PASSWORD` or `WP_VERSION` to change the defaults. Run it again after a change in the plugin, because the sites use a copy.
