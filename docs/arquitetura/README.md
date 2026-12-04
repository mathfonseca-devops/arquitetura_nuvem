# Arquitetura da solução

## Requisitos

**Funcionais:** importar PDF textual e metadados; consultar trechos com fonte; coletar idades e preferência; criar pedido com protocolo; consultar a fila comercial autenticada; alterar status com histórico; configurar a persona quando houver modelo generativo.

**Não funcionais:** execução reproduzível em Docker; persistência após reiniciar contêiner; validação no backend; processos e APIs separados por domínio; tratamento explícito de indisponibilidade; correlação de requisições; monitoramento consultável em dashboard real. O ambiente é acadêmico e usa dados fictícios.

## Desenho local e três camadas

```mermaid
flowchart TB
  user["Navegador: cliente / corretor"] --> front["Frontend + reverse proxy Nginx :8088"]
  subgraph backend["Camada de negócio: microsserviços"]
    leads["Leads API / FastAPI"]
    knowledge["Knowledge API / FastAPI"]
  end
  front --> leads
  front --> knowledge
  subgraph storage["Camada de dados: PostgreSQL persistente"]
    leadDB[("Banco leads")]
    knowledgeDB[("Banco knowledge")]
  end
  leads --> leadDB
  knowledge --> knowledgeDB
  n8n["n8n opcional :5679"] --> knowledge
```

O frontend utiliza rotas do mesmo domínio: `/api/leads/` e `/api/knowledge/`. O Nginx remove esse prefixo e encaminha para a API correspondente. Cada API expõe `/health/live`, `/health/ready`, `/metrics` e seus endpoints `/v1/`. As APIs e o banco não publicam portas no computador. O PostgreSQL usa bancos e usuários distintos por domínio. A senha de cada usuário é independente da senha de superusuário e da dos outros serviços.

Uma rede `monitor-ui` permite publicar as interfaces do Grafana e Prometheus somente no loopback do host, sem conectar o Prometheus também à rede de aplicação e duplicar os alvos descobertos. As redes Compose separam entrada (`app`), dados (`data`, interna) e telemetria (`observability`, interna). As APIs participam das redes necessárias. O banco está apenas na rede de dados. O Grafana consulta as fontes de telemetria, não as tabelas de clientes.

### Fluxos de negócio

1. **Pedido:** navegador coleta perfil e idades, envia JSON; Leads API valida com Pydantic; PostgreSQL registra pedido e evento na mesma transação. A API devolve protocolo. UUID permite repetir a mesma solicitação sem duplicá-la.
2. **Acompanhamento:** responsável informa token na página; listagem e alteração exigem o cabeçalho administrativo. PATCH verifica versão e bloqueia a linha durante a transação; uma versão antiga recebe HTTP 409. Evento e alteração são atômicos.
3. **Upload:** responsável envia multipart; Knowledge API valida assinatura e tamanho, extrai texto por página, divide em trechos e persiste. A mesma combinação arquivo/operadora atualiza o documento e substitui seus trechos na transação. PDF sem texto suficiente recebe HTTP 422 com orientação de OCR.
4. **Consulta:** Knowledge API busca no índice textual português; retorna trechos no modo extrativo ou os envia ao provedor configurado com a persona. O sistema identifica modo, arquivos e páginas. Não há determinação automática de aceitação em plano de saúde.

## Observabilidade e ferramentas

```mermaid
flowchart TB
  api["Microsserviços instrumentados"] -->|"/metrics: coleta a cada 5 s"| prom["Prometheus"]
  api -->|"Eventos JSON + HTTP push"| loki["Loki"]
  api -->|"OpenTelemetry OTLP/HTTP"| tempo["Tempo"]
  prom --> grafana["Grafana: dashboard real"]
  loki --> grafana
  tempo --> grafana
```

