# Sócrates Life — Arquiteturas de Computação em Nuvem

Projeto acadêmico de aplicação útil em **três camadas e microsserviços Docker**: atendimento documental e organização de leads para uma corretora fictícia de planos de saúde. Executa localmente e foi implantado e testado no AWS Academy em 04/12/2026, com EC2, HTTPS, Lambda e CloudWatch.

A [implantação temporária no AWS Academy](infra/aws/README.md) usa duas stacks CloudFormation reproduzíveis. **Aplicação da sessão:** https://18.209.240.121.sslip.io/. O endereço depende da EC2 e do Learner Lab ativos; pode mudar após reiniciar. O ambiente local e seus volumes permanecem independentes.

**Autor:** Matheus Luiz Fonseca Santos. **Disciplina:** Arquiteturas de Computação em Nuvem. **Apresentação:** 04/12/2026, até 20 minutos. Dados de clientes são fictícios.

## Entregáveis da atividade

| Item pedido | Material |
|---|---|
| 0. Responsabilidades da equipe | [Matriz RACI](docs/raci.md) |
| 1. Desenho e explicação técnica | [Arquitetura, fluxos, HA e observabilidade](docs/arquitetura/README.md) |
| 2. Código organizado por camadas | [Frontend](frontend), [backend e microsserviços](backend), [banco](database) |
| 3. IaC implementada | [CloudFormation EC2](infra/aws/demo-stack.json), [Lambda/CloudWatch](infra/aws/observability-stack.json) e [script de implantação](scripts/deploy-aws.sh) |
| 4. Logs e eventos reais | [Evidências](evidences/README.md) e arquivos de execução nessa pasta |
| 5. Dashboard real | [CloudWatch na AWS](evidences/aws/cloudwatch-dashboard.jpeg) e [Grafana local](evidences/grafana-dashboard.jpeg) |
| 6. Apresentação e demonstração | [Apresentação final AWS](docs/apresentacao-final-aws.pptx) e [roteiro de demonstração ao vivo](docs/demo.md) |

Conferência de entrega: [checklist da atividade](docs/entrega.md). Na AWS passaram **14 verificações de integração**, **12/12 requisições durante a parada de uma réplica** e uma execução real da Lambda confirmou os três endpoints. Veja [evidências e limites dos resultados](evidences/aws/README.md).

## Cenário hipotético e problema real

Uma pequena corretora recebe perguntas repetidas sobre materiais de diferentes operadoras, espalhados em PDFs. Os interessados informam dados em mensagens soltas, dificultando o retorno e o acompanhamento. A aplicação centraliza a consulta documental, registra participantes e preferências e cria uma fila comercial com protocolo, etapas e histórico. O corretor mantém a decisão final sobre a proposta. O sistema não calcula mensalidades nem determina elegibilidade.

## Execução rápida no Windows

Pré-requisitos: Docker Desktop executando com contêineres Linux e Docker Compose, Node.js 22 ou superior para os scripts de operação. A aplicação propriamente dita executa dentro dos contêineres. Reserve aproximadamente 4 GB de RAM para o conjunto inicial, além dos recursos do Windows. Não há exigência de Kubernetes.

```powershell
git clone https://github.com/mathfonseca-devops/arquitetura_nuvem.git
cd arquitetura_nuvem
node scripts/manage.mjs up
```

Ou dê dois cliques em **Iniciar-Projeto.cmd**. O script cria `.env` com segredos aleatórios somente se ele ainda não existir, constrói as imagens, inicia o Compose e aguarda os health checks. Os acessos ficam no arquivo privado `ACESSOS-LOCAIS.txt`. Não publique esse arquivo nem o `.env`.

| Componente | Endereço neste computador |
|---|---|
| Atendimento e CRM | http://localhost:8088 |
| Grafana, dashboard provisionado | http://localhost:3002/d/socrates-overview |
| Prometheus e alertas | http://localhost:9092 |
| n8n, quando habilitado | http://localhost:5679 |

O Grafana permite **visualização anônima somente nas portas locais** da demonstração. A administração usa a senha aleatória do arquivo de acessos. A área do corretor exige o token administrativo. As portas publicadas estão vinculadas a `127.0.0.1`; o banco e as APIs não publicam portas no host. Não aplique esta configuração de laboratório diretamente na internet.

### Demonstração reproduzível

```powershell
node scripts/manage.mjs upload "D:\GPT\bobagens\documentacao planos"
node scripts/manage.mjs seed
node scripts/manage.mjs test
node scripts/manage.mjs load
node scripts/manage.mjs resilience
node scripts/manage.mjs evidence
```

`upload` importa os PDFs textuais de referência, sem publicar os originais no Git. Arquivos de tabelas de preço são excluídos desse importador de demonstração. PDF sem texto suficiente é recusado e precisa de OCR. A aplicação também permite upload pela área do corretor. `seed` acrescenta 12 leads fictícios a cada execução; não é uma migração de clientes reais. `test` usa um identificador novo para validar a integração. `load` produz tráfego real durante cerca de 20 segundos. `resilience` cria duas réplicas da API de leads, para uma delas e a restaura. `evidence` coleta logs, métricas e estado dos contêineres. Não usa `down -v` nem apaga o banco.

