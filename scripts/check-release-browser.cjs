// Revisión aislada de pantallas y navegación; todo el backend se sustituye por datos de prueba.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PWA_PLAYWRIGHT_MODULE||'playwright');
const dist=path.resolve(__dirname,'../dist');
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json','.woff':'font/woff','.woff2':'font/woff2'};
async function main(){
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(dist+path.sep)&&file!==dist){res.writeHead(403).end();return;}if(!path.extname(url.pathname))file=path.join(dist,'index.html');if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const testProfile=fs.mkdtempSync(path.join(os.tmpdir(),'sportlike-release-check-'));let context;
 try{
  context=await chromium.launchPersistentContext(testProfile,{headless:true,channel:process.env.PWA_BROWSER_CHANNEL||'chrome',viewport:{width:1365,height:1000},serviceWorkers:'block',colorScheme:'dark'});
  await context.addInitScript(origin=>{
   if(location.origin!==origin||localStorage.getItem('light-migration-tested'))return;
   localStorage.setItem('light-migration-tested','yes');
   localStorage.setItem('sportlike-theme-preference','dark');localStorage.setItem('dark-mode','true');
   localStorage.setItem('config-app',JSON.stringify({animaciones:false,sonidos:false,darkMode:true}));
   localStorage.setItem('cart',JSON.stringify([{id:100,title:'Producto guardado',price:100,qty:2,size:'Único',color:'Único'}]));
  },origin);
  let user={id:7,nombre:'Ana',apellidoP:'Prueba',usuario:'ana_test',correo:'ana@example.test',rol:'cliente'},loginBody,promoRequests=0,failDashboard=false,lastDashboardQuery,importedProduct,orderStatus='pendiente',statusUpdates=[];
  const inventoryRow={id:11,product_id:10,branch_id:1,stock:5,min_stock:2,producto:'Tenis prueba',sucursal:'Centro',categoria:'Calzado'};
  let variants=[],savedVariants,transferred,historySection;
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin===origin)return route.continue();
   if(url.origin!=='https://sl-back.vercel.app')return route.abort();
   let status=200,data=[];
   if(url.pathname==='/api/login'){loginBody=route.request().postDataJSON();user={...user,rol:loginBody.correo==='admin@example.test'?'admin':'cliente'};data={token:'isolated-release-token',user};}
   else if(url.pathname==='/api/me')data=user;
   else if(url.pathname.includes('/promotions')){promoRequests++;status=503;data={error:'Promociones pausadas'};}
   else if(url.pathname==='/api/admin/dashboard'){lastDashboardQuery=url.searchParams.toString();status=failDashboard?503:200;data=failDashboard?{error:'Servicio no disponible'}:{salesTimeline:[],branchRanking:[],topProducts:[],recentOrders:[],resumen:{total_ordenes:5,ingresos_totales:650,preparando:1,en_camino:2},branches:[{id:1,nombre:'Centro'},{id:2,nombre:'Norte'}]};}
   else if(url.pathname==='/api/admin/products'&&route.request().method()==='POST'){importedProduct=route.request().postDataJSON();data={productId:10};}
   else if(url.pathname==='/api/admin/orders')data=[{id:91,nombre:'Ana',apellidoP:'Prueba',correo:'ana@example.test',sucursal:1,total:500,status:'pendiente',fecha:'2026-10-16T12:00:00'}];
   else if(url.pathname==='/api/admin/orders/91/status'){const body=route.request().postDataJSON();statusUpdates.push(body);orderStatus=body.status;data={status:orderStatus,message:'Estado actualizado',allowed_statuses:orderStatus==='cancelado'?[]:['en_camino','cancelado']};}
   else if(url.pathname==='/api/admin/orders/91')data={order:{id:91,nombre:'Ana',apellidoP:'Prueba',status:orderStatus,total:500},items:[{id:1,nombre:'Tenis prueba',categoria:'Calzado',cantidad:1,subtotal:500,talla:'27',color:'Negro'}]};
   else if(url.pathname.endsWith('/stats/summary'))data={resumen:{}};
   else if(url.pathname==='/api/admin/inventory/stats')data={general:{},porSucursal:[]};
   else if(url.pathname==='/api/admin/inventory')data=[inventoryRow];
   else if(url.pathname==='/api/admin/branches')data=[{id:1,nombre:'Centro',activo:1},{id:2,nombre:'Norte',activo:1}];
   else if(url.pathname==='/api/admin/inventory/11/variantes'){
    if(route.request().method()==='PUT'){savedVariants=route.request().postDataJSON();variants=savedVariants.variantes.map((v,i)=>({...v,id:i+1,stock:Number(v.stock)}));data={message:'Guardado'};}
    else data={inventory:{...inventoryRow,talla:'26,27',colores:'Negro,Blanco'},variantes:variants};
   }
   else if(url.pathname==='/api/admin/inventory/transfer'){transferred=route.request().postDataJSON();variants[0].stock-=transferred.cantidad;inventoryRow.stock-=transferred.cantidad;data={message:'Transferencia completada'};}
   else if(url.pathname==='/api/admin/historial'){historySection=url.searchParams.get('entidad');data={rows:[{id:1,usuario:'ana_test',accion:'configurar_variantes',entidad:'inventario',entidad_id:11,antes:{stock:5},despues:{stock:5,variantes:2},creado_en:'2026-10-23T12:00:00'}],hasMore:false,page:1};}
   else if(url.pathname==='/api/products/10')data={id:10,nombre:'Tenis prueba',precio:500,talla:'26,27',colores:'Negro,Blanco',stock_total:5,variantes:[{talla:'26',color:'Negro',stock:2},{talla:'27',color:'Blanco',stock:3}]};
   else if(url.pathname.includes('notificaciones')||url.pathname.endsWith('/nuevos'))data={pedidos:[],total:0};
   else if(url.pathname.includes('/monitor')||url.pathname.includes('/backups')||url.pathname.includes('/ml/')){status=503;data={error:'Servicio no disponible en esta prueba'};}
   await route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(data)});
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error('Error de navegador:',error.message);});
  const publicRoutes=['/','/catalogo','/promociones','/ayuda','/contacto','/tiendas','/aviso-privacidad','/terminos','/configuracion','/login','/register','/forgot-password'];
  for(const url of publicRoutes){await page.goto(origin+url);await page.locator('h1,h2').first().waitFor();assert.ok((await page.locator('body').innerText()).trim().length>100,'Contenido en '+url);assert.ok(!/hecho por ia|generad[oa] por ia|chatgpt|lorem ipsum/i.test(await page.locator('body').innerText()),'Sin textos ajenos en '+url);assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'light');assert.equal(await page.locator('body').getAttribute('data-bs-theme'),'light');}
  assert.deepEqual(await page.evaluate(()=>({preference:localStorage.getItem('sportlike-theme-preference'),legacy:localStorage.getItem('dark-mode'),config:JSON.parse(localStorage.getItem('config-app')),quantity:JSON.parse(localStorage.getItem('cart'))[0].qty,deviceDark:matchMedia('(prefers-color-scheme: dark)').matches})),{preference:null,legacy:null,config:{animaciones:false,sonidos:false},quantity:2,deviceDark:true});
  await page.goto(origin+'/configuracion');assert.equal(await page.getByRole('button',{name:/^(Oscuro|Claro|Automático)$/}).count(),0);await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByText('✓ Cambios guardados',{exact:true}).waitFor();assert.equal(await page.locator('body').getAttribute('data-bs-theme'),'light');
  await page.goto(origin+'/');assert.equal(await page.locator('a[href="/promociones"]').count(),0);await page.getByRole('link',{name:'Conoce nuestras tiendas',exact:true}).waitFor();
  await page.goto(origin+'/promociones');await page.getByRole('heading',{name:'Elige tu categoría',exact:true}).waitFor();assert.equal(await page.getByText('Descuento por dúo',{exact:true}).count(),0);
  await page.goto(origin+'/login');await page.getByLabel('Correo electrónico',{exact:true}).fill('ANA@EXAMPLE.TEST');await page.getByLabel('Contraseña',{exact:true}).fill('Prueba123!');await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.waitForURL(origin+'/');assert.deepEqual(loginBody,{correo:'ana@example.test',password:'Prueba123!'});
  await page.goto(origin+'/login');await page.getByLabel('Correo electrónico',{exact:true}).fill('admin@example.test');await page.getByLabel('Contraseña',{exact:true}).fill('Prueba123!');await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.waitForURL(origin+'/admin');await page.getByRole('heading',{name:'Resumen',exact:true}).first().waitFor();
  for(const section of ['productos','inventario','pedidos','usuarios','sucursales','promociones','devoluciones','resenas','mensajes','reportes','agotamiento','monitor','historial']){
   await page.goto(origin+'/admin/'+section);await page.locator('.admin-content').waitFor();await page.waitForLoadState('networkidle');assert.ok((await page.locator('.admin-content').innerText()).trim().length>5,'Contenido admin '+section);
   assert.equal(await page.locator('body').getAttribute('data-bs-theme'),'light');
  }
  assert.equal(promoRequests,0,'Las pantallas pausadas no consultan promociones');
  await page.goto(origin+'/admin/inventario');await page.getByRole('button',{name:'Talla y color',exact:true}).click();await page.getByRole('dialog').waitFor();
  await page.getByLabel('Existencias 26 Negro',{exact:true}).fill('2');await page.getByRole('button',{name:'+ Combinación',exact:true}).click();
  const newRow=page.locator('.iv-row').nth(1);await newRow.getByLabel('Talla',{exact:true}).selectOption('27');await newRow.getByLabel('Color',{exact:true}).selectOption('Blanco');await newRow.locator('input').fill('3');
  await page.getByRole('button',{name:'Guardar existencias',exact:true}).click();await page.getByText('Desglose guardado',{exact:true}).waitFor();assert.equal(savedVariants.variantes.length,2);
  await page.getByLabel('Combinación',{exact:true}).selectOption('0');await page.getByLabel('Sucursal destino',{exact:true}).selectOption('2');await page.getByRole('button',{name:'Transferir unidades',exact:true}).click();await page.getByLabel('Existencias 26 Negro',{exact:true}).waitFor();await page.waitForFunction(()=>document.querySelector('.iv-row input').value==='1');
  assert.deepEqual(transferred,{product_id:10,from_branch_id:1,to_branch_id:2,cantidad:1,talla:'26',color:'Negro'});await page.getByRole('dialog').getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.goto(origin+'/admin/historial');await page.getByText('Talla/color actualizados',{exact:true}).waitFor();await page.locator('.history-page summary').click();await page.getByRole('heading',{name:'Antes',exact:true}).waitFor();await page.locator('.history-page').getByRole('button',{name:'Permisos',exact:true}).click();await page.waitForLoadState('networkidle');assert.equal(historySection,'usuarios');
  await page.goto(origin+'/producto/10');await page.getByRole('button',{name:'26',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Color Blanco',exact:true}).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Color Negro',exact:true}).isEnabled(),true);
  await page.getByRole('button',{name:'Color Negro',exact:true}).click();await page.getByRole('button',{name:'27',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Color Blanco',exact:true}).isEnabled(),true);assert.equal(await page.getByRole('button',{name:'Color Negro',exact:true}).isDisabled(),true);
  await page.goto(origin+'/admin/pedidos');await page.getByRole('button',{name:'Ver',exact:true}).click();await page.getByText('Talla: 27 · Color: Negro',{exact:true}).waitFor();
  assert.equal(await page.locator('.ped-status-row').getByRole('button',{name:'Entregado',exact:true}).count(),0);
  await page.locator('.ped-status-row').getByRole('button',{name:'Preparando',exact:true}).click();await page.locator('.ped-status-row').getByRole('button',{name:'En camino',exact:true}).waitFor();
  page.once('dialog',dialog=>dialog.accept());await page.locator('.ped-status-row').getByRole('button',{name:'Cancelado',exact:true}).click();await page.getByText('Cancelar el pedido no realiza un reembolso automático. Revisa el pago en Mercado Pago por separado.',{exact:true}).waitFor();assert.equal(statusUpdates[1].confirm_cancellation,true);assert.equal(await page.locator('.ped-status-row button').count(),1);await page.locator('.ped-mclose').click();
  await page.goto(origin+'/admin/promociones');await page.getByText('Promociones pausadas',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:/Nueva promoción/}).count(),0);
  failDashboard=true;await page.goto(origin+'/admin');await page.getByText('No se pudo cargar el resumen completo. Intenta de nuevo para consultar cifras actualizadas.',{exact:true}).waitFor();
  failDashboard=false;await page.getByRole('button',{name:'Volver a intentar',exact:true}).click();await page.locator('.db-kpi-grid').waitFor();
  await page.getByLabel('Desde',{exact:true}).fill('2026-10-14');await page.getByLabel('Hasta',{exact:true}).fill('2026-10-14');await page.getByLabel('Sucursal',{exact:true}).selectOption('1');await page.getByRole('button',{name:'Actualizar',exact:true}).click();await page.locator('.db-kpi-grid').waitFor();
  const sent=new URLSearchParams(lastDashboardQuery);assert.equal(sent.get('branch'),'1');assert.equal(sent.get('from'),'2026-10-14');assert.equal(sent.get('to'),'2026-10-14');assert.equal(await page.getByLabel('Sucursal',{exact:true}).locator('option').count(),3);
  await page.getByLabel('Desde',{exact:true}).fill('2026-10-15');await page.getByRole('button',{name:'Actualizar',exact:true}).click();await page.getByText('La fecha inicial no puede ser posterior a la final.',{exact:true}).waitFor();
  await page.goto(origin+'/admin/productos');await page.locator('input[accept=".csv"]').setInputFiles({name:'multilinea.csv',mimeType:'text/csv',buffer:Buffer.from('nombre,precio,descripcion\r\n"Balón de prueba",299.00,"Primera línea\r\nSegunda línea, con ""comillas"""')});await page.getByRole('heading',{name:'Importar desde CSV',exact:true}).waitFor();await page.getByRole('button',{name:'Confirmar',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.pro-import-preview'));assert.equal(importedProduct.descripcion,'Primera línea\r\nSegunda línea, con "comillas"');assert.equal(importedProduct.precio,299);
  await page.setViewportSize({width:390,height:844});await page.reload();await page.getByRole('button',{name:'Abrir menú de administración',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#admin-navigation').getBoundingClientRect().x>=-1);
  const nav=await page.locator('#admin-navigation').boundingBox();assert.ok(nav.x>=-1,'Menú móvil visible');await page.locator('#admin-navigation').getByRole('link',{name:'Productos',exact:true}).click();await page.getByRole('button',{name:'Abrir menú de administración',exact:true}).waitFor();
  await page.getByRole('button',{name:'Opciones de mi cuenta',exact:true}).click();await page.getByRole('button',{name:'Cerrar sesión',exact:true}).waitFor();
  await page.goto(origin+'/admin/pedidos');await page.locator('.ped-table tbody tr').waitFor();
  assert.ok(await page.locator('.ped-card').evaluate(el=>el.scrollWidth<=el.clientWidth||getComputedStyle(el).overflowX==='auto'),'Tabla de pedidos accesible en móvil');
  await page.getByRole('button',{name:'Ver',exact:true}).click();await page.getByText('Talla: 27 · Color: Negro',{exact:true}).waitFor();
  if(process.env.PWA_SCREENSHOT_DIR){fs.mkdirSync(process.env.PWA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.PWA_SCREENSHOT_DIR,'admin-pedido-movil.png')});}
  await page.goto(origin+'/admin/inventario');await page.getByRole('button',{name:'Talla y color',exact:true}).click();await page.getByText('Desglose guardado',{exact:true}).waitFor();assert.ok(await page.getByRole('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),'Variantes sin desbordamiento horizontal en móvil');
  if(process.env.PWA_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.PWA_SCREENSHOT_DIR,'admin-variantes-movil.png')});
  await page.getByRole('dialog').getByRole('button',{name:'Cerrar',exact:true}).click();await page.goto(origin+'/admin/historial');await page.getByText('Talla/color actualizados',{exact:true}).waitFor();
  assert.equal(await page.locator('body').getAttribute('data-bs-theme'),'light');
  if(process.env.PWA_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.PWA_SCREENSHOT_DIR,'admin-historial-claro.png')});
  assert.deepEqual(errors,[]);
  console.log('REVISIÓN WEB OK: 12 rutas públicas y 13 apartados admin, siempre en claro incluso con dispositivo y preferencias antiguas en oscuro; carrito y preferencias conservados, sin selector de tema, variantes y navegación móvil funcionales. Datos ficticios; sin BD real.');
 }finally{await context?.close();await new Promise(resolve=>server.close(resolve));if(path.dirname(testProfile)===path.resolve(os.tmpdir())&&path.basename(testProfile).startsWith('sportlike-release-check-'))fs.rmSync(testProfile,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
