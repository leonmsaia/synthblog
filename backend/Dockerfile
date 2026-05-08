# syntax=docker/dockerfile:1
#
# Production-oriented multi-stage build for the Laravel API.
# Targets:
#   - production: optimized PHP-FPM image (default)
#   - development: same runtime + Composer + dev entrypoint for docker-compose
#
# PHP 8.4+ is required by Symfony 8.x (Laravel 13 stack); runtime uses 8.4 FPM.
#

###############################################################################
# Composer: install dependencies without application code first (layer cache).
###############################################################################
FROM composer:2 AS vendor

RUN apk add --no-cache \
    $PHPIZE_DEPS \
    openssl-dev \
    && pecl install mongodb \
    && docker-php-ext-enable mongodb

WORKDIR /app

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_NO_DEV=1

COPY composer.json composer.lock ./

RUN composer install \
    --no-dev \
    --no-scripts \
    --no-autoloader \
    --prefer-dist

COPY . .

#
# Skip Composer scripts: artisan hooks expect a writable .env at build time, which we avoid in CI/Docker builds.
#
RUN composer install \
    --no-dev \
    --prefer-dist \
    --no-interaction \
    --no-scripts \
    && composer dump-autoload --optimize --classmap-authoritative


###############################################################################
# PHP-FPM runtime with extensions required by this stack (MySQL, Redis, MongoDB, S3 client).
###############################################################################
FROM php:8.4-fpm-alpine AS production

RUN apk add --no-cache --virtual .build-deps \
        $PHPIZE_DEPS \
        icu-dev \
        libzip-dev \
        oniguruma-dev \
        freetype-dev \
        libpng-dev \
        libjpeg-turbo-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" intl pdo_mysql bcmath zip opcache gd \
    && pecl install redis mongodb \
    && docker-php-ext-enable redis mongodb \
    && apk del .build-deps \
    && apk add --no-cache \
        icu-libs \
        libzip \
        oniguruma \
        freetype \
        libpng \
        libjpeg-turbo

#
# OPcache tuned for production API workloads (no timestamp validation).
#
RUN { \
    echo "opcache.enable=1"; \
    echo "opcache.memory_consumption=256"; \
    echo "opcache.max_accelerated_files=20000"; \
    echo "opcache.validate_timestamps=0"; \
    echo "opcache.jit=1255"; \
    echo "opcache.jit_buffer_size=128M"; \
    } > /usr/local/etc/php/conf.d/opcache-prod.ini

WORKDIR /var/www/html

COPY --from=vendor --chown=www-data:www-data /app /var/www/html

RUN chown -R www-data:www-data storage bootstrap/cache

USER www-data

EXPOSE 9000

CMD ["php-fpm"]


###############################################################################
# Local development: run as root for bind mounts, include Composer, shared entrypoint.
###############################################################################
FROM production AS development

USER root

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN apk add --no-cache git unzip

ENV COMPOSER_ALLOW_SUPERUSER=1

COPY docker/entrypoint-dev.sh /usr/local/bin/entrypoint-dev.sh

RUN chmod +x /usr/local/bin/entrypoint-dev.sh

#
# Bind-mounted code in docker-compose: allow OPcache to see file updates without restarting FPM.
# (Production stage above sets opcache.validate_timestamps=0 for throughput.)
#
RUN printf '%s\n' 'opcache.validate_timestamps=1' 'opcache.revalidate_freq=0' \
    > /usr/local/etc/php/conf.d/zz-opcache-revalidate-dev.ini

ENTRYPOINT ["/usr/local/bin/entrypoint-dev.sh"]

CMD ["php-fpm"]