O arquivo **Validar-Demonstracao.cmd** combina essas operações. Os scripts que controlam Docker precisam executar em um terminal Windows com acesso ao Docker Desktop. O código do projeto não habilita a API TCP do Docker nem altera suas permissões.

### Parar e reiniciar

```powershell
node scripts/manage.mjs stop
node scripts/manage.mjs up
```

Os dados permanecem nos volumes nomeados. Iniciar o Docker Desktop não inicia automaticamente o projeto pela primeira vez; execute o iniciador. Não remova volumes se quiser preservar os dados. O site anteriormente publicado, Railway e o CRM anterior permanecem independentes deste laboratório.

## Funcionalidades e fronteiras dos microsserviços

- **Frontend / Nginx:** páginas estáticas responsivas, consulta documental, formulário de pedido e área do corretor. Também funciona como reverse proxy e distribui requisições entre réplicas das APIs.
- **Leads API / FastAPI:** validação, idempotência por UUID, persistência de pedidos, filtros, histórico e atualização com controle de versão. Banco `leads`, usuário `leads_app`.
- **Knowledge API / FastAPI:** upload e extração de PDFs, metadados, recuperação textual PostgreSQL, persona e histórico de perguntas. Banco `knowledge`, usuário `knowledge_app`.
- **PostgreSQL:** um servidor no laboratório, com bancos e usuários distintos. Isso reduz o acoplamento do modelo de dados, mas mantém um ponto único de falha físico.
- **n8n opcional:** adaptador de automação que chama a Knowledge API. A lógica de negócio e o acesso ao banco continuam nos microsserviços.
- **Lambda AWS:** sonda HTTPS sob demanda de frontend e APIs, com logs e métricas no CloudWatch. [Código e testes](backend/lambda_health) e [IaC](infra/aws) separados das operações do CRM.

Não se trata apenas de um monólito com três contêineres: os domínios leads e conhecimento possuem processos, APIs, armazenamento lógico e ciclos de implantação separados. Compartilham utilitários de instrumentação no repositório para evitar duplicação de código. A fronteira de implantação é o serviço, não o módulo comum.

## Inteligência e documentos

O [guia de configuração](docs/configuracao.md) mostra os caminhos para upload, persona, CRM e provedores.

O padrão `LLM_PROVIDER=extractive` apresenta trechos reais com identificação da fonte, **sem IA generativa** e sem cobrança por API. A tela informa o modo. A busca utiliza `tsvector`, índice GIN e consulta textual em português, com busca alternativa por termos. Não há embeddings ou banco vetorial.

Para usar Gemini: configure `LLM_PROVIDER=gemini`, `GEMINI_API_KEY` e o modelo disponível no seu projeto no `.env`, depois recrie a Knowledge API. A chave nunca vai ao navegador. Verifique cotas, custos e tratamento de dados no provedor. A persona fica em Área do corretor → Editar persona e persiste no banco. Ela afeta a geração, não transforma o modo extrativo em IA.

Para testar inferência local:

```powershell
docker compose --profile local-ai up -d ollama
docker compose exec ollama ollama pull qwen2.5:3b
# Ajuste LLM_PROVIDER=ollama no .env e recrie knowledge-api:
docker compose up -d --force-recreate knowledge-api
```

Esse modo exige download de um modelo e memória/CPU adicionais. Não foi habilitado apenas para gerar as evidências do modo extrativo.

## Monitoramento e observabilidade

O [README da arquitetura](docs/arquitetura/README.md) detalha ferramentas, métricas, logs, traces, alertas, armazenamento, limitações e evolução AWS. O dashboard é provisionado automaticamente por arquivos Git. Não depende de montar painéis manualmente após o clone.

## Organização

```text
frontend/                  interface e Dockerfile do frontend
backend/leads/             domínio comercial
backend/knowledge/         domínio documental
backend/common.py          métricas, logs, tracing e conexões
database/                  esquema inicial e usuários
infra/                     reverse proxy
monitoring/                Prometheus, Loki, Tempo e Grafana
automation/                workflow n8n opcional
scripts/                   execução, testes, carga e evidências
docs/                      RACI, arquitetura, apresentação e demo
evidences/                 registros e capturas reais
```

## Limitações e próximas etapas

O laboratório local e a demonstração em uma EC2 não toleram a perda do host ou do PostgreSQL. As evidências distinguem esse limite do teste de falha de uma réplica. A evolução com ECS em múltiplas zonas e RDS Multi-AZ continua sendo um projeto futuro. A AWS implantada usa HTTPS e segredos próprios no servidor. Para clientes reais, adicionar autenticação individual, papéis, proteção de dados, auditoria, gestão centralizada de segredos e políticas de retenção. Não existe integração WhatsApp nem envio automático de cotação.

Os PDFs comerciais não são distribuídos no repositório. Os logs não gravam contato, nome, idades, pergunta ou conteúdo dos documentos. Históricos no banco e backups continuam exigindo proteção. As versões das imagens efetivamente executadas são registradas em `evidences/images.json`; atualizações e testes de vulnerabilidade são etapas antes de produção.
