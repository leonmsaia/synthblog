#!/bin/sh
#
# Development entrypoint for the PHP-FPM service (and shared by the queue worker).
# Ensures Composer dependencies exist when the project directory is bind-mounted from the host.
#
set -e

cd /var/www/html

if [ ! -f vendor/autoload.php ]; then
    echo "[synthblog] vendor/ missing — running composer install..."
    composer install --no-interaction --prefer-dist
fi

if [ ! -f .env ] && [ -f .env.example ]; then
    echo "[synthblog] Creating .env from .env.example"
    cp .env.example .env
fi

# Generate APP_KEY when missing (safe for local Docker; override in real secrets management for production).
if [ -f .env ] && ! grep -q '^APP_KEY=base64:' .env; then
    echo "[synthblog] Generating application key"
    php artisan key:generate --force --ansi || true
fi

# Symlink public/storage → storage/app/public (complements nginx bind-mount for /storage/*).
if [ -f artisan ]; then
    php artisan storage:link --force 2>/dev/null || true
fi

if [ "$1" = "php-fpm" ]; then
    exec docker-php-entrypoint php-fpm
fi

exec "$@"
