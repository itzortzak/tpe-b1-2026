const { chromium, firefox, webkit } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const server = http.createServer((req,res)=>{
 const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html';
 const file=path.resolve(root,rel);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
 fs.readFile(file,(err,buf)=>{if(err){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(buf);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const name=process.argv[2]||'chromium';
 const browser=await ({chromium,firefox,webkit}[name]).launch();
 try{
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
   const context=await browser.newContext({viewport,acceptDownloads:true});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.on('dialog',d=>d.accept());
   await page.goto(url);
   const links=await page.locator('a[href]').evaluateAll(els=>els.map(e=>e.getAttribute('href')).filter(x=>x&&!/^(https?:|#|mailto:)/.test(x)));
   for(const link of links){assert.equal((await context.request.get(new URL(link,url).href)).ok(),true,link);}
   await page.goto(url+'TPE_B1.1_Exaskisi_v1.0.html');
   await page.locator('#type').selectOption('mcq');
   await page.locator('#length').selectOption('10');
   await page.locator('#start').click();
   assert.match(await page.locator('#position').textContent(),/1\s*\/\s*10/);
   await page.locator('#options input[type=radio]').first().check();
   await page.locator('#check').click();
   assert.equal(await page.locator('#feedback').isVisible(),true);
   assert.equal(await page.locator('#check').isDisabled(),true);
   await page.locator('#next').click();
   await page.locator('#prev').click();
   assert.equal(await page.locator('#feedback').isVisible(),true);
   await page.locator('#finish').click();
   assert.equal(await page.locator('#result').isVisible(),true);
   assert.match(await page.locator('#score').textContent(),/\/\s*10/);
   await page.locator('#new').click();
   assert.equal(await page.locator('#home').isVisible(),true);
   await page.locator('#mode').selectOption('test');
   await page.locator('#start').click();
   await page.locator('#finish').click();
   await page.locator('#resultHomeBottom').click();
   assert.equal(await page.locator('#home').isVisible(),true);
   await page.locator('#openCards').click();
   await page.locator('#fcFlip').click();
   assert.equal(await page.locator('#fcAnswer').isVisible(),true);
   await page.locator('#fcKnown').click();
   assert.match(await page.locator('#revstatus').textContent(),/Γνωστές 1/);
   await page.locator('#revHome').click();
   await page.reload();
   await page.locator('#openCards').click();
   assert.match(await page.locator('#revstatus').textContent(),/Γνωστές 1/);
   await page.locator('#revHome').click();
   const downloadPromise=page.waitForEvent('download');
   await page.locator('#progressExport').click();
   const download=await downloadPromise;
   assert.match(download.suggestedFilename(),/\.json$/);
   await page.locator('#exam').click();
   assert.equal(await page.locator('#navigation button').count(),48);
   assert.match(await page.locator('#answered').textContent(),/0\s*\/\s*42/);
   assert.match(await page.locator('#clock').textContent(),/Απομένουν/);
   const exam=await page.evaluate(()=>({general:pool.filter(q=>q.part==='general').length,special:pool.filter(q=>q.part==='special').length,groups:new Set(pool.map(q=>q.group)).size}));
   assert.deepEqual(exam,{general:30,special:18,groups:48});
   await page.evaluate(()=>{for(let i=0;i<42;i++){let q=pool[i];answers[q.id]=q.answer;drafts[q.id]=q.answer;}index=42;let q=pool[index];drafts[q.id]=q.answer;render();});
   assert.equal(await page.locator('#commit').isDisabled(),true);
   await page.locator('#finish').click();
   assert.match(await page.locator('#score').textContent(),/42\s*\/\s*42/);
   assert.deepEqual(errors,[]);
   console.log(name,viewport.width,'PASS');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