| Sinal | Instrumentação / destino | Uso |
|---|---|---|
| Métricas técnicas | prometheus-client, scraping DNS-SD | Requisições por serviço/status/rota, duração e prontidão do banco |
| Métricas de negócio | Contadores de eventos e gauge consultando o banco | Pedidos por estado, importações e respostas |
| Logs | JSON no stdout e fila limitada para Loki | Eventos `lead_received`, `lead_updated`, `document_imported`, `chat_answered` e resultado HTTP |
| Traces | OpenTelemetry SDK, exportador OTLP/HTTP, Tempo | Span da requisição e da recuperação/geração documental |
| Correlação | Cabeçalhos `X-Request-ID`, `X-Trace-ID`, `X-Instance-ID` | Relacionar resposta, instância e registro de log |
| Dashboard | Arquivos de provisioning Grafana | Disponibilidade, tráfego, p95, leads, banco e logs |
| Alertas | Regras Prometheus | API sem resposta, banco indisponível e taxa de 5xx elevada |

Os rótulos de métricas usam rotas normalizadas, serviço e status. IDs de clientes e protocolos não viram labels de séries. Logs de negócio não incluem nomes, contato, idades ou conteúdo de perguntas/PDFs. Logs têm trace ID para consulta no Tempo por Grafana Explore. O rastreamento implementado abrange as APIs e os spans manuais; o Nginx não está instrumentado e não há promessa de tracing automático completo de todas as chamadas SQL.

O transporte de logs para Loki é best effort, com fila de 2.000 mensagens e timeout. Falha na telemetria não bloqueia o atendimento; stdout continua disponível por `docker compose logs`. Há risco de perda da cópia no Loki durante indisponibilidade e fila cheia. Para produção, adotar coletor com fila persistente e observabilidade do próprio transporte.

Retenção local: métricas por 7 dias, logs Loki por 7 dias e traces por 24 horas. Volumes nomeados guardam os dados de cada ferramenta. Prometheus contém regras de alerta; **não foi configurado Alertmanager ou envio de notificações externas**. Alertas podem ser consultados na interface Prometheus.

Consultas úteis:

```promql
sum by(service)(rate(socrates_http_requests_total[1m]))
max by(status)(socrates_leads_current)
histogram_quantile(0.95, sum by(le,service)(rate(socrates_http_duration_seconds_bucket[1m])))
```

```logql
{service="leads-api"} | json | event="lead_received"
{service="knowledge-api"} | json | event="chat_answered"
```

## Resiliência e escala locais

As APIs mantêm o estado no banco e aceitam múltiplas réplicas. O Nginx usa upstream com resolução DNS do Docker, zona compartilhada e timeout de falha. O Prometheus descobre cada endereço das APIs por DNS, em vez de medir somente uma réplica arbitrária.

```powershell
docker compose up -d --scale leads-api=2
node scripts/manage.mjs resilience
```

O teste registra as instâncias observadas, para uma réplica e executa requisições enquanto outra permanece disponível. Ao final, restaura a réplica parada. A evidência é `evidences/resilience.json`. Isso demonstra tolerância a falha de um processo, **não HA do ambiente inteiro**. O computador, PostgreSQL, frontend e cada ferramenta de monitoramento continuam únicos no laboratório. `restart: unless-stopped` reinicia processos após falhas, mas não resolve perda do host e não substitui balanceamento ou replicação do banco.

Não habilitamos repetição automática de requisições POST pelo proxy: repetir operações sem contrato de idempotência pode duplicar efeitos. A criação de lead possui idempotência explícita; upload e operações de atualização também usam transações.

## Persistência, backup e recuperação

O volume `postgres-data` contém os bancos. Reiniciar ou recriar as APIs não remove os pedidos. O esquema inicial só executa em um volume PostgreSQL novo; alterações futuras precisam de migrações versionadas, e não de editar SQL inicial esperando aplicação retroativa.

Backup local, em terminal com acesso ao Docker (salvar fora do Git):

```powershell
New-Item -ItemType Directory -Force .run/backups
docker compose exec -T postgres pg_dump -U postgres -d leads -Fc > .run/backups/leads.dump
docker compose exec -T postgres pg_dump -U postgres -d knowledge -Fc > .run/backups/knowledge.dump
```

