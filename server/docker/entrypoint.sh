#!/bin/sh
set -e

# Cached at start, because secrets arrive as environment variables then and not at build time.
php artisan config:cache
php artisan route:cache

case "$1" in
    web) exec frankenphp php-server --root public/ --listen ":${PORT:-8080}" ;;
    worker) exec php artisan queue:work --queue=default,exports --sleep=1 --max-time=3600 ;;
    scheduler) exec php artisan schedule:work ;;
    reverb) exec php artisan reverb:start --host=0.0.0.0 --port="${PORT:-8080}" ;;
    *) exec "$@" ;;
esac
