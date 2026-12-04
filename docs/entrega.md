# Conferência da atividade

**Sócrates Life — Matheus Luiz Fonseca Santos.** Apresentação 04/12/2026, aproximadamente 18 minutos. URL para o Blackboard: https://github.com/mathfonseca-devops/arquitetura_nuvem.

| Requisito | Entrega |
|---|---|
| Cenário útil e três camadas | [README](../README.md): atendimento documental e CRM; frontend, APIs e PostgreSQL |
| Microsserviços Docker | [Compose](../compose.yaml), Dockerfiles e dois domínios de API |
| 0 — RACI | [Responsabilidades](raci.md), sem segundo integrante inventado |
| 1 — Desenho, ambiente, fluxos, HA e observabilidade | [README da arquitetura](arquitetura/README.md): local, AWS implantada e evolução Multi-AZ |
| 2 — Código de todas as camadas | [Frontend](../frontend), [backend](../backend), [banco](../database) |
| 3 — IaC opcional implementada | [CloudFormation e bootstrap](../infra/aws), [deploy](../scripts/deploy-aws.sh) |
| 4 — Logs/eventos reais | [AWS](../evidences/aws/README.md) e [local](../evidences/README.md) |
| 5 — Dashboard real | [CloudWatch AWS](../evidences/aws/cloudwatch-dashboard.jpeg) e [Grafana local](../evidences/grafana-dashboard.jpeg) |
| 6 — PPT até 20 minutos | [Apresentação final AWS](apresentacao-final-aws.pptx), 13 slides com notas |
| Demonstração | [Roteiro ao vivo e contingência](demo.md); não há vídeo gravado |
| Envio Blackboard | O aluno deve enviar a URL do repositório e conferir o recibo |

Validado na AWS: 14 testes de integração, 12/12 chamadas durante a parada de uma réplica e Lambda real com três destinos saudáveis. Quatro testes unitários da Lambda passaram. Gemini, Ollama, WhatsApp e e-mail não foram habilitados. A interface identifica o modo extrativo.

A EC2 única não implementa HA entre zonas. ECS/ALB/RDS Multi-AZ são evolução proposta. O link depende do Learner Lab e do timer de parada; antes da aula, siga o guia de retomada e confira o IP. O Docker local é a contingência. RPO/RTO são metas propostas, não resultados medidos.
