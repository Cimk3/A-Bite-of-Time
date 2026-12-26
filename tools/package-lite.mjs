import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {zip} from './zip.mjs';
import {png} from './art.mjs';
import {decodeRGBA} from './png-inspect.mjs';
import {losslessPNG} from './optimize-release.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const {version}=JSON.parse(readFileSync('package.json'));
const name='FangcunDistrict-Lite',build=version+'-lite.1';
const uuid={
 BP:['b36a32d1-26c4-49c0-831c-840742d53c44','631c1aab-aa5b-462b-b0c8-9abcc5a92e9f','8f80f99c-a887-4adc-8503-9d6d55d26c39'],
 RP:['13753047-ac22-4212-af6f-9e1adcf7dd3b','724a4dea-d72a-4737-a6d2-aa91a86b17f9'],
};
const tree=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const p=dir+'/'+e.name;
 assert(e.isDirectory()||e.isFile(),p);
 return e.isDirectory()?tree(p):[p];
}).sort();
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=v=>Buffer.from(JSON.stringify(v));
const stats={version,build,icons:0,models:0,setsRemoved:0,merRemoved:0,beforeTexels:0,afterTexels:0};

// Premultiply before averaging so transparent borders cannot turn into black fringes.
// Keep the geometry's virtual UV dimensions, including fractional islands.
function resize(data,icon){
 const {width:w,height:h,pixels}=decodeRGBA(data);
 stats.beforeTexels+=w*h;
 const scale=icon?w/32:(w>=128&&h>=64&&w%2===0&&h%2===0?2:1);
 assert(Number.isInteger(scale)&&scale>=1&&(!icon||w===h));
 const W=w/scale,H=h/scale,bytes=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let a=0,r=0,g=0,b=0;
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
   const i=4*((scale*y+dy)*w+scale*x+dx),k=pixels[i+3];
   a+=k;r+=pixels[i]*k;g+=pixels[i+1]*k;b+=pixels[i+2]*k;
  }
  if(a){
   const j=4*(y*W+x);
   bytes[j]=Math.round(r/a);bytes[j+1]=Math.round(g/a);bytes[j+2]=Math.round(b/a);
   bytes[j+3]=Math.round(a/(scale*scale));
  }
 }
 stats.afterTexels+=W*H;
 if(icon){
  stats.icons++;assert(bytes.some((v,i)=>i%4===3&&v>0),'Blank inventory icon');
  return png(W,H,bytes);
 }
 return scale===1?data:losslessPNG(png(W,H,bytes));
}
function pack(kind){
 const prefix='packs/FoodAndTable_'+kind+'/',files=new Map();
 const paths=tree(prefix.slice(0,-1)).map(p=>p.slice(prefix.length));
 const manifest=JSON.parse(readFileSync(prefix+'manifest.json'));
 assert.equal(manifest.header.version.join('.'),version);
 assert.equal(manifest.modules.length,uuid[kind].length-1);
 manifest.header.uuid=uuid[kind][0];
 manifest.header.name='方寸街区 Lite · Fangcun District Lite '+kind+' '+build;
 manifest.header.description='Lite · 32px icons · standard visuals · '+version;
 manifest.modules.forEach((m,i)=>m.uuid=uuid[kind][i+1]);
 if(kind==='BP')manifest.dependencies.find(d=>d.uuid).uuid=uuid.RP[0];
 else delete manifest.capabilities;
 for(const path of paths){
  let data=readFileSync(prefix+path);
  if(path==='manifest.json')data=json(manifest);
  else if(path==='mcpe_food_build.json')data=json({version,build,status:'client validation pending'});
  else if(path==='functions/mcpe_food/build_info.mcfunction')
   data=Buffer.from('tellraw @s '+JSON.stringify({rawtext:[{text:'Fangcun District Lite BP '+build+' / use matching Lite RP'}]})+'\n');
  else if(kind==='RP'&&path.endsWith('.texture_set.json')){stats.setsRemoved++;continue;}
  else if(kind==='RP'&&path.endsWith('_mer.png')){
   stats.merRemoved++;stats.beforeTexels+=data.readUInt32BE(16)*data.readUInt32BE(20);continue;
  }else if(kind==='RP'&&path.startsWith('textures/')&&path.endsWith('.png'))
   data=resize(data,path.startsWith('textures/items/'));
  else if(path.endsWith('.geo.json'))stats.models++;
  if(!path.endsWith('.png'))data=Buffer.from(data.toString('utf8').replaceAll('\r\n','\n'));
  files.set(path,data);
 }
 if(kind==='RP'){
  for(const atlas of ['item','terrain']){
   const entries=JSON.parse(files.get('textures/'+atlas+'_texture.json')).texture_data;
   for(const [key,ref] of Object.entries(entries)){
    assert(key.startsWith('mcpe_food_'));
    assert(files.has(ref.textures+'.png'),key);
   }
  }
  assert(stats.icons>0&&stats.setsRemoved>0&&stats.merRemoved>0);
 }
 return zip([...files]);
}
const bp=pack('BP'),rp=pack('RP');
const artifacts=new Map([
 [name+'_BP-'+version+'.mcpack',bp],[name+'_RP-'+version+'.mcpack',rp],
 [name+'-'+version+'.mcaddon',zip([['FoodAndTable_BP.mcpack',bp],['FoodAndTable_RP.mcpack',rp]])]
]);
const sources=['AGENTS.md','README.md','package.json','package-lock.json','tsconfig.json','LICENSE',
 ...['assets','src','docs','tools','tests'].flatMap(tree)];
artifacts.set(name+'-source-'+version+'.zip',zip(sources.sort().map(p=>[p,readFileSync(p)])));
mkdirSync('dist',{recursive:true});
const sums=[];
for(const [path,bytes] of artifacts){
 writeFileSync('dist/'+path,bytes);
 sums.push(digest(bytes)+'  '+path);
}
writeFileSync('dist/SHA256SUMS.txt',sums.join('\n')+'\n');
writeFileSync('dist/lite-report.json',JSON.stringify(stats,null,2));
console.log(stats);
