# Roteiro de apresentação: 18 minutos

| Tempo | Demonstração / assunto |
|---|---|
| 0–2 min | Cenário da corretora, problema e utilidade |
| 2–5 min | AWS implantada, três camadas e dois microsserviços |
| 5–9 min | Demo ao vivo: consulta documental, novo pedido e atualização no CRM |
| 9–12 min | CloudWatch real, métricas, logs e traces |
| 12–15 min | Lambda sob demanda e infraestrutura como código |
| 15–17 min | Duas réplicas, teste de falha e limites de HA |
| 17–18 min | Evolução Multi-AZ, RACI e entrega |

## Antes da aula

Use `docs/apresentacao-final-aws.pptx`, 13 slides com notas. Abra o Learner Lab, confira a sessão e a EC2 ativa. A aplicação da coleta foi https://18.209.240.121.sslip.io/. O timer para a EC2 quatro horas após o boot e o laboratório pode encerrar antes. Se o IP mudar, siga [retomada no guia AWS](../infra/aws/README.md) e atualize também o alvo da Lambda. Não apresente o link como hospedagem permanente.

Abra o [dashboard CloudWatch](https://us-east-1.console.aws.amazon.com/cloudwatch/home?region=us-east-1#dashboards/dashboard/socrates-life-observability) na sua sessão AWS. O token administrativo AWS é diferente do local; informe-o privadamente e não projete `.env`. O documento importado na EC2 é fictício. Prepare o Docker local como contingência seguindo os passos abaixo.

1. Iniciar Docker Desktop e executar Iniciar-Projeto.cmd.
2. Conferir aplicação em :8088 e dashboard em :3002. Manter o arquivo privado de acessos disponível, sem projetar senhas.
3. Importar os PDFs textuais e gerar dados fictícios com os scripts. Não publicar os PDFs originais no Git.
4. Executar testes e carga. Conferir `evidences/integration-tests.json` e o timestamp dos registros.
5. Manter uma aba do atendimento, outra da área do corretor e outra do Grafana. Se a API de IA externa não estiver configurada, demonstrar e explicar o modo extrativo identificado na tela.
6. Abrir os slides e ensaiar em até 18 minutos, deixando margem para perguntas.

## Demo ao vivo

- Consultar uma condição que esteja no material importado. Apontar a fonte e a página, sem afirmar condição comercial atual não conferida.
- Criar um pedido fictício com quatro participantes, inclusive idade zero, e anotar o protocolo.
- Na área do corretor, localizar o protocolo, abrir a ficha, alterar para Em pesquisa e escrever uma observação de demonstração. Mostrar o histórico.
- Abrir o Grafana e atualizar a janela de tempo. Mostrar crescimento das requisições, distribuição dos leads e logs com o mesmo identificador de correlação.
- Executar `node scripts/manage.mjs resilience` em um terminal Windows com acesso ao Docker. Explicar a parada de uma réplica e o retorno pela outra. O teste já salva um relatório verificável.
- Explicar os pontos únicos de falha restantes no computador e como o desenho AWS os trata.

Na demonstração AWS, use o CloudWatch e `evidences/aws/` para mostrar os resultados remotos. Foram 14 verificações aprovadas e 12/12 chamadas HTTP 200 com uma réplica interrompida e restaurada. A EC2 e o PostgreSQL permaneceram ativos: isso não demonstra HA entre zonas. O desenho futuro ECS/ALB/RDS trata essa limitação.

## Lambda e IaC na demonstração

No CloudShell autenticado na mesma conta:

```bash
aws lambda invoke --function-name socrates-life-observability-healthcheck \
  --region us-east-1 /tmp/socrates-health.json
cat /tmp/socrates-health.json
```

Atualize a janela do dashboard para a execução. Mostre os três componentes saudáveis e o evento `health_check` na tabela inferior. A função verifica HTTPS e emite métricas EMF; não consulta dados de clientes. É sob demanda, sem URL pública ou agenda. Uma amostra não representa disponibilidade contínua.

Mostre os dois templates em `infra/aws/` e `scripts/deploy-aws.sh`. O script valida por padrão; `--apply` cria/atualiza infraestrutura com parâmetros da conta. O bootstrap fixa um commit e cria segredos próprios. IaC não restaura automaticamente os pedidos: dados exigem backup separado. Não reaplique a stack EC2 durante a apresentação, pois uma mudança pode reiniciá-la.

## Se houver falha de internet na aula

As imagens já baixadas, o frontend, os bancos, a consulta extrativa e as ferramentas de observabilidade executam localmente. Um modelo Gemini não funcionará sem internet. O modo extrativo e os registros de execução permitem demonstrar a aplicação sem simular IA externa. Se o Docker estiver indisponível, usar as evidências reais já gravadas e explicar o incidente. Uma gravação só deve ser apresentada como demo quando tiver sido efetivamente feita.

## Perguntas que o responsável deve saber responder

1. Quais são as três camadas e por que há dois microsserviços?
2. Onde os dados permanecem após reiniciar um contêiner?
3. Como diferenciar métrica, log e trace?
4. Como localizar uma requisição pelo trace ID?
5. Por que duas réplicas no mesmo notebook não equivalem a HA em duas zonas?
6. O que muda na descoberta de serviços e nos segredos ao sair do Docker Desktop para ECS?
7. O que funciona sem chave de IA e o que depende do provedor?

## Entrega

URL do repositório: https://github.com/mathfonseca-devops/arquitetura_nuvem

Revisar o conteúdo do repositório antes de enviar essa URL no Blackboard. O envio da atividade é feito pelo aluno; este projeto não envia nem encerra a tentativa no Blackboard.
