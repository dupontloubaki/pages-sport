/* Kaya Sports - service worker : reseau d'abord, jamais de version perimee.
   Les pages et donnees viennent toujours du reseau quand il repond ;
   le cache ne sert que hors ligne, avec la derniere copie visitee.
   Il sert aussi le manifest dynamique des raccourcis club (nom, icone
   initiales, lien profond) pour installer un club sur l'ecran d'accueil. */
var CACHE='kaya-sports-v190';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){
 e.waitUntil(caches.keys().then(function(noms){
  return Promise.all(noms.map(function(n){return n===CACHE?null:caches.delete(n)}));
 }).then(function(){return self.clients.claim()}));
});
function echapper(s){return String(s||'').replace(/[<>&"']/g,'')}
function initiales(nom){
 var mots=String(nom||'Kaya Sports').split(/[^A-Za-zÀ-ÿ0-9]+/).filter(Boolean);
 var ini=mots.slice(0,3).map(function(m){return m.charAt(0).toUpperCase()}).join('');
 return ini||'KS';
}
function manifestClub(url){
 var nom=url.searchParams.get('nom')||'Kaya Sports';
 var cible=url.searchParams.get('url')||'index.html';
 if(/^[a-z]+:/i.test(cible)||cible.indexOf('//')===0)cible='index.html';
 var ini=initiales(nom);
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
   return [
   {src:'icone-raccourci.svg?initiales='+encodeURIComponent(ini),sizes:'192x192',type:'image/svg+xml',purpose:'any'},
   {src:'icone-raccourci.svg?initiales='+encodeURIComponent(ini),sizes:'512x512',type:'image/svg+xml',purpose:'any'},
   {src:'icone-maskable-512.svg',sizes:'512x512',type:'image/svg+xml',purpose:'maskable'}
   ];})()};
 return new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/manifest+json'}});
}
function iconeClub(url){
 var ini=echapper(url.searchParams.get('initiales')||'KS').slice(0,3);
 var svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">'
  +'<rect width="512" height="512" fill="#061c49"/>'
  +'<circle cx="256" cy="256" r="205" fill="#f2762e"/>'
  +'<text x="256" y="305" font-family="system-ui,Arial,sans-serif" font-size="'+(ini.length>2?150:190)+'" font-weight="800" fill="#ffffff" text-anchor="middle">'+ini+'</text></svg>';
 return new Response(svg,{headers:{'Content-Type':'image/svg+xml'}});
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
