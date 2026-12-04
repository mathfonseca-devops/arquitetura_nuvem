#!/bin/bash
set -euo pipefail
umask 077
[[ "${SOCRATES_REVISION:-}" =~ ^[a-f0-9]{40}$ ]] || { echo 'Commit imutavel obrigatorio.' >&2; exit 1; }

# Instalar o desligamento antes de qualquer download demorado.
cat > /etc/systemd/system/socrates-demo-stop.service <<'EOF'
[Unit]
Description=Stop the temporary academic EC2 after its demonstration window
[Service]
Type=oneshot
ExecStart=/usr/sbin/shutdown -h now
EOF
cat > /etc/systemd/system/socrates-demo-stop.timer <<'EOF'
[Unit]
Description=Four-hour limit per boot for the temporary Socrates Life demonstration
[Timer]
OnBootSec=4h
Unit=socrates-demo-stop.service
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now socrates-demo-stop.timer

dnf install -y docker git python3 openssl
systemctl enable --now docker
# O Compose vem do repositório oficial, com conferência do checksum publicado.
install -d /usr/local/lib/docker/cli-plugins
COMPOSE_VERSION=v2.39.4
curl --fail --silent --show-error --location --retry 5 "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-x86_64" -o /tmp/docker-compose-linux-x86_64
curl --fail --silent --show-error --location --retry 5 "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/checksums.txt" -o /tmp/compose-checksums.txt
(cd /tmp && grep 'docker-compose-linux-x86_64$' compose-checksums.txt | sha256sum --check --strict -)
install -m 0755 /tmp/docker-compose-linux-x86_64 /usr/local/lib/docker/cli-plugins/docker-compose
docker compose version

install -d -m 0700 /opt/socrates-life
cd /opt/socrates-life
if [[ ! -d .git ]]; then git init; git remote add origin https://github.com/mathfonseca-devops/arquitetura_nuvem.git; fi
git fetch --depth 1 origin "$SOCRATES_REVISION"
git checkout --detach "$SOCRATES_REVISION"
# Código público e configurações precisam ser legíveis pelos usuários sem privilégios
# dos contêineres. O .env, o diretório raiz e o .git continuam privados.
find frontend backend database infra monitoring fixtures -type d -exec chmod 755 {} +
find frontend backend database infra monitoring fixtures -type f -exec chmod 644 {} +
python3 - <<'PY'
from pathlib import Path
import secrets
p = Path('.env')
if not p.exists():
    keys = ['POSTGRES_PASSWORD','LEADS_DB_PASSWORD','KNOWLEDGE_DB_PASSWORD','N8N_DB_PASSWORD','ADMIN_TOKEN','GRAFANA_PASSWORD','N8N_ENCRYPTION_KEY']
    p.write_text('\n'.join(k+'='+secrets.token_hex(24) for k in keys)+'\nLLM_PROVIDER=extractive\nGEMINI_API_KEY=\n', encoding='utf-8')
    p.chmod(0o600)
PY
IMDS_TOKEN=$(curl --fail --silent --show-error --retry 4 -X PUT -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' http://169.254.169.254/latest/api/token)
PUBLIC_IP=$(curl --fail --silent --show-error --retry 4 -H "X-aws-ec2-metadata-token: $IMDS_TOKEN" http://169.254.169.254/latest/meta-data/public-ipv4)
[[ "$PUBLIC_IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 1
sed -i '/^PUBLIC_HOST=/d' .env
printf 'PUBLIC_HOST=%s.sslip.io\n' "$PUBLIC_IP" >> .env
chmod 600 .env

cat > /etc/systemd/system/socrates-life.service <<'EOF'
[Unit]
Description=Socrates Life Docker application
Requires=docker.service
After=docker.service network-online.target
Wants=network-online.target
[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/socrates-life
ExecStart=/usr/bin/docker compose -f compose.yaml -f infra/aws/compose.cloud.yaml up -d --build --scale leads-api=2
ExecStop=/usr/bin/docker compose -f compose.yaml -f infra/aws/compose.cloud.yaml stop
TimeoutStartSec=1800
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now socrates-life.service

for attempt in $(seq 1 90); do
    if curl --fail --silent http://127.0.0.1:8088/api/knowledge/health/ready >/dev/null; then break; fi
    sleep 2
done
curl --fail --silent http://127.0.0.1:8088/api/leads/health/ready >/dev/null
python3 - <<'PY'
# Material de autoria do projeto: não transfere PDFs comerciais ou pedidos locais.
from pathlib import Path
from urllib.request import Request, urlopen
import uuid
env = dict(line.split('=',1) for line in Path('.env').read_text().splitlines() if '=' in line)
boundary = 'Socrates'+uuid.uuid4().hex
parts = []
for key,value in {'operator':'Operadora fictícia','product':'Laboratório acadêmico','region':'Porto Alegre','validity':'Demonstração sem oferta comercial'}.items():
    parts.append((f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n').encode())
parts.append((f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="material-laboratorio.pdf"\r\nContent-Type: application/pdf\r\n\r\n').encode()+Path('fixtures/material-laboratorio.pdf').read_bytes()+b'\r\n')
parts.append(f'--{boundary}--\r\n'.encode())
request=Request('http://127.0.0.1:8088/api/knowledge/v1/documents/upload',data=b''.join(parts),headers={'Content-Type':'multipart/form-data; boundary='+boundary,'X-Admin-Token':env['ADMIN_TOKEN']})
with urlopen(request, timeout=60) as response:
    assert response.status == 200
print('Material fictício importado. Segredos não foram impressos.')
PY
printf 'https://%s.sslip.io\n' "$PUBLIC_IP" > /opt/socrates-life/.run-public-url
echo 'Socrates Life: bootstrap concluido. Conferir HTTPS e os testes remotos.'
