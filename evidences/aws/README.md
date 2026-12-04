# Evidências reais na AWS

Coleta em **04/12/2026**, aproximadamente 13:54–14:10 UTC (10:54–11:10 de São Paulo), no Learner Lab, `us-east-1`. Aplicação: https://18.209.240.121.sslip.io/. Os registros persistem no Git após encerrar a sessão temporária.

| Arquivo | Evidência |
|---|---|
| deployment.json | Instância, URL, revisão executada, modo do arquivo de segredos e ajuste do bootstrap |
| integration-tests.json | 14 verificações HTTP aprovadas, protocolo fictício e trace ID |
| resilience.json | Duas réplicas identificadas; 12/12 HTTP 200 durante a parada de uma delas |
| containers.json | Estado real dos contêineres, sem variáveis de ambiente |
| application.log | Logs JSON reais das APIs |
| business-summary.json | Um pedido fictício em pesquisa na coleta |
| prometheus-query.json | Disponibilidade real das três instâncias API |
| loki-query.json | Eventos consultados no Loki |
| tempo-trace.json | Trace de integração recuperado do Tempo |
| lambda-result.json | Invocação real: frontend e duas APIs HTTP 200 |
| lambda-logs.json | Eventos reais do CloudWatch Logs |
| cloudwatch-dashboard.json | Definição retornada pela AWS; não substitui captura |
| cloudwatch-data.json | Amostra real da métrica Available |
| cloudwatch-metrics.png | Imagem retornada pela API nativa GetMetricWidgetImage |
| cloudwatch-dashboard.jpeg | Captura real do console: CPU, Lambda, disponibilidade e evento health_check |

Os testes abrangem autorização, idade zero/inválida, idempotência, versão, histórico, correlação, fontes documentais, modo extrativo e bloqueio das métricas públicas. O protocolo `SL-3CC0E4C6` e o PDF `fixtures/material-laboratorio.pdf` são fictícios. Não foram enviados clientes ou documentos comerciais locais à AWS.

A Lambda registrou request ID `07734a2e-688f-4b14-99ef-e1d4158027a6`, Available=1 e três HTTP 200. O ponto representa uma execução sob demanda, não medição contínua ou SLA. A captura conserva uma faixa fixa do rodapé do console entre widgets; números e eventos não foram editados. O console mostra o fuso UTC.

O teste de resiliência interrompe uma réplica de leads e a restaura. EC2 e PostgreSQL ficaram ativos. Não demonstra failover entre hosts/zonas, nem backup/restauração ensaiado ou RPO/RTO medido.

Para reproduzir, siga o [guia AWS](../../infra/aws/README.md), importe o PDF fictício e consulte `python3 scripts/verify-cloud.py --help` no host via SSM. O script utiliza configuração privada sem publicar o token. Invoque a Lambda e capture o dashboard na janela da execução.

`deployment.json` identifica a revisão efetivamente executada após correções via SSM e a revisão inicial da stack. O bootstrap atual incorpora essas correções para instalações novas. Alterações posteriores apenas em documentação não mudam as evidências.
