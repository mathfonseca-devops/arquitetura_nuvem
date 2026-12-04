#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres --set=leads_password="$LEADS_DB_PASSWORD" --set=knowledge_password="$KNOWLEDGE_DB_PASSWORD" --set=n8n_password="$N8N_DB_PASSWORD" <<'SQL'
ALTER USER leads_app PASSWORD :'leads_password';
ALTER USER knowledge_app PASSWORD :'knowledge_password';
ALTER USER n8n_app PASSWORD :'n8n_password';
SQL
