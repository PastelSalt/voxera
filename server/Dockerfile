# One image for the API, the queue worker, the scheduler and Reverb; each service sets its own command.
FROM dunglas/frankenphp:1-php8.4

RUN install-php-extensions pdo_pgsql gd exif zip intl bcmath pcntl opcache

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY docker/php.ini /usr/local/etc/php/conf.d/voxera.ini

WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction
COPY . .
RUN composer dump-autoload --optimize --no-dev \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache /data /config

USER www-data
EXPOSE 8080
ENTRYPOINT ["sh", "/app/docker/entrypoint.sh"]
CMD ["web"]
