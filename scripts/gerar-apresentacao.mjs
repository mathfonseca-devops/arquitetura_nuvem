import fs from 'node:fs/promises';
import path from 'node:path';
import {constants} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Ferramenta de autoria. O runtime de apresentações não é necessário para executar a aplicação.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const build=process.env.DECK_BUILD_DIR||'D:/GPT/bobagens/tmp/cloud-deck';
const skill=process.env.PRESENTATIONS_SKILL_ROOT||'C:/Users/mathe/.codex/plugins/cache/openai-primary-runtime/presentations/26.1123.11515/skills/presentations';
if(!process.env.RUNTIME_NODE_MODULES)throw Error('Defina RUNTIME_NODE_MODULES para o runtime de autoria.');
const req=createRequire(path.join(process.env.RUNTIME_NODE_MODULES,'__runtime__.cjs'));
const {Presentation,PresentationFile}=await import(pathToFileURL(req.resolve('@oai/artifact-tool')).href);
await fs.mkdir(build,{recursive:true});
const p=Presentation.create({slideSize:{width:1280,height:720}});
const C={green:'#163E36',cream:'#F5F0E8',ink:'#263D35',muted:'#61726A',terra:'#A46F59',line:'#D8DFD7',white:'#FFFFFF',pale:'#E8EEE7'};
function text(s,str,x,y,w,h,size=26,color=C.ink,bold=false){
 const t=s.shapes.add({geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
 t.text=str;t.text.style={fontSize:size,typeface:'Arial',color,bold,alignment:'left',verticalAlignment:'top',insets:0,autoFit:'none'};return t;
}
function slide(title,sub){const s=p.slides.add();s.background.fill=C.cream;text(s,title,64,44,1152,64,40,C.green,true);if(sub)text(s,sub,66,122,1148,64,23,C.muted);text(s,String(p.slides.items.length).padStart(2,'0'),1160,674,56,28,16,C.muted);return s;}
function box(s,str,x,y,w,h,fill=C.white,color=C.green){const b=s.shapes.add({geometry:'rect',position:{left:x,top:y,width:w,height:h},fill,line:{fill:C.line,width:1.5}});b.text=str;b.text.style={fontSize:23,typeface:'Arial',color,bold:true,alignment:'center',verticalAlignment:'middle',insets:10};return b;}
function connect(s,a,b,from='bottom',to='top',kind='straight'){s.shapes.connect(a,b,{fromSide:from,toSide:to,kind,line:{fill:C.terra,width:2.5},tail:{type:'triangle',width:'med',length:'med'}});}
function table(s,values,y=200,widths=[285,370,497],height=410){const tb=s.tables.add({rows:values.length,columns:values[0].length,left:64,top:y,width:1152,height,columnWidths:widths,values});for(let r=0;r<values.length;r++)for(let c=0;c<values[0].length;c++){const cell=tb.getCell(r,c);cell.fill=r===0?C.green:r%2?C.white:C.pale;cell.text.style={fontSize:r===0?23:22,typeface:'Arial',color:r===0?C.white:C.ink,bold:r===0};}return tb;}
function note(s,str){s.speakerNotes.text=str+'\n\nBase: código e evidências do repositório arquitetura_nuvem. Ambiente local verificado em 04/12/2026. Dados de clientes fictícios.';}
const tests=JSON.parse(await fs.readFile(path.join(root,'evidences/integration-tests.json'),'utf8'));
const resilience=JSON.parse(await fs.readFile(path.join(root,'evidences/resilience.json'),'utf8'));
const business=JSON.parse(await fs.readFile(path.join(root,'evidences/business-summary.json'),'utf8'));
const count=business.counts.reduce((a,b)=>a+Number(b.total),0);
{
 const s=p.slides.add();s.background.fill=C.green;
 text(s,'Sócrates Life',72,78,1120,74,38,C.cream,true);
 text(s,'Atendimento e CRM\nem microsserviços',72,246,1120,176,62,C.cream,true);
 text(s,'Arquiteturas de Computação em Nuvem',76,494,1080,60,30,'#DBE5DA');
 text(s,'Matheus Luiz Fonseca Santos\n04/12/2026',76,606,1080,66,22,'#DBE5DA');
 note(s,'A apresentação dura cerca de 18 minutos, incluindo quatro minutos de demonstração ao vivo. Projeto acadêmico local em Docker Desktop, preparado para discutir uma evolução AWS. O ambiente AWS ainda não foi implantado.');
}
{
 const s=slide('Cenário e requisitos','Uma corretora fictícia centraliza materiais comerciais e organiza interessados.');
 text(s,'Problema',66,218,480,50,32,C.green,true);
 text(s,'Informações espalhadas em PDFs\n\nPerguntas repetidas no atendimento\n\nDados de interessados sem acompanhamento',66,290,515,285,27);
 text(s,'Resposta da aplicação',690,218,520,50,32,C.green,true);
 text(s,'Consulta documental com fontes\n\nPedido com participantes e protocolo\n\nCRM com etapas e histórico persistente',690,290,520,285,27);
 text(s,'Três camadas, dois domínios de backend e observabilidade real no Docker.',66,623,1148,44,24,C.terra,true);
 note(s,'O projeto resolve um problema comercial real em um cenário hipotético. A consulta retorna informações dos materiais e o corretor pesquisa valores. As opções por idade orientam a comparação comercial, sem determinar elegibilidade ou afirmar qual plano é clinicamente melhor. Os requisitos da disciplina estão mapeados no README.');
}
{
 const s=slide('Arquitetura local em três camadas','O frontend distribui requisições entre processos independentes de backend.');
 const client=box(s,'Navegador',64,292,190,100,C.green,C.white);
 const front=box(s,'Frontend\nNginx',306,292,220,100);
 const leads=box(s,'Leads API\n2 réplicas FastAPI',624,218,265,100);
 const knowledge=box(s,'Knowledge API\n1 réplica FastAPI',624,449,265,100);
 const db=box(s,'PostgreSQL\nBancos e usuários\nseparados',985,315,230,150,C.pale);
 connect(s,client,front,'right','left');connect(s,front,leads,'right','left','elbow');connect(s,front,knowledge,'right','left','elbow');connect(s,leads,db,'right','top','elbow');connect(s,knowledge,db,'right','bottom','elbow');
 text(s,'Apresentação',306,250,250,36,21,C.muted);text(s,'Regras e APIs',624,171,300,36,21,C.muted);text(s,'Persistência',985,267,240,36,21,C.muted);
 text(s,'Um computador e um servidor PostgreSQL continuam sendo pontos únicos de falha.',64,625,1152,54,22,C.terra,true);
 note(s,'Frontend estático em Nginx, backend separado em Leads API e Knowledge API, e PostgreSQL persistente. Cada API possui banco e usuário próprios no mesmo servidor. A API de leads tem duas réplicas por padrão no iniciador. O Nginx resolve os nomes via DNS do Docker. Não há porta pública de banco ou API no host. As portas do frontend e das ferramentas estão limitadas ao loopback. O n8n é um adaptador opcional, separado do caminho principal da demo.');
}
{
 const s=slide('Fluxos da aplicação','O atendimento documental e o acompanhamento comercial usam APIs distintas.');
 table(s,[['Fluxo','Processamento','Registro persistente'],['PDF e pergunta','Extrair páginas e recuperar trechos','Documentos, fragmentos e conversa'],['Novo pedido','Validar idades e UUID do pedido','Lead, protocolo e evento inicial'],['Acompanhamento','Atualizar etapa com versão','Histórico e observação do corretor'],['Persona','Editar na área administrativa','Configuração no banco knowledge']],205,[280,390,482],390);
 text(s,'Modo demonstrado: recuperação textual e resposta extrativa, sem API de IA externa.',66,620,1148,46,23,C.terra,true);
 note(s,'Upload de PDFs textuais na área do corretor. A extração mantém referência à página. O PostgreSQL usa busca textual em português com índice GIN. PDF digitalizado sem texto suficiente recebe 422 e requer OCR. O modo extrativo funciona sem chave ou internet depois de baixar as imagens. Gemini e Ollama são opções configuráveis e não foram ativados para as evidências. Persona altera a geração quando um modelo está habilitado. O formulário coleta quantidade e idade por pessoa, apresenta opções comerciais, salva protocolo e atualiza o CRM.');
}
{
 const s=slide('Docker, isolamento e persistência','O Compose declara dependências, redes, volumes e verificações de prontidão.');
 table(s,[['Decisão','Implementação','Efeito'],['Saúde dos serviços','Health checks e service_healthy','Frontend espera as APIs prontas'],['Separação de redes','app, data e observability','Banco sem porta exposta no host'],['Persistência','Volumes nomeados Docker','Dados sobrevivem à recriação'],['Escala da API','Nginx e duas réplicas de leads','Uma réplica pode ser parada'],['Operação local','Scripts de início e evidências','Reprodução após clonar o Git']],205,[270,410,472],410);
 note(s,'A rede monitor-ui torna Grafana e Prometheus acessíveis apenas pelas portas locais publicadas. data e observability são redes internas. As APIs executam como usuário sem privilégios, sistema de arquivos somente leitura e /tmp temporário. restart unless-stopped cuida da reinicialização do processo, não substitui HA entre máquinas. Não remover volumes para preservar os dados. Referência: https://docs.docker.com/compose/how-tos/startup-order/');
}
{
 const s=slide('Monitoramento e observabilidade','A mesma requisição possui identificadores nos cabeçalhos, logs e traces.');
 table(s,[['Sinal','Ferramenta','Exemplo real'],['Métricas','Prometheus e Grafana','Requisições, p95, erros e leads'],['Logs estruturados','Loki e stdout JSON','Evento, status, serviço e trace_id'],['Traces','OpenTelemetry e Tempo','Requisição, busca e geração'],['Alertas','Regras no Prometheus','API indisponível e falha de banco']],205,[275,370,507],360);
 text(s,'As evidências incluem respostas reais de Prometheus, Loki e Tempo.',66,610,1148,48,25,C.terra,true);
 note(s,'Prometheus descobre réplicas por DNS e coleta a cada cinco segundos. As APIs enviam logs por fila em memória com limite e melhor esforço ao Loki. Há risco de perda se o processo cair ou a fila encher. Tracing usa spans manuais de HTTP e das etapas de consulta e geração, sem instrumentação completa de Nginx ou SQL. Retenção local: métricas e logs sete dias, traces vinte e quatro horas. Alertas ficam visíveis no Prometheus, sem canal externo configurado. Fontes: https://opentelemetry.io/docs/languages/python/ e https://grafana.com/docs/grafana/latest/administration/provisioning/');
}
{
 const s=slide('Dashboard real da aplicação','Captura do Grafana local em 04/12/2026, após tráfego e teste de falha.');
 const img=await fs.readFile(path.join(root,'evidences/grafana-dashboard.jpeg'));
 s.images.add({blob:img.buffer.slice(img.byteOffset,img.byteOffset+img.byteLength),contentType:'image/jpeg',fit:'contain',position:{left:64,top:190,width:795,height:465}});
 text(s,'3 instâncias de API',905,222,310,75,30,C.green,true);
 text(s,count+' leads fictícios',905,328,310,75,30,C.green,true);
 text(s,'Métricas e logs\nno mesmo painel',905,435,310,105,26);
 text(s,'Dashboard provisionado\nno repositório',905,565,310,75,23,C.muted);
 note(s,'Imagem original em evidences/grafana-dashboard.jpeg. A captura exibe três instâncias disponíveis, 378 requisições processadas e quinze leads fictícios. Os valores mudam quando a aplicação recebe novas operações. A contagem comercial usa max por status para evitar somar duas vezes o mesmo banco entre réplicas. O zero de erros de servidor é uma fotografia da execução, não uma garantia de ausência futura de falhas. Abrir http://localhost:3002/d/socrates-overview para mostrar o dashboard ao vivo.');
}
{
 const s=slide('Testes e continuidade de atendimento','Resultados registrados por scripts contra os contêineres em execução.');
 text(s,String(tests.checks.length),66,214,240,105,80,C.green,true);
 text(s,'verificações de integração passaram',66,335,510,100,30,C.green,true);
 text(s,'Validação, idempotência, autorização,\nhistórico e fontes documentais',66,474,530,110,26);
 text(s,resilience.samplesDuringStop.length+'/'+resilience.samplesDuringStop.length,710,214,420,105,80,C.green,true);
 text(s,'respostas HTTP 200 durante\na parada de uma réplica',710,335,500,108,30,C.green,true);
 text(s,'Outra réplica atendeu as requisições.\nO script restaurou o processo ao final.',710,474,505,110,26);
 text(s,'Teste de processo: o host e o banco permaneceram disponíveis durante a execução.',66,623,1148,46,22,C.terra,true);
 note(s,'Evidências: integration-tests.json e resilience.json. Há testes de idade zero, idade inválida, token ausente, UUID idempotente, conflito de versão, histórico, cabeçalhos de correlação e fontes recuperadas. O teste de resiliência identifica instâncias, para um contêiner de leads e consulta pelo Nginx. Todas as doze respostas obtiveram HTTP 200 na amostra registrada. Isso não mede disponibilidade anual nem recuperação após perda do computador ou do PostgreSQL.');
}
{
 const s=slide('Evolução proposta para AWS','Desenho de implantação futura, sem recursos AWS provisionados nesta etapa.');
 const alb=box(s,'ALB\nHTTPS',64,330,190,110,C.green,C.white);
 const zoneA=box(s,'Zona A\nECS Fargate\nFrontend e APIs',372,215,360,138);
 const zoneB=box(s,'Zona B\nECS Fargate\nFrontend e APIs',372,455,360,138);
 const rds=box(s,'RDS PostgreSQL\nMulti-AZ\nPrimário e standby',860,335,355,140,C.pale);
 connect(s,alb,zoneA,'right','left','elbow');connect(s,alb,zoneB,'right','left','elbow');connect(s,zoneA,rds,'right','top','elbow');connect(s,zoneB,rds,'right','bottom','elbow');
 text(s,'Imagens no ECR',378,168,360,34,21,C.muted);text(s,'Segredos no Secrets Manager',860,277,355,52,21,C.muted);
 text(s,'Auto Scaling por serviço. Descoberta via Service Connect. Banco em sub-redes privadas.',64,625,1152,56,22,C.terra,true);
 note(s,'Plano futuro: ALB em duas zonas, serviços ECS Fargate com no mínimo duas tarefas distribuídas por zona, imagens versionadas no ECR, Secrets Manager e RDS Multi-AZ com backups. O Nginx do laboratório usa DNS Docker e exige adaptação para Service Connect ou roteamento do ALB. Observabilidade pode evoluir para CloudWatch, ADOT, Managed Prometheus e Managed Grafana. Requer autenticação individual e definição de orçamento antes da publicação. RDS Multi-AZ fornece failover, não escala de leitura automática. Fontes: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-auto-scaling.html e https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html');
}
{
 const s=slide('Responsabilidades e material de entrega','Projeto individual. Matheus responde pela implementação e validação das etapas.');
 table(s,[['Etapa','RACI','Material no Git'],['Requisitos e arquitetura','Matheus R/A','README, desenho e fluxos'],['Código e ambiente Docker','Matheus R/A','Camadas, Compose e scripts'],['Testes e observabilidade','Matheus R/A','Logs, traces e dashboard real'],['Apresentação e entrega','Matheus R/A, professor C/I','Slides e roteiro de demo']],205,[340,365,447],370);
 text(s,'R executa. A responde pelo resultado. C é consultado. I recebe informação.',66,610,1148,48,23,C.muted);
 note(s,'A matriz completa está em docs/raci.md. Não há segundo integrante declarado. O professor é consultado sobre critérios e informado pela entrega e apresentação. O repositório contém todos os itens obrigatórios. A infraestrutura AWS por Terraform é opcional e não foi provisionada. O aluno envia a URL no Blackboard.');
}
{
 const s=slide('Demonstração ao vivo','Quatro minutos de demonstração dentro de uma apresentação de aproximadamente 18 minutos.');
 const rows=[['1','Consulta documental','Pergunta, trecho recuperado e página de origem'],['2','Pedido de pesquisa','Quantidade, idades, opção comercial e protocolo'],['3','CRM do corretor','Ficha, etapa comercial e histórico da atualização'],['4','Operação e falha','Grafana real e relatório da réplica interrompida']];
 rows.forEach(([n,t,d],i)=>{const y=213+i*95;text(s,n,66,y,70,55,34,C.terra,true);text(s,t,160,y,360,45,28,C.green,true);text(s,d,560,y,650,64,25);});
 text(s,'Aplicação: localhost:8088    Grafana: localhost:3002',66,610,1148,38,23,C.green,true);
 const link=text(s,'github.com/mathfonseca-devops/arquitetura_nuvem',66,654,1100,30,21,C.muted);
 link.text.get('github.com/mathfonseca-devops/arquitetura_nuvem').link={uri:'https://github.com/mathfonseca-devops/arquitetura_nuvem',isExternal:true};
 note(s,'Executar Iniciar-Projeto.cmd antes da aula. Usar apenas informações fictícias. O token administrativo fica no arquivo privado ACESSOS-LOCAIS.txt e não deve ser projetado. O roteiro completo em docs/demo.md inclui contingência sem internet. O fluxo extrativo funciona localmente após baixar as imagens. O modelo Gemini depende de chave e rede. n8n e Ollama são perfis opcionais. O projeto anterior em Railway permanece independente. Não há envio automático de e-mail, integração WhatsApp, cotação de preços ou implantação AWS concluída.');
}
const candidate=path.join(build,'candidate.pptx'),finalPath=path.join(root,'docs/apresentacao.pptx');
await(await PresentationFile.exportPptx(p)).save(candidate);
for(let i=0;i<p.slides.items.length;i++){const blob=await p.export({slide:p.slides.items[i],format:'png',scale:1});await fs.writeFile(path.join(build,`slide-${i+1}.png`),new Uint8Array(await blob.arrayBuffer()));}
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const digest=b=>createHash('sha256').update(b).digest('hex'),expected=digest(await fs.readFile(candidate));
let result;
try{result=await finalizePresentation({workspaceDir:path.dirname(root),candidatePath:candidate,finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...['4','5','6','10'].flatMap(i=>['--require-native-table-slide',i])],requiredNativeTableOwnerSlides:[4,5,6,10],fontPolicy:{basis:'design',families:['Arial']},verifyArtifactToolImport:true,receiptPath:path.join(build,'validation.json')});}
catch(error){if(error.code!=='EPERM'||error.syscall!=='link'||path.resolve(error.dest)!==path.resolve(finalPath))throw error;if(digest(await fs.readFile(candidate))!==expected)throw Error('Arquivo mudou após a validação.');await fs.copyFile(candidate,finalPath,constants.COPYFILE_EXCL);if(digest(await fs.readFile(finalPath))!==expected)throw Error('Cópia final divergente.');result={finalPath,finalSha256:expected,validatedBeforePublish:true,publishMethod:'exclusive-copy-after-hardlink-unsupported'};await fs.writeFile(path.join(build,'validation.json'),JSON.stringify(result,null,2));}
console.log(JSON.stringify({slides:p.slides.items.length,result}));
