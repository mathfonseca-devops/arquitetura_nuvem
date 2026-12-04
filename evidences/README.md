# Evidências reais da execução local

**A execução AWS possui evidências separadas em [aws/README.md](aws/README.md)**, incluindo os 14 testes remotos, Lambda, logs, trace e captura real do CloudWatch. Os arquivos descritos abaixo pertencem à execução local anterior e não devem ser apresentados como se fossem coletados da EC2.

Os arquivos desta pasta são produzidos pela aplicação e pelos scripts de operação, não por exemplos estáticos de logs. Confira timestamps e IDs de requisição.

| Arquivo | O que demonstra |
|---|---|
| integration-tests.json | Resultados das verificações HTTP, protocolo e trace ID de teste |
| compose-status.json | Contêineres em execução e estado de saúde na coleta |
| application.log | Logs JSON das APIs gerados durante pedidos, consultas e testes |
| prometheus-query.json | Resposta real da API Prometheus com contadores por serviço |
| business-summary.json | Contagem real de pedidos por estado |
| resilience.json | Instâncias observadas e respostas durante a parada de uma réplica |
| images.json | Imagens efetivamente utilizadas no Docker |
| grafana-dashboard.jpeg | Captura real do dashboard local com dados da aplicação |
| loki-query.json | Resposta real do Loki com logs estruturados |
| tempo-trace.json | Trace real recuperado do Tempo pelo ID do teste |
| monitoring-check.json | Alvos ativos e consulta das instâncias disponíveis |

Reproduzir: seguir o README principal e executar `node scripts/manage.mjs test`, `load`, `resilience` e `evidence`. A captura do dashboard é feita após conferir os dados na interface. Não confundir o JSON de definição do painel com uma captura de monitoramento real.

Não há gravação de vídeo neste diretório, salvo se ela for adicionada após uma gravação efetiva. A entrega contém roteiro e aplicação para demonstração ao vivo.
