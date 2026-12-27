// One geometry plan drives both the photographic brief and editable Canvas layers.
globalThis.Artwork = (() => {
  const clean = s => String(s || '').trim().replace(/^[-–]$/, '');
  const words = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('th',{granularity:'word'}) : null;
  const rgb = c => [1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ink = c => rgb(c).reduce((a,n,i)=>a+[.2126,.7152,.0722][i]*(n/255)**2.2,0)>.19?'#08172b':'#ffffff';
  const tone = (c,k) => 'rgb('+rgb(c).map(n=>Math.round(n*k)).join(',')+')';
  function plan(v,b){
    const W=1080,H=b.h, scale=Math.min(1,H/980);
    const compare = !!(clean(v.left) && clean(v.right));
    const side = !compare && H<=1350 && (v.composition==='editorial'||H<700);
    const rows=(v.rows||[]).filter(r=>clean(r.left)&&clean(r.right)).slice(0,4);
    const points=(b.benefits||'').split('\n').map(clean).filter(Boolean);
    const facts=points.length?points:(v.points||[]).map(clean).filter(Boolean);
    
    const price=b.price||clean(v.price);
    const prices=compare && price.includes('|')?price.split('|').map(clean):[];
    const spotlight=compare && v.composition==='spotlight' && rows.length && H>=980 && b.products.length<=2;
    const table=compare && v.composition==='table' && rows.length;
    const footer=b.cta||(!b.logo&&b.brand);
    const bottom=H-(footer?H*.077:0);
    const body=spotlight?0:compare&&rows.length?Math.min(.34,.085*rows.length+.025)*H: facts.length?H*.138:0;
    const y=bottom-body-(price?H*.105:0);
    const hero=spotlight?[276,H*.27,528,y-H*.29]:side?[536,60,510,y-90]:[30,H*.252,1020,y-H*(compare ? .338 : .27)];
    return {spotlight,table,W,H,scale,compare,side,rows,facts,price,prices,footer,bottom,body,y,hero};
  }
  function prompt(v,b){
    const {spotlight,compare,side,y,H}=plan(v,b);
    const frame=spotlight?'Place '+v.left+' at 39% width and '+v.right+' at 61% width, side by side within the middle half of the frame. Keep left and right quarters quiet for specs. Keep top quarter empty and products above '+Math.floor(y/H*100)+'% height.':side?'Place the focal subject in the RIGHT half. Left 50% is quiet space for editorial copy.':
      (compare?'Two equally prominent subjects at x=25% and 75%, aligned in a shared environment with matching scale and horizon. Left: '+v.left+'. Right: '+v.right+'.':'One distinctive central hero with a legible silhouette.')+
      ' Keep the top 25% calm and low-detail. Keep the entire focal subject between 26% and '+Math.round(100*y/H-(compare?9:2))+'% of frame height.';
    const refs=b.refs.length?'Use attached designs as visual direction for color relationships, depth, framing, lighting and material finish only. Disregard all old text, logos, numbers and unrelated objects. ':'';
    const light='Commercial campaign photography, art-directed natural light, dimensional contact shadows, controlled highlights, true material microtexture, coherent lens perspective, strong tonal separation. Full bleed. ';
    if(v.mode!=='clean2step')return refs+light+v.image_prompt;
    return refs+light+'Deliver a continuous photographic plate without lettering, numbers, logos, borders, icons or graphic panels. '+
      (b.products.length?'Build an empty setting only. Real product cutouts will be composited later. Leave a clean illuminated surface and omit all featured products. '+v.setting:frame+' '+v.clean_bg_prompt);
  }
  function compose(v,b,image,palette){
    const {spotlight,table,W,H,scale,compare,side,rows,facts,price,prices,footer,bottom,body,y,hero}=plan(v,b);
    const [base,accent]=palette;
    const dark=ink(base)==='#ffffff'?base:'#10233e';
    const second=accent===dark?'#146955':accent;
    const a=[], rect=(x,t,w,h,fill,r=0)=>a.push({x,y:t,w,h,fill,r,fixed:true});
    const text=(s,x,t,w,h,size,color,extra={})=>{if(clean(s))a.push({text:clean(s),x,y:t,w,h,size:size*scale,color,...extra})};
    const img=(im,x,t,w,h,extra={})=>a.push({img:im,x,y:t,w,h,...extra});
    img(image,0,0,W,H,{fixed:true,cover:true});
    const bright=ink(base)!=='#ffffff';
    const shade=bright?'255,255,255':rgb(dark).join(',');
    rect(0,0,side?790:W,side?H:H*.42,['rgba('+shade+',.98)','rgba('+shade+',.78)','rgba('+shade+',0)']);
    a.at(-1).horizontal=side;
    const head=ink(palette[2])!==ink(base)?palette[2]:bright?'#0b2039':'#ffffff';
    if(b.logo){
      const size=116*scale, x=side?28:W-size-34;
      rect(x,0,size,size,'#ffffff',15);img(b.logo,x+6,6,size-12,size-12);
    }
    const title=clean(v.headline)||b.title;
    if(side){
      const start=b.logo?130*scale:y*.12;
      rect(48,start,86,8,second,4);
      text(title,44,start+16,470,(y-start)*.60,84,head,{align:'left',lines:3,hero:true});
      text(v.sub,48,start+(y-start)*.66,460,(y-start)*.28,34,head,{align:'left',lines:2});
    }else{
      const pad=b.logo?160*scale:46;
      text(title,pad,H*.009,W-pad*2,H*(clean(v.sub) ? .165 : .22),94,head,{lines:2,hero:true});
      if(clean(v.sub)){
        const w=Math.min(810,Math.max(300,Array.from(v.sub).length*21*scale+90));
        rect((W-w)/2,H*.18,w,H*.06,second,H*.03);
        text(v.sub,(W-w)/2+14,H*.18,w-28,H*.06,34,ink(second));
      }
    }
    const n=b.products.length;
    b.products.forEach((im,i)=>{
      const cols=n<=3?n:Math.ceil(n/2),lines=Math.ceil(n/cols),[x,t,w,h]=hero;
      img(im,x+(i%cols)*w/cols+8,t+Math.floor(i/cols)*h/lines,w/cols-16,h/lines,{product:true});
    });
    if(spotlight){
      [second,dark].forEach((c,i)=>{
        const x=i?810:16, top=H*.315, width=254, height=Math.min(H*.48,y-top-H*.02);
        const band=H*.084, rowH=(height-band)/rows.length;
        rect(x,top,width,height,'#fffffff2',24);
        rect(x,top,width,band,c,20);
        text(i?v.right:v.left,x+8,top,width-16,band,30,ink(c),{lines:2});
        rows.forEach((r,j)=>{
          const t=top+band+j*rowH;
          if(j)rect(x+16,t,width-32,2,'#ccd4df');
          if(clean(r.label))text(r.label,x+7,t+2,width-14,rowH*.35,21,'#455776');
          text(i?r.right:r.left,x+8,t+rowH*.35,width-16,rowH*.62,26,dark,{lines:2});
        });
      });
    }else if(compare){
      const h=H*.077;
      [second,dark].forEach((c,i)=>{
        rect(i*540,y-h,540,h,[c,tone(c,.72)]);
        text(i?v.right:v.left,540*i+42,y-h,456,h,39,ink(toneHex(c,.85)),{lines:2});
      });
      rect(540-35*scale,y-h/2-35*scale,70*scale,70*scale,'#ffffff',35);
      text('VS',508,y-h/2-35*scale,64,70*scale,31,dark);
    }
    if(table){
      const h=body/rows.length;
      rows.forEach((r,i)=>{
        const t=y+i*h;
        rect(0,t,540,h+1,tone(second,i%2 ? .66 : .77));
        rect(540,t,540,h+1,tone(dark,i%2 ? .72 : .95));
        if(clean(r.label)){
          rect(430,t+h*.17,220,h*.66,'#ffffff',h*.33);
          text(r.label,441,t+h*.17,198,h*.66,26,dark,{lines:2});
        }
        [r.left,r.right].forEach((s,j)=>text(s,j?664:14,t,402,h,28,j?'#ffffff':ink(toneHex(second,i%2 ? .66 : .77)),{lines:2}));
      });
    }else if(compare&&rows.length&&!spotlight){
      const h=body/rows.length;
      rows.forEach((r,i)=>{
        const t=y+i*h;
        rect(0,t,W,h+1,i%2?'#eaf0f5':'#ffffff');
        rect(0,t,9,h,second);rect(W-9,t,9,h,dark);
        const mid=clean(r.label)?228:2;
        rect((W-mid)/2,t,mid,h,i%2?tone(dark,.85):dark);
        text(r.label,(W-mid)/2+6,t,mid-12,h,26,'#ffffff',{lines:2});
        [r.left,r.right].forEach((s,j)=>text(s,j?(W+mid)/2+14:14,t,(W-mid)/2-28,h,28,dark,{lines:2,weight:500}));
      });
    }else if(facts.length&&!spotlight){
      const list=facts.slice(0,4),w=W/list.length;
      rect(0,y,W,body+1,dark);rect(0,y,W,5,second);
      list.forEach((s,i)=>{
        if(i)rect(i*w,y+body*.22,2,body*.56,'#ffffff44');
        text(s,i*w+16,y+5,w-32,body-10,32,'#ffffff',{lines:3});
      });
    }
    if(price){
      const t=y+body,h=bottom-t;
      rect(0,t,W,h+1,'#ffffff');
      const list=prices.length===2?prices:[price];
      list.forEach((s,i)=>text(s,i*W/list.length+20,t,W/list.length-40,h,58,ink(second)==='#ffffff'?second:dark));
    }
    if(footer){
      const h=H-bottom;
      rect(0,bottom,W,h,dark);rect(0,bottom,14,h,second);
      if(!b.logo&&b.brand)text(b.brand,34,bottom,b.cta?440:1012,h,29,'#ffffff',{align:b.cta?'left':'center'});
      if(b.cta){
        const w=!b.logo&&b.brand?546:W;
        rect(W-w,bottom,w,h,second);
        text(b.cta,W-w+15,bottom,w-30,h,34,ink(second));
      }
    }
    return a;
  }
  function toneHex(c,k){return '#'+rgb(c).map(n=>Math.round(n*k).toString(16).padStart(2,'0')).join('')}
  function paint(g,items,font,fx,palette){
    const gradient=(stops,it)=>{
      const grad=g.createLinearGradient(it.x,it.y,it.x+(it.horizontal?it.w:0),it.y+(it.horizontal?0:it.h));
      stops.forEach((c,i)=>grad.addColorStop(i/(stops.length-1),c));return grad;
    };
    for(const it of items){
      const {x,y,w,h}=it;g.save();
      if(it.img){
        const im=it.img,k=(it.cover?Math.max:Math.min)(w/im.width,h/im.height);
        if(it.product){g.shadowColor='#07162955';g.shadowBlur=23;g.shadowOffsetY=15}
        g.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k);
      }else if(it.fill){
        g.fillStyle=Array.isArray(it.fill)?gradient(it.fill,it):it.fill;
        g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,it.r);else g.rect(x,y,w,h);g.fill();
      }else{
        const tokens=words?Array.from(words.segment(it.text),s=>s.segment):it.text.split(/(\s+)/);
        let lines,size=Math.round(it.size);
        for(;size>=10;size--){
          g.font=(it.weight||(it.hero?800:700))+' '+size+'px "'+font+'","IBM Plex Sans Thai",sans-serif';
          lines=[''];
          for(const word of tokens){
            if(lines.at(-1)&&g.measureText(lines.at(-1)+word).width>w)lines.push(word.trimStart());
            else lines[lines.length-1]+=word;
          }
          if(lines.length<=(it.lines||1)&&lines.length*size*1.28<=h&&lines.every(l=>g.measureText(l).width<=w))break;
        }
        it.small=size<18;
        if(size<10){lines=[it.text];size=10}
        g.textAlign=it.align||'center';g.textBaseline='alphabetic';g.fillStyle=it.color;
        if(it.hero){
          if(fx==='shadow'||fx==='glow'){g.shadowColor=fx==='glow'?palette[1]:'#00000038';g.shadowBlur=fx==='glow'?18:8;g.shadowOffsetY=4}
          if(fx==='gradient')g.fillStyle=gradient(['#fff7cc','#efb646'],it);
        }
        lines.forEach((l,i)=>{
          const m=g.measureText(l),cx=it.align==='left'?x:x+w/2;
          const cy=y+h/2+(i-(lines.length-1)/2)*size*1.28+((m.actualBoundingBoxAscent??size*.8)-(m.actualBoundingBoxDescent??0))/2;
          if(it.hero&&fx==='stroke'){g.lineJoin='round';g.strokeStyle=ink(it.color);g.lineWidth=size*.09;g.strokeText(l,cx,cy,w)}
          g.fillText(l,cx,cy,w);
        });
      }
      g.restore();
    }
  }
  return {plan,prompt,compose,paint};
})();