Em Windows PowerShell antigo, redirecionar binário pode alterar bytes. Prefira executar backup com `docker compose exec ... pg_dump ... -f /tmp/leads.dump` seguido de `docker compose cp postgres:/tmp/leads.dump .run/backups/leads.dump`, ou use um shell com redirecionamento binário comprovado. Ensaie `pg_restore --list` e restaure em um banco de teste. Não restaure sobre o banco usado na demo sem backup e aprovação.

Para o laboratório, política proposta de backup diário e metas RPO 24 h / RTO 1 h, **a validar em restauração**. Uma imagem Docker não contém os dados dos volumes e não é um backup do banco.

## AWS implantada: demonstração temporária

```mermaid
flowchart TB
  client["Cliente HTTPS"] --> edge["Caddy: HTTPS público"]
  subgraph ec2["EC2 t3.large, uma AZ, Docker Compose"]
    edge --> front["Frontend e Nginx"]
    front --> leads["Leads API: 2 réplicas"]
    front --> knowledge["Knowledge API: 1 réplica"]
    leads --> pg[("PostgreSQL: bancos separados")]
    knowledge --> pg
    disk["EBS gp3 criptografado: volumes persistentes"] --- pg
  end
  lambda["Lambda: sonda HTTPS sob demanda"] --> edge
  lambda --> cw["CloudWatch: métricas, logs e dashboard"]
  ec2 -.->|"Métricas nativas"| cw
  admin["Administrador IAM / Systems Manager"] -.-> ec2
```

Esta topologia foi implantada em `us-east-1` com duas stacks CloudFormation: EC2/security group e Lambda/logs/dashboard. Reutiliza VPC/sub-rede públicas, `LabInstanceProfile` e `LabRole` do laboratório, sem criar IAM. Em outra conta, validar permissões e confiança dos papéis antes da implantação.

O Caddy termina TLS para `IP.sslip.io`, redireciona HTTP e encaminha ao Nginx. Somente 80/443 são públicos; SSH não é aberto. Métricas, OpenAPI e documentação das APIs são bloqueadas no proxy público. Grafana e Prometheus ficam no loopback da EC2, acessíveis por túnel SSM. Prometheus/Loki/Tempo/Grafana continuam em Docker conforme o desenho de observabilidade acima. A EC2 exige IMDSv2 e usa créditos CPU standard.

As APIs executam sem root. O bootstrap permite leitura dos arquivos públicos necessários; segredos novos permanecem em `.env` com modo 0600. O PostgreSQL reside no EBS criptografado de 30 GiB. Reiniciar contêineres preserva os dados. O root EBS não é apagado ao terminar a instância, preservando dados e custo até seu encerramento controlado. Um timer para a EC2 quatro horas após o boot; o Learner Lab também pode encerrá-la.

### Lambda e observabilidade AWS

`backend/lambda_health/handler.py` verifica três destinos configurados por ambiente: frontend, prontidão de leads e prontidão documental. Exige HTTPS, limita tempo e leitura e não permite substituir a URL pelo evento. Não consulta CRM, PDFs ou credenciais das APIs. Sua invocação exige IAM: não há Function URL pública nem agenda periódica.

A função registra JSON `health_check` e métricas Embedded Metric Format: `Available` geral em `SocratesLife/Health` e disponibilidade/latência por componente em `SocratesLife/Components`. Logs retêm sete dias. CPU e status EC2 e duração/invocações Lambda são métricas nativas. O dashboard IaC reúne esses sinais e eventos reais. O request ID Lambda identifica a sonda; os trace IDs das APIs identificam as chamadas da aplicação. Não são o mesmo identificador.

[Evidências AWS](../../evidences/aws/README.md): 14 verificações passaram; 12/12 chamadas HTTP 200 com uma réplica parada; a réplica foi restaurada; Lambda retornou três componentes saudáveis. Prometheus, Loki e Tempo também foram consultados na EC2. Uma amostra saudável não prova disponibilidade contínua. Não há alarme CloudWatch com notificação externa nesta entrega.

