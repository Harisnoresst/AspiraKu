#!/bin/sh
set -e

# Tunggu MySQL siap (host mysql dari docker-compose)
until php -r 'try { new PDO("mysql:host=".getenv("DB_HOST").";port=3306", getenv("DB_USERNAME"), getenv("DB_PASSWORD")); exit(0); } catch (Throwable $e) { exit(1); }' >/dev/null 2>&1; do
  echo "Menunggu database..."
  sleep 2
done

php artisan migrate --force

# Jalankan perintah asli container (php-fpm)
exec "$@"