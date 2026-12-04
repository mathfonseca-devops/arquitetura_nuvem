import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
const secretFile=path.join(root,'.env');
const secrets=fs.existsSync(secretFile)?fs.readFileSync(secretFile,'utf8').split(/\r?\n/).filter(l=>/PASSWORD=|ADMIN_TOKEN=|ENCRYPTION_KEY=|API_KEY=/.test(l)).map(l=>l.slice(l.indexOf('=')+1)).filter(v=>v.length>=16):[];
const failures=[];
for(const name of new Set(files)){
 if(/(^|\/)(\.env|ACESSOS-LOCAIS\.txt|\.run)(\/|$)/.test(name))failures.push(name+': arquivo privado');
 const data=fs.readFileSync(path.join(root,name));
 if(secrets.some(value=>data.includes(Buffer.from(value))))failures.push(name+': segredo local encontrado');
 if(/\.(?:py|js|mjs|md|html|css|yaml|json|sql)$/.test(name)){
  const content=data.toString('utf8');
  if(content.includes('\uFFFD'))failures.push(name+': caractere de substituição');
  if(content.includes('\u00C3'))failures.push(name+': conferir codificação');
 }
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log(new Set(files).size+' arquivos verificados. Segredos locais não encontrados nos arquivos destinados ao Git.');
