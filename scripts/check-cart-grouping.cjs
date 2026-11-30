const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PWA_PLAYWRIGHT_MODULE||'playwright');
async function main(){
 const modulePath=path.resolve(__dirname,'../src/utils/cartGrouping.js');
 const {groupCartItems}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(modulePath,'utf8')).toString('base64'));
 const sample=[{id:2,title:'Balón Básquet Grip Max',price:899,size:'7',color:'Negro',qty:1},{id:2,title:'Balón Básquet Grip Max',price:899,size:'7',color:'Naranja',qty:1},{id:2,title:'Balón Básquet Grip Max',price:899,size:'7',color:'Naranja',qty:4}];
 const grouped=groupCartItems(sample);assert.equal(grouped.length,2);assert.equal(grouped[1].qty,5);assert.equal(sample[1].qty,1);assert.equal(groupCartItems([...sample,{...sample[1],size:'6',qty:1}]).length,3);
 assert.equal(groupCartItems([...sample,{...sample[1],id:3}]).length,3);assert.equal(groupCartItems([{product_id:2,talla:'7',color:'Naranja',cantidad:2},sample[2]])[0].qty,6);
 assert.deepEqual(groupCartItems(grouped),grouped);assert.deepEqual(groupCartItems(null),[]);
 const dist=path.resolve(__dirname,'../dist'),types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(dist+path.sep)){res.writeHead(403).end();return;}if(!path.extname(url.pathname))file=path.join(dist,'index.html');if(!fs.existsSync(file)){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await context.addInitScript(items=>{if(!localStorage.getItem('cart'))localStorage.setItem('cart',JSON.stringify(items));},sample);
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();await page.goto(origin+'/carrito');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')).length===2);
  assert.equal(await page.locator('.crt-item').count(),2);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cart')));assert.equal(saved[1].qty,5);
  await page.reload();await page.locator('.crt-item').first().waitFor();assert.equal(await page.locator('.crt-item').count(),2);
  const orange=page.locator('.crt-item').filter({hasText:'Naranja'});await orange.getByRole('button',{name:'+',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')).find(item=>item.color==='Naranja').qty===6);
  await orange.getByRole('button',{name:'−',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')).find(item=>item.color==='Naranja').qty===5);
  await orange.locator('.crt-remove').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')).length===1);assert.equal(await page.locator('.crt-item').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('AGRUPACIÓN OK: migración de duplicados guardados, cantidades sumadas, talla/color/producto distintos separados, sin mutar entradas y persistencia móvil. Sin límites de stock nuevos.');
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
