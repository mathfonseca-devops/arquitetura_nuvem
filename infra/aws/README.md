# Demonstração temporária no AWS Academy

Este diretório implementa a implantação do Docker Compose em **uma EC2 t3.large, 8 GiB de RAM**, com disco gp3 criptografado de 30 GiB. Foi executada e validada no AWS Academy em 04/12/2026. É a demonstração de nuvem do laboratório, sem HA entre zonas. O desenho ECS/RDS Multi-AZ continua sendo a evolução de produção.

## Configuração utilizada

- Usar exclusivamente o Learner Lab do aluno, região `us-east-1`, VPC e sub-rede pública já existentes.
- Reutilizar `LabInstanceProfile` para administração pelo Systems Manager. O template não cria usuários, chaves ou papéis IAM.
- Abrir somente TCP 80 e 443 para o site. Caddy redireciona HTTP para HTTPS e solicita um certificado público para o hostname que resolve o IP em `sslip.io`. Esse DNS gratuito é externo à AWS e não tem garantia de disponibilidade.
- Manter PostgreSQL, APIs, Grafana, Prometheus, Loki e Tempo sem portas de entrada públicas. Acesso administrativo ao host por SSM, sem SSH aberto.
- Criar segredos novos no servidor. Não enviar `.env`, credenciais, pedidos ou PDFs comerciais deste computador. Importar apenas o PDF fictício de autoria do projeto para os primeiros testes.
- Configurar parada da EC2 após quatro horas de cada boot. A parada preserva o disco e os dados, mas não zera o custo de armazenamento. Não configura exclusão automática de dados.
- Usar créditos CPU em modo standard para evitar cobranças extras por créditos ilimitados. Carga prolongada pode reduzir o desempenho.

Estimativa indicativa para Virgínia do Norte: computação t3.large cerca de US$ 0,084/h e IPv4 público US$ 0,005/h, além do EBS e eventual tráfego. Uma sessão de quatro horas tem estimativa inferior a US$ 1 de créditos em uso leve. Isso não é um limite financeiro imposto pela AWS. O saldo e as restrições reais do laboratório precisam ser conferidos no painel. EBS gp3 de 30 GiB custa aproximadamente US$ 2,40 por mês na referência de US$ 0,08/GiB-mês, mesmo após parar a EC2. Não contratar plano pessoal ou recursos fora do Learner Lab.

