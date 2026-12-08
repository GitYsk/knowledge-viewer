import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const paths=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
let bad=false;
for(const p of paths){
 if(/(^|\/)(private|\.env[^/]*)($|\/)|\.local\.json$/.test(p)){console.error('Forbidden private file:',p);bad=true;}
 if(p.endsWith('.json')&&!['package.json','package-lock.json','tsconfig.json'].includes(p)&&!p.startsWith('tests/fixtures/')){console.error('Unexpected JSON:',p);bad=true;}
 if(/\.(png|jpg|woff2?)$/.test(p))continue;
 const text=readFileSync(p,'utf8');
 const patterns=[new RegExp('github'+'_pat_'+'[A-Za-z0-9_]{10,}'),new RegExp('gh'+'p_'+'[A-Za-z0-9]{10,}')];
 if(patterns.some(re=>re.test(text))){console.error('Possible credential in:',p);bad=true;}
}
if(bad)process.exit(1);console.log('Public source scan passed. Only fictional fixtures are permitted.');