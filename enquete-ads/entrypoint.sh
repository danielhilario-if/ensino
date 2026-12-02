#!/bin/sh
set -e

# Sem DJANGO_SECRET_KEY definida, gera uma chave e guarda no volume /data
if [ -z "$DJANGO_SECRET_KEY" ]; then
  KEY_FILE="$(dirname "${DB_PATH:-/data/db.sqlite3}")/secret_key"
  if [ ! -s "$KEY_FILE" ]; then
    python -c "import secrets; print(secrets.token_urlsafe(50))" > "$KEY_FILE"
    chmod 600 "$KEY_FILE"
  fi
  DJANGO_SECRET_KEY="$(cat "$KEY_FILE")"
  export DJANGO_SECRET_KEY
fi

python manage.py migrate --noinput
python manage.py collectstatic --noinput -v 0

# Cria o usuário do /admin na primeira subida, se as variáveis existirem
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
  python manage.py createsuperuser --noinput --email "${DJANGO_SUPERUSER_EMAIL:-admin@localhost}" 2>/dev/null \
    || echo "Usuário admin já existe."
fi

# SQLite: um worker com threads evita disputa de escrita
exec gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 1 \
  --threads 8 \
  --access-logfile -
