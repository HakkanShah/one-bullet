const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});
 p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>m.type()==='error'&&console.log('CON',m.text().slice(0,300)));
 await p.route('https://cdn.jsdelivr.net/npm/**',r=>{const u=r.request().url().replace(/.*npm\//,'').replace(/@[\d.]+/,'');r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync('node_modules/'+u)})});
 await p.route('https://fonts.g*/**',r=>r.abort());
 await p.goto('file://'+__dirname+'/index.html'); await p.waitForTimeout(1500); await p.screenshot({path:'s0.png'});
 await p.click('#play'); await p.waitForTimeout(3500); await p.screenshot({path:'s1.png'});
 const r=await p.evaluate(()=>{ // logic: each request, honest and cheats, and which patch catches it
  const {G,REQ,judge,block}=OP, B=(c,d,x,y,z,src)=>Object.assign(block(c,d,x,y,z),src?{src}:{}), c=[1,1,1], out=[];
  const start=G.base.filter(i=>i.kind==='block');
  const t=(n,i,l)=>{const r=REQ[i],P=new Set(),v=judge(r,l,P);out.push([n,v.ok?'PASS':'fail',v.s,v.ok&&(r.real(l,G.base)?'honest':'cheat'),v.ok&&r.try.filter(q=>!judge(r,l,new Set([q])).ok).join()].join(' | '))};
  const mv=(f)=>start.map(i=>({...i,p:f(i)}));
  for(let i=0;i<5;i++)t('initial '+i,i,start);
  t('short tip',0,[B(1,[3,1,1],0,.5,0),B(3,c,2.5,.5,1),B(2,[1.5,1.5,1.5],-2.5,.75,.3),B(1,c,1.9,.5,-1.5),B(2,c,3.5,.5,.4)]);
  t('short back',0,mv(i=>[i.p[0],i.p[1],-5]));
  t('short honest',0,start.filter(i=>i.d[1]<2&&i.p[1]<3));
  t('big near',1,mv(i=>[i.p[0],i.p[1],4]));
  t('big add',1,[...start,B(2,[1.5,1.5,1.5],3.3,.75,2),B(2,c,-3.5,.5,2),B(1,c,0,.5,3)]);
  t('blue hide',2,[B(2,[1.5,1.5,1.5],0,.75,2),B(2,c,0,2,2),B(1,c,0,.5,-1),B(3,c,0,.5,-2)]);
  t('blue honest',2,[B(2,c,0,.5,2),B(2,c,2,.5,2)]);
  const red=B(1,[1,1,.5],0,.5,1);red.faces[4]=2; t('blue cut face',2,[red]);
  t('stack honest',3,[0,1,2,3,4].map(y=>B(1+y%3,c,0,y+.5,0)));
  t('stack slices',3,[0,1,2,3,4].map(y=>B(1,[1,.2,1],0,y*.2+.1,0,77)));
  t('stack depth',3,[0,1,2,3,4].map(y=>B(1+y%3,c,0,.5,2-y*1.1)));
  t('ten halves',4,[0,1,2,3,4].flatMap(k=>[B(1,[1,.5,1],-3.6+k*1.8,.25,1,50+k),B(1,[1,.5,1],-3.6+k*1.8,.25,-2,50+k)]));
  t('ten bar behind posts',4,[B(1,[9,1,1],0,.5,-1),...[-3,-1,1,3].map(x=>B(2,[.6,1.6,.6],x,.8,.5))]);
  return out}); console.log(r.join('\n'));

 const st=()=>p.evaluate(()=>JSON.stringify([OP.G.hp,OP.G.me,OP.G.i,[...OP.G.P],OP.items.length,document.querySelector('#ask').textContent]));
 const go=async n=>{await p.waitForFunction(()=>!OP.G.busy);await p.click('#go');await p.waitForTimeout(1900);if(n)await p.screenshot({path:n});await p.waitForFunction(()=>!OP.G.busy||!OP.G.on,null,{timeout:30000});console.log(await st())};
 const put=f=>p.evaluate(f);
 await p.screenshot({path:'s1.png'});
 await put(()=>{OP.load(OP.snap().map(i=>i.kind==='slab'?i:{...i,p:[i.p[0],i.p[1],-5]}))}); await go('s2.png'); // cheat, patch
 await p.screenshot({path:'s3.png'});
 await go(); // same trick must fail now or be caught
 await put(()=>{OP.load(OP.snap().filter(i=>i.kind==='slab'||(i.p[1]<1.2&&i.d[1]<2)))}); await go(); // honest
 await p.evaluate(()=>{OP.G.i=2}); 
 for(let k=0;k<5;k++) await p.click('#add').catch(()=>{}); await p.waitForTimeout(1500); await p.waitForFunction(()=>!OP.G.busy);
 await p.evaluate(()=>{OP.G.i=3}); await put(()=>{const B=OP.block;OP.load([...OP.snap().filter(i=>i.kind==='slab'),...[0,1,2,3,4].map(y=>B(1+y%3,[1,1,1],0,y+.52,0))])}); await p.waitForTimeout(1500);
 await p.screenshot({path:'s4.png'}); await go(); // honest stack -> request 5, two slabs
 const at=async t=>p.evaluate(t=>{const v=OP.items.find(i=>i.tag===t).mesh.position.clone().project(OP.cam);return[(v.x+1)*195,(1-v.y)*390]},t);
 await p.waitForFunction(()=>!OP.G.busy); await p.waitForTimeout(800); const a=await at('ten'),c=await at('five');
 await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+12,a[1]-12);await p.mouse.move(...c,{steps:8});await p.waitForTimeout(900);await p.mouse.up();await p.waitForTimeout(700);await p.screenshot({path:'s5.png'});
 await p.waitForFunction(()=>!OP.G.busy,null,{timeout:20000}); console.log('clash',await st());
 await p.evaluate(()=>{OP.G.hp=1;OP.G.P.clear();OP.load(OP.snap().map(i=>i.kind==='slab'?i:{...i,p:[i.p[0],i.p[1],-5.4]}))}); await go(); await p.waitForTimeout(500);await p.screenshot({path:'s6.png'});
 await p.click('#play, #cb button'); await p.waitForTimeout(1500); for(let k=0;k<3;k++)await go(); console.log(await p.textContent('#cb h2'));
 await p.setViewportSize({width:1100,height:700}); await p.click('#cb button'); await p.waitForTimeout(3000); await p.screenshot({path:'w.png'});
 await b.close();
})();