Referências: [EC2 T3](https://aws.amazon.com/ec2/instance-types/t3/), [IPv4](https://aws.amazon.com/vpc/pricing/), [EBS](https://aws.amazon.com/ebs/pricing/).

## Arquivos

| Arquivo | Uso |
|---|---|
| demo-stack.json | CloudFormation para EC2 e security group |
| bootstrap.sh | Instala Docker, verifica Compose, baixa commit fixado e sobe aplicação |
| compose.cloud.yaml | Acrescenta proxy HTTPS sem alterar as portas locais do projeto |
| Caddyfile | Terminação HTTPS e encaminhamento para Nginx |
| observability-stack.json | Lambda sob demanda, retenção dos logs e dashboard CloudWatch |

O [código da Lambda](../../backend/lambda_health) e seus testes ficam separados das APIs. A função monitora os três endpoints de saúde e emite métricas EMF no CloudWatch. Não cria URL pública ou agendamento. As métricas internas das APIs, a documentação OpenAPI e o Grafana permanecem sem acesso público pelo proxy.

## Recriar por IaC

No AWS CloudShell autenticado, clonar o repositório e definir os parâmetros da conta:

```bash
git clone https://github.com/mathfonseca-devops/arquitetura_nuvem.git
cd arquitetura_nuvem
export AWS_REGION=us-east-1
export VPC_ID=ID_DA_VPC_EXISTENTE
export SUBNET_ID=ID_DA_SUBREDE_PUBLICA
export SOURCE_REVISION=$(git rev-parse HEAD)
bash scripts/deploy-aws.sh
# Depois de revisar os recursos e custos:
bash scripts/deploy-aws.sh --apply
```

O primeiro comando valida sem criar recursos. `--apply` cria/atualiza as duas stacks. Requer AWS CLI, Python e papéis existentes `LabInstanceProfile`/`LabRole` com as permissões do laboratório. O script não cria IAM. Em outra conta, fornecer `EC2_PROFILE_NAME` e `LAMBDA_ROLE_NAME` apropriados. O template inclui as configurações e o código inline da Lambda, sem exigir um bucket de artefatos ou Terraform.

O código público tem permissões de leitura compatíveis com os usuários sem privilégios dos contêineres. `.env` e a raiz do projeto no host continuam protegidos. A revisão do Git fixa a versão do código usada no bootstrap. Atualizar o parâmetro `SourceRevision` em uma stack existente pode reiniciar a instância, portanto revisar o change set antes de aplicar a um ambiente em uso.

O template precisa de revisão dos parâmetros e autorização antes de criar recursos. `CREATE_COMPLETE` confirma a infraestrutura, não a aplicação. Conferir cloud-init, health checks, emissão do certificado e consulta documental antes de anunciar a URL como funcional.

## Criação pelo terminal do laboratório

Após autorização, substituir os valores pelos IDs conferidos na própria conta. `COMMIT` deve ser o hash completo do commit que inclui estes arquivos.

```bash
aws cloudformation validate-template --template-body file://infra/aws/demo-stack.json
aws cloudformation create-stack --stack-name socrates-life-demo \
  --template-body file://infra/aws/demo-stack.json \
  --parameters ParameterKey=VpcId,ParameterValue=VPC_CONFERIDA \
    ParameterKey=SubnetId,ParameterValue=SUBREDE_PUBLICA_CONFERIDA \
    ParameterKey=SourceRevision,ParameterValue=COMMIT \
  --region us-east-1
aws cloudformation describe-stacks --stack-name socrates-life-demo --region us-east-1
```

Para conferir os resultados do host já iniciado, via SSM na pasta `/opt/socrates-life`, use `sudo python3 scripts/verify-cloud.py --base https://HOST_DA_APLICACAO --resilience`. O teste cria um pedido fictício, gera tráfego, interrompe/restaura uma réplica e grava relatórios em `evidences/aws/`. Isso altera dados de demonstração; não executar repetidamente como se fosse um health check somente de leitura.

O laboratório pode restringir serviços ou tipos de instância. Se houver AccessDenied, conferir a restrição e adaptar o plano dentro das permissões existentes, sem ampliar papéis ou políticas por conta própria.

## Administração e monitoramento

No console EC2, selecionar a instância do projeto e usar Connect > Session Manager, se disponível. No host, conferir:

```bash
sudo systemctl status socrates-life --no-pager
sudo tail -n 60 /var/log/cloud-init-output.log
sudo docker compose -f /opt/socrates-life/compose.yaml ps
sudo systemctl list-timers socrates-demo-stop.timer
```

Os segredos estão em `/opt/socrates-life/.env`, com acesso de root. Não exibir esse arquivo inteiro em gravação ou apresentação. O token da área do corretor deve ser consultado privadamente por quem administra a conta e informado apenas na página HTTPS. Para visualizar o Grafana sem publicá-lo, usar port forwarding SSM para a porta 3002. O computador cliente precisa de AWS CLI, plugin Session Manager e credenciais temporárias válidas, configuradas fora do Git.

## Parar, retomar e encerrar

Parar a instância pelo console ou aguardar o timer encerra a computação e preserva os dados. O Learner Lab também pode parar os recursos ao finalizar a sessão. Não clicar em Reset no laboratório para apenas desligar a aplicação, pois isso pode apagar recursos.

O IP público pode mudar ao reiniciar. Após uma mudança, atualizar `PUBLIC_HOST` em `.env`, reiniciar o serviço `edge` com o overlay e conferir o novo certificado antes de compartilhar o endereço.

O root EBS usa `DeleteOnTermination=false` para preservar a base ao terminar a instância. Excluir a stack/instância não remove esse disco. Para encerrar totalmente o consumo, fazer backup, identificar o volume do projeto e solicitar autorização específica antes de apagar os dados. Não remover volumes ou recursos de outros trabalhos.

## Estado da implantação

As stacks `socrates-life-demo` e `socrates-life-observability` chegaram a `CREATE_COMPLETE` em `us-east-1`. Aplicação testada: **https://18.209.240.121.sslip.io/**. [Resultados reais](../../evidences/aws/README.md): 14 verificações passaram, 12/12 respostas durante falha de uma réplica e Lambda com três HTTP 200. O modo demonstrado é extrativo e o documento é fictício.

O timer desta sessão prevê parada em **04/12/2026 às 13:31:48 de São Paulo**. A sessão do Learner Lab pode encerrar antes; sua disponibilidade prevalece. Não considerar esse link uma hospedagem permanente. O disco continua existindo após a parada.

Na primeira instalação foi necessário corrigir o checksum do Compose e a leitura dos arquivos públicos pelos contêineres sem privilégio. As correções estão no bootstrap versionado. O [registro da implantação](../../evidences/aws/deployment.json) distingue o commit inicial da stack e o commit efetivamente executado após a correção. Não atualizar `SourceRevision` apenas para ajustar esse registro, pois isso pode reiniciar o servidor.

## Executar a Lambda e consultar o dashboard

No CloudShell da mesma conta:

```bash
aws lambda invoke --function-name socrates-life-observability-healthcheck \
  --region us-east-1 /tmp/socrates-health.json
cat /tmp/socrates-health.json
```

Abra [CloudWatch: socrates-life-observability](https://us-east-1.console.aws.amazon.com/cloudwatch/home?region=us-east-1#dashboards/dashboard/socrates-life-observability). Selecione uma janela que contenha a execução e role até a tabela de eventos. É necessário login na AWS. A Lambda é invocada sob demanda, sem agendamento ou URL pública; uma amostra saudável não equivale a monitoramento contínuo ou SLA.

Para testar o código isoladamente: `python -m unittest discover -s backend/lambda_health -p 'test_*.py'`. Após alterar o handler, regenere o template com `python scripts/build-observability-template.py`, valide e aplique somente a stack de observabilidade se o servidor não precisar mudar.

## Retomar após mudança de IP

Depois de iniciar a instância no Learner Lab, confira o novo IPv4 no EC2. Em uma sessão SSM privada, edite apenas `PUBLIC_HOST` em `/opt/socrates-life/.env` para `NOVO_IP.sslip.io`. Na pasta `/opt/socrates-life`, execute:

```bash
sudo docker compose -f compose.yaml -f infra/aws/compose.cloud.yaml up -d --force-recreate edge
```

Confira o novo HTTPS e atualize o parâmetro `TargetUrl` da stack de observabilidade no CloudFormation, mantendo os demais parâmetros. O output original da stack EC2 pode continuar com o IP antigo. Não reaplique toda a stack EC2 apenas para trocar essa URL. Repita a invocação da Lambda e os testes de saúde antes da apresentação.
