# Roteiro de apresentação: 18 minutos

| Tempo | Demonstração / assunto |
|---|---|
| 0–2 min | Cenário da corretora, problema e utilidade |
| 2–5 min | Desenho local, três camadas e dois microsserviços |
| 5–9 min | Demo ao vivo: consulta documental, novo pedido e atualização no CRM |
| 9–13 min | Grafana real: métricas, logs, trace ID e alertas |
| 13–16 min | Escala de duas réplicas e teste de falha, limites de HA local |
| 16–18 min | Plano AWS, RACI, evidências e conclusão |

## Antes da aula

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
