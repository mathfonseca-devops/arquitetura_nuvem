# Lambda de verificação de saúde

A função consulta três caminhos fixos da origem HTTPS configurada: `/health`, `/api/leads/health/ready` e `/api/knowledge/health/ready`. Ela verifica a disponibilidade do frontend e a prontidão das APIs, que também verificam o banco. Não consulta dados de leads, não responde a clientes e não calcula preços ou elegibilidade.

Cada invocação retorna os status, as latências e o identificador da execução. Emite eventos JSON no CloudWatch Logs, com métricas no formato EMF. O CloudWatch extrai `Available` e `LatencyMs` por componente, além da disponibilidade geral da aplicação.

## Segurança e custos

- Invocação sob demanda pelo console ou AWS CLI, com IAM. Não existe Function URL pública nem agendamento permanente.
- O evento não pode escolher uma URL. O destino vem de `TARGET_URL`, configurado por IaC, e exige HTTPS com certificado válido.
- Timeout de quatro segundos por chamada e vinte segundos para a função. Memória de 128 MB.
- Reutiliza `LabRole` no AWS Academy, sem alterar suas políticas. Em produção, substituir pelo ARN de um papel dedicado ao CloudWatch Logs e restrito às necessidades da função.
- Logs com retenção de sete dias. A Lambda gera métricas somente quando invocada. Não concluir que a aplicação permaneceu disponível entre amostras.
- `statusCode=503` no resultado significa que algum componente falhou. O status de transporte da API de invocação Lambda pode ser 200 mesmo nesse caso. A métrica `Available` informa o resultado da verificação.

## Implantação e teste

O código `handler.py` é a fonte. `python3 scripts/build-observability-template.py` incorpora a mesma fonte em `infra/aws/observability-stack.json` como `Code.ZipFile`, com handler `index.lambda_handler`.

```bash
python3 backend/lambda_health/test_handler.py
aws cloudformation validate-template --template-body file://infra/aws/observability-stack.json
aws cloudformation deploy --stack-name socrates-life-observability \
  --template-file infra/aws/observability-stack.json \
  --parameter-overrides TargetUrl=https://HOST_DA_APLICACAO InstanceId=ID_DA_EC2 ExistingRoleName=LabRole \
  --region us-east-1 --no-fail-on-empty-changeset
aws lambda invoke --function-name socrates-life-observability-healthcheck \
  --payload '{}' --cli-binary-format raw-in-base64-out --region us-east-1 /tmp/health-result.json
cat /tmp/health-result.json
```

O CloudFormation cria também o grupo de logs e o dashboard `socrates-life-observability`, que combina métricas reais da EC2, da Lambda e da verificação HTTP. O token do corretor não é necessário para o health check e nunca é enviado à função.

Referências: [Lambda Python](https://docs.aws.amazon.com/lambda/latest/dg/python-handler.html), [CloudWatch EMF](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Embedded_Metric_Format.html).
