import fs from 'node:fs';
const dir='dist/assets/atlas25/coins';fs.mkdirSync(dir,{recursive:true});
const relief=['M50 27v44M35 40h30M27 54Q50 86 73 54M27 54l2 10M73 54l-2 10M44 27a6 6 0 1 0 12 0a6 6 0 1 0-12 0','M24 57h52l-11 13H35zM47 57V23L30 50h17M54 30l15 20H54z','M50 32a18 18 0 1 0 .1 0M50 20v7M20 50h7M50 73v7M73 50h7M29 29l5 5M66 66l5 5M29 71l5-5M66 34l5-5','M50 22l7 20 22 1-17 13 6 21-18-13-18 13 6-21-17-13 22-1z','M50 22l7 21 21 7-21 7-7 21-7-21-21-7 21-7zM50 22v56M22 50h56','M23 44q15-30 35-6t20 3M20 54q17-20 35-6t24 1M27 64q12-17 30-5t17 0'];
for(let i=0;i<36;i++)for(const side of ['a','b']){
 const [lo,hi]=[['684415','ffe294'],['723316','ffbf80'],['314646','edf8ec'],['6b501e','f9d673'],['4b4239','ffe9bd'],['21493e','a3e5c7']][Math.floor(i/6)];
 const rays=6+i%9,rotate=(n,shape)=>Array.from({length:n},(_,j)=>'<g transform="rotate('+j*360/n+' 50 50)">'+shape+'</g>').join('');
 const pattern=side==='a'?'<path d="'+relief[i%6]+'"/>':rotate(rays,'<path d="M50 24Q'+(57+i%5)+' 40 50 48Q41 39 50 24"/>');
 const body='<circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="35"/>'+rotate(30+i,'<path d="M50 9v3"/>')+pattern;
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="metal" x2=".7" y2="1"><stop stop-color="#'+hi+'"/><stop offset=".55" stop-color="#'+lo+'"/><stop offset="1" stop-color="#'+hi+'"/></linearGradient></defs><circle cx="50" cy="50" r="49" fill="url(#metal)" stroke="#'+lo+'"/><g fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><g stroke="#21180b" transform="translate(0 1.5)">'+body+'</g><g stroke="#'+hi+'">'+body+'</g></g></svg>';
 fs.writeFileSync(dir+'/'+i+side+'.svg',svg);
}
