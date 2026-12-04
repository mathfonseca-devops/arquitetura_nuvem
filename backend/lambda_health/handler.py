"""AWS Lambda de monitoramento sob demanda. Sem credenciais nem dependências externas."""
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

PATHS = {'frontend': '/health', 'leads-api': '/api/leads/health/ready', 'knowledge-api': '/api/knowledge/health/ready'}


def lambda_handler(event, context):
    target = os.environ['TARGET_URL'].rstrip('/')
    parsed = urllib.parse.urlparse(target)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path:
        raise ValueError('TARGET_URL deve ser uma origem HTTPS sem credenciais ou caminhos.')
    # O evento não escolhe o destino: impede usar a função como proxy para URLs arbitrárias.
    checks = []
    for component, path in PATHS.items():
        start = time.monotonic()
        status = 0
        error = None
        try:
            request = urllib.request.Request(target + path, headers={'User-Agent': 'SocratesLife-HealthLambda/1.0'})
            with urllib.request.urlopen(request, timeout=4) as response:
                status = response.status
                response.read(2048)
        except urllib.error.HTTPError as exc:
            status = exc.code
            error = 'HTTPError'
        except Exception as exc:
            error = type(exc).__name__
        elapsed = round((time.monotonic() - start) * 1000, 2)
        item = {'component': component, 'status': status, 'available': int(status == 200), 'latency_ms': elapsed}
        if error:
            item['error'] = error
        checks.append(item)
        print(json.dumps({'_aws': {'Timestamp': int(time.time() * 1000), 'CloudWatchMetrics': [{'Namespace': 'SocratesLife/Components', 'Dimensions': [['Application', 'Component']], 'Metrics': [{'Name': 'Available', 'Unit': 'Count'}, {'Name': 'LatencyMs', 'Unit': 'Milliseconds'}]}]}, 'Application': 'socrates-life', 'Component': component, 'Available': item['available'], 'LatencyMs': elapsed, 'event': 'component_health', 'request_id': context.aws_request_id}))
    available = int(all(c['available'] for c in checks))
    print(json.dumps({'_aws': {'Timestamp': int(time.time() * 1000), 'CloudWatchMetrics': [{'Namespace': 'SocratesLife/Health', 'Dimensions': [['Application']], 'Metrics': [{'Name': 'Available', 'Unit': 'Count'}]}]}, 'Application': 'socrates-life', 'Available': available, 'event': 'health_check', 'request_id': context.aws_request_id, 'checks': checks}))
    return {'statusCode': 200 if available else 503, 'available': bool(available), 'request_id': context.aws_request_id, 'checks': checks}
