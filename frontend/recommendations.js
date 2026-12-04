const CATALOG_VERSION='2026-12-01';
const humana='https://planos.humanasaude.com.br/rs/';
const med='https://planodesaude.medsenior.com.br/plano-porto-alegre-rs';
function recommendPlans(profile,ages){
 const older=ages.map((a,i)=>a>=49?i+1:null).filter(Boolean),children=ages.some(a=>a<18);
 const city=(profile.city||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rs=/porto alegre|canoas|caxias|\brs\b|rio grande do sul/.test(city),poa=/porto alegre/.test(city),options=[];
 if(profile.operator==='Uniodonto')options.push({id:'uniodonto-avaliacao',name:'Uniodonto · avaliação odontológica',reason:'Você demonstrou interesse em atendimento odontológico. O corretor confirmará o produto para as idades informadas.',details:'Odontológico; não substitui o plano médico.',source:'Materiais Uniodonto cadastrados na base documental',url:'',requiresConfirmation:true});
 else if(rs){
  if(profile.type==='empresarial')options.push({id:'humana-superior-cpb',name:'Humana Superior CPB · empresarial',reason:children?'Comparar uma proposta empresarial para pessoas de diferentes idades.':'Comparar a modalidade empresarial para o grupo informado.',details:'Produto empresarial divulgado para Porto Alegre e região. Confirmar vínculos, rede e abrangência.',source:'Página oficial Humana Saúde RS',url:humana,requiresConfirmation:true});
  else options.push({id:'humana-ideal-rs',name:'Humana Ideal RS · individual/familiar',reason:children?'Comparar atendimento para crianças e adultos em uma avaliação familiar.':'Comparar a modalidade individual/familiar para as idades informadas.',details:'Apartamento e coparticipação, conforme produto divulgado. Confirmar municípios atendidos e condições vigentes.',source:'Página oficial Humana Saúde RS',url:humana,requiresConfirmation:true});
  if(older.length&&poa&&profile.type!=='empresarial')for(const [id,name,detail] of [['medsenior-poa-enf','MedSênior POA · enfermaria','Acomodação em enfermaria.'],['medsenior-poa-ap','MedSênior POA · apartamento','Acomodação em apartamento.']])options.push({id,name,reason:'Comparar para '+(older.length===1?'a pessoa ':'as pessoas ')+older.join(', ')+' do grupo, em linha com o público 49+ divulgado pela operadora. Não é indicação para todo o grupo.',details:detail+' Confirmar idade comercial vigente, contratação e rede com o corretor.',source:'Página oficial MedSênior Porto Alegre; público divulgado de 49 anos ou mais',url:med,requiresConfirmation:true});
 }
 options.push({id:'comparar-com-corretor',name:'Quero comparar com o corretor',reason:rs?'Prefiro uma comparação antes de escolher um produto.':'Precisamos confirmar os produtos que atendem sua cidade antes de sugerir um plano específico.',details:'A escolha não significa contratação nem garantia de aceitação.',source:'Avaliação do corretor',url:'',requiresConfirmation:true});
 return {catalogVersion:CATALOG_VERSION,ageSummary:{people:ages.length,children:ages.filter(a=>a<18).length,adults:ages.filter(a=>a>=18&&a<49).length,older:older.length},options,notice:'Opções para comparação comercial. Preços, abrangência e condições dependem de confirmação do corretor.'};
}
