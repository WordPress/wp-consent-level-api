#!/bin/bash
# Installs two WordPress sites for the tests in tests/e2e/.wp: a single site
# and a subdirectory multisite. Both get a copy of the plugin and the test
# helper. DROPS AND RECREATES the databases wpca_test_single and
# wpca_test_multi.
#
# Needs php, wp-cli and a MySQL or MariaDB server.
#
# Environment: WP_VERSION (default: latest), DB_HOST, DB_USER, DB_PASSWORD.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN="$(cd "$HERE/../.." && pwd)"
ROOT="$HERE/.wp"
WP_VERSION="${WP_VERSION:-latest}"
export DB_HOST="${DB_HOST:-localhost}" DB_USER="${DB_USER:-root}" DB_PASSWORD="${DB_PASSWORD:-root}"

rm -rf "$ROOT"
mkdir -p "$ROOT"
wp core download --version="$WP_VERSION" --path="$ROOT/core" --quiet

# $1: name of the site, $2: port.
install_site() {
  local name="$1" port="$2" path="$ROOT/$1"
  local args=(--title=Test --admin_user=admin "--admin_password=$(php -r 'echo bin2hex(random_bytes(12));')" --admin_email=admin@example.test --skip-email)
  cp -R "$ROOT/core" "$path"

  DB_NAME="wpca_test_$name" php -r '
    $db = new mysqli( getenv( "DB_HOST" ), getenv( "DB_USER" ), getenv( "DB_PASSWORD" ) );
    $name = getenv( "DB_NAME" );
    $db->query( "DROP DATABASE IF EXISTS `$name`" );
    $db->query( "CREATE DATABASE `$name`" ) || exit( 1 );'

  wp config create --path="$path" --dbname="wpca_test_$name" --dbuser="$DB_USER" --dbpass="$DB_PASSWORD" --dbhost="$DB_HOST" --skip-check --quiet --extra-php <<'PHP'
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', true );
define( 'WP_DEBUG_DISPLAY', false );
define( 'DISABLE_WP_CRON', true );
define( 'WP_HTTP_BLOCK_EXTERNAL', true );
define( 'SCRIPT_DEBUG', ! empty( $_GET['wpca_src'] ) );
PHP

  # The same files as in a release.
  bash "$PLUGIN/bin/package.sh" "$path/wp-content/plugins"
  mkdir -p "$path/wp-content/mu-plugins"
  cp "$HERE/helper.php" "$path/wp-content/mu-plugins/"

  if [ "$name" = multi ]; then
    wp core multisite-install --path="$path" --url="http://localhost:$port" "${args[@]}" --quiet
    wp site create --path="$path" --slug=two --quiet
    wp site create --path="$path" --slug=three --quiet
    wp site create --path="$path" --slug=mapped --quiet
    # Older WordPress versions drop the colon of the port from the domain, so
    # set the addresses here. Site 4 gets its own domain, like a mapped domain.
    wp eval --path="$path" "
      foreach ( array( 2 => array( 'localhost:$port', '/two/' ), 3 => array( 'localhost:$port', '/three/' ), 4 => array( 'mapped.localhost:$port', '/' ) ) as \$id => \$site ) {
        update_blog_details( \$id, array( 'domain' => \$site[0], 'path' => \$site[1] ) );
        update_blog_option( \$id, 'home', untrailingslashit( 'http://' . implode( \$site ) ) );
        update_blog_option( \$id, 'siteurl', untrailingslashit( 'http://' . implode( \$site ) ) );
      }"
    wp plugin activate wp-consent-api --path="$path" --network --quiet
  else
    wp core install --path="$path" --url="http://localhost:$port" "${args[@]}" --quiet
    wp plugin activate wp-consent-api --path="$path" --quiet
  fi
  # Only messages from the tests themselves count.
  rm -f "$path/wp-content/debug.log"
}

install_site single 8891
install_site multi 8892
rm -rf "$ROOT/core"
echo "WordPress $(wp core version --path="$ROOT/single"), PHP $(php -r 'echo PHP_VERSION;')"
