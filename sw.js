/* Kaya Sports - service worker : reseau d'abord, jamais de version perimee.
   Les pages et donnees viennent toujours du reseau quand il repond ;
   le cache ne sert que hors ligne, avec la derniere copie visitee.
   Il sert aussi le manifest dynamique des raccourcis club (nom, icone
   lien profond) pour installer un club sur l'ecran d'accueil. */
var CACHE='kaya-sports-v193';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){
 e.waitUntil(caches.keys().then(function(noms){
  return Promise.all(noms.map(function(n){return n===CACHE?null:caches.delete(n)}));
 }).then(function(){return self.clients.claim()}));
});
function echapper(s){return String(s||'').replace(/[<>&"']/g,'')}
function manifestClub(url){
 var nom=url.searchParams.get('nom')||'Kaya Sports';
 var cible=url.searchParams.get('url')||'index.html';
 if(/^[a-z]+:/i.test(cible)||cible.indexOf('//')===0)cible='index.html';
 var manifest={
  name:nom+' · Kaya Sports',short_name:nom.slice(0,30),lang:'fr',
  id:'./raccourci-club-'+encodeURIComponent(nom),
  start_url:'./'+cible.replace(/^\.\//,''),scope:'./',display:'standalone',
  orientation:'portrait',background_color:'#0f172a',theme_color:'#0f172a',
  icons:(function(){
   var logo=url.searchParams.get('logo')||'';
   if(/^https:\/\//.test(logo))return [
    {src:logo,sizes:'192x192',purpose:'any'},
    {src:logo,sizes:'512x512',purpose:'any'},
    {src:'icone-maskable-512.svg',sizes:'512x512',type:'image/svg+xml',purpose:'maskable'}];
   /* Sans logo releve : icone Kaya Sports, plus de bulle orange
      d'initiales (Ben, 31 dec. 2026). */
   return [
   {src:'icone-192.svg',sizes:'192x192',type:'image/svg+xml',purpose:'any'},
   {src:'icone-512.svg',sizes:'512x512',type:'image/svg+xml',purpose:'any'},
   {src:'icone-maskable-512.svg',sizes:'512x512',type:'image/svg+xml',purpose:'maskable'}
   ];})()};
 return new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/manifest+json'}});
}
function iconeClub(url){
 /* Anciens liens : icone Kaya Sports generique, sans initiales ni
    bulle orange (Ben, 31 dec. 2026). */
 return fetch('icone-512.svg').then(function(r){return r.ok?r:new Response('',{status:404})});
}
self.addEventListener('fetch',function(e){
 var req=e.request;
 if(req.method!=='GET')return;
 var url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(url.pathname.endsWith('/manifest-raccourci.webmanifest')&&url.searchParams.get('nom')){
  e.respondWith(manifestClub(url));return;
 }
 if(url.pathname.endsWith('/icone-raccourci.svg')){
  e.respondWith(iconeClub(url));return;
 }
 e.respondWith(fetch(req).then(function(rep){
  if(rep&&rep.ok){
   var copie=rep.clone();
   caches.open(CACHE).then(function(c){c.put(req,copie)}).catch(function(){});
  }
  return rep;
 }).catch(function(){
  return caches.match(req,{ignoreSearch:false}).then(function(enCache){
   if(enCache)return enCache;
   if(req.mode==='navigate')return caches.match('./index.html').then(function(r){return r||Response.error()});
   return Response.error();
  });
 }));
});
