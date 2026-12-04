"""Mantém o código Python da Lambda e o ZipFile CloudFormation sincronizados."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
code = (root / 'backend/lambda_health/handler.py').read_text(encoding='utf-8')
widgets = [
    {'type': 'metric', 'x': 0, 'y': 0, 'width': 8, 'height': 6, 'properties': {'title': 'EC2: utilização de CPU', 'region': '${AWS::Region}', 'stat': 'Average', 'period': 300, 'metrics': [['AWS/EC2', 'CPUUtilization', 'InstanceId', '${InstanceId}']]}},
    {'type': 'metric', 'x': 8, 'y': 0, 'width': 8, 'height': 6, 'properties': {'title': 'Aplicação: saúde verificada pela Lambda', 'region': '${AWS::Region}', 'view': 'singleValue', 'stat': 'Minimum', 'period': 60, 'metrics': [['SocratesLife/Health', 'Available', 'Application', 'socrates-life']], 'yAxis': {'left': {'min': 0, 'max': 1}}}},
    {'type': 'metric', 'x': 16, 'y': 0, 'width': 8, 'height': 6, 'properties': {'title': 'Lambda: duração e invocações', 'region': '${AWS::Region}', 'period': 60, 'metrics': [['AWS/Lambda', 'Duration', 'FunctionName', '${HealthFunction}', {'stat': 'Average'}], ['AWS/Lambda', 'Invocations', 'FunctionName', '${HealthFunction}', {'stat': 'Sum', 'yAxis': 'right'}]]}},
    {'type': 'metric', 'x': 0, 'y': 6, 'width': 12, 'height': 6, 'properties': {'title': 'Disponibilidade por componente (1 = saudável)', 'region': '${AWS::Region}', 'period': 60, 'stat': 'Minimum', 'metrics': [['SocratesLife/Components', 'Available', 'Application', 'socrates-life', 'Component', component] for component in ['frontend', 'leads-api', 'knowledge-api']], 'yAxis': {'left': {'min': 0, 'max': 1}}}},
    {'type': 'metric', 'x': 12, 'y': 6, 'width': 12, 'height': 6, 'properties': {'title': 'EC2: falhas de verificação de status', 'region': '${AWS::Region}', 'period': 300, 'stat': 'Maximum', 'metrics': [['AWS/EC2', 'StatusCheckFailed', 'InstanceId', '${InstanceId}']]}},
    {'type': 'log', 'x': 0, 'y': 12, 'width': 24, 'height': 6, 'properties': {'title': 'Eventos reais da Lambda', 'region': '${AWS::Region}', 'view': 'table', 'query': "SOURCE '/aws/lambda/${AWS::StackName}-healthcheck' | fields @timestamp, event, Available, request_id | filter event = 'health_check' | sort @timestamp desc | limit 10"}}
]
template = {
    'AWSTemplateFormatVersion': '2010-09-09',
    'Description': 'Socrates Life: Lambda de verificacao HTTPS sob demanda e dashboard CloudWatch. Sem URL publica da Lambda.',
    'Parameters': {
        'TargetUrl': {'Type': 'String', 'AllowedPattern': r'https://[A-Za-z0-9.-]+', 'Description': 'Origem HTTPS da aplicacao, sem barra final ou caminho'},
        'InstanceId': {'Type': 'AWS::EC2::Instance::Id'},
        'ExistingRoleName': {'Type': 'String', 'Default': 'LabRole', 'AllowedPattern': '[A-Za-z0-9+=,.@_-]+'}
    },
    'Resources': {
        'HealthLogGroup': {'Type': 'AWS::Logs::LogGroup', 'Properties': {'LogGroupName': {'Fn::Sub': '/aws/lambda/${AWS::StackName}-healthcheck'}, 'RetentionInDays': 7}},
        'HealthFunction': {'Type': 'AWS::Lambda::Function', 'DependsOn': 'HealthLogGroup', 'Properties': {'FunctionName': {'Fn::Sub': '${AWS::StackName}-healthcheck'}, 'Description': 'Verifica o frontend e as APIs sem acessar dados de clientes.', 'Runtime': 'python3.12', 'Handler': 'index.lambda_handler', 'MemorySize': 128, 'Timeout': 20, 'Role': {'Fn::Sub': 'arn:${AWS::Partition}:iam::${AWS::AccountId}:role/${ExistingRoleName}'}, 'Environment': {'Variables': {'TARGET_URL': {'Ref': 'TargetUrl'}}}, 'Code': {'ZipFile': code}, 'Tags': [{'Key': 'Project', 'Value': 'socrates-life'}, {'Key': 'Purpose', 'Value': 'academic-demo'}]}},
        'OperationsDashboard': {'Type': 'AWS::CloudWatch::Dashboard', 'Properties': {'DashboardName': {'Fn::Sub': '${AWS::StackName}'}, 'DashboardBody': {'Fn::Sub': json.dumps({'start': '-PT1H', 'periodOverride': 'inherit', 'widgets': widgets}, ensure_ascii=False)}}}
    },
    'Outputs': {
        'FunctionName': {'Value': {'Ref': 'HealthFunction'}},
        'DashboardURL': {'Value': {'Fn::Sub': 'https://${AWS::Region}.console.aws.amazon.com/cloudwatch/home?region=${AWS::Region}#dashboards/dashboard/${AWS::StackName}'}},
        'Notes': {'Value': 'Invocacao sob demanda, exige IAM. Nao cria Function URL nem agendamento. LabRole existente, sem ampliar politicas.'}
    }
}
destination = root / 'infra/aws/observability-stack.json'
destination.write_text(json.dumps(template, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Template sincronizado com backend/lambda_health/handler.py')
