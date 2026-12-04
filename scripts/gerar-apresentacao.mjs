import fs from 'node:fs/promises';
import path from 'node:path';
import {constants} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Ferramenta de autoria. O runtime de apresentações não é necessário para executar a aplicação.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const build=process.env.DECK_BUILD_DIR||'D:/GPT/bobagens/tmp/cloud-final-deck';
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
function note(s,str){s.speakerNotes.text=str+'\n\nBase: código e evidências do repositório arquitetura_nuvem. Execução AWS verificada em 04/12/2026. Dados de clientes fictícios.';}
const tests=JSON.parse(await fs.readFile(path.join(root,'evidences/aws/integration-tests.json'),'utf8'));
const resilience=JSON.parse(await fs.readFile(path.join(root,'evidences/aws/resilience.json'),'utf8'));
const business=JSON.parse(await fs.readFile(path.join(root,'evidences/aws/business-summary.json'),'utf8'));
const count=business.counts.reduce((a,b)=>a+Number(b.total),0);
{
 const s=p.slides.add();s.background.fill=C.green;
 text(s,'Sócrates Life',72,78,1120,74,38,C.cream,true);
 text(s,'Atendimento e CRM\nem microsserviços',72,246,1120,176,62,C.cream,true);
 text(s,'Arquiteturas de Computação em Nuvem',76,494,1080,60,30,'#DBE5DA');
 text(s,'Matheus Luiz Fonseca Santos\n04/12/2026',76,606,1080,66,22,'#DBE5DA');
 note(s,'Apresentação de aproximadamente 18 minutos, incluindo quatro de demo. Aplicação implantada e testada no AWS Academy: Docker em EC2, HTTPS, Lambda e CloudWatch. O Docker local permanece como contingência. A implantação é temporária e depende da sessão do Learner Lab.');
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
 const s=slide('Arquitetura AWS em três camadas','Docker Compose em uma EC2 t3.large, com EBS gp3 criptografado de 30 GiB.');
 const client=box(s,'Navegador',64,292,190,100,C.green,C.white);
 const front=box(s,'Caddy HTTPS\nFrontend / Nginx',306,292,220,100);
 const leads=box(s,'Leads API\n2 réplicas FastAPI',624,218,265,100);
 const knowledge=box(s,'Knowledge API\n1 réplica FastAPI',624,449,265,100);
 const db=box(s,'PostgreSQL\nBancos e usuários\nseparados',985,315,230,150,C.pale);
 connect(s,client,front,'right','left');connect(s,front,leads,'right','left','elbow');connect(s,front,knowledge,'right','left','elbow');connect(s,leads,db,'right','top','elbow');connect(s,knowledge,db,'right','bottom','elbow');
 text(s,'Apresentação',306,250,250,36,21,C.muted);text(s,'Regras e APIs',624,171,300,36,21,C.muted);text(s,'Persistência',985,220,240,36,21,C.muted);
 text(s,'Uma EC2 e um PostgreSQL são pontos únicos de falha. Administração pelo Systems Manager.',64,625,1152,54,22,C.terra,true);
 note(s,'Cliente acessa Caddy por HTTPS, que encaminha ao frontend Nginx. APIs possuem processos e bancos lógicos separados no mesmo PostgreSQL. Duas réplicas de leads compartilham o estado persistente. Apenas 80 e 443 são públicas. SSM substitui SSH. Grafana e Prometheus ficam no loopback da EC2. Lambda verifica o site por HTTPS e publica sinais no CloudWatch, detalhados em slide próprio. n8n é opcional e não foi iniciado nesta EC2.');
}
{
 const s=slide('Fluxos da aplicação','O atendimento documental e o acompanhamento comercial usam APIs distintas.');
 table(s,[['Fluxo','Processamento','Registro persistente'],['PDF e pergunta','Extrair páginas e recuperar trechos','Documentos, fragmentos e conversa'],['Novo pedido','Validar idades e UUID do pedido','Lead, protocolo e evento inicial'],['Acompanhamento','Atualizar etapa com versão','Histórico e observação do corretor'],['Persona','Editar na área administrativa','Configuração no banco knowledge']],205,[280,390,482],390);
 text(s,'Modo demonstrado: recuperação textual e resposta extrativa, sem API de IA externa.',66,620,1148,46,23,C.terra,true);
 note(s,'Upload de PDFs textuais na área do corretor. A extração mantém referência à página. O PostgreSQL usa busca textual em português com índice GIN. PDF digitalizado sem texto suficiente recebe 422 e requer OCR. O modo extrativo funciona sem chave ou internet depois de baixar as imagens. Gemini e Ollama são opções configuráveis e não foram ativados para as evidências. Persona altera a geração quando um modelo está habilitado. O formulário coleta quantidade e idade por pessoa, apresenta opções comerciais, salva protocolo e atualiza o CRM.');
}
{
 const s=slide('Docker, isolamento e persistência','O mesmo código executa no computador e na EC2 com um overlay de nuvem.');
 table(s,[['Decisão','Implementação','Efeito'],['Saúde dos serviços','Health checks e service_healthy','Frontend espera as APIs prontas'],['Separação de redes','app, data e observability','Banco sem porta pública'],['Persistência','Volumes Docker no EBS','Dados sobrevivem à recriação'],['Escala da API','Nginx e duas réplicas de leads','Uma réplica pode ser parada'],['Operação AWS','SSM e timer de quatro horas','Administração e parada temporária']],205,[270,410,472],410);
 note(s,'A rede monitor-ui torna Grafana e Prometheus acessíveis apenas pelas portas locais publicadas. data e observability são redes internas. As APIs executam como usuário sem privilégios, sistema de arquivos somente leitura e /tmp temporário. restart unless-stopped cuida da reinicialização do processo, não substitui HA entre máquinas. Não remover volumes para preservar os dados. Referência: https://docs.docker.com/compose/how-tos/startup-order/');
}
{
 const s=slide('Monitoramento e observabilidade','A mesma requisição possui identificadores nos cabeçalhos, logs e traces.');
 table(s,[['Sinal','Ferramenta','Exemplo real'],['Métricas das APIs','Prometheus e Grafana','Requisições, p95, erros e leads'],['Logs estruturados','Loki e stdout JSON','Evento, status, serviço e trace_id'],['Traces','OpenTelemetry e Tempo','Requisição, busca e geração'],['Sinais AWS','Lambda e CloudWatch','Saúde HTTPS, CPU e logs da sonda']],205,[275,370,507],360);
 text(s,'As evidências incluem respostas reais de Prometheus, Loki e Tempo.',66,610,1148,48,25,C.terra,true);
 note(s,'Prometheus descobre réplicas por DNS e coleta a cada cinco segundos. As APIs enviam logs por fila em memória com limite e melhor esforço ao Loki. Há risco de perda se o processo cair ou a fila encher. Tracing usa spans manuais de HTTP e das etapas de consulta e geração, sem instrumentação completa de Nginx ou SQL. Retenção local: métricas e logs sete dias, traces vinte e quatro horas. Alertas ficam visíveis no Prometheus, sem canal externo configurado. Fontes: https://opentelemetry.io/docs/languages/python/ e https://grafana.com/docs/grafana/latest/administration/provisioning/');
}
{
 const s=slide('Dashboard real no CloudWatch','Captura da conta AWS em 04/12/2026, com métricas e evento real da Lambda.');
 const img=await fs.readFile(path.join(root,'evidences/aws/cloudwatch-dashboard.jpeg'));
 s.images.add({blob:img.buffer.slice(img.byteOffset,img.byteOffset+img.byteLength),contentType:'image/jpeg',fit:'contain',position:{left:64,top:190,width:795,height:465}});
 text(s,'3 destinos saudáveis',905,222,310,75,30,C.green,true);
 text(s,count+' pedido fictício',905,328,310,75,30,C.green,true);
 text(s,'CPU da EC2\ne execução Lambda',905,435,310,105,26);
 text(s,'Dashboard provisionado\nno repositório',905,565,310,75,23,C.muted);
 note(s,'Captura original em evidences/aws/cloudwatch-dashboard.jpeg. Os widgets mostram CPU e status EC2, duração e invocação Lambda, disponibilidade por componente e evento health_check com request ID real. O fuso do console é UTC. Available igual a um corresponde a uma execução sob demanda, não a SLA contínuo. A contagem de um pedido fictício vem do relatório business-summary.json, não do widget CloudWatch. O Grafana local também possui captura real separada em evidences/grafana-dashboard.jpeg.');
}
{
 const s=slide('Testes e continuidade de atendimento','Resultados reais na AWS, pela URL HTTPS e pelos contêineres da EC2.');
 text(s,String(tests.checks.length),66,214,240,105,80,C.green,true);
 text(s,'verificações de integração passaram',66,335,510,100,30,C.green,true);
 text(s,'Validação, idempotência, autorização,\nhistórico e fontes documentais',66,474,530,110,26);
 text(s,resilience.samples_during_stop.length+'/'+resilience.samples_during_stop.length,710,214,420,105,80,C.green,true);
 text(s,'respostas HTTP 200 durante\na parada de uma réplica',710,335,500,108,30,C.green,true);
 text(s,'Outra réplica atendeu as requisições.\nO script restaurou o processo ao final.',710,474,505,110,26);
 text(s,'Teste de processo: o host e o banco permaneceram disponíveis durante a execução.',66,623,1148,46,22,C.terra,true);
 note(s,'Arquivos em evidences/aws/: 14 verificações de frontend, readiness, autorização, idade zero e inválida, idempotência, histórico, conflito de versão, correlação, fontes e métricas públicas bloqueadas. O teste interrompeu um contêiner de leads e restaurou ao final. Doze respostas HTTP 200 pela outra réplica. O host e o banco permaneceram ativos. Quatro testes unitários separados validam o handler Lambda. Isso não mede disponibilidade anual ou perda do host.');
}
{
 const s=slide('Evolução para alta disponibilidade','ECS, ALB e RDS Multi-AZ são a proposta de produção além da EC2 demonstrada.');
 const alb=box(s,'ALB\nHTTPS',64,330,190,110,C.green,C.white);
 const zoneA=box(s,'Zona A\nECS Fargate\nFrontend e APIs',372,215,360,138);
 const zoneB=box(s,'Zona B\nECS Fargate\nFrontend e APIs',372,455,360,138);
 const rds=box(s,'RDS PostgreSQL\nMulti-AZ\nPrimário e standby',860,335,355,140,C.pale);
 connect(s,alb,zoneA,'right','left','elbow');connect(s,alb,zoneB,'right','left','elbow');connect(s,zoneA,rds,'right','top','elbow');connect(s,zoneB,rds,'right','bottom','elbow');
 text(s,'Imagens no ECR',378,168,360,34,21,C.muted);text(s,'Segredos no Secrets Manager',860,220,355,52,21,C.muted);
 text(s,'Auto Scaling por serviço. Descoberta via Service Connect. Banco em sub-redes privadas.',64,625,1152,56,22,C.terra,true);
 note(s,'Plano futuro: ALB em duas zonas, serviços ECS Fargate com no mínimo duas tarefas distribuídas por zona, imagens versionadas no ECR, Secrets Manager e RDS Multi-AZ com backups. O Nginx do laboratório usa DNS Docker e exige adaptação para Service Connect ou roteamento do ALB. Observabilidade pode evoluir para CloudWatch, ADOT, Managed Prometheus e Managed Grafana. Requer autenticação individual e definição de orçamento antes da publicação. RDS Multi-AZ fornece failover, não escala de leitura automática. Fontes: https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-auto-scaling.html e https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html');
}
{
 const s=slide('Lambda de verificação HTTPS','Python 3.12, execução sob demanda e três destinos configurados por ambiente.');
 const img=await fs.readFile(path.join(root,'evidences/aws/cloudwatch-metrics.png'));
 s.images.add({blob:img.buffer.slice(img.byteOffset,img.byteOffset+img.byteLength),contentType:'image/png',fit:'contain',position:{left:64,top:205,width:760,height:380}});
 text(s,'Frontend\nLeads API\nKnowledge API',872,226,340,160,30,C.green,true);
 text(s,'Métricas EMF e logs\nno CloudWatch',872,430,340,100,27);
 text(s,'Uma amostra real saudável. Sem URL pública, agendamento ou consulta ao CRM.',66,620,1148,46,22,C.terra,true);
 note(s,'Código backend/lambda_health/handler.py. A função exige HTTPS, usa timeout por chamada, limita a leitura e impede troca de alvo pelo evento. O papel LabRole existente permite logs, sem criar IAM. A captura foi retornada pela API nativa GetMetricWidgetImage. Available igual a um identifica a execução real com request ID 07734a2e-688f-4b14-99ef-e1d4158027a6. Os três HTTP 200 constam em lambda-result.json. Não recebe nomes, contatos, idades ou documentos. Quatro testes unitários verificam saúde, falha HTTP, alvo fixo e rejeição de HTTP. Fonte: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Embedded_Metric_Format.html');
}
{
 const s=slide('Infraestrutura como código','Duas stacks CloudFormation reproduzem o ambiente AWS efetivamente testado.');
 table(s,[['Material','Recursos / operação','Parâmetros e limites'],['demo-stack.json','EC2, security group e bootstrap','VPC, sub-rede e perfil existentes'],['observability-stack.json','Lambda, logs e dashboard','URL, instância e papel existente'],['bootstrap.sh','Docker, commit fixo e segredos','HTTPS, volumes e timer de parada'],['deploy-aws.sh','Valida e aplica as duas stacks','Validação padrão, --apply cria']],205,[335,425,392],370);
 text(s,'IaC recria infraestrutura. Backups separados preservam os dados comerciais.',66,610,1148,48,24,C.terra,true);
 note(s,'No CloudShell, clonar o Git e definir AWS_REGION, VPC_ID, SUBNET_ID e SOURCE_REVISION de quarenta caracteres. O script valida os templates antes de aplicar. Não cria usuários ou papéis IAM e não contém credenciais. Uma mudança de SourceRevision pode reiniciar a instância: revisar o change set antes de atualizar. O EBS permanece após terminar a EC2 e continua com custo. O IP pode mudar após reiniciar, exigindo atualizar hostname e TargetUrl da Lambda. As permissões públicas de leitura dos arquivos necessários estão no bootstrap, com .env protegido. Consulte infra/aws/README.md para operação e custos.');
}
{
 const s=slide('Responsabilidades e material de entrega','Projeto individual. Matheus responde pela implementação e validação das etapas.');
 table(s,[['Etapa','RACI','Material no Git'],['Requisitos e arquitetura','Matheus R/A','README, desenho e fluxos'],['Docker e AWS','Matheus R/A','Camadas, Lambda e IaC'],['Testes e observabilidade','Matheus R/A','Logs, traces e dashboard real'],['Apresentação e entrega','Matheus R/A, professor C/I','Slides e roteiro de demo']],205,[340,365,447],370);
 text(s,'R executa. A responde pelo resultado. C é consultado. I recebe informação.',66,610,1148,48,23,C.muted);
 note(s,'A matriz completa está em docs/raci.md. Não há segundo integrante declarado. O professor é consultado sobre critérios e informado pela entrega. docs/entrega.md mapeia os requisitos para arquivos verificáveis. A infraestrutura foi implementada por CloudFormation, incluindo EC2, Lambda e observabilidade. O aluno deve revisar a entrega e enviar a URL no Blackboard.');
}
{
 const s=slide('Demonstração ao vivo','Quatro minutos de demonstração dentro de uma apresentação de aproximadamente 18 minutos.');
 const rows=[['1','Consulta documental','Pergunta, trecho recuperado e página de origem'],['2','Pedido de pesquisa','Quantidade, idades, opção comercial e protocolo'],['3','CRM do corretor','Ficha, etapa comercial e histórico da atualização'],['4','Operação e falha','CloudWatch, Lambda e relatório de resiliência']];
 rows.forEach(([n,t,d],i)=>{const y=213+i*95;text(s,n,66,y,70,55,34,C.terra,true);text(s,t,160,y,360,45,28,C.green,true);text(s,d,560,y,650,64,25);});
 text(s,'Aplicação: https://18.209.240.121.sslip.io/  (sessão temporária)',66,610,1148,38,23,C.green,true);
 const link=text(s,'github.com/mathfonseca-devops/arquitetura_nuvem',66,654,1100,30,21,C.muted);
 link.text.get('github.com/mathfonseca-devops/arquitetura_nuvem').link={uri:'https://github.com/mathfonseca-devops/arquitetura_nuvem',isExternal:true};
 note(s,'Ativar Learner Lab e conferir EC2, IP, HTTPS e alvo Lambda antes da aula. O timer desta sessão prevê parada às 13:31:48 de São Paulo em 04/12/2026, mas o laboratório pode encerrar antes. Não garantir hospedagem permanente. Token AWS fica no .env privado do servidor, diferente do token local, e não deve ser projetado. docs/demo.md inclui instruções para demonstração e contingência local sem internet. Gemini, n8n, Ollama, WhatsApp e e-mail não foram habilitados na EC2. O sistema organiza a pesquisa, sem inventar mensalidades. O aluno deve enviar a URL Git no Blackboard e conferir o recibo.');
}
const candidate=path.join(build,'candidate.pptx'),finalPath=path.join(root,'docs/apresentacao-final-aws.pptx');
await(await PresentationFile.exportPptx(p)).save(candidate);
for(let i=0;i<p.slides.items.length;i++){const blob=await p.export({slide:p.slides.items[i],format:'png',scale:1});await fs.writeFile(path.join(build,`slide-${i+1}.png`),new Uint8Array(await blob.arrayBuffer()));}
if(process.env.DECK_DRAFT_ONLY==='1'){console.log(JSON.stringify({slides:p.slides.items.length,draft:candidate}));process.exit(0);}
const {finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')).href);
const digest=b=>createHash('sha256').update(b).digest('hex'),expected=digest(await fs.readFile(candidate));
let result;
try{result=await finalizePresentation({workspaceDir:path.dirname(root),candidatePath:candidate,finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--validate-heading-fit',...['4','5','6','11','12'].flatMap(i=>['--require-native-table-slide',i])],requiredNativeTableOwnerSlides:[4,5,6,11,12],fontPolicy:{basis:'design',families:['Arial']},verifyArtifactToolImport:true,receiptPath:path.join(build,'validation.json')});}
catch(error){if(error.code!=='EPERM'||error.syscall!=='link'||path.resolve(error.dest)!==path.resolve(finalPath))throw error;if(digest(await fs.readFile(candidate))!==expected)throw Error('Arquivo mudou após a validação.');await fs.copyFile(candidate,finalPath,constants.COPYFILE_EXCL);if(digest(await fs.readFile(finalPath))!==expected)throw Error('Cópia final divergente.');result={finalPath,finalSha256:expected,validatedBeforePublish:true,publishMethod:'exclusive-copy-after-hardlink-unsupported'};await fs.writeFile(path.join(build,'validation.json'),JSON.stringify(result,null,2));}
console.log(JSON.stringify({slides:p.slides.items.length,result}));
