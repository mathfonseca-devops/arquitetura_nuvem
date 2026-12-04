"""Verificação real da demo EC2. Executar no host por SSM. Nunca imprime segredos."""
import argparse
import datetime
import json
import os
from pathlib import Path
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

parser = argparse.ArgumentParser()
parser.add_argument('--base', default='http://127.0.0.1:8088')
parser.add_argument('--resilience', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
os.chdir(root)
env = dict(line.split('=', 1) for line in (root / '.env').read_text().splitlines() if '=' in line)
out = root / 'evidences' / 'aws'
out.mkdir(parents=True, exist_ok=True)
checks = []

def stamp():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def http(path, method='GET', body=None, admin=False, base=None):
    headers = {'Content-Type': 'application/json'}
    if admin:
        headers['X-Admin-Token'] = env['ADMIN_TOKEN']
    request = urllib.request.Request((base or args.base).rstrip('/') + path, data=json.dumps(body).encode() if body is not None else None, headers=headers, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=100)
    except urllib.error.HTTPError as exc:
        response = exc
    with response:
        data = response.read().decode()
        try:
            data = json.loads(data)
        except ValueError:
            pass
        return response.code, data, {key.lower(): value for key, value in response.headers.items()}

def check(name, condition):
    checks.append({'name': name, 'passed': bool(condition)})
    if not condition:
        raise AssertionError(name)

def save(name, data):
    (out / name).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def docker(*parts):
    return subprocess.check_output(['docker', *parts], text=True, stderr=subprocess.STDOUT)

def compose(*parts):
    return docker('compose', '-f', 'compose.yaml', '-f', 'infra/aws/compose.cloud.yaml', *parts)

def local_url(port, suffix):
    with urllib.request.urlopen('http://127.0.0.1:' + str(port) + suffix, timeout=60) as response:
        return json.load(response)

start = stamp()
check('Frontend responde', http('/health')[0] == 200)
check('Leads API pronta', http('/api/leads/health/ready')[0] == 200)
check('Knowledge API pronta', http('/api/knowledge/health/ready')[0] == 200)
check('Listagem exige token', http('/api/leads/v1/leads')[0] == 401)
request_id = str(uuid.uuid4())
payload = {'request_id': request_id, 'name': 'Cliente fictício AWS', 'contact': 'demo-aws@example.com', 'city': 'Porto Alegre, RS', 'plan_type': 'familiar', 'priority': 'Comparar opções', 'ages': [32, 31, 7, 0], 'selected_plan': 'Comparar com o corretor', 'demo_confirmed': True}
code, lead, headers = http('/api/leads/v1/leads', 'POST', payload)
check('Pedido com idade zero', code == 201 and 0 in lead['ages'])
check('Identificadores de correlação', bool(headers.get('X-Trace-ID') or headers.get('x-trace-id')) and bool(headers.get('X-Request-ID') or headers.get('x-request-id')))
trace_id = headers.get('X-Trace-ID') or headers.get('x-trace-id')
repeated = http('/api/leads/v1/leads', 'POST', payload)
check('UUID evita duplicação', repeated[1]['protocol'] == lead['protocol'])
check('Idade inválida recusada', http('/api/leads/v1/leads', 'POST', {**payload, 'request_id': str(uuid.uuid4()), 'ages': [-1]})[0] == 422)
update = {'status': 'em_pesquisa', 'note': 'Demonstração acadêmica na AWS.', 'version': 0}
check('Atualização autenticada', http('/api/leads/v1/leads/' + request_id, 'PATCH', update, True)[0] == 200)
check('Versão antiga retorna conflito', http('/api/leads/v1/leads/' + request_id, 'PATCH', update, True)[0] == 409)
check('Histórico no banco', len(http('/api/leads/v1/leads/' + request_id, admin=True)[1]['events']) == 2)
chat = http('/api/knowledge/v1/chat', 'POST', {'message': 'Quais hospitais estão na rede de atendimento?', 'session_id': str(uuid.uuid4())})
check('Consulta retorna fontes', chat[0] == 200 and len(chat[1]['sources']) > 0)
check('Modo extrativo explícito', chat[1]['mode'] == 'extractive')
if args.base.startswith('https:'):
    check('Métricas sem acesso público', http('/api/leads/metrics')[0] == 404 and http('/api/knowledge/metrics')[0] == 404)
save('integration-tests.json', {'started_at': start, 'finished_at': stamp(), 'base_url': args.base, 'checks': checks, 'protocol': lead['protocol'], 'trace_id': trace_id, 'data': 'Somente dados fictícios.'})

# Tráfego real para os gráficos. O relatório não contém perguntas ou dados pessoais.
for i in range(80):
    http('/api/knowledge/v1/documents')
    if i % 4 == 0:
        http('/api/leads/v1/leads', admin=True)
    if i % 8 == 0:
        http('/api/knowledge/v1/chat', 'POST', {'message': 'Hospitais de atendimento', 'session_id': str(uuid.uuid4())})
    time.sleep(.2)

if args.resilience:
    ids = compose('ps', '-q', 'leads-api').strip().split()
    if len(ids) < 2:
        raise AssertionError('Duas réplicas necessárias antes do teste de falha.')
    before = set()
    for _ in range(10):
        h = http('/api/leads/health/live')[2]
        before.add(h.get('X-Instance-ID') or h.get('x-instance-id'))
    docker('stop', ids[0])
    samples = []
    try:
        for _ in range(12):
            code, _, h = http('/api/leads/health/live')
            samples.append({'status': code, 'instance': h.get('X-Instance-ID') or h.get('x-instance-id')})
            time.sleep(.5)
    finally:
        docker('start', ids[0])
    save('resilience.json', {'timestamp': stamp(), 'instances_before': sorted(before), 'samples_during_stop': samples, 'all_successful': all(s['status'] == 200 for s in samples), 'scope': 'Falha de uma réplica. EC2 e PostgreSQL únicos permaneceram disponíveis.'})
    if not all(s['status'] == 200 for s in samples):
        raise AssertionError('Falha em uma resposta durante a parada da réplica.')
    time.sleep(12)

(out / 'application.log').write_text(compose('logs', '--no-color', '--tail', '80', 'leads-api', 'knowledge-api'), encoding='utf-8')
save('containers.json', [json.loads(line) for line in compose('ps', '--format', 'json').splitlines() if line.strip()])
save('business-summary.json', {'timestamp': stamp(), 'counts': http('/api/leads/v1/leads', admin=True)[1]['counts']})
save('prometheus-query.json', local_url(9092, '/api/v1/query?query=' + urllib.parse.quote('sum(up{job="socrates-apis"} and (timestamp(up{job="socrates-apis"}) > time()-15))')))
loki = local_url(3002, '/api/datasources/proxy/uid/loki/loki/api/v1/query_range?query=' + urllib.parse.quote('{service=~"leads-api|knowledge-api"}') + '&limit=10')
save('loki-query.json', loki)
if not loki.get('data', {}).get('result'):
    raise AssertionError('Loki precisa conter logs reais.')
save('tempo-trace.json', local_url(3002, '/api/datasources/proxy/uid/tempo/api/traces/' + trace_id))
print(json.dumps({'ok': True, 'checks_passed': len(checks), 'protocol': lead['protocol'], 'base_url': args.base, 'evidence_directory': str(out)}, ensure_ascii=False))