### Limites e reprodutibilidade

A EC2, o proxy e o banco são únicos. Duas réplicas no mesmo host protegem contra falha de processo, não contra perda de host, AZ ou banco. A escolha reduz consumo de créditos para a apresentação temporária. Não foram provisionados ALB, ECS, NAT Gateway ou RDS. O IP pode mudar após parar/iniciar. Os [templates e o guia AWS](../../infra/aws/README.md) descrevem parâmetros, custos, retomada e preservação dos dados. IaC recria infraestrutura; não substitui backup/restauração dos bancos.

## Evolução de produção: HA entre zonas, ainda não implantada

```mermaid
flowchart TB
  browser["Clientes HTTPS"] --> alb["ALB em duas zonas + certificado ACM"]
  alb --> web["ECS Fargate: frontend / proxy, mínimo 2 tasks"]
  web --> leads["ECS: serviço Leads, tasks em duas AZs"]
  web --> knowledge["ECS: serviço Knowledge, tasks em duas AZs"]
  leads --> rds[("RDS PostgreSQL Multi-AZ")]
  knowledge --> rds
  ecr["ECR: imagens versionadas"] -.-> web
  ecr -.-> leads
  ecr -.-> knowledge
```

Plano técnico:

- VPC em duas zonas, ALB em sub-redes públicas, tasks e RDS em privadas. Grupos de segurança permitem ALB → frontend, frontend → APIs, APIs → banco. Acesso administrativo autenticado por HTTPS.
- Imagens no ECR com digest. O frontend já possui Dockerfile com os arquivos e proxy dentro da imagem. Empacotar também as configurações de observabilidade em imagens ou armazenamento adequado, em vez de depender dos bind mounts locais. Trocar o resolver DNS do Docker pela descoberta de serviços/Service Connect do ECS.
- Mínimo de duas tasks por serviço distribuídas entre zonas. Auto Scaling por CPU/memória ou requisições, com faixa inicial proposta 2–6 tasks e cooldown. Ajustar metas por teste de carga e limite de conexões do banco.
- RDS Multi-AZ para redundância síncrona e failover. A standby de uma instância Multi-AZ não atende leituras da aplicação; para escala de leitura usar réplica apropriada quando necessário.
- Credenciais no Secrets Manager, papéis IAM por task e autenticação individual para administradores antes de clientes reais. Sem segredos no Git ou na imagem.
- Logs de contêiner em CloudWatch, coleta de métricas/traces com ADOT ou ferramentas gerenciadas compatíveis. AMP/Managed Grafana ou implantação redundante para evitar um monitoramento central único. Definir retenção e alertas com notificações.
- Backups automáticos, PITR e ensaio de restauração do RDS. Metas propostas AWS RPO 5 min e RTO 15 min dependem da configuração e dos testes; não são resultados medidos deste projeto.

A demonstração EC2 descrita acima está implantada. Este desenho ECS/ALB/RDS é a evolução proposta para HA entre zonas, não um ambiente já criado. A IaC entregue usa CloudFormation para o ambiente efetivamente testado; não existe Terraform ou stack Multi-AZ nesta versão.

## Referências técnicas

- [Docker Compose: dependências e health checks](https://docs.docker.com/compose/how-tos/startup-order/)
- [Nginx: upstream e resolução de servidores](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)
- [Grafana: provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- [OpenTelemetry Python](https://opentelemetry.io/docs/languages/python/instrumentation/)
- [ECS Service Auto Scaling](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-auto-scaling.html)
- [ECS e balanceamento](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-load-balancing.html)
- [RDS Multi-AZ](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html)


### Agregação correta entre réplicas

Cada réplica lê o mesmo banco para o gauge de leads. O dashboard usa `max by(status)` antes do total, evitando multiplicar os pedidos pelo número de instâncias. Contadores de requisições são somados por processo. O painel de disponibilidade considera amostras recentes de `up`, evitando contar temporariamente endereços antigos após mudanças DNS.
