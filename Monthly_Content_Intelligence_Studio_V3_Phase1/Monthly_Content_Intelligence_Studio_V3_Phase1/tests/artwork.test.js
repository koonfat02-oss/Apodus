import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/artwork.js';
import image from '../api/image.js';
import director from '../api/storyboard.js';
const photo={width:1024,height:1024};
const v={mode:'clean2step',left:'รั้วเรียบ 1 ด้าน',right:'รั้วเรียบ 2 ด้าน',headline:'สวยเดี่ยว หรือ สวยคู่?',sub:'เทียบสเปกรั้ว',rows:Array.from({length:4},(_,i)=>({label:'หัวข้อ '+i,left:'ข้อความซ้าย',right:'ข้อความขวา'})),clean_bg_prompt:'hero product',setting:'sunlit empty lawn',points:[]};
const b={price:'1,850 บาท/เมตร | 2,100 บาท/เมตร',refs:['sample'],logo:photo,brand:'ขอนคอนกรีต',products:[photo,photo],cta:'ติดต่อเรา',h:1080};
const palette=['#e7f3ff','#028345','#081d3c'];
const noop=()=>{};
const ctx={save:noop,restore:noop,fill:noop,beginPath:noop,drawImage:noop,rect:noop,createLinearGradient:()=>({addColorStop:noop}),measureText(s){return {width:s.length*parseInt(this.font.split(' ')[1])*.55}},fillText(s,x,y){assert.ok(Number.isFinite(x+y))}};
for(const composition of ['compare','table','spotlight','hero','editorial']){
  for(const h of [1080,1350,608,1920])test(composition+' '+h,()=>{
    const single=['hero','editorial'].includes(composition);
    const data=single?{...v,left:'',right:'',rows:[],composition,points:['บริการ','คุณภาพ']}:{...v,composition};
    const layers=Artwork.compose(data,{...b,h,price:single?'150 บาท':b.price},photo,palette);
    assert(layers.every(l=>l.w>0&&l.h>0&&l.x>=0&&l.y>=0&&l.x+l.w<=1081&&l.y+l.h<=h+1));
    const [a,c]=layers.filter(l=>l.product);
    assert(a.x+a.w<=c.x);
    if(!single)assert(layers.some(l=>l.text==='2,100 บาท/เมตร'));
    Artwork.paint(ctx,layers,'Prompt','shadow',palette);
  });
}
test('switch between product and empty plate',()=>{
  assert.match(Artwork.prompt(v,b),/empty lawn/);
  assert.match(Artwork.prompt(v,{...b,products:[]}),/hero product/);
});
test('provider receives ref, skips thought image, no text-only fallback',async t=>{
  Object.assign(process.env,{GEMINI_API_KEY:'test',SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'test',ALLOWED_EMAILS:'test@example.test',CF_ACCOUNT_ID:'test',CF_API_TOKEN:'test'});
  let requests=[],error=false;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    if(url.endsWith('/user'))return {ok:true,json:async()=>({email:'test@example.test'})};
    requests.push(JSON.parse(opts.body));
    return {ok:!error,status:error?400:200,json:async()=>({candidates:[{content:{parts:[{text:'{}'},{thought:true,inlineData:{data:'skip'}},{inlineData:{data:'final'}}]}}]})};
  });
  const req={method:'POST',headers:{},body:{step:'art_director',brand:'ทดสอบ',refs:['sample'],prompt:'test'}};
  const res={setHeader:noop,status(n){this.code=n;return this},json(o){this.output=o}};
  await director(req,res);assert.equal(res.code,200);await image(req,res);assert.equal(res.code,200);
  assert.match(res.output.image,/final$/);
  for(const r of requests)assert.equal(r.contents[0].parts[1].inline_data.data,'sample');
  error=true;await image(req,res);assert.equal(requests.length,3);assert.equal(res.code,400);
});
test('mockup click sends WebP reference through both steps, preview, regenerate, export',async()=>{
  const all=new Map(),calls=[],downloads=[];
  const el=(key)=>{if(!all.has(key))all.set(key,{style:{},value:'',dataset:{},querySelector:el,querySelectorAll:q=>['[data-use]:checked','[data-regen-var]','[data-dl-var]'].includes(q)?[el(q)]:[],addEventListener:noop,showModal:noop,closest:()=>el('label'),getContext:()=>ctx,toDataURL:type=>type==='image/jpeg'?'data:image/jpeg;base64,ref':'data:image/png;base64,assembled',click(){downloads.push(this.href)}});return all.get(key)};
  globalThis.window=globalThis;
  globalThis.document={getElementById:()=>null,head:{appendChild:noop},body:{append:noop},createElement:el,fonts:{load:async()=>[]}};
  globalThis.Image=class {width=1024;height=1024;set src(value){this.onload()}};
  Object.assign(el('[data-pic]'),{decode:async()=>{},naturalWidth:1280,naturalHeight:1280});
  for(const [name,value] of Object.entries({provider:'gemini',ratio:'1:1',fontFace:'Prompt',varCount:'1'}))el('[data-f="'+name+'"]').value=value;
  globalThis.sb={auth:{getSession:async()=>({data:{session:{}}})}};
  globalThis.refLinks=()=>'';
  globalThis.studioAI=async body=>{calls.push(body);return {variations:[{...v,bg:palette[0],accent:palette[1],ink:palette[2]}]}};
  globalThis.fetch=async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,json:async()=>({image:'data:image/png;base64,raw',provider:'gemini'})}};
  await import('../public/mockup.js');
  openMockup({title:'เทียบรั้ว',project:'ทดสอบ',page:1,designRefs:['data:image/webp;base64,sample']});
  assert.match(el('[data-imported]').innerHTML,/webp/);
  await el('[data-make]').onclick();
  assert.match(el('[data-status]').textContent,/1\/1/);
  assert.match(el('[data-grid]').innerHTML,/assembled/);
  el('[data-regen-var]').dataset.regenVar='0';
  await el('[data-regen-var]').onclick();
  assert.equal(calls.length,3);
  for(const call of calls)assert.deepEqual(call.refs,['ref']);
  el('[data-dl-var]').dataset.dlVar='0';el('[data-dl-var]').onclick();
  assert.match(downloads[0],/assembled/);
});
