# Configuração e uso no computador

## Primeiro acesso

1. Abra o Docker Desktop com contêineres Linux.
2. Na pasta do projeto, execute `Iniciar-Projeto.cmd`.
3. Aguarde a mensagem de aplicação pronta. Abra http://localhost:8088.
4. Para administrar, clique em **Área do corretor**. Abra o arquivo privado `ACESSOS-LOCAIS.txt` nesta pasta e informe o token administrativo na página. Não compartilhe esse arquivo.
5. A interface mantém o token apenas em memória. Recarregar a página exige informar novamente.

O CRM deste laboratório fica na própria aplicação Docker em :8088. O CRM anterior em :8770 e o site publicado continuam independentes. Pedidos novos desta aplicação ficam no PostgreSQL local, sem importar ou sobrescrever clientes do sistema anterior.

## Importar documentos

Na área do corretor, use o formulário de upload de PDF. Preencha operadora, produto, região e vigência conforme o material original. Escolha um PDF textual de até 10 MB e 200 páginas e envie. Confira o resultado em **Documentos importados**. Reenviar a mesma combinação de nome de arquivo e operadora substitui os trechos desse documento em uma transação.

Também é possível importar uma pasta:

```powershell
node scripts/manage.mjs upload "D:\GPT\bobagens\documentacao planos"
```

Esse importador é uma conveniência para a demonstração, atribui metadados provisórios e ignora nomes com “Tabela”. Confira os metadados na importação pela interface antes do uso comercial. PDFs digitalizados sem texto são recusados. Faça OCR e revise o resultado antes de enviar novamente. Os originais comerciais não entram no Git. O arquivo `fixtures/material-laboratorio.pdf` contém material fictício para reproduzir a execução em outro computador.

## Ajustar a personalidade

1. Entre na área do corretor e clique em **Editar persona**.
2. Modifique o texto, preservando a exigência de usar as fontes e informar quando faltar uma condição comercial.
3. Salve a persona. O texto fica no banco `knowledge`, tabela `settings`.
4. Faça uma nova pergunta e confira resposta e fontes.

Sugestão: “Responda com linguagem natural e objetiva. Não repita a apresentação. Explique uma condição por vez e encerre com uma próxima ação útil. Não pressione o cliente nem prometa preço ou cobertura que não esteja nas fontes.”

No modo **extractive**, a resposta apresenta trechos e não chama um modelo generativo. Nesse modo, editar a persona não reescreve os trechos. O texto passa a orientar respostas quando Gemini ou Ollama estiver habilitado.

## Provedor de inteligência

O laboratório inicia com `LLM_PROVIDER=extractive` para funcionar sem chave e permitir a demonstração local. A busca é textual no PostgreSQL, não vetorial. No modo generativo, o serviço recupera os trechos e os envia ao modelo junto com a pergunta e a persona. Isso implementa recuperação de contexto para a geração. A fonte pode estar incompleta ou desatualizada e precisa de conferência comercial.

| Opção implementada | Configuração | Dependência |
|---|---|---|
| Extrativa, padrão | `LLM_PROVIDER=extractive` | Banco e PDFs locais |
| Gemini | `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL` | Chave, internet e cotas do projeto Google |
| Ollama | `LLM_PROVIDER=ollama`, `OLLAMA_MODEL` e perfil local-ai | Download e recursos para executar o modelo |

A opção Gemini preserva a escolha anterior do projeto, feita para experimentar uma API com faixa gratuita e limites. Disponibilidade e cobrança dependem da conta e do modelo. A credencial “Sócrates Life - Gemini” cadastrada no n8n online não é transferida automaticamente para este laboratório. Nenhuma chave foi copiada. Esta implementação não usa API da OpenAI/GPT.

Para habilitar Gemini, edite o `.env` local, informe a chave somente nesse arquivo e selecione um modelo disponível na sua conta. O exemplo usa `gemini-3.5-flash-lite`. Recrie o serviço:

```powershell
docker compose up -d --force-recreate knowledge-api
```

Não publique a chave e não a coloque no frontend. Teste com dados fictícios. A implementação usa temperatura 0,2 e limite de 900 tokens de saída. Esses parâmetros ficam em `backend/knowledge/main.py`, na chamada de geração. Chave ausente retorna erro explícito, sem simular resposta do modelo.

Para Ollama, siga o perfil local-ai do README e baixe o modelo antes do teste. O consumo de recursos depende do modelo e do computador. Nenhum dos dois modos generativos foi validado com uma chave ou modelo nesta entrega. As evidências comprovam o modo extrativo.

Referências: [modelos Google](https://firebase.google.com/docs/ai-logic/models), [documentação Ollama](https://docs.ollama.com/api/chat).

## n8n

O n8n local é opcional. O fluxo está em `automation/consulta-local.json` e chama a API documental. Veja `automation/README.md` para iniciar e importar. O frontend da demonstração chama os microsserviços diretamente. As credenciais, o login e os workflows do Railway permanecem no ambiente anterior.

## Monitoramento e apresentação

Abra http://localhost:3002/d/socrates-overview. O painel permite visualizar métricas e logs sem login nesta configuração de loopback. A administração usa a senha privada do arquivo de acessos. Se não houver tráfego recente, os gráficos de taxa podem ficar em zero. Execute `node scripts/manage.mjs load` para gerar consultas reais.

Use `docs/apresentacao-final-aws.pptx` e `docs/demo.md` para a apresentação. As capturas reais estão em `evidences/grafana-dashboard.jpeg` (local) e `evidences/aws/cloudwatch-dashboard.jpeg` (AWS).

## Ambiente AWS independente

A demonstração AWS foi implantada em https://18.209.240.121.sslip.io/. O atendimento e a área do corretor são as mesmas telas. Os pedidos ficam no PostgreSQL da EC2, separados dos dados locais. Somente o documento fictício `fixtures/material-laboratorio.pdf` foi enviado; os PDFs comerciais e credenciais antigas não foram transferidos.

O token administrativo AWS é diferente do local e permanece no arquivo privado `/opt/socrates-life/.env`, acessível ao administrador via Systems Manager. Não projete nem publique esse arquivo. Grafana e Prometheus não possuem link público; consulte-os por port forwarding SSM ou use o dashboard CloudWatch autenticado.

Upload e persona seguem os mesmos passos acima. O `.env` AWS deve ser editado no servidor para habilitar um provedor; depois recrie `knowledge-api` usando **os dois arquivos Compose**, como explicado no [guia AWS](../infra/aws/README.md). A Lambda apenas verifica a saúde HTTP e registra métricas; não responde perguntas, não faz RAG e não recebe dados dos clientes. Nenhuma API da OpenAI/GPT foi usada na aplicação. O n8n anterior continua independente e o perfil n8n local não foi iniciado na EC2.
