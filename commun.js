const $=id=>document.getElementById(id);
const fmtD=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short'}).format(d);
const fmtT=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}).format(d);
const fmtFull=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Ouverture en haut, jamais au milieu (Ben, 31 dec. 2026, capture rugby
   regional favori ROC : la page s'ouvrait au milieu de la carte).
   Cause : la barre collante du haut fait ~340 px sur telephone (nav +
   onglets sur deux lignes + Toutes regions/Retour sport), mais
   scroll-padding-top ne prevoyait que 150 px en mobile : le haut de la
   carte favori passait sous la barre. On mesure donc la hauteur reelle
   de la barre, on vise le haut de l'encart favori (prochain match) juste
   sous la barre, sans defilement doux a l'ouverture, avec une correction
   apres les chargements tardifs (logos, encart reconstruit) seulement si
   Ben n'a pas defile lui-meme entre-temps. */
function hauteurBarreHaute(){const b=document.querySelector('.barre-boutons-haut');return b?Math.ceil(b.getBoundingClientRect().height):0}
function majScrollPadding(){const h=hauteurBarreHaute();if(h)document.documentElement.style.scrollPaddingTop=(h+8)+'px'}
function defilerVersHaut(el,doux){
 if(!el||!el.getBoundingClientRect)return;
 majScrollPadding();
 const y=el.getBoundingClientRect().top+window.scrollY-hauteurBarreHaute()-8;
 window.scrollTo({top:Math.max(0,Math.round(y)),behavior:doux?'smooth':'auto'});
}
function ouvrirEnHaut(cible){
 const trouver=()=>typeof cible==='function'?cible():cible;
 defilerVersHaut(trouver(),false);
 let y0=window.scrollY,bouge=false;
 const surveiller=()=>{if(Math.abs(window.scrollY-y0)>4)bouge=true};
 window.addEventListener('scroll',surveiller,{passive:true});
 [120,450].forEach(t=>setTimeout(()=>{
  if(!bouge){const el=trouver();if(el&&el.isConnected){defilerVersHaut(el,false);y0=window.scrollY}}
  if(t===450)window.removeEventListener('scroll',surveiller);
 },t));
}
function cibleEncartFavori(repli){return document.querySelector('.tournois-ordre')||repli||document.querySelector('main')}
if(/^#(club=|equipe-)/.test(location.hash||'')){try{history.scrollRestoration='manual'}catch(e){}}
async function getJSON(url){const hosts=[url,url.replace('site.api.espn.com','site.web.api.espn.com')];let last;
 for(const h of [...new Set(hosts)]){try{const r=await fetch(h,{cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}catch(e){last=e}}throw last}
function ymd(d){return d.toISOString().slice(0,10).replaceAll('-','')}
async function scoreboardDays(path,offsets){const all=[];let ok=0;
 for(const o of offsets){try{const d=await getJSON('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+ymd(new Date(Date.now()+o*864e5))+'&limit=100');ok++;all.push(...(d.events||[]))}catch(e){}}
 if(!ok)throw new Error('aucune source');const seen=new Set();const ev=all.filter(e=>!seen.has(e.id)&&seen.add(e.id)).sort((a,b)=>a.date.localeCompare(b.date));
 window.__matchEnCours=ev.some(e=>e.status.type.state==='in');
 const futur=ev.filter(e=>!e.status.type.completed&&e.status.type.state!=='in').map(e=>new Date(e.date).getTime());
 window.__prochainMatch=futur.length?Math.min(...futur):null;return ev}
function channels(comp){const names=new Set();(comp.broadcasts||[]).forEach(b=>(b.names||[]).forEach(x=>names.add(x)));return [...names].join(' · ')}
/* Canal+ : aucun lien profond direct fiable documenté pour l'application. Sur Android,
   canalplus.com/live/ est routé vers l'application, qui ignore le chemin et tombe sur son
   accueil (signalé par Ben le 27 déc. 2026, deux fois). On force donc l'ouverture dans le
   navigateur (Brave, repli Chrome, repli page live) : la page live officielle y affiche les
   chaînes en direct, Canal+, Canal+ Sport et Canal+ Live numérotés, à lancer d'un tap. */
function ouvrirCanal(){
 const live='https://www.canalplus.com/live/';
 if(/Android/i.test(navigator.userAgent)){
  const intent=pkg=> 'intent://www.canalplus.com/live/#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package='+pkg+';S.browser_fallback_url='+encodeURIComponent(pkg==='com.brave.browser'?intent('com.android.chrome'):live)+';end';
  location.href=intent('com.brave.browser');return}
 window.open(live,'_blank','noopener')}
/* Chaînes officielles vérifiées le 27 décembre 2026 : aucun lien inventé, absent = pas de bouton. */
const CHAINES_LIVE=[[/canal\+/i,'Canal+',null],[/ligue ?1\+/i,'Ligue 1+','https://plus.ligue1.com/'],[/bein/i,'beIN SPORTS','https://www.beinsports.com/france/'],[/prime video/i,'Prime Video','https://www.primevideo.com/'],[/france ?2|france ?3|france t[ée]l[ée]visions|france\.tv/i,'france.tv','https://www.france.tv/sport/'],[/eurosport/i,'Eurosport','https://www.eurosport.fr/'],[/dazn/i,'DAZN','https://www.dazn.com/fr-FR/home'],[/rmc sport/i,'RMC Sport','https://rmcsport.bfmtv.com/']];
function infoChaine(chaine){const c=String(chaine||'');
 const canal=c.match(/canal\+\s*(live\s*\d+|sport\s*360|sport|foot)?/i);
 if(canal)return{nom:'Canal+'+(canal[1]?' '+canal[1].replace(/\s+/g,' ').replace(/^./,x=>x.toUpperCase()):''),url:null};
 for(const [re,nom,url] of CHAINES_LIVE.slice(1))if(re.test(c))return{nom,url};return null}
function ouvrirChaine(nom){if(/^Canal\+/i.test(nom)){ouvrirCanal();return}const info=CHAINES_LIVE.find(x=>x[1]===nom);if(!info||!info[2])return;window.open(info[2],'_blank','noopener')}
function boutonDirect(sport,chaine,simple){const info=infoChaine(chaine);if(!info)return'';
 const sp=String(sport||'Sport').replace(/^[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\s]+/u,'');
 return '<button type="button" class="canalbtn" onclick="ouvrirChaine(\''+info.nom+'\')">🔴 '+esc(sp)+' en direct'+(simple?'':' · Ouvrir '+esc(info.nom))+'</button>'}
function sportDepuisPath(path){path=String(path||'');if(/rugby/i.test(path))return'Rugby';if(/soccer|foot/i.test(path))return'Foot';if(/basket/i.test(path))return'Basket';if(/tennis/i.test(path))return'Tennis';return'Sport'}
function matchRow(e,hl,chaine,entourer,favNom){const c=e.competitions[0],done=e.status.type.completed,live=e.status.type.state==='in';
 const scores=c.competitors.map(x=>parseFloat(x.score));
 const t=c.competitors.map((x,i)=>{let cls='';
  if(done&&scores[0]!==scores[1])cls=scores[i]>scores[1-i]?'win':'loss';
  else if(done)cls='draw';
  return `${esc(x.team.displayName)}${done||live?' <b class="'+cls+'">'+esc(x.score)+'</b>':''}`}).join(' – ');
 const when=live?'En direct · '+esc(e.status.type.shortDetail||''):fmtD(new Date(e.date))+' · '+fmtT(new Date(e.date));
 let badge='';favNom=favNom||window.FAV_NOM;if(done&&hl&&favNom){const idx=c.competitors.findIndex(x=>x.team.displayName.includes(favNom)||favNom.includes(x.team.displayName));
 if(idx>=0){const r=scores[idx]>scores[1-idx]?['VICTOIRE','win']:scores[idx]<scores[1-idx]?['DÉFAITE','loss']:['NUL','draw'];
  badge=' <b class="'+r[1]+' badge">'+r[0]+'</b>'}}
 const ch=chaine||channels(c);
 const domEspn=(c.competitors.find(x=>x.homeAway==='home')||c.competitors[0]).team.displayName;
 const cal=(!done&&!live&&new Date(e.date).getTime()>Date.now())?calBouton(calEvenementESPN(e,CAL_COMPETITIONS[window.SPORT_PATH]||'Sport',CAL_DUREES[window.SPORT_PATH]||120,ch),billetteriePour(domEspn,sportBilletterie(window.SPORT_PATH))):'';
 const canalLive=(live&&boutonDirect(sportDepuisPath(window.SPORT_PATH),ch))?'<div class="calzone">'+boutonDirect(sportDepuisPath(window.SPORT_PATH),ch)+'</div>':'';
 return `<div class="row${hl?' favrow':''}" ${hl?'style="font-weight:700"':''}><span>${t}${badge}${ch?'<br><span class="chan">📺 '+esc(ch)+'</span>':''}</span><span class="muted">${when}</span></div>${cal}${canalLive}${done||live?'<div class="compo"><button class="compobtn" onclick="toggleCompo(this,\''+e.id+'\')">👥 Compositions</button><div class="compozone" hidden></div></div>':''}`}
async function refreshAll(jobs,silencieux){const btn=$('maj');if(!silencieux){btn.disabled=true;btn.textContent='Mise à jour…'}let ok=0;
 const res=await Promise.allSettled(jobs.map(j=>j()));
 res.forEach(r=>{if(r.status==='fulfilled')ok++});
 if(ok>0){$('majdate').textContent='Mis à jour '+fmtFull(new Date())}
 $('msg').textContent=ok===jobs.length?'':(ok>0?'Certaines sections n\'ont pas répondu : leurs dernières données restent affichées.':'Récupération impossible pour le moment, réessaie avec « Mettre à jour ». Les dernières données restent affichées.');
 $('msg').className=ok===jobs.length?'muted':'err';if(!silencieux){btn.disabled=false;btn.textContent='↻ Mettre à jour'}}

function autoRefresh(jobs){setInterval(()=>{if(document.hidden)return;const bientot=window.__prochainMatch&&window.__prochainMatch-Date.now()<600000;if(window.__matchEnCours||bientot)refreshAll(jobs,true)},60000)}
function getFav(cle,defaut){try{const v=localStorage.getItem(cle);return v===null?defaut:v}catch(e){return defaut}}
function setFav(cle,val){try{localStorage.setItem(cle,val)}catch(e){}}
function remplirChoix(id,equipes,actuelle,auChangement){const s=$(id);if(!s)return;
 s.innerHTML='<option value=""'+(actuelle?'':' selected')+'>Aucun favori</option>'+equipes.map(e=>`<option value="${esc(e[0])}"${e[0]===actuelle?' selected':''}>${esc(e[1])}</option>`).join('');
 s.onchange=()=>auChangement(s.value)}
function matchEquipe(e,nom){return e.competitions[0].competitors.some(x=>x.team.displayName===nom||x.team.displayName.includes(nom)||nom.includes(x.team.displayName))}
async function tousResultats(path,debut,joursGardes,progres){
 const dates=[];let d=new Date(debut+'T12:00:00Z');const fin=new Date();
 while(d<=fin){if(!joursGardes||joursGardes.includes(d.getUTCDay()))dates.push(new Date(d));d=new Date(d.getTime()+864e5)}
 const ev=[];let fait=0;
 for(let i=0;i<dates.length;i+=8){
  const lot=dates.slice(i,i+8);
  const res=await Promise.allSettled(lot.map(x=>getJSON('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+ymd(x)+'&limit=100')));
  res.forEach(r=>{if(r.status==='fulfilled')ev.push(...(r.value.events||[]))});
  fait+=lot.length;if(progres)progres(fait,dates.length)}
 const seen=new Set();return ev.filter(e=>e.status.type.completed&&!seen.has(e.id)&&seen.add(e.id)).sort((a,b)=>b.date.localeCompare(a.date))}
function boutonSaison(idBouton,idZone,path,debut,joursGardes,estFav,chaine,favNom){
 const btn=$(idBouton);if(!btn)return;
 btn.onclick=async()=>{btn.disabled=true;btn.textContent='Chargement de la saison…';
  try{const ev=await tousResultats(path,debut,joursGardes,(f,t)=>{btn.textContent='Chargement… '+Math.round(f/t*100)+' %'});
   $(idZone).innerHTML='<p class="muted">'+ev.length+' matchs terminés depuis le début de la saison, du plus récent au plus ancien.</p>'+ev.map(e=>matchRow(e,estFav(e),chaine,true,favNom?favNom():null)).join('');
   btn.textContent='Résultats de la saison affichés'}catch(e){btn.disabled=false;btn.textContent='Réessayer le chargement de la saison';$(idZone).innerHTML='<p class="err">Chargement impossible pour le moment.</p>'}}}
async function toggleCompo(btn,id){
 const zone=btn.nextElementSibling;
 if(!zone.hidden){zone.hidden=true;btn.textContent='👥 Compositions';return}
 zone.hidden=false;btn.textContent='👥 Masquer les compositions';
 if(zone.dataset.charge)return;
 zone.innerHTML='<p class="muted">Chargement des compositions…</p>';
 try{const s=await getJSON('https://site.api.espn.com/apis/site/v2/sports/'+window.SPORT_PATH+'/summary?event='+id);
  let html='';
  if(s.rosters&&s.rosters.length){
   html=s.rosters.map(r=>'<h3>'+esc(r.team.displayName)+'</h3><ol>'+r.roster.map(p=>'<li>'+esc(p.athlete.displayName)+(p.position?' <span class="muted">('+esc(p.position.displayName||p.position.name||'')+')</span>':'')+(p.starter===false?' <span class="muted">remplaçant</span>':'')+'</li>').join('')+'</ol>').join('');
  }else if(s.boxscore&&s.boxscore.players){
   html=s.boxscore.players.map(t=>'<h3>'+esc(t.team.displayName)+'</h3><ol>'+t.statistics[0].athletes.map(a=>'<li>'+esc(a.athlete.displayName)+(a.starter?' <span class="muted">titulaire</span>':'')+'</li>').join('')+'</ol>').join('');
  }
  zone.innerHTML=html||'<p class="muted">Compositions non disponibles pour ce match.</p>';
  zone.dataset.charge='1';
 }catch(e){zone.innerHTML='<p class="err">Compositions impossibles à charger pour le moment.</p>'}}
const STATS_FR={gamesPlayed:'Matchs joués',avgMinutes:'Minutes par match',fieldGoalPct:'% tirs',threePointPct:'% tirs à 3 pts',freeThrowPct:'% lancers francs',avgRebounds:'Rebonds par match',avgAssists:'Passes décisives par match',avgBlocks:'Contres par match',avgSteals:'Interceptions par match',avgFouls:'Fautes par match',avgTurnovers:'Ballons perdus par match',avgPoints:'Points par match',starts:'Titularisations',foulsCommitted:'Fautes commises',foulsSuffered:'Fautes subies',yellowCards:'Cartons jaunes',redCards:'Cartons rouges',totalGoals:'Buts',goalAssists:'Passes décisives',totalShots:'Tirs',shotsOnTarget:'Tirs cadrés',offsides:'Hors-jeu',cleanSheet:'Matchs sans encaisser',saves:'Arrêts',goalsConceded:'Buts encaissés'};
async function majJoueurs(path,equipe,cle){
 const sel=$('choixjoueur');if(!sel)return;
 const teams=await getJSON('https://site.api.espn.com/apis/site/v2/sports/'+path+'/teams?limit=100');
 const t=teams.sports[0].leagues[0].teams.map(x=>x.team).find(x=>x.displayName===equipe||x.displayName.includes(equipe)||equipe.includes(x.displayName));
 if(!t){$('statsjoueur').textContent='Équipe introuvable.';return}
 const r=await getJSON('https://site.api.espn.com/apis/site/v2/sports/'+path+'/teams/'+t.id+'/roster');
 const ath=(r.athletes||[]).slice().sort((a,b)=>a.displayName.localeCompare(b.displayName));
 const actuel=getFav(cle,'');
 remplirChoix('choixjoueur',ath.map(a=>[String(a.id),a.displayName]),actuel,v=>{setFav(cle,v);afficheStatsJoueur(path,v)});
 const choisi=ath.find(a=>String(a.id)===actuel)||ath[0];
 if(choisi){sel.value=String(choisi.id);afficheStatsJoueur(path,String(choisi.id))}}
async function afficheStatsJoueur(path,id){
 const zone=$('statsjoueur');zone.innerHTML='<p class="muted">Chargement des stats…</p>';
 try{const o=await getJSON('https://site.web.api.espn.com/apis/common/v3/sports/'+path+'/athletes/'+id+'/overview');
  const st=o.statistics;const split=(st.splits||[])[0];
  if(!split){zone.textContent='Stats non disponibles.';return}
  zone.innerHTML='<table>'+st.names.map((n,i)=>'<tr><td>'+esc(STATS_FR[n]||st.displayNames[i]||n)+'</td><td class="n"><b>'+esc(split.stats[i])+'</b></td></tr>').join('')+'</table><p class="muted">Saison en cours, source ESPN.</p>';
 }catch(e){zone.innerHTML='<p class="err">Stats impossibles à charger.</p>'}}

/* --- Championnats régionaux (données datées embarquées, chargées au tap) --- */
function chargeScript(url){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=url;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
const fmtISO=iso=>{const d=new Date(iso+'T12:00:00Z');return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(d)};
function ligneRegional(m,fav,competition,dureeMin){
 const dom=m[1],ext=m[3],sd=m[2],se=m[4],joue=sd!==null&&sd!==undefined&&sd!=='';
 const cls=(a,b)=>a>b?'win':a<b?'loss':'draw';
 const estFav=dom===fav||ext===fav;
 let badge='';
 if(joue&&estFav){const sf=dom===fav?sd:se,sa=dom===fav?se:sd;const r=sf>sa?['VICTOIRE','win']:sf<sa?['DÉFAITE','loss']:['NUL','draw'];badge=' <b class="'+r[1]+' badge">'+r[0]+'</b>'}
 const score=joue?' <b class="'+cls(sd,se)+'">'+esc(sd)+'</b> – <b class="'+cls(se,sd)+'">'+esc(se)+'</b> ':' – ';
 const quand=fmtISO(m[0])+(m[5]?' · '+esc(m[5]):' · heure non relevée')+(m[6]?'<br>'+esc(m[6]):'');
 let cal='';
 const aujourdhui=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(!joue&&m[0]>=aujourdhui)cal=calBouton(evenementRegional(m,competition,dureeMin),billetteriePour(dom,sportBilletterie(competition)))
 return '<div class="row'+(estFav?' favrow':'')+'"'+(estFav?' style="font-weight:700"':'')+'><span>'+esc(dom)+score+esc(ext)+badge+'</span><span class="muted">'+quand+'</span></div>'+cal}
function evenementRegional(m,competition,dureeMin){
 const ev={uid:'regional-'+calSlug((competition||'')+'-'+m[0]+'-'+m[1]+'-'+m[3])+'@pages-sport.ben',
  titre:m[1]+' – '+m[3],dureeMin:dureeMin||120,
  description:(competition||'Championnat régional')+'\nSource : Kaya Sports, données du championnat régional. Si le match est reporté ou change d\'heure, cet événement ne se mettra pas à jour tout seul.'};
 if(m[5])ev.debut=parisVersUTC(m[0],m[5]);else ev.jourEntier=m[0];
 if(m[6])ev.lieu=m[6];
 return ev}
function initRegional(cfg){
 const zone=$(cfg.zone);if(!zone)return;
 const data=cfg.data,poules=data.poules;
 const clePoule=p=>p.niveau+'|'+p.poule;
 let fav=getFav(cfg.favCle,cfg.favDefaut);
 const trouveFav=()=>{for(const p of poules){const c=p.classement.find(r=>r[1]===fav);if(c)return{poule:p,ligne:c}}return null};
 if(fav&&!trouveFav())fav=cfg.favDefaut; /* « Aucun favori » mémorisé reste aucun favori */
 let actuel=(trouveFav()||{poule:poules[0]}).poule;
 const niveaux=[...new Set(poules.map(p=>p.niveau))];
 zone.innerHTML=
  '<section class="card fav"><div class="big" id="'+cfg.zone+'-favtitre"></div>'+
  '<p><label>Mon équipe favorite : <select id="'+cfg.zone+'-choixfav"></select></label></p>'+
  '<p id="'+cfg.zone+'-favclassement"></p><div id="'+cfg.zone+'-favmatchs"></div>'+
  '<p class="muted" id="'+cfg.zone+'-calmsg"></p></section>'+
  '<section class="card"><h2>Calendrier · mon équipe</h2>'+
  '<p><button class="caltout" id="'+cfg.zone+'-caltous"></button></p>'+
  '<p class="muted" id="'+cfg.zone+'-caltousmsg"></p></section>'+
  '<div class="regchoix"><label>Niveau<br><select id="'+cfg.zone+'-niveau"></select></label>'+
  '<label>Poule<br><select id="'+cfg.zone+'-poule"></select></label></div>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titreres"></h2><div id="'+cfg.zone+'-resultats"></div></section>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titreprog"></h2><p class="muted" id="'+cfg.zone+'-programmemsg"></p><div id="'+cfg.zone+'-programme"></div></section>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titrecl"></h2><div id="'+cfg.zone+'-classement"></div></section>'+
  '<p class="muted">Données du '+esc(data.dateAffichee)+' · source : '+esc(data.source)+'. Aucune source publique ne permet de récupérer ces championnats automatiquement dans le navigateur : cette partie est mise à jour à la demande après chaque journée.</p>';
 const selFav=$(cfg.zone+'-choixfav');
 selFav.innerHTML='<option value=""'+(fav?'':' selected')+'>Aucun favori</option>'+poules.map(p=>'<optgroup label="'+esc(p.niveau+(p.poule==='unique'?'':' · Poule '+p.poule))+'">'+
  [...p.classement].sort((a,b)=>a[1].localeCompare(b[1],'fr')).map(r=>'<option value="'+esc(r[1])+'"'+(r[1]===fav?' selected':'')+'>'+esc(r[1])+'</option>').join('')+'</optgroup>').join('');
 const selNiv=$(cfg.zone+'-niveau'),selPoule=$(cfg.zone+'-poule');
 function remplitPoules(){const ps=poules.filter(p=>p.niveau===selNiv.value);
  selPoule.innerHTML=ps.map(p=>'<option value="'+esc(p.poule)+'">'+esc(p.poule==='unique'?'Poule unique':'Poule '+p.poule)+'</option>').join('');
  selPoule.value=actuel.niveau===selNiv.value?actuel.poule:ps[0].poule}
 selNiv.innerHTML=niveaux.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 selNiv.value=actuel.niveau;remplitPoules();
 function affiche(){
  const tf=trouveFav();
  $(cfg.zone+'-favtitre').textContent='⭐ '+(fav||'Aucun favori');
  if(!tf){$(cfg.zone+'-favclassement').textContent='';$(cfg.zone+'-favmatchs').innerHTML='<p class="muted">Choisis ton équipe favorite ci-dessus : classement, dernier résultat et prochain match s\'afficheront ici.</p>';}
  if(tf){const r=tf.ligne;$(cfg.zone+'-favclassement').textContent='Classement : '+r[0]+(r[0]===1?'er':'e')+' de '+tf.poule.niveau+(tf.poule.poule==='unique'?'':' · Poule '+tf.poule.poule)+' · '+r[2]+' points';
   const res=tf.poule.resultats.filter(m=>m[1]===fav||m[3]===fav);
   const prog=tf.poule.programme.filter(m=>m[2]===fav||m[3]===fav).map(m=>[m[0],m[2],null,m[3],null,m[1],m[4]]);
   const compFav=(cfg.titre||'Championnat régional')+' · '+tf.poule.niveau+(tf.poule.poule==='unique'?'':' · Poule '+tf.poule.poule);
   const blocFav=(titre,matchs)=>matchs.length?'<p class="encart-fav-titre">'+titre+'</p>'+matchs.map(m=>ligneRegional(m,fav,compFav,cfg.dureeMin)).join(''):'';
   $(cfg.zone+'-favmatchs').innerHTML=(blocFav('Prochain match',prog.slice(0,1))+blocFav('Dernier résultat',res.slice(-1)))||'<p class="muted">Aucun match récent ou à venir dans les données.</p>';} /* un seul bouton calendrier, collé au prochain match (Ben, 29 déc. 2026) */
  const p=actuel,titre=p.niveau+(p.poule==='unique'?' · poule unique':' · Poule '+p.poule);
  $(cfg.zone+'-titreres').textContent=titre+' · résultats récents';
  $(cfg.zone+'-titreprog').textContent=titre+(p.programmeComplet?' · prochains matchs · programme restant complet':' · prochains matchs relevés');
  $(cfg.zone+'-programmemsg').textContent=p.programmeComplet?'Tous les matchs restants de la phase régulière sont relevés dans cette poule, phases finales non comprises.':'Programme incomplet dans les données : seule la prochaine journée relevée et les retards affichés sont là, pas toute la saison.';
  $(cfg.zone+'-titrecl').textContent=titre+' · classement';
  const compPoule=(cfg.titre||'Championnat régional')+' · '+titre;
  $(cfg.zone+'-resultats').innerHTML=p.resultats.length?p.resultats.map(m=>ligneRegional(m,fav,compPoule,cfg.dureeMin)).join(''):'Aucun résultat récent.';
  const progFutur=p.programme.filter(m=>m[0]>=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));
  $(cfg.zone+'-programme').innerHTML=progFutur.length?progFutur.map(m=>ligneRegional([m[0],m[2],null,m[3],null,m[1],m[4]],fav,compPoule,cfg.dureeMin)).join(''):'Aucun match à venir dans les données.';
  $(cfg.zone+'-classement').innerHTML='<table><tr><th>Rang</th><th>Équipe</th><th class="n">J</th><th class="n">V-N-D</th><th class="n">Pts</th></tr>'+
   p.classement.map(r=>'<tr class="'+(r[1]===fav?'hl':'')+'"><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td class="n">'+esc(r[3])+'</td><td class="n">'+esc(r[4])+'-'+esc(r[5])+'-'+esc(r[6])+'</td><td class="n"><b>'+esc(r[2])+'</b></td></tr>').join('')+'</table>';majBoutonCal()}
 function couvertureCal(){
  const tf=trouveFav();
  return {complet:!!(tf&&tf.poule.programmeComplet),poule:tf?tf.poule:null};
 }
 function tousMatchsRegionaux(){
  /* Bouton calendrier global = matchs de l'equipe selectionnee seulement,
     jamais toute la journee (Ben, 29 dec. 2026). Programme complet seulement
     quand la poule porte programmeComplet (releve officiel) ; sinon les
     donnees ne contiennent que la prochaine journee relevee et le libelle
     le dit honnetement (Ben, 29 dec. 2026, capture ROC 1 match). */
  if(!fav)return [];
  const tf=trouveFav();if(!tf)return [];
  const p=tf.poule;
  const maintenant=Date.now();
  const aujourdhui=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const vus=new Set(),evenements=[];
  const competition=(cfg.titre||'Championnat régional')+' · '+p.niveau+(p.poule==='unique'?'':' · Poule '+p.poule);
  for(const x of p.programme){
    if(x[2]!==fav&&x[3]!==fav)continue;
    const m=[x[0],x[2],null,x[3],null,x[1],x[4]];
    const ev=evenementRegional(m,competition,cfg.dureeMin);
    const futur=ev.debut?ev.debut.getTime()>maintenant:m[0]>=aujourdhui;
    if(futur&&!vus.has(ev.uid)){vus.add(ev.uid);evenements.push(ev)}}
  return evenements.sort((a,b)=>String(a.debut?a.debut.toISOString():a.jourEntier).localeCompare(String(b.debut?b.debut.toISOString():b.jourEntier)))}
 const btnTous=$(cfg.zone+'-caltous');
 function majBoutonCal(){
  const msg=$(cfg.zone+'-calmsg'),msgTous=$(cfg.zone+'-caltousmsg');
  if(!fav){btnTous.textContent='📅 Choisis ton équipe pour ajouter ses matchs';btnTous.title='Choisis ton équipe dans la zone unique ci-dessus';
   if(msg)msg.textContent='Choisis ton équipe favorite : le bouton calendrier dira exactement s\'il ajoute tous ses matchs restants ou seulement le prochain match relevé.';
   if(msgTous)msgTous.textContent='Un seul fichier .ics pour ton équipe sélectionnée, jamais toute la journée. Instantané : un report ou un changement d\'horaire ultérieur ne mettra pas les événements à jour tout seul.';
   return}
  const n=tousMatchsRegionaux().length;
  const complet=couvertureCal().complet;
  if(complet)btnTous.textContent='📅 Ajouter les '+n+' matchs restants de '+fav+" d'un coup";
  else if(n===1)btnTous.textContent='📅 Ajouter le prochain match de '+fav+' seul';
  else if(n>1)btnTous.textContent='📅 Ajouter les '+n+' prochains matchs relevés de '+fav+" d'un coup";
  else btnTous.textContent='📅 Aucun prochain match relevé pour '+fav;
  btnTous.title=btnTous.textContent;
  if(msg)msg.textContent=complet?'Programme restant complet relevé pour cette poule : le bouton ci-dessous ajoute les '+n+' matchs restants de '+fav+' en phase régulière, phases finales non comprises. Fichier instantané : un report ultérieur ne mettra pas les événements à jour tout seul.':'Programme incomplet dans les données de cette poule : seule la prochaine journée relevée est là, pas toute la saison. Le bouton ci-dessous ajoute donc '+(n===1?'le prochain match relevé':n>1?'les '+n+' prochains matchs relevés':'aucun match')+' de '+fav+'. Fichier instantané : un report ultérieur ne mettra pas l\'événement à jour tout seul.';
  if(msgTous)msgTous.textContent='Un seul fichier .ics avec '+(complet?'tous les matchs restants relevés':n===1?'le prochain match relevé':'les prochains matchs relevés')+' de ton équipe sélectionnée, jamais toute la journée. '+(complet?'Phases finales non comprises. ':'Ce n\'est pas toute la saison. ')+'Instantané : un report ou un changement d\'horaire ultérieur ne mettra pas les événements à jour tout seul.';
 }
 btnTous.onclick=()=>{
  if(!fav){$(cfg.zone+'-caltousmsg').textContent='Choisis ton équipe dans la zone unique ci-dessus, puis ce bouton ajoutera ses matchs.';selFav.focus({preventScroll:true});defilerVersHaut(selFav.closest('.card')||selFav,true);return}
  const evenements=tousMatchsRegionaux();
  if(!evenements.length){$(cfg.zone+'-caltousmsg').textContent='❌ Aucun match programmé à venir pour '+fav+' dans les données, aucun fichier créé.';return}
  calTelecharger(evenements,calSlug(cfg.titre||cfg.zone)+'-'+calSlug(fav)+'.ics',(cfg.titre||'Championnat régional')+' · '+fav);
  const complet=couvertureCal().complet;
  $(cfg.zone+'-caltousmsg').textContent='✅ '+evenements.length+' match'+(evenements.length>1?'s':'')+' de '+fav+' dans le fichier téléchargé. Ouvre-le pour les ajouter à ton calendrier. '+(complet?'Ce sont tous les matchs restants relevés de la phase régulière, phases finales non comprises.':'Ce n\'est pas toute la saison : les données ne contiennent que la prochaine journée relevée et les retards affichés.')+' Instantané : un report ultérieur ne mettra pas les événements à jour tout seul.'};
 selFav.onchange=()=>{fav=selFav.value;setFav(cfg.favCle,fav);const tf=trouveFav();if(tf){actuel=tf.poule;selNiv.value=actuel.niveau;remplitPoules()}affiche()};
 selNiv.onchange=()=>{remplitPoules();actuel=poules.find(p=>p.niveau===selNiv.value&&p.poule===selPoule.value);affiche()};
 selPoule.onchange=()=>{actuel=poules.find(p=>p.niveau===selNiv.value&&p.poule===selPoule.value);affiche()};
 affiche()}

/* --- Ajout au calendrier (.ics généré dans le navigateur, au tap seulement) ---
   Le fichier est un instantané : si un match est reporté ou change d'heure
   ensuite, l'événement déjà importé ne se met pas à jour tout seul. */
window.__calEvenements={};
const CAL_DUREES={'basketball/nba':150,'soccer/fra.1':120,'rugby/270559':120,'rugby/180659':120};
const CAL_COMPETITIONS={'basketball/nba':'NBA','soccer/fra.1':'Ligue 1','rugby/270559':'Top 14','rugby/180659':'Tournoi des 6 Nations'};
function calSlug(s){return String(s||'sport').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function calEchapper(s){return String(s??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function calPlier(ligne){
 const enc=new TextEncoder();let out='',courant='';
 for(const ch of ligne){const essai=courant+ch;
  if(enc.encode(essai).length>(out?74:75)){out+=courant+'\r\n ';courant=ch}else courant=essai}
 return out+courant}
function calDT(d){return d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}
function parisVersUTC(iso,heure){
 const [y,m,j]=iso.split('-').map(Number);
 const [hh,mm]=String(heure).replace('h',':').split(':').map(Number);
 const cible=Date.UTC(y,m-1,j,hh,mm||0);let utc=cible;
 for(let i=0;i<2;i++){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(utc)).map(x=>[x.type,x.value]));
  utc+=cible-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)}
 return new Date(utc)}
function calICS(evenements,nomCalendrier){
 const lignes=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Kaya Sports//Calendrier//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 if(nomCalendrier)lignes.push('X-WR-CALNAME:'+calEchapper(nomCalendrier));
 const stamp=calDT(new Date());
 for(const ev of evenements){
  lignes.push('BEGIN:VEVENT','UID:'+ev.uid,'DTSTAMP:'+stamp);
  if(ev.jourEntier){
   const lendemain=new Date(new Date(ev.jourEntier+'T12:00:00Z').getTime()+864e5).toISOString().slice(0,10).replaceAll('-','');
   lignes.push('DTSTART;VALUE=DATE:'+ev.jourEntier.replaceAll('-',''),'DTEND;VALUE=DATE:'+lendemain,'TRANSP:TRANSPARENT');
  }else{
   lignes.push('DTSTART:'+calDT(ev.debut),'DTEND:'+calDT(new Date(ev.debut.getTime()+(ev.dureeMin||120)*60000)));
  }
  lignes.push('SUMMARY:'+calEchapper(ev.titre));
  if(ev.description)lignes.push('DESCRIPTION:'+calEchapper(ev.description));
  if(ev.lieu)lignes.push('LOCATION:'+calEchapper(ev.lieu));
  lignes.push('STATUS:CONFIRMED','END:VEVENT')}
 lignes.push('END:VCALENDAR');
 return lignes.map(calPlier).join('\r\n')+'\r\n'}
function calTelecharger(evenements,nomFichier,nomCalendrier){
 const contenu=calICS(evenements,nomCalendrier);
 window.__dernierICS={nom:nomFichier,contenu:contenu,nb:evenements.length};
 const blob=new Blob([contenu],{type:'text/calendar;charset=utf-8'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');
 a.href=url;a.download=nomFichier;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
 return evenements.length}
/* Billetterie officielle v96 : liens club/ligue vérifiés le 27 décembre 2026, aucun revendeur.
   Clé = nom d'équipe normalisé (sans accents, minuscules). Absent = pas de bouton. */
const BILLETTERIE_KAYA={"rugby": {"as beziers herault": "https://tickets.oneboxtds.com/asbhbeziers_web/events", "asm clermont auvergne": "https://billetterie.asm-rugby.com/fr", "aviron bayonnais": "https://www.abrugby.fr/billetterie", "biarritz olympique": "https://www.billetterie-bopb.fr/fr", "ca brive": "https://web.digitick.com/paiement-css5-briverugbymobile-pg301.html", "castres olympique": "https://billetterie.castres-olympique.com/fr", "colomiers rugby": "https://billetterie.colomiers-rugby.com/fr", "fc grenoble rugby": "https://fcgticket.com", "lyon ou lou": "https://billetterie.lourugby.fr/fr", "montpellier herault rugby": "https://store.montpellier-rugby.com/fr", "nissa rugby": "https://shop.nissarugby.fr", "provence rugby": "https://provencerugby.ticketchainer.com/", "rc narbonne": "https://www.rcnarbonnais.fr/billetterie-rcn/", "rc toulon": "https://tickets.rctoulon.com/", "rc vannes": "https://billetterie.rcvannes.bzh/fr", "racing 92": "https://tickets.racing92.fr/", "su agen": "https://billetterie.agen-rugby.com/", "section paloise pau": "https://billetterie.section-paloise.com/", "soyaux angouleme xv charente": "https://www.saxvcharente.fr/billetterie/", "stade aurillacois": "https://billetterie-stade-aurillacois.tickandlive.com/", "stade francais paris": "https://billetterie.stade.fr/", "stade rochelais": "https://billetterie.staderochelais.com/fr", "stade toulousain": "https://billetterie.stadetoulousain.fr/", "us dax": "https://billetterie.usdax.fr/", "us montauban": "https://usmsapiac.fr/billetterie", "us oyonnax": "https://billetterie.oyonnaxrugby.com/", "usa perpignan": "https://billetterie.usap.fr/fr", "uson nevers": "https://www.usonneversrugby.com/billetterie", "union bordeaux begles": "https://billetterie.ubbrugby.com/", "valence romans drome rugby": "https://billetterie.vrdr.fr/", "toulouse": "https://billetterie.stadetoulousain.fr/", "bordeaux begles": "https://billetterie.ubbrugby.com/", "la rochelle": "https://billetterie.staderochelais.com/fr", "toulon": "https://tickets.rctoulon.com/", "stade francais": "https://billetterie.stade.fr/", "clermont": "https://billetterie.asm-rugby.com/fr", "castres": "https://billetterie.castres-olympique.com/fr", "montpellier": "https://store.montpellier-rugby.com/fr", "pau": "https://billetterie.section-paloise.com/", "section paloise": "https://billetterie.section-paloise.com/", "lyon": "https://billetterie.lourugby.fr/fr", "lou": "https://billetterie.lourugby.fr/fr", "lyon ou": "https://billetterie.lourugby.fr/fr", "bayonne": "https://www.abrugby.fr/billetterie", "perpignan": "https://billetterie.usap.fr/fr", "vannes": "https://billetterie.rcvannes.bzh/fr"}, "foot": {"paris saint germain": "https://billetterie.psg.fr/fr/", "olympique de marseille": "https://billetterie.om.fr/", "as monaco": "https://billetterie.asmonaco.com/fr/", "olympique lyonnais": "https://billetterie.ol.fr", "losc lille": "https://billetterie.losc.fr/fr/", "rc lens": "https://billetterie.rclens.fr/", "stade rennais": "https://billetterie.staderennais.com/", "ogc nice": "https://billetterie.ogcnice.com/fr/", "fc nantes": "https://billetterie.fcnantes.com/fr/", "rc strasbourg alsace": "https://billetterie.rcstrasbourgalsace.fr/", "toulouse fc": "https://billetterie.toulousefc.com/fr/", "aj auxerre": "https://billetterie.aja.fr", "stade brestois 29": "https://billetterie.sb29.bzh/fr", "le havre ac": "https://billetterie.hac.football/", "fc lorient": "https://billetterie.fclorient.bzh/fr/", "angers sco": "https://billetterie.angers-sco.fr/fr", "paris fc": "https://billetterie.parisfc.fr/fr/", "fc metz": "https://www.billetterie-fcmetz.com", "as saint etienne": "https://billetterie.asse.fr", "as nancy lorraine": "https://asnlbillets.net", "stade de reims": "https://billetterie.stade-de-reims.com/fr", "montpellier hsc": "https://billetterie.mhscfoot.com/", "usl dunkerque": "https://www.usldunkerque.com/accueil/le-club/billetterie/", "red star fc": "https://billetterie.redstar.fr", "dijon fco": "https://www.dfco.fr/billetterie/", "pau fc": "https://www.paufc.fr/billetterie/", "fc annecy": "https://billetterie.fc-annecy.fr/fr", "us boulogne cote d opale": "https://web.digitick.com/ext/billetterie5/?site=usbco", "ea guingamp": "https://billetterie.eaguingamp.com", "rodez af": "https://billetterie.rodezaveyronfootball.com/", "fc sochaux": "https://billetterie.fcsochaux.fr/fr", "stade lavallois mfc": "https://stade-lavallois-billetterie.com", "clermont foot 63": "https://billetterie.clermontfoot.com/fr/", "grenoble foot 38": "https://billetterie.gf38.fr", "marseille": "https://billetterie.om.fr/", "monaco": "https://billetterie.asmonaco.com/fr/", "lyon": "https://billetterie.ol.fr", "lille": "https://billetterie.losc.fr/fr/", "lens": "https://billetterie.rclens.fr/", "rennes": "https://billetterie.staderennais.com/", "nice": "https://billetterie.ogcnice.com/fr/", "nantes": "https://billetterie.fcnantes.com/fr/", "strasbourg": "https://billetterie.rcstrasbourgalsace.fr/", "toulouse": "https://billetterie.toulousefc.com/fr/", "auxerre": "https://billetterie.aja.fr", "brest": "https://billetterie.sb29.bzh/fr", "le havre": "https://billetterie.hac.football/", "lorient": "https://billetterie.fclorient.bzh/fr/", "angers": "https://billetterie.angers-sco.fr/fr", "metz": "https://www.billetterie-fcmetz.com"}, "basket": {"paris basketball": "https://billetterie.parisbasketball.com/fr/", "le mans sarthe basket": "https://billetterie.msb.fr/fr", "jda dijon basket": "https://billetterie-basket.jdadijon.com/fr", "nanterre 92": "https://billetterie.nanterre92.com/fr", "chorale roanne basket": "https://chorale-roanne.billetterie-club.fr/home", "ldlc asvel lyon villeurbanne": "https://web.digitick.com/index-css5-asvelpartenaire1-pg1.html", "sig strasbourg": "https://web.digitick.com/index-css5-sigstrasbourgbasket-pg1.html", "cholet basket": "https://web.digitick.com/index-css5-choletbasket-pg1.html", "elan chalon": "https://tickets.elanchalon.com/fr", "jl bourg basket": "https://jlbourg-basket.billetterie-club.fr", "sluc nancy basket": "https://billetterie.sluc-basket.fr/fr", "elan bearnais pau lacq orthez": "http://web.digitick.com/index-css5-elanbearnais2-pg1.html", "limoges csp": "https://csp.billetterie-club.fr/", "boulazac basket": "https://boulazac-basket.billetterie-club.fr/", "bcm gravelines dunkerque": "https://billetterie.bcmbasket.com/fr", "saint quentin": "https://sqbb.billetterie-club.fr/", "atlanta hawks": "https://www.nba.com/hawks/tickets", "boston celtics": "https://www.nba.com/celtics/tickets", "brooklyn nets": "https://www.nba.com/nets/tickets", "charlotte hornets": "https://www.nba.com/hornets/tickets", "chicago bulls": "https://www.nba.com/bulls/tickets", "cleveland cavaliers": "https://www.nba.com/cavaliers/tickets", "dallas mavericks": "https://www.nba.com/mavericks/tickets", "denver nuggets": "https://www.nba.com/nuggets/tickets", "detroit pistons": "https://www.nba.com/pistons/tickets", "golden state warriors": "https://www.nba.com/warriors/tickets", "houston rockets": "https://www.nba.com/rockets/tickets", "indiana pacers": "https://www.nba.com/pacers/tickets", "la clippers": "https://www.nba.com/clippers/tickets", "los angeles clippers": "https://www.nba.com/clippers/tickets", "los angeles lakers": "https://www.nba.com/lakers/tickets", "memphis grizzlies": "https://www.nba.com/grizzlies/tickets", "miami heat": "https://www.nba.com/heat/tickets", "milwaukee bucks": "https://www.nba.com/bucks/tickets", "minnesota timberwolves": "https://www.nba.com/timberwolves/tickets", "new orleans pelicans": "https://www.nba.com/pelicans/tickets", "new york knicks": "https://www.nba.com/knicks/tickets", "oklahoma city thunder": "https://www.nba.com/thunder/tickets", "orlando magic": "https://www.nba.com/magic/tickets", "philadelphia 76ers": "https://www.nba.com/sixers/tickets", "phoenix suns": "https://www.nba.com/suns/tickets", "portland trail blazers": "https://www.nba.com/blazers/tickets", "sacramento kings": "https://www.nba.com/kings/tickets", "san antonio spurs": "https://www.nba.com/spurs/tickets", "toronto raptors": "https://www.nba.com/raptors/tickets", "utah jazz": "https://www.nba.com/jazz/tickets", "washington wizards": "https://www.nba.com/wizards/tickets"}};
function normNom(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function billetteriePour(nom,sport){const t=BILLETTERIE_KAYA[sport];return t?t[normNom(nom)]||null:null}
function sportBilletterie(txt){txt=String(txt||'');if(/rugby/i.test(txt))return 'rugby';if(/foot|soccer/i.test(txt))return 'foot';if(/basket/i.test(txt))return 'basket';return null}
function calMot(ev){
 /* Mot du bouton individuel selon le sport (Ben, 31 déc. 2026) :
    « ce match seul », « cette course seule », « ce combat seul »... */
 const page=(location.pathname.split('/').pop()||'').replace('-regional.html','.html');
 const txt=((ev.uid||'')+' '+(ev.titre||'')+' '+(ev.description||'')).toLowerCase();
 if(/^(f1|motogp|cyclisme)\.html$/.test(page)||/grand prix|cyclisme/.test(txt))return 'cette course seule';
 if(/^(boxe|mma|lutte)\.html$/.test(page))return 'ce combat seul';
 if(page==='arts-martiaux.html')return 'ce rendez-vous seul';
 if(page==='tennis.html')return ev.jourEntier?'ce tournoi seul':'ce match seul';
 if(/^(athletisme|jeux-olympiques)\.html$/.test(page))return 'cet événement seul';
 return 'ce match seul'}
function calBouton(ev,billet){
 window.__calEvenements[ev.uid]=ev;
 /* Libellés précisés (Ben, 31 déc. 2026) : le bouton individuel dit
    « seul », le bouton saison dit « d'un coup », pour ne plus les
    confondre. Un événement en journée entière dit s'il n'ajoute que
    le début d'un tournoi, avec la date et le compte. */
 let libelle='📅 Ajouter '+calMot(ev);
 if(ev.jourEntier&&ev.debutSeul)libelle='📅 Ajouter le début seul : '+ev.titre+' (1 événement, '+fmtISO(ev.jourEntier)+')';
 return '<div class="calzone"><button class="calbtn" title="Ajoute uniquement cet événement à ton calendrier" onclick="calUn(\''+ev.uid+'\')">'+esc(libelle)+'</button>'+(billet?'<a class="billetbtn" href="'+esc(billet)+'" target="_blank" rel="noopener">🎟️ Billetterie</a>':'')+'</div>'}
/* Bouton individuel : télécharge le .ics de ce seul événement.
   (calUn manquait : les boutons individuels ne faisaient rien, corrigé
   le 29 déc. 2026 après la demande de Ben « Vérifie l'ajout au calendrier ».) */
function calUn(uid){
 const ev=window.__calEvenements[uid];if(!ev)return;
 calTelecharger([ev],calSlug(ev.titre)+'.ics',ev.titre)}
function calEvenementESPN(e,competition,dureeMin,chaine){
 const c=e.competitions[0];
 const titre=c.competitors.map(x=>x.team.displayName).join(' – ');
 const ch=chaine||channels(c);
 return {uid:calSlug(competition)+'-'+e.id+'@pages-sport.ben',titre:titre,
  debut:new Date(e.date),dureeMin:dureeMin||120,
  description:competition+(ch?'\n📺 '+ch:'')+'\nSource : Kaya Sports (données ESPN). Si le match est reporté ou change d\'heure, cet événement ne se mettra pas à jour tout seul.',
  lieu:(c.venue&&c.venue.fullName)||''}}
async function calBalayerScoreboard(path,finISO,progres){
 const dates=[];let d=new Date();d.setUTCHours(12,0,0,0);
 const fin=new Date(finISO+'T12:00:00Z');
 while(d<=fin){if([5,6,0,1].includes(d.getUTCDay()))dates.push(new Date(d));d=new Date(d.getTime()+864e5)}
 const ev=[];let fait=0,ok=0;
 for(let i=0;i<dates.length;i+=8){
  const lot=dates.slice(i,i+8);
  const res=await Promise.allSettled(lot.map(x=>getJSON('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+ymd(x)+'&limit=100')));
  res.forEach(r=>{if(r.status==='fulfilled'){ok++;ev.push(...(r.value.events||[]))}});
  fait+=lot.length;if(progres)progres(fait,dates.length)}
 if(ok<dates.length)throw new Error('récupération incomplète');
 const maintenant=Date.now(),parMatch=new Map();
 const alias={'bordeaux-begles':'bordeaux','clermont-auvergne':'clermont','montpellier-herault':'montpellier','stade-francais-paris':'stade-francais'};
 for(const e of ev){
  if(e.status.type.completed||e.status.type.state==='in'||new Date(e.date).getTime()<=maintenant)continue;
  const equipes=e.competitions[0].competitors.map(x=>{const n=calSlug(x.team.displayName);return alias[n]||n}).sort().join('|');
  const cle=e.date.slice(0,10)+'|'+equipes;
  const c=e.competitions[0];
  const qualite=(c.venue&&c.venue.fullName?2:0)+channels(c).length/100+c.competitors.reduce((n,x)=>n+x.team.displayName.length,0)/1000;
  const deja=parMatch.get(cle);
  if(!deja||qualite>deja.qualite)parMatch.set(cle,{e:e,qualite:qualite})}
 return [...parMatch.values()].map(x=>x.e).sort((a,b)=>a.date.localeCompare(b.date))}
async function calSaisonScoreboard(cfg){
 const btn=cfg.bouton,zone=cfg.zone,libelle=btn.textContent;
 btn.disabled=true;zone.textContent='Récupération des matchs à venir…';
 try{
  const ev=(await calBalayerScoreboard(cfg.path,cfg.fin,(f,t)=>{btn.textContent='Récupération… '+Math.round(f/t*100)+' %'})).filter(cfg.filtre);
  if(!ev.length)throw new Error('aucun match à venir trouvé');
  const evenements=ev.map(e=>calEvenementESPN(e,cfg.competition,cfg.dureeMin,cfg.chaine));
  calTelecharger(evenements,cfg.nomFichier,cfg.nomCalendrier);
  zone.textContent='✅ '+evenements.length+' matchs à venir dans le fichier téléchargé. Ouvre-le pour les ajouter à ton calendrier. Instantané du '+fmtFull(new Date())+' : un report ou un changement d\'horaire ultérieur ne mettra pas ces événements à jour tout seul.';
 }catch(e){
  zone.textContent='❌ Récupération impossible pour le moment, aucun fichier créé. Réessaie dans un instant.';
 }
 btn.disabled=false;btn.textContent=libelle}


/* --- Textes explicatifs derrière un bouton ⓘ (demande Ben, 27 déc. 2026) ---
   Les longs paragraphes explicatifs sont repliés : seul un petit ⓘ reste
   visible, au tap le texte s'affiche, au second tap il se referme.
   Rien n'est perdu : le paragraphe d'origine devient le panneau dépliant.
   Les messages de statut (✅ / ❌ après un téléchargement calendrier)
   se réaffichent tout seuls pour rester visibles. */
function estExplicatif(el){
 if(!el||el.dataset.infoFait)return false;
 /* Déjà replié derrière un dépliable (ex. ⓘ du titre de recherche accueil,
    Sources des archives JO) : ne pas ajouter un deuxième ⓘ (Ben, 29 déc. 2026). */
 if(el.closest&&el.closest('details'))return false;
 if(el.id==='msg'||el.id==='majdate')return false;
 if(el.id&&el.id.startsWith('favcompte-'))return false;
 const texte=(el.textContent||'').trim();
 if(texte.length<110)return false;
 if(/^(✅|❌|Chargement|Récupération)/.test(texte))return false;
 return true}
function transformerExplications(racine){
 const cibles=[];
 if(racine.nodeType===1&&racine.matches&&racine.matches('p.muted,p[data-info]'))cibles.push(racine);
 if(racine.querySelectorAll)cibles.push(...racine.querySelectorAll('p.muted,p[data-info]'));
 for(const el of cibles){
  if(!estExplicatif(el))continue;
  el.dataset.infoFait='1';
  const btn=document.createElement('button');
  btn.type='button';btn.className='info-btn';btn.textContent='ⓘ';
  btn.setAttribute('aria-expanded','false');
  btn.setAttribute('aria-label','Afficher l\u2019explication');
  btn.title='Explication';
  const ligne=document.createElement('div');ligne.className='info-ligne';
  /* Ancre du ⓘ (v89) : jamais seul sur sa ligne. On cherche, dans la même
     carte, le bouton calendrier ou le titre le plus proche avant le texte,
     pas seulement l'élément juste avant : carte favori, tableau ou liste
     peuvent s'interposer. Sans ancre, une étiquette nomme l'explication. */
  let ancre=null;
  for(let s=el.previousElementSibling;s&&!ancre;s=s.previousElementSibling){
   if(s.classList&&s.classList.contains('info-ligne'))continue;
   const cal=s.querySelector?s.querySelector('.calsaison,.caltout,.calbtn'):null;
   if(cal&&!cal.closest('.info-ligne'))ancre={type:'bouton',noeud:cal,parent:s};
   else if(/^H[1-6]$/.test(s.tagName)||(s.classList&&s.classList.contains('big')))ancre={type:'titre',noeud:s,parent:s};
   else if(s.tagName==='SECTION')break;
  }
  if(!ancre){
   const carte=el.closest?el.closest('section,.card'):null;
   if(carte){
    const titres=[...carte.querySelectorAll('h1,h2,h3,h4,.big')].filter(t=>!t.closest('.info-ligne')&&(el.compareDocumentPosition(t)&2));
    if(titres.length)ancre={type:'titre',noeud:titres[titres.length-1],parent:titres[titres.length-1]};
   }
  }
  if(ancre){
   const contenant=ancre.noeud.closest('p')||ancre.noeud;
   contenant.parentNode.insertBefore(ligne,contenant.nextSibling);
   ligne.classList.add(ancre.type==='bouton'?'info-avec-bouton':'info-avec-titre');
   ligne.appendChild(ancre.noeud);
   if(contenant!==ancre.noeud&&!contenant.textContent.trim())contenant.remove();
  }else{
   el.parentNode.insertBefore(ligne,el);
   ligne.classList.add('info-avec-etiquette');
   const et=document.createElement('span');et.className='info-etiquette';
   const texte=(el.textContent||'').trim();
   et.textContent=/^(Données|Source)/.test(texte)?'Source et date':(/calendrier|fichier/i.test(texte.slice(0,160))?'À propos du calendrier':'Explication');
   ligne.appendChild(et);
  }
  ligne.appendChild(btn);
  el.classList.add('info-panel');el.hidden=true;
  ligne.appendChild(el);
  btn.addEventListener('click',()=>{
   const ouvrir=el.hidden;
   el.hidden=!ouvrir;
   btn.setAttribute('aria-expanded',String(ouvrir));
   btn.setAttribute('aria-label',ouvrir?'Masquer l\u2019explication':'Afficher l\u2019explication')});
 }}
function regrouperBoutonsCalendrier(){
 /* Gagner une ligne (Ben, 31 déc. 2026) : quand le bouton individuel
    (« ce match seul ») et le bouton saison (« d'un coup »), ou deux
    boutons saison, se suivent, les mettre côte à côte sur une seule
    ligne quand la largeur le permet. Aucun bouton créé ni retiré,
    aucun doublon : on déplace seulement les boutons existants. */
 document.querySelectorAll('.encart-fav-bloc').forEach(bloc=>{
  const suiv=bloc.nextElementSibling;
  if(suiv&&suiv.querySelector&&suiv.querySelector('.calsaison,.caltout')&&bloc.querySelector(':scope > .calzone'))bloc.appendChild(suiv);
 });
 document.querySelectorAll('.calzone,.info-ligne,p').forEach(el=>{
  if(!el.parentNode||el.parentNode.classList.contains('cal-ligne'))return;
  const type=x=>{
   if(!x||!x.querySelector)return null;
   if(x.classList.contains('calzone'))return 'seul';
   if(x.querySelector('.calsaison,.caltout'))return 'saison';
   return null};
  const t1=type(el);if(!t1)return;
  const suiv=el.nextElementSibling,t2=type(suiv);
  if(!t2||(t1==='seul'&&t2==='seul'))return;
  const ligne=document.createElement('div');ligne.className='cal-ligne';
  el.parentNode.insertBefore(ligne,el);
  ligne.appendChild(el);ligne.appendChild(suiv);
 })}
function demarrerInfos(){
 transformerExplications(document.body);
 regrouperBoutonsCalendrier();
 const obs=new MutationObserver(mutations=>{
  let touche=false;
  for(const m of mutations){
   if(m.type==='childList')m.addedNodes.forEach(n=>{if(n.nodeType===1){transformerExplications(n);touche=true}});
   if(m.type==='characterData'||(m.type==='childList'&&m.target.classList&&m.target.classList.contains('info-panel'))){
    const el=m.type==='characterData'?m.target.parentElement:m.target;
    if(el&&el.classList&&el.classList.contains('info-panel')&&el.hidden){
     const texte=(el.textContent||'').trim();
     if(/^(✅|❌)/.test(texte)){el.hidden=false;
      const btn=el.parentElement.querySelector('.info-btn');
      if(btn){btn.setAttribute('aria-expanded','true');
       btn.setAttribute('aria-label','Masquer l\u2019explication')}}}}
  }
  if(touche)regrouperBoutonsCalendrier()});
 obs.observe(document.body,{childList:true,subtree:true,characterData:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrerInfos);
else demarrerInfos();

/* --- Régional événements/clubs (boxe, MMA, tennis, cyclisme, athlétisme) --- */
function initRegionalEvenements(cfg){
 const zone=$(cfg.zone);if(!zone)return;
 let fav=getFav(cfg.favCle,cfg.favDefaut||'');
 function affiche(){
  /* Favori par région affichée (correction 27 déc. 2026) : la carte favori
     vit dans chaque section régionale et ne propose que les clubs de cette
     région. Un favori mémorisé d'une autre région n'est jamais affiché
     au-dessus du contenu d'une autre région. */
  let h='<p class="muted">Données du '+esc(cfg.date)+' · source : '+esc(cfg.source)+'. Instantané daté, aucun direct inventé, à rafraîchir après chaque journée ou soirée.</p>';
  cfg.sections.forEach((s,idx)=>{
   const clubsS=s.clubs||[];
   const favRegion=clubsS.indexOf(fav)>=0?fav:'';
   h+='<section class="card"><h2>'+esc(s.titre)+'</h2>';
   if(clubsS.length){
    h+='<div class="card fav"><div class="big">⭐ '+(favRegion?esc(favRegion):'Aucun favori dans cette région')+'</div>';
    h+='<p><label>Mon club / équipe favorite : <select id="'+cfg.zone+'-fav-'+idx+'" class="'+cfg.zone+'-favsel"><option value="">Aucun favori</option>'+clubsS.map(x=>'<option value="'+esc(x)+'"'+(x===favRegion?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></p></div>';
   }
   if(s.note)h+='<p class="muted">'+esc(s.note)+'</p>';
   if(clubsS.length)h+='<h3>Clubs / équipes</h3>'+clubsS.map(x=>'<div class="row'+(x===favRegion?' favrow':'')+'"><span>'+esc(x)+'</span></div>').join('');
   if(s.evenements&&s.evenements.length){h+='<h3>Événements datés</h3>';
    for(const e of s.evenements){
     const ev={uid:'reg-'+calSlug(cfg.titre+'-'+e[0]+'-'+e[2])+'@pages-sport.ben',titre:e[2],dureeMin:cfg.dureeMin||180,description:cfg.titre+(e[4]?'\n'+e[4]:'')+'\nSource : Kaya Sports, données du '+cfg.date+'. Un report ultérieur ne mettra pas l\u2019événement à jour tout seul.',lieu:e[3]||''};
     if(e[1])ev.debut=parisVersUTC(e[0],e[1]);else ev.jourEntier=e[0];
     h+='<div class="row"><span>'+esc(e[2])+(e[4]?'<br><span class="muted">'+esc(e[4])+'</span>':'')+'</span><span class="muted">'+fmtISO(e[0])+(e[1]?' · '+esc(e[1]):' · heure non relevée')+(e[3]?'<br>'+esc(e[3]):'')+'</span></div>'+calBouton(ev);
    }}
   h+='</section>';
  });
  zone.innerHTML=h;
  zone.querySelectorAll('.'+cfg.zone+'-favsel').forEach(sel=>{sel.onchange=()=>{fav=sel.value;setFav(cfg.favCle,fav);affiche()}});
 }
 affiche();
}
function boutonRegionalHTML(cible){return '<p><button type="button" class="bouton-regional" data-regional="'+cible+'">⭐ Régional</button></p>'}
document.addEventListener('click',e=>{
 const b=e.target.closest?e.target.closest('[data-regional]'):null;if(!b)return;
 const cible=b.dataset.regional;
 const onglet=document.querySelector('.onglet[data-cible="'+cible+'"]');
 if(onglet){onglet.click();ouvrirEnHaut(()=>cibleEncartFavori());return}
 const bloc=document.getElementById(cible);
 if(bloc){bloc.hidden=false;defilerVersHaut(bloc,true)}
});


/* Réorganisation v77 : Équipe de France, Régional, compétition principale */
(function(){
const REG2=[{label:'⭐ Hauts-de-France'},{label:'⭐ Île-de-France'}];
function reg2(a,b,oa,ob){return{blocs:[a,b],sous:[{label:REG2[0].label,sel:a,old:oa},{label:REG2[1].label,sel:b,old:ob}]}}
const CFG={
'nba.html':{principalLabel:'🏀 NBA',france:{blocs:['#zone-france'],old:'france'},regional:reg2('#zone-regional-hdf','#zone-regional-idf','regional-hdf','regional-idf'),national:{blocs:['#bloc-niveaux-basket']},principal:{blocs:['#zone-nba'],old:'nba'}},
'rugby.html':{principalLabel:'🏉 Top 14',france:{blocs:['#bloc-6nations'],old:'bloc-6nations'},regional:reg2('#bloc-regional','#bloc-regional-idf','bloc-regional','bloc-regional-idf'),national:{blocs:['#bloc-niveaux-rugby']},principal:{blocs:['#bloc-top14'],old:'bloc-top14'}},
'foot.html':{principalLabel:'⚽ Ligue 1',france:{html:'<section class="card"><h2>🇫🇷 Équipe de France</h2><p class="muted">Données relevées le 27 décembre 2026, à rafraîchir après chaque rassemblement.</p><div class="row"><span><b>Coupe du monde féminine 2027</b><br><span class="muted">France qualifiée, groupe F : Islande, Cameroun, Jamaïque</span></span><span class="muted">24 juin – 25 juillet 2027 · Brésil</span></div>'+calBouton({uid:'foot-cdm-feminine-2027@pages-sport.ben',titre:'Coupe du monde féminine 2027',jourEntier:'2027-06-24',debutSeul:true,description:'France qualifiée, groupe F : Islande, Cameroun, Jamaïque\n24 juin – 25 juillet 2027\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Brésil'})+'<div class="row"><span><b>Euro masculin 2028</b><br><span class="muted">France non qualifiée dans les données relevées</span></span><span class="muted">9 juin – 9 juillet 2028 · Royaume-Uni et Irlande</span></div>'+calBouton({uid:'foot-euro-2028@pages-sport.ben',titre:'Euro masculin 2028',jourEntier:'2028-06-09',debutSeul:true,description:'9 juin – 9 juillet 2028\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Royaume-Uni et Irlande'})+'<p><a href="coupe-du-monde.html">Voir la page Coupe du monde</a> · <a href="coupe-europe.html">Voir la page Coupe d\'Europe</a></p></section>'},regional:reg2('#bloc-regional','#bloc-regional-idf','bloc-regional','bloc-regional-idf'),national:{blocs:['#bloc-niveaux-foot']},principal:{blocs:['#bloc-ligue1'],old:'bloc-ligue1'}},
'handball.html':{france:{blocs:['#bloc-edf'],old:'bloc-edf'},regional:reg2('#bloc-regional-hdf','#bloc-regional-idf','bloc-regional-hdf','bloc-regional-idf'),national:{blocs:['#bloc-starligue','#bloc-lfh'],sous:[{label:'🤾 StarLigue',sel:'#bloc-starligue',old:'bloc-starligue'},{label:'🤾 Ligue Butagaz Énergie',sel:'#bloc-lfh',old:'bloc-lfh'}]}},
'volley.html':{france:{blocs:['#bloc-edf'],old:'bloc-edf'},regional:reg2('#bloc-regional-hdf','#bloc-regional-idf','bloc-regional-hdf','bloc-regional-idf'),national:{blocs:['#bloc-volm','#bloc-volf'],sous:[{label:'🏐 Alterna Volstar',sel:'#bloc-volm',old:'bloc-volm'},{label:'🏐 Saforelle Volstar',sel:'#bloc-volf',old:'bloc-volf'}]}},
'water-polo.html':{france:{blocs:['#bloc-wpedf'],old:'bloc-wpedf'},regional:reg2('#bloc-regional-hdf','#bloc-regional-idf','bloc-regional-hdf','bloc-regional-idf'),national:{blocs:['#bloc-wpm','#bloc-wpf'],sous:[{label:'🤽 Élite masculine',sel:'#bloc-wpm',old:'bloc-wpm'},{label:'🤽 Élite féminine',sel:'#bloc-wpf',old:'bloc-wpf'}]}},
'tennis.html':{principalLabel:'🎾 ATP / WTA',france:{html:'<section class="card"><h2>🇫🇷 Équipe de France</h2><p class="muted">Données relevées le 27 décembre 2026.</p><div class="row"><span><b>Coupe Davis, France – Chili</b><br><span class="muted">Épreuve mondiale par équipes</span></span><span class="muted">6-7 février 2027 · Caen</span></div>'+calBouton({uid:'tennis-coupe-davis-2027@pages-sport.ben',titre:'Coupe Davis, France – Chili',jourEntier:'2027-02-06',debutSeul:true,description:'6-7 février 2027 · épreuve mondiale par équipes\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Caen'})+'<div class="row"><span><b>Billie Jean King Cup</b><br><span class="muted">France à l\'échelon régional en 2027</span></span><span class="muted">2027</span></div><p><a href="coupe-du-monde.html">Voir la page Coupe du monde</a></p></section>'},regional:{blocs:['#regional']},national:{html:'<section class="card"><h2>🇫🇷 National · championnats de France et interclubs</h2><p class="muted">Le tennis national français (championnats de France par équipes, interclubs Nationale 1 à 4) est distinct du Régional (ligues) et des circuits internationaux ATP / WTA, dans l\'onglet suivant. Classements détaillés des interclubs non relevés dans Kaya Sports au 28 décembre 2026 : aucun faux classement affiché. La recherche ci-dessus ne cherche que les équipes et clubs nationaux affichés sur cette page, jamais les clubs régionaux.</p></section>'},principal:{blocs:['#bloc-atp','#bloc-wta'],sous:[{label:'🎾 ATP',sel:'#bloc-atp',old:'bloc-atp'},{label:'🎾 WTA',sel:'#bloc-wta',old:'bloc-wta'}]}},
'mma.html':{franceLabel:'🇫🇷 Équipe de France',principalLabel:'🌍 International',france:{html:'<section class="card"><h2>🇫🇷 Équipe de France · MMA amateur</h2><p class="muted">Championnats du monde MMA amateur IMMAF en novembre 2027 à Tbilissi, championnats d\'Europe amateur du 26 janvier au 4 février 2027 à Belgrade. Les organisations professionnelles françaises (Hexagone MMA, ARES) sont dans l\'onglet National, l\'UFC dans l\'onglet International.</p></section>'},regional:{blocs:['#regional']},national:{blocs:['#bloc-mmafr'],old:'bloc-mmafr'},principal:{blocs:['#bloc-mmaint'],old:'bloc-mmaint'}},
'boxe.html':{principalLabel:'🥊 Grandes soirées',france:{html:'<section class="card"><h2>🇫🇷 Équipe de France · boxe amateur</h2><p class="muted">Championnats du monde de boxe amateur World Boxing du 10 au 26 avril 2027 à Astana, tournoi des Jeux européens du 16 au 27 juin 2027 à Istanbul. Le championnat de France amateur élite et les boxeurs français en vue sont dans l\'onglet National, les grandes soirées professionnelles dans l\'onglet suivant.</p></section>'},regional:{blocs:['#regional']},national:{extraire:{sel:'#bloc-boxe section',texte:'Français en vue'}},principal:{blocs:['#bloc-boxe']}},
'lutte.html':{principalLabel:'🌍 International',france:{html:'<section class="card"><h2>🇫🇷 Équipe de France · lutte libre, gréco-romaine et féminine</h2><p class="muted">Championnats d\'Europe seniors du 5 au 11 avril 2027 à Budapest, championnats du monde seniors du 11 au 19 septembre 2027 à Las Vegas, premiers quotas olympiques pour Los Angeles 2028. Aux Mondiaux 2026 d\'Astana, la France est repartie sans médaille (meilleur résultat : Rakhim Magamadov, 9e en libre 86 kg) ; aux Europe 2026 de Tirana, 3 médailles, une par style : or Ibrahim Ghanem, bronze Kendra Dacher et Zelimkhan Khadjiev. Les championnats de France et les Français en vue sont dans l\'onglet National, le calendrier UWW dans l\'onglet International.</p></section>'},regional:{blocs:['#regional']},national:{extraire:{sel:'#bloc-lutte section',texte:'Français en vue'}},principal:{blocs:['#bloc-lutte']}},
'athletisme.html':{france:{extraire:{sel:'main > section.card',texte:'Équipe de France'}},regional:{blocs:['#regional']},national:{reste:true}},
'cyclisme.html':{franceLabel:'🇫🇷 France',france:{html:'<section class="card"><h2>🇫🇷 France</h2><p class="muted">Pas d\'équipe de France permanente en cyclisme sur route : les Bleus se retrouvent aux championnats du monde et d\'Europe. Données relevées les 26 et 27 décembre 2026.</p><div class="row"><span><b>Championnats du monde UCI Haute-Savoie Mont-Blanc</b><br><span class="muted">Course en ligne hommes élite 29 août, femmes élite 5 septembre</span></span><span class="muted">24 août – 5 septembre 2027 · Haute-Savoie</span></div>'+calBouton({uid:'cyclisme-mondiaux-2027@pages-sport.ben',titre:'Championnats du monde UCI Haute-Savoie Mont-Blanc',jourEntier:'2027-08-24',debutSeul:true,description:'24 août – 5 septembre 2027 · course en ligne hommes élite 29 août, femmes élite 5 septembre\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Haute-Savoie'})+'<div class="row"><span><b>Championnats d\'Europe sur route UEC</b></span><span class="muted">28 septembre – 3 octobre 2027 · Herning, Danemark</span></div>'+calBouton({uid:'cyclisme-europe-2027@pages-sport.ben',titre:'Championnats d\'Europe sur route UEC',jourEntier:'2027-09-28',debutSeul:true,description:'28 septembre – 3 octobre 2027\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Herning, Danemark'})+'<p class="muted">Les grandes courses disputées en France sont dans l\'onglet Grandes courses, avec le filtre par course et par coureur.</p></section>'},regional:{blocs:['#regional']},national:{reste:true}},
'f1.html':{franceLabel:'🇫🇷 Français',principalLabel:'🏎️ Formule 1',france:{html:'<section class="card"><h2>🇫🇷 Français</h2><p class="muted">Pas d\'équipe de France en Formule 1 : voici les Français du classement 2026, données relevées le 24 décembre 2026.</p><div class="row"><span><b>Isack Hadjar</b> <span class="muted">Red Bull</span></span><span class="muted">8e · 130 points</span></div><div class="row"><span><b>Pierre Gasly</b> <span class="muted">Alpine</span></span><span class="muted">10e · 54 points</span></div><div class="row"><span><b>Alpine</b> <span class="muted">constructeurs</span></span><span class="muted">6e · 89 points</span></div></section>'},sansRegional:true,principal:{reste:true}},
'motogp.html':{franceLabel:'🇫🇷 Français',principalLabel:'🏍️ MotoGP',france:{html:'<section class="card"><h2>🇫🇷 Français</h2><p class="muted">Pas d\'équipe de France en MotoGP : voici les Français du classement 2026, données relevées le 24 décembre 2026.</p><div class="row"><span><b>Fabio Quartararo</b></span><span class="muted">14e · 87 points</span></div><div class="row"><span><b>Johann Zarco</b></span><span class="muted">17e · 66 points</span></div><div class="row"><span><b>Grand Prix de France</b><br><span class="chan">📺 Canal+</span></span><span class="muted">16 mai 2027 · Le Mans</span></div>'+calBouton({uid:'motogp-france-2027@pages-sport.ben',titre:'Grand Prix de France MotoGP',jourEntier:'2027-05-16',description:'MotoGP\n📺 Canal+\nSource : Kaya Sports. Un report ultérieur ne mettra pas l\'événement à jour tout seul.',lieu:'Le Mans'})+'</section>'},sansRegional:true,principal:{reste:true}}
};

/* Bouton Coupe/Championnat(s) du monde dans la barre d'onglets (Ben,
   29 dec. 2026, capture page Foot : « je ne vois pas le bouton coupe du
   monde, ajoute le pour les sports qui en on avec la bonne appellation »).
   La coupe reste integree dans son sport : le bouton ouvre directement
   son contenu, prochain rendez-vous, France, equipes correspondantes,
   calendrier compact, codes couleurs. Billetterie seulement si verifiee,
   sinon dit honnetement. */
function mondeHtml(titre,rows,ev,archive){
 return '<section class="card"><h2>🏆 '+titre+'</h2>'
 +rows.map(r=>'<div class="row"><span><b>'+r[0]+'</b>'+(r[1]?'<br><span class="muted">'+r[1]+'</span>':'')+'</span>'+(r[2]?'<span class="muted">'+r[2]+'</span>':'')+'</div>').join('')
 +(ev?calBouton(ev):'')
 +'<p class="muted">Billetterie officielle : pas de lien vérifié dans Kaya Sports pour le moment, aucun revendeur.</p>'
 +(archive?'<p><a href="archives.html?v=194#'+archive+'">🗄️ Archives de ce sport</a></p>':'')
 +'</section>';
}
const MONDE={
'foot.html':['🏆 Coupe du monde',mondeHtml('Coupe du monde',[
 ['Coupe du monde féminine 2027','Brésil, finale au Maracanã · France qualifiée, groupe F : Islande, Cameroun, Jamaïque · 📺 chaîne non annoncée','24 juin – 25 juillet 2027'],
 ['Coupe du monde masculine 2030','Espagne, Portugal, Maroc · France non qualifiée pour le moment','13 juin – 21 juillet 2030'],
 ['Dernier résultat · Coupe du monde 2026','France demi-finaliste, Espagne 2-0 France en demi-finale','2026']],
 {uid:'foot-coupe-du-monde-feminine-2027@pages-sport.ben',titre:'Coupe du monde féminine de football 2027, début',jourEntier:'2027-06-24',debutSeul:true,description:'France qualifiée, groupe F : Islande, Cameroun, Jamaïque\nSource : Kaya Sports.',lieu:'Brésil'},'foot')],
'rugby.html':['🏆 Coupe du monde',mondeHtml('Coupe du monde',[
 ['Coupe du monde masculine 2027','Australie, finale à Sydney · France qualifiée, poule E : États-Unis, Japon, Samoa · 📺 groupe TF1','1er octobre – 13 novembre 2027'],
 ['Dernier résultat · Coupe du monde 2023','Finale Afrique du Sud 12-11 Nouvelle-Zélande · France quart de finaliste, France 28-29 Afrique du Sud','2023']],
 {uid:'rugby-coupe-du-monde-2027@pages-sport.ben',titre:'Coupe du monde de rugby 2027, début',jourEntier:'2027-10-01',debutSeul:true,description:'France qualifiée, poule E : États-Unis, Japon, Samoa\nSource : Kaya Sports.',lieu:'Australie'},'rugby')],
'nba.html':['🏆 Coupe du monde',mondeHtml('Coupe du monde',[
 ['Coupe du monde masculine FIBA 2027','Doha, Qatar · France qualifiée · 📺 beIN SPORTS','27 août – 12 septembre 2027'],
 ['Équipes correspondantes','Sélections nationales qualifiées, France comprise ; liste complète des poules pas encore relevée','']],
 {uid:'basket-coupe-du-monde-2027@pages-sport.ben',titre:'Coupe du monde de basket 2027, début',jourEntier:'2027-08-27',debutSeul:true,description:'France qualifiée\nSource : Kaya Sports.',lieu:'Doha, Qatar'},'basket')],
'volley.html':['🏆 Coupe du monde',mondeHtml('Coupe du monde',[
 ['Coupe du monde féminine FIVB 2027','États-Unis et Canada, finale à Anaheim · France qualifiée, poule C à Québec','août – 5 septembre 2027'],
 ['Coupe du monde masculine FIVB 2027','Pologne, finale à Cracovie · France qualifiée, poule G à Olsztyn','9 – 26 septembre 2027']],
 {uid:'volley-coupe-du-monde-masculine-2027@pages-sport.ben',titre:'Coupe du monde masculine de volley 2027, début',jourEntier:'2027-09-09',debutSeul:true,description:'France qualifiée, poule G à Olsztyn\nSource : Kaya Sports.',lieu:'Pologne'},'volley')],
'water-polo.html':['🏆 Coupe du monde',mondeHtml('Coupe du monde',[
 ['Coupe du monde World Aquatics, phase finale','Athènes · Bleues non qualifiées, Bleus en Division 2 à Istanbul en janvier 2027','24 – 28 février 2027'],
 ['Championnats du monde World Aquatics','Budapest · qualification de la France non confirmée au 27 décembre 2026 · 📺 France Télévisions','26 juin – 9 juillet 2027']],
 {uid:'waterpolo-coupe-du-monde-2027@pages-sport.ben',titre:'Coupe du monde de water-polo, phase finale',jourEntier:'2027-02-24',debutSeul:true,description:'Athènes\nSource : Kaya Sports.',lieu:'Athènes'},'water-polo')],
'handball.html':['🏆 Championnat du monde',mondeHtml('Championnat du monde',[
 ['Championnat du monde masculin 2027','Allemagne, finale à Cologne · France qualifiée, groupe D à Stuttgart : Koweït, Brésil, Argentine · 📺 beIN SPORTS','13 – 31 janvier 2027'],
 ['Championnat du monde féminin 2027','Hongrie · France qualifiée · 📺 beIN SPORTS','30 novembre – 19 décembre 2027']],
 {uid:'handball-championnat-du-monde-2027@pages-sport.ben',titre:'Championnat du monde masculin de handball 2027, début',jourEntier:'2027-01-13',debutSeul:true,description:'France, groupe D à Stuttgart\nSource : Kaya Sports.',lieu:'Allemagne'},'handball')],
'athletisme.html':['🏆 Championnats du monde',mondeHtml('Championnats du monde',[
 ['Championnats du monde d’athlétisme 2027','Pékin, Stade national · sélection de France non arrêtée · 📺 France Télévisions','10 – 19 septembre 2027'],
 ['Dernier résultat · Tokyo 2025','Jimmy Gressier, or du 10 000 m et bronze du 5 000 m','2025']],
 {uid:'athletisme-championnats-du-monde-2027@pages-sport.ben',titre:'Championnats du monde d’athlétisme 2027, début',jourEntier:'2027-09-10',debutSeul:true,description:'Pékin\nSource : Kaya Sports.',lieu:'Pékin'},'athletisme')],
'lutte.html':['🏆 Championnats du monde',mondeHtml('Championnats du monde',[
 ['Championnats du monde seniors 2027','Las Vegas · lutte libre, gréco-romaine et féminine, premiers quotas olympiques Los Angeles 2028 · 📺 UWW+','11 – 19 septembre 2027']],
 {uid:'lutte-championnats-du-monde-2027@pages-sport.ben',titre:'Championnats du monde de lutte 2027, début',jourEntier:'2027-09-11',debutSeul:true,description:'Las Vegas\nSource : Kaya Sports.',lieu:'Las Vegas'},'lutte')],
'boxe.html':['🏆 Championnats du monde',mondeHtml('Championnats du monde',[
 ['Championnats du monde de boxe amateur World Boxing','Astana, Kazakhstan, qualification olympique · pas de Coupe du monde unique en boxe professionnelle','10 – 26 avril 2027']],
 {uid:'boxe-championnats-du-monde-2027@pages-sport.ben',titre:'Championnats du monde de boxe amateur 2027, début',jourEntier:'2027-04-10',debutSeul:true,description:'Astana\nSource : Kaya Sports.',lieu:'Astana'},'boxe')],
'mma.html':['🏆 Championnats du monde',mondeHtml('Championnats du monde',[
 ['Championnats du monde MMA amateur IMMAF','Tbilissi, Géorgie, dates exactes non annoncées · pas de Coupe du monde unique en MMA professionnel','novembre 2027']],
 null,'mma')],
'cyclisme.html':['🏆 Championnats du monde',mondeHtml('Championnats du monde',[
 ['Championnats du monde UCI Haute-Savoie Mont-Blanc','Course en ligne hommes élite le 29 août, femmes élite le 5 septembre · 📺 France Télévisions','24 août – 5 septembre 2027'],
 ['Dernier résultat mondial','Résultats passés des championnats du monde non relevés dans Kaya Sports pour le moment','']],
 {uid:'cyclisme-championnats-du-monde-2027@pages-sport.ben',titre:'Championnats du monde de cyclisme UCI 2027, début',jourEntier:'2027-08-24',debutSeul:true,description:'Haute-Savoie\nSource : Kaya Sports.',lieu:'Haute-Savoie'},'cyclisme')],
'f1.html':['🏆 Championnat du monde',mondeHtml('Championnat du monde',[
 ['Championnat du monde de Formule 1 2027','24 Grands Prix, Bahreïn → Abu Dhabi · pas de Coupe du monde séparée · 📺 Canal+','14 mars – 12 décembre 2027'],
 ['Dernier résultat · Saison 2026','Champion pilotes : Kimi Antonelli, Mercedes, 442 points · Constructeurs : Mercedes','2026']],
 {uid:'f1-championnat-du-monde-2027@pages-sport.ben',titre:'Championnat du monde de Formule 1 2027, premier Grand Prix',jourEntier:'2027-03-14',debutSeul:true,description:'Bahreïn\nSource : Kaya Sports.',lieu:'Bahreïn'},'f1')],
'motogp.html':['🏆 Championnat du monde',mondeHtml('Championnat du monde',[
 ['Championnat du monde MotoGP 2027','22 Grands Prix, GP de France au Mans le 16 mai 2027 · pas de Coupe du monde séparée · 📺 Canal+','7 mars – 28 novembre 2027'],
 ['Dernier résultat · Saison 2026','Champion : Marc Márquez, Ducati, 459 points','2026']],
 {uid:'motogp-championnat-du-monde-2027@pages-sport.ben',titre:'Championnat du monde MotoGP 2027, premier Grand Prix',jourEntier:'2027-03-07',debutSeul:true,description:'Thaïlande\nSource : Kaya Sports.',lieu:'Thaïlande'},'motogp')]
};
Object.keys(MONDE).forEach(f=>{if(CFG[f]){CFG[f].mondeLabel=MONDE[f][0];CFG[f].monde={html:MONDE[f][1]}}});

document.addEventListener('DOMContentLoaded',()=>{
 const fichier=location.pathname.split('/').pop();
 const regionalDedie=fichier.indexOf('-regional.html')>0;
 const cfg=CFG[regionalDedie?fichier.replace('-regional.html','.html'):fichier];if(!cfg)return;
 if(document.querySelector('.arena3'))return; /* jamais deux barres d'onglets */
 const VUES=(cfg.sansRegional?['france','principal']:['france','regional'].concat(cfg.national?['national']:[]).concat(cfg.principal?['principal']:[])).concat(cfg.monde?['monde']:[]);
 const main=document.querySelector('main');if(!main)return;
 const anciens={};
 document.querySelectorAll('.onglet').forEach(b=>{const c=b.dataset.cible||(b.id||'').replace(/^tab-/,'');if(c)anciens[c]=b});
 const nav=document.createElement('div');nav.className='choix arena3';nav.setAttribute('role','tablist');nav.setAttribute('aria-label',cfg.sansRegional?'Français, compétition principale':'Équipe de France, Régional, National'+(cfg.principal?', compétition principale':''));if(VUES.length>3)nav.classList.add('arena4');
 const libelles={france:cfg.franceLabel||'🇫🇷 Équipe de France',regional:'⭐ Régional',national:cfg.nationalLabel||'🇫🇷 National',principal:cfg.principalLabel,monde:cfg.mondeLabel};
 const classes={france:'onglet onglet-6nations',regional:'onglet onglet-regional',national:'onglet onglet-national',principal:'onglet onglet-top14',monde:'onglet onglet-monde'};
 const boutons={},cont={};
 VUES.forEach((cle,i)=>{
  let b;
  if(cle==='regional'&&!regionalDedie){b=document.createElement('a');b.href=fichier.replace('.html','-regional.html');b.className=classes[cle];b.textContent=libelles[cle];b.dataset.vue=cle}
  else{b=document.createElement('button');b.type='button';b.className=classes[cle];b.textContent=libelles[cle];b.dataset.vue=cle;b.setAttribute('role','tab');
  b.addEventListener('click',()=>activer(cle))}
  nav.appendChild(b);boutons[cle]=b;
  const d=document.createElement('div');d.className='arena-vue';d.id='arena-vue-'+cle;d.hidden=i!==0;cont[cle]=d;
 });
 const ancre=main.querySelector('.choix')||main.querySelector('.bouton-regional');
 if(ancre){const parent=ancre.closest('p')&&ancre.classList.contains('bouton-regional')?ancre.closest('p'):ancre;parent.parentNode.insertBefore(nav,parent)}
 else main.insertBefore(nav,main.firstChild);
 let apres=nav;
 VUES.forEach(cle=>{apres.parentNode.insertBefore(cont[cle],apres.nextSibling);apres=cont[cle]});
 function deplacer(cle){
  const spec=cfg[cle];
  if(spec.html)cont[cle].innerHTML=spec.html;
  if(spec.extraire){const el=Array.prototype.slice.call(document.querySelectorAll(spec.extraire.sel)).find(e=>e.textContent.indexOf(spec.extraire.texte)>=0);if(el)cont[cle].appendChild(el)}
  (spec.blocs||[]).forEach(sel=>{const el=document.querySelector(sel);if(el)cont[cle].appendChild(el)});
  if(spec.reste){Array.prototype.slice.call(main.children).forEach(el=>{
   if(el===nav||cont.france===el||(cont.regional&&cont.regional===el)||(cont.national&&cont.national===el)||cont.principal===el)return;
   if(el.tagName==='SCRIPT')return;
   if(el.classList.contains('majbar')||el.id==='msg'||el.classList.contains('choix'))return;
   if(el.querySelector&&el.querySelector('.bouton-regional'))return;
   if(el.id==='regional')return;
   if(el.tagName==='P'&&el.classList.contains('muted'))return;
   cont[cle].appendChild(el);
  })}
 }
 VUES.forEach(deplacer);
 const sousIdx={regional:0,national:0,principal:0},sousBoutons={};
 function appliquerSous(cle){
  const items=cfg[cle].sous;if(!items)return;
  items.forEach((it,i)=>{const el=document.querySelector(it.sel);if(el)el.hidden=i!==sousIdx[cle];
   if(sousBoutons[cle]&&sousBoutons[cle][i]){sousBoutons[cle][i].classList.toggle('actif',i===sousIdx[cle]);sousBoutons[cle][i].setAttribute('aria-selected',i===sousIdx[cle]?'true':'false')}});
 }
 function activerSous(cle,i,declencher){
  sousIdx[cle]=i;const it=cfg[cle].sous[i];
  if(declencher&&it.old&&anciens[it.old])anciens[it.old].click();
  appliquerSous(cle);
 }
 /* v90 : pas de raccourcis Hauts-de-France / Île-de-France, les tuiles régions suffisent */
 ['national','principal'].forEach(cle=>{
  if(!cfg[cle])return;
  const items=cfg[cle].sous;if(!items||items.length<2)return;
  const bar=document.createElement('div');bar.className='choix arena-sous';bar.dataset.vueSous=cle;bar.setAttribute('role','tablist');
  sousBoutons[cle]=items.map((it,i)=>{const b=document.createElement('button');b.type='button';b.className='onglet '+(cle==='regional'?'onglet-regional':'onglet-top14');b.textContent=it.label;b.setAttribute('role','tab');
   b.addEventListener('click',()=>{activerSous(cle,i,true);reappliquer(cle)});bar.appendChild(b);return b});
  cont[cle].insertBefore(bar,cont[cle].firstChild);
 });
 /* Tuiles régions v79 : clic Régional -> tuiles de chaque région, tap -> équipes */
 let regionalChoix=null,tuilesRegions=null,retourRegions=null,toutesRegions=null;
 const REGIONS_FR=['Auvergne-Rhône-Alpes','Bourgogne-Franche-Comté','Bretagne','Centre-Val de Loire','Corse','Grand Est','Hauts-de-France','Île-de-France','Normandie','Nouvelle-Aquitaine','Occitanie','Pays de la Loire','Provence-Alpes-Côte d\'Azur','Guadeloupe','Guyane','Martinique','Mayotte','La Réunion'];
 function sectionRegionSynthetique(nom){
  const sport=fichier.replace('-regional.html','').replace('.html','');
  const d=(window.ARENA_REGIONS_DATA&&ARENA_REGIONS_DATA[sport]&&ARENA_REGIONS_DATA[sport][nom])||null;
  const sec=document.createElement('section');sec.className='card region-synthetique';
  let h='<h2>⭐ '+esc(nom)+'</h2>';
  if(d){
   if(d.ligue)h+='<div class="row"><span><b>Ligue régionale</b></span><span>'+esc(d.ligue)+'</span></div>';
   if(d.championnat)h+='<div class="row"><span><b>Compétition régionale principale</b></span><span>'+esc(d.championnat)+'</span></div>';
   if(d.clubs&&d.clubs.length)h+='<h3>Clubs / équipes en vue</h3>'+d.clubs.map(c=>'<div class="row"><span>'+esc(c)+'</span></div>').join('');
   if(d.note)h+='<p class="muted">'+esc(d.note)+'</p>';
  }
  const detail=(window.ARENA_REGIONAL_DETAIL&&ARENA_REGIONAL_DETAIL[sport]&&ARENA_REGIONAL_DETAIL[sport][nom])||null;
  if(detail&&detail.poules&&detail.poules.length){
   const zoneId='regdetail-'+sport+'-'+calSlug(nom);
   h+='<div id="'+zoneId+'"></div>';
   if(detail.limite)h+='<p class="muted">'+esc(detail.limite)+'</p>';
   sec.innerHTML=h;sec.hidden=true;cont.regional.appendChild(sec);
   initRegional({zone:zoneId,data:detail,favCle:'fav-'+sport+'-'+calSlug(nom),favDefaut:detail.favDefaut,titre:nom+' · '+(sport==='foot'?'Foot':sport==='nba'?'Basket':'Rugby'),dureeMin:120});
   return sec;
  }
  h+='<p class="muted">'+(['boxe.html','mma.html','lutte.html','arts-martiaux.html'].includes(fichier)?'Championnats, résultats et prochains combats détaillés pas encore relevés pour cette région':'Classements, résultats et prochains matchs détaillés pas encore relevés pour cette région')+' dans les données du 27 décembre 2026 : aucun faux classement affiché. Hauts-de-France et Île-de-France sont complets ; les autres régions seront relevées sport par sport.</p>';
  sec.innerHTML=h;sec.hidden=true;cont.regional.appendChild(sec);return sec;
 }
 function toutesLesRegions(){
  if(toutesRegions)return toutesRegions;
  const existantes=sectionsRegionales();
  const parNom={};existantes.forEach(r=>{parNom[r.label]=r});
  toutesRegions=REGIONS_FR.map(nom=>parNom[nom]||{label:nom,el:sectionRegionSynthetique(nom),synthetique:true});
  /* sections existantes hors liste (ex. France / Belgique F1) gardées à la fin */
  existantes.forEach(r=>{if(REGIONS_FR.indexOf(r.label)<0)toutesRegions.push(r)});
  return toutesRegions;
 }
 function sectionsRegionales(){
  if(cfg.regional.sous)return cfg.regional.sous.map(it=>({label:it.label.replace(/^⭐\s*/,''),el:document.querySelector(it.sel)}));
  const zone=cont.regional.querySelector('#regzone')||cont.regional.querySelector('#regional')||cont.regional;
  return Array.prototype.slice.call(zone.querySelectorAll(':scope > section')).filter(sec=>{const h=sec.querySelector('h2');return h&&h.textContent.trim().indexOf('⭐')===0}).map(sec=>({label:sec.querySelector('h2').textContent.trim().replace(/^⭐\s*/,''),el:sec}));
 }
 function entetesRegionales(){
  if(cfg.regional.sous)return[];
  const zone=cont.regional.querySelector('#regzone')||cont.regional.querySelector('#regional')||cont.regional;
  const regs=sectionsRegionales().map(r=>r.el);
  return Array.prototype.slice.call(zone.querySelectorAll(':scope > section')).filter(sec=>regs.indexOf(sec)<0);
 }
 function appliquerRegional(){
  if(!tuilesRegions)return;
  const regs=toutesLesRegions();
  /* Sections réelles créées après les tuiles (ex. tennis) : elles remplacent
     la section synthétique de même région, jamais affichées en plus. */
  sectionsRegionales().forEach(r=>{
   const i=regs.findIndex(x=>x.label===r.label);
   if(i>=0&&regs[i].el!==r.el){if(regs[i].synthetique&&regs[i].el)regs[i].el.hidden=true;regs[i]={label:r.label,el:r.el}}
  });
  tuilesRegions.hidden=regionalChoix!==null;
  retourRegions.hidden=regionalChoix===null;
  regs.forEach((r,i)=>{if(r.el)r.el.hidden=regionalChoix!==i});
  /* Filet de sécurité : toute carte région (titre ⭐ + nom de région)
     autre que la région choisie reste masquée, où qu'elle soit. */
  const choisie=regionalChoix===null?null:regs[regionalChoix].label;
  cont.regional.querySelectorAll('section').forEach(sec=>{
   const h=sec.querySelector(':scope > h2');if(!h)return;
   const label=h.textContent.trim().replace(/^⭐\s*/,'');
   if(REGIONS_FR.indexOf(label)>=0)sec.hidden=label!==choisie;
  });
  entetesRegionales().forEach(el=>{
   const h=el.querySelector(':scope > h2');
   const label=h?h.textContent.trim().replace(/^⭐\s*/,''):'';
   if(REGIONS_FR.indexOf(label)>=0)return; /* déjà réglé ci-dessus */
   el.hidden=regionalChoix===null;
  });
  const bar=cont.regional.querySelector('.arena-sous');if(bar)bar.hidden=true;
 }
 function construireTuilesRegional(){
  if(cfg.sansRegional)return;
  const regs=toutesLesRegions();if(!regs.length)return;
  tuilesRegions=document.createElement('div');tuilesRegions.className='tuiles-regions';
  const combatRegional=['boxe.html','mma.html','lutte.html','arts-martiaux.html'].includes(fichier);
  tuilesRegions.innerHTML='<h2 class="titre-regions">⭐ Régional</h2><p class="muted">'+(combatRegional?'Choisis ta région dans les tuiles ci-dessous pour voir ses clubs, ses championnats, ses résultats et ses prochains combats. Les niveaux nationaux sont dans l\'onglet 🇫🇷 National, jamais ici.':'Choisis ta région dans les tuiles ci-dessous pour voir ses équipes, ses classements, ses résultats et ses prochains matchs. Les équipes nationales sont dans l\'onglet 🇫🇷 National, jamais ici.')+'</p>';
  const grille=document.createElement('div');grille.className='grille-regions';
  regs.forEach((r,i)=>{
   const b=document.createElement('button');b.type='button';b.className='tuile-region';b.dataset.region=i;
   b.innerHTML='<span class="tuile-region-icone">⭐</span><span class="tuile-region-nom">'+esc(r.label)+'</span><span class="tuile-region-sous">Voir les équipes</span>';
   b.addEventListener('click',()=>{regionalChoix=i;if(cfg.regional.sous&&!r.synthetique){const idx=cfg.regional.sous.findIndex(it=>it.label.replace(/^⭐\s*/,'')===r.label);if(idx>=0)activerSous('regional',idx,true)}appliquerRegional();ouvrirEnHaut(()=>cibleEncartFavori(cont.regional))});
   grille.appendChild(b);
  });
  tuilesRegions.appendChild(grille);
  /* Recherche d'équipe par ville (Ben, 27 déc. 2026) : le champ ne cherche
     plus la région, déjà affichée dans les tuiles ci-dessous. Il cherche
     les équipes dont le nom contient la ville tapée, accents et casse
     ignorés, avec quelques gentilés (Tourquennois = Tourcoing...).
     La ville est déduite du nom du club dans les données relevées :
     aucune équipe inventée. */
  const sportVille=fichier.replace('-regional.html','').replace('.html','');
  const NOM_SPORT_VILLE={rugby:'Rugby',foot:'Foot',nba:'Basket',tennis:'Tennis',volley:'Volley',handball:'Handball',cyclisme:'Cyclisme','water-polo':'Water-polo',boxe:'Boxe',mma:'MMA',athletisme:'Athlétisme',lutte:'Lutte','arts-martiaux':'Arts martiaux'};
  const normVille=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-'’]/g,' ').replace(/\s+/g,' ').trim();
  const ALIAS_VILLE={'tourcoing':['tourquennois'],'marcq':['marcquois'],'marcq en baroeul':['marcquois','marcq'],'lille':['lillois'],'dunkerque':['dunkerquois'],'valenciennes':['valenciennois'],'arras':['arrageois'],'amiens':['amienois'],'rouen':['rouennais'],'nantes':['nantais'],'bordeaux':['bordelais'],'toulouse':['toulousain'],'montpellier':['montpellierain'],'lyon':['lyonnais'],'marseille':['marseillais'],'nice':['nicois'],'rennes':['rennais'],'strasbourg':['strasbourgeois'],'dijon':['dijonnais'],'clermont':['clermontois'],'toulon':['toulonnais'],'perpignan':['perpignanais'],'bayonne':['bayonnais'],'pau':['palois'],'la rochelle':['rochelais'],'castres':['castrais'],'brive':['briviste'],'agen':['agenais'],'beziers':['biterrois'],'narbonne':['narbonnais'],'grenoble':['grenoblois'],'vannes':['vannetais'],'aurillac':['aurillacois'],'montauban':['montalbanais'],'dax':['dacquois'],'biarritz':['biarrot'],'chambery':['chamberien'],'saint etienne':['stephanois'],'bethune':['bethunois'],'compiegne':['compiegnois'],'laon':['laonnois'],'soissons':['soissonnais'],'boulogne':['boulonnais'],'calais':['calaisien'],'cambrai':['cambraisien'],'maubeuge':['maubeugeois'],'saint omer':['audomarois'],'arras':['arrageois']};
  const HDF_IDF_VILLE={
   'rugby':[['Hauts-de-France','regional-rugby.js?v=194','REGIONAL_RUGBY','rugbyreg'],['Île-de-France','regional-idf-rugby.js?v=194','REGIONAL_IDF_RUGBY','rugbyregidf']],
   'foot':[['Hauts-de-France','regional-foot.js?v=194','REGIONAL_FOOT','footreg'],['Île-de-France','regional-idf-foot.js?v=194','REGIONAL_IDF_FOOT','footregidf']],
   'nba':[['Hauts-de-France','regional-basket-hdf.js?v=194','REGIONAL_BASKET_HDF','zone-regional-hdf'],['Île-de-France','regional-basket-idf.js?v=194','REGIONAL_BASKET_IDF','zone-regional-idf']],
   'handball':[['Hauts-de-France','regional-handball-hdf.js?v=194','REGIONAL_HANDBALL_HDF','reghdf'],['Île-de-France','regional-handball-idf.js?v=194','REGIONAL_HANDBALL_IDF','regidf']],
   'volley':[['Hauts-de-France','regional-volley-hdf.js?v=194','REGIONAL_VOLLEY_HDF','reghdf'],['Île-de-France','regional-volley-idf.js?v=194','REGIONAL_VOLLEY_IDF','regidf']],
   'water-polo':[['Hauts-de-France','regional-waterpolo-hdf.js?v=194','REGIONAL_WATERPOLO_HDF','reghdf'],['Île-de-France','regional-waterpolo-idf.js?v=194','REGIONAL_WATERPOLO_IDF','regidf']]
  };
  const NIVEAUX_VILLE={'rugby':['NIVEAUX_RUGBY','National'],'foot':['NIVEAUX_FOOT','National'],'nba':['NIVEAUX_BASKET','National']};
  let indexVille=null,chargementVille=null;
  function ajouterPoulesVille(out,data,region,type,zoneId){
   if(!data||!data.poules)return;
   data.poules.forEach(p=>{(p.classement||[]).forEach(r=>{
    out.push({equipe:r[1],region:region,niveau:p.niveau||'',poule:p.poule||'',type:type,zoneId:zoneId||''})})});
  }
  function construireIndexVille(){
   const out=[];
   const detail=window.ARENA_REGIONAL_DETAIL&&ARENA_REGIONAL_DETAIL[sportVille];
   if(detail)Object.keys(detail).forEach(region=>ajouterPoulesVille(out,detail[region],region,'detail','regdetail-'+sportVille+'-'+calSlug(region)));
   /* National exclu ici (Ben, 28 déc. 2026) : la recherche Régional ne
      cherche que les équipes régionales, les nationales ont leur onglet. */
   (HDF_IDF_VILLE[sportVille]||[]).forEach(c=>ajouterPoulesVille(out,window[c[2]],c[0],'hdfidf',c[3]));
   const clubsData=window.ARENA_REGIONS_DATA&&ARENA_REGIONS_DATA[sportVille];
   if(clubsData)Object.keys(clubsData).forEach(region=>{
    (clubsData[region].clubs||[]).forEach(club=>out.push({equipe:club,region:region,niveau:clubsData[region].championnat||'Club en vue',poule:'',type:'club',zoneId:''}))});
   /* clubs affichés dans les sections régionales de la page (tennis, boxe...) */
   regs.forEach(r=>{
    if(!r.el)return;
    r.el.querySelectorAll('.row > span:first-child').forEach(sp=>{
     const nom=sp.textContent.trim();
     if(nom&&nom.length<70&&nom.indexOf('Ligue')!==0&&nom.indexOf('Compétition')!==0&&!/\s\d+\s*[–-]\s*\d+/.test(nom)&&!/(DÉFAITE|VICTOIRE)$/.test(nom)&&nom.indexOf(' – ')<0&&nom.indexOf('Tournoi')!==0&&nom.indexOf('Championnat')!==0)
      out.push({equipe:nom,region:r.label,niveau:'Club / équipe',poule:'',type:'club',zoneId:''})});
   });
   const avecClassement=new Set(out.filter(e=>e.type!=='club').map(e=>normVille(e.equipe)+'|'+e.region));
   const vus=new Set();
   return out.filter(e=>{
    if(e.type==='club'&&avecClassement.has(normVille(e.equipe)+'|'+e.region))return false;
    const k=normVille(e.equipe)+'|'+e.region+'|'+e.niveau+'|'+e.poule;
    if(vus.has(k))return false;vus.add(k);return true});
  }
  function ouvrirEquipeVille(e){
   const i=regs.findIndex(r=>r.label===e.region);
   if(i<0)return;
   regionalChoix=i;
   if(cfg.regional.sous&&!regs[i].synthetique){
    const idx=cfg.regional.sous.findIndex(it=>it.label.replace(/^⭐\s*/,'')===e.region);
    if(idx>=0)activerSous('regional',idx,true);
   }
   appliquerRegional();
   let essais=0;
   const choisir=()=>{
    const sel=e.zoneId?document.getElementById(e.zoneId+'-choixfav'):null;
    if(sel&&Array.prototype.some.call(sel.options,o=>o.value===e.equipe)){
     sel.value=e.equipe;sel.dispatchEvent(new Event('change',{bubbles:true}));
     const zone=document.getElementById(e.zoneId);
     ouvrirEnHaut(()=>cibleEncartFavori(zone));
     return;
    }
    if(++essais<30){setTimeout(choisir,200);return}
    /* club en vue sans classement : surligner sa ligne dans la région */
    if(regs[i].el){
     regs[i].el.querySelectorAll('.row').forEach(row=>{
      if(row.textContent.indexOf(e.equipe)>=0){row.style.outline='2px solid #f2762e';defilerVersHaut(row,true)}});
    }
   };
   setTimeout(choisir,60);
  }
  /* Lien profond depuis la recherche générale par ville de l'accueil
     (Ben, 29 déc. 2026) : #club=Nom&type=regional&region=Région ouvre
     la région et choisit le club comme favori, comme un tap sur un
     résultat de la recherche régionale de cette page. */
  const mClubReg=(location.hash||'').match(/^#club=([^&]+)&type=regional(?:&region=([^&]+))?$/);
  if(mClubReg){
   const nomClub=decodeURIComponent(mClubReg[1]);
   const regionClub=mClubReg[2]?decodeURIComponent(mClubReg[2]):'';
   const ouvrirClub=()=>{
    indexVille=construireIndexVille();
    const e=indexVille.find(x=>normVille(x.equipe)===normVille(nomClub)&&(!regionClub||x.region===regionClub))
      ||indexVille.find(x=>normVille(x.equipe)===normVille(nomClub));
    if(e){ouvrirEquipeVille(e);return}
    const i=regs.findIndex(r=>r.label===regionClub);
    if(i>=0){regionalChoix=i;appliquerRegional()}
   };
   const aChargerClub=(HDF_IDF_VILLE[sportVille]||[]).filter(c=>!window[c[2]]);
   if(aChargerClub.length)Promise.all(aChargerClub.map(c=>chargeScript(c[1]).catch(()=>null))).then(ouvrirClub);
   else setTimeout(ouvrirClub,60);
  }
  retourRegions=document.createElement('div');retourRegions.className='retour-regions';retourRegions.hidden=true;
  const b1=document.createElement('button');b1.type='button';b1.className='bouton-retour-regions';b1.textContent='← Toutes régions';b1.title='Toutes les régions';
  b1.addEventListener('click',()=>{regionalChoix=null;appliquerRegional();defilerVersHaut(cont.regional,true)});
  const b2=document.createElement('button');b2.type='button';b2.className='bouton-retour-sport';b2.textContent='← Retour sport';b2.title='Retour au sport';
  b2.addEventListener('click',()=>{if(regionalDedie)location.href=fichier.replace('-regional.html','.html');else activer('france')});
  retourRegions.appendChild(b1);retourRegions.appendChild(b2);
  const bar=cont.regional.querySelector('.arena-sous');
  if(bar){bar.hidden=true;cont.regional.insertBefore(tuilesRegions,bar);cont.regional.insertBefore(retourRegions,bar)}
  else{cont.regional.insertBefore(retourRegions,cont.regional.firstChild);cont.regional.insertBefore(tuilesRegions,retourRegions)}
  let garde=false;
  new MutationObserver(()=>{if(garde)return;garde=true;setTimeout(()=>{appliquerRegional();garde=false},0)}).observe(cont.regional,{childList:true,subtree:true});
  appliquerRegional();
 }

 function reappliquer(cleActif){
  document.body.dataset.vueActive=cleActif;
  /* Hors des vues : mise à jour et messages concernent la compétition
     principale, sources et explications seulement leur onglet (Ben, 28 déc. 2026) */
  main.querySelectorAll(':scope > .majbar, :scope > #msg').forEach(el=>{el.hidden=cleActif!=='principal'&&cleActif!=='national'});
  main.querySelectorAll(':scope > .info-ligne, :scope > p.muted:not(#msg)').forEach(el=>{
   const t=el.textContent||'';
   el.hidden=cleActif==='regional'||(cleActif==='france'&&!/France|6 Nations/.test(t));
  });
  VUES.forEach(cle=>{
   cont[cle].hidden=cle!==cleActif;
   boutons[cle].classList.toggle('actif',cle===cleActif);
   boutons[cle].setAttribute('aria-selected',cle===cleActif?'true':'false');
   (cfg[cle].blocs||[]).forEach(sel=>{const el=document.querySelector(sel);if(el)el.hidden=false});
   appliquerSous(cle);
  });
  appliquerRegional();
  try{document.dispatchEvent(new CustomEvent('kaya-vue',{detail:cleActif}))}catch(e){}
  if(cleActif==='regional'&&cont.regional&&!cont.regional.textContent.trim()){
   cont.regional.innerHTML='<p class="err">Contenu régional impossible à afficher pour le moment. Touche à nouveau l\'onglet Régional.</p>';
  }
 }
 function activer(cle){
  if(cfg.sansRegional&&cle==='regional')cle='france';
  if(cle==='regional')regionalChoix=null;
  const spec=cfg[cle];
  if(spec.sous)activerSous(cle,sousIdx[cle]||0,true);
  else if(spec.old&&anciens[spec.old])anciens[spec.old].click();
  reappliquer(cle);
 }
 main.querySelectorAll('.choix:not(.arena3):not(.arena-sous)').forEach(e=>{e.hidden=true;e.style.display='none';e.setAttribute('aria-hidden','true')});
 document.querySelectorAll('.bouton-regional').forEach(b=>{const p=b.closest('p');(p||b).remove()});
 construireTuilesRegional();
 if(regionalDedie&&!cfg.sansRegional){nav.hidden=true;activer('regional')}
 else activer('france');
 /* Lien profond recherche par ville : #equipe-ville=Nom ouvre le bon
    niveau National et
    choisit l'équipe comme favorite. */
 const mVille=(location.hash||'').match(/^#equipe-(?:ville|nationale)=(.+)$/);
 const vueVille=cfg.national?'national':'principal'; /* rugby/foot/basket : sous-onglet National du principal */
 if(mVille&&cfg[vueVille]&&cfg[vueVille].sous){
  const equipeVille=decodeURIComponent(mVille[1]);
  activer(vueVille);
  activerSous(vueVille,cfg[vueVille].sous.length-1,true);
  reappliquer(vueVille);
  let essaisVille=0;
  const choisirVille=()=>{
   const sels=cont[vueVille].querySelectorAll('select[id$="-choixfav"]');
   for(const sel of sels){
    if(Array.prototype.some.call(sel.options,o=>o.value===equipeVille)){
     sel.value=equipeVille;sel.dispatchEvent(new Event('change',{bubbles:true}));
     ouvrirEnHaut(()=>cibleEncartFavori(sel.closest('.card')||sel));
     return;
    }
   }
   if(++essaisVille<30)setTimeout(choisirVille,200);
  };
  setTimeout(choisirVille,60);
 }
 /* Lien profond depuis la recherche générale par ville de l'accueil
    (Ben, 29 déc. 2026) : #club=Nom&type=national|principal ouvre le
    bon onglet et choisit le club comme favori quand le sélecteur le
    contient, sinon surligne sa ligne. Le régional est traité dans
    construireTuilesRegional. */
 const mClub=(location.hash||'').match(/^#club=([^&]+)&type=(national|principal)(?:&region=([^&]+))?$/);
 if(mClub){
  const nomClub=decodeURIComponent(mClub[1]);
  const vueClub=(mClub[2]==='national'&&cfg.national)?'national':(cfg.principal?'principal':'national');
  if(cfg[vueClub]){
   activer(vueClub);
   const normClub=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-'’]/g,' ').replace(/\s+/g,' ').trim();
   let essaisClub=0;
   const choisirClub=()=>{
    const sels=cont[vueClub].querySelectorAll('select');
    for(const sel of sels){
     if(/joueur/.test(sel.id||''))continue;
     const opt=Array.prototype.find.call(sel.options,o=>o.value&&normClub(o.value)===normClub(nomClub));
     if(opt){
      const sous=cfg[vueClub].sous;
      if(sous){const i=sous.findIndex(it=>{const el=document.querySelector(it.sel);return el&&(el===sel||el.contains(sel))});
       if(i>=0){activerSous(vueClub,i,true);reappliquer(vueClub)}}
      sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}));
      ouvrirEnHaut(()=>cibleEncartFavori(sel.closest('.card')||sel));
      return;
     }
    }
    if(++essaisClub<30){setTimeout(choisirClub,200);return}
    /* pas de sélecteur avec ce club : surligner sa ligne dans l'onglet */
    cont[vueClub].querySelectorAll('.row').forEach(row=>{
     if(normClub(row.textContent).indexOf(normClub(nomClub))>=0){
      row.style.outline='2px solid #f2762e';defilerVersHaut(row,true);
     }});
   };
   setTimeout(choisirClub,60);
  }
 }
});
})();

/* Liens profonds Coupe du monde / Coupe d'Europe v78 :
   chaque raccourci des pages Coupe ouvre la page du sport sur le bon onglet,
   avec la carte de l'information concernée en haut, surlignée. */
const ARENA_COUPES={"coupe-du-monde-lutte-2027-09-11-championnats-du-monde-seniors-2027":{"fichier":"lutte.html","vue":"france","type":"Coupe du monde","sport":"Lutte","icone":"🤼","date":"2027-09-11","heure":"","titre":"Championnats du monde seniors 2027","lieu":"Las Vegas, États-Unis","detail":"11-19 septembre 2027 · lutte libre, gréco-romaine et féminine · premiers quotas olympiques pour Los Angeles 2028 · 📺 UWW+"},"coupe-europe-lutte-2027-04-05-championnats-d-europe-seniors-2027":{"fichier":"lutte.html","vue":"france","type":"Coupe d'Europe","sport":"Lutte","icone":"🤼","date":"2027-04-05","heure":"","titre":"Championnats d'Europe seniors 2027","lieu":"Budapest, Hongrie","detail":"5-11 avril 2027 · lutte libre, gréco-romaine et féminine · 📺 UWW+"},"coupe-du-monde-handball-2027-01-13-championnat-du-monde-masculin-2027":{"fichier":"handball.html","vue":"france","type":"Coupe du monde","sport":"Handball","icone":"🤾","date":"2027-01-13","heure":"","titre":"Championnat du monde masculin 2027","lieu":"Allemagne, finale à Cologne","detail":"13-31 janvier 2027 · France qualifiée, groupe D à Stuttgart : Koweït 14 janvier, Brésil 16, Argentine 18 · 📺 beIN SPORTS"},"coupe-du-monde-water-polo-2027-02-24-coupe-du-monde-world-aquatics-phase-finale":{"fichier":"water-polo.html","vue":"france","type":"Coupe du monde","sport":"Water-polo","icone":"🤽","date":"2027-02-24","heure":"","titre":"Coupe du monde World Aquatics, phase finale","lieu":"Athènes","detail":"24-28 février 2027 · Bleues non qualifiées pour la phase finale, Bleus en Division 2 à Istanbul 18-24 janvier · 📺 chaîne non annoncée"},"coupe-du-monde-boxe-2027-04-10-championnats-du-monde-de-boxe-amateur-world-boxing":{"fichier":"boxe.html","vue":"france","type":"Coupe du monde","sport":"Boxe","icone":"🥊","date":"2027-04-10","heure":"","titre":"Championnats du monde de boxe amateur World Boxing","lieu":"Astana, Kazakhstan","detail":"10-26 avril 2027, qualification olympique · pas de Coupe du monde unique en boxe professionnelle · 📺 chaîne non annoncée"},"coupe-du-monde-foot-2027-06-24-coupe-du-monde-feminine-2027":{"fichier":"foot.html","vue":"france","type":"Coupe du monde","sport":"Foot","icone":"⚽","date":"2027-06-24","heure":"","titre":"Coupe du monde féminine 2027","lieu":"Brésil, finale au Maracanã","detail":"24 juin-25 juillet 2027 · France qualifiée, groupe F : Islande, Cameroun, Jamaïque · 📺 chaîne non annoncée"},"coupe-du-monde-water-polo-2027-06-26-championnats-du-monde-world-aquatics-water-polo":{"fichier":"water-polo.html","vue":"france","type":"Coupe du monde","sport":"Water-polo","icone":"🤽","date":"2027-06-26","heure":"","titre":"Championnats du monde World Aquatics, water-polo","lieu":"Budapest, MVM Dome","detail":"26 juin-9 juillet 2027 · qualification de la France non confirmée au 27 décembre 2026 · 📺 France Télévisions"},"coupe-du-monde-volley-2027-08-20-coupe-du-monde-feminine-fivb-2027":{"fichier":"volley.html","vue":"france","type":"Coupe du monde","sport":"Volley","icone":"🏐","date":"2027-08-20","heure":"","titre":"Coupe du monde féminine FIVB 2027","lieu":"États-Unis et Canada, finale à Anaheim","detail":"Début 19/20 août à confirmer, finale 5 septembre · France qualifiée, poule C à Québec · 📺 chaîne non annoncée"},"coupe-du-monde-cyclisme-2027-08-24-championnats-du-monde-uci-haute-savoie-mont-blanc":{"fichier":"cyclisme.html","vue":"france","type":"Coupe du monde","sport":"Cyclisme","icone":"🚴","date":"2027-08-24","heure":"","titre":"Championnats du monde UCI Haute-Savoie Mont-Blanc","lieu":"Haute-Savoie","detail":"24 août-5 septembre 2027 · course en ligne hommes élite 29 août, femmes élite 5 septembre · 📺 France Télévisions"},"coupe-du-monde-basket-2027-08-27-coupe-du-monde-masculine-fiba-2027":{"fichier":"nba.html","vue":"france","type":"Coupe du monde","sport":"Basket","icone":"🏀","date":"2027-08-27","heure":"","titre":"Coupe du monde masculine FIBA 2027","lieu":"Doha, Qatar","detail":"27 août-12 septembre 2027 · France qualifiée · 📺 beIN SPORTS"},"coupe-du-monde-athletisme-2027-09-10-championnats-du-monde-d-athletisme-2027":{"fichier":"athletisme.html","vue":"france","type":"Coupe du monde","sport":"Athlétisme","icone":"🏃","date":"2027-09-10","heure":"","titre":"Championnats du monde d'athlétisme 2027","lieu":"Pékin, Stade national","detail":"10-19 septembre 2027 · sélection de France non arrêtée · 📺 France Télévisions"},"coupe-du-monde-volley-2027-09-09-coupe-du-monde-masculine-fivb-2027":{"fichier":"volley.html","vue":"france","type":"Coupe du monde","sport":"Volley","icone":"🏐","date":"2027-09-09","heure":"","titre":"Coupe du monde masculine FIVB 2027","lieu":"Pologne, finale à Cracovie","detail":"9-26 septembre 2027 · France qualifiée, poule G à Olsztyn · 📺 chaîne non annoncée"},"coupe-du-monde-rugby-2027-10-01-coupe-du-monde-masculine-2027":{"fichier":"rugby.html","vue":"france","type":"Coupe du monde","sport":"Rugby","icone":"🏉","date":"2027-10-01","heure":"","titre":"Coupe du monde masculine 2027","lieu":"Australie, finale à Sydney","detail":"1er octobre-13 novembre 2027 · France qualifiée, poule E : États-Unis, Japon, Samoa · 📺 groupe TF1"},"coupe-du-monde-handball-2027-11-30-championnat-du-monde-feminin-2027":{"fichier":"handball.html","vue":"france","type":"Coupe du monde","sport":"Handball","icone":"🤾","date":"2027-11-30","heure":"","titre":"Championnat du monde féminin 2027","lieu":"Hongrie","detail":"30 novembre-19 décembre 2027 · France qualifiée · 📺 beIN SPORTS"},"coupe-du-monde-mma-2027-11-01-championnats-du-monde-mma-amateur-immaf":{"fichier":"mma.html","vue":"france","type":"Coupe du monde","sport":"MMA","icone":"🥋","date":"2027-11-01","heure":"","titre":"Championnats du monde MMA amateur IMMAF","lieu":"Tbilissi, Géorgie","detail":"Novembre 2027, dates exactes non annoncées · pas de Coupe du monde unique en MMA professionnel · 📺 chaîne non annoncée"},"coupe-du-monde-tennis-2027-02-06-coupe-davis-france-chili":{"fichier":"tennis.html","vue":"france","type":"Coupe du monde","sport":"Tennis","icone":"🎾","date":"2027-02-06","heure":"","titre":"Coupe Davis, France – Chili","lieu":"Caen","detail":"6-7 février 2027 · épreuve mondiale par équipes, pas une Coupe du monde unique · Billie Jean King Cup : France à l'échelon régional en 2027 · 📺 chaîne non annoncée"},"coupe-du-monde-formule-1-2027-03-14-championnat-du-monde-de-formule-1-2027":{"fichier":"f1.html","vue":"principal","type":"Coupe du monde","sport":"Formule 1","icone":"🏎️","date":"2027-03-14","heure":"","titre":"Championnat du monde de Formule 1 2027","lieu":"24 Grands Prix, Bahreïn → Abu Dhabi","detail":"Pas de Coupe du monde séparée · 📺 Canal+"},"coupe-du-monde-motogp-2027-05-16-championnat-du-monde-motogp-2027-gp-de-france":{"fichier":"motogp.html","vue":"france","type":"Coupe du monde","sport":"MotoGP","icone":"🏍️","date":"2027-05-16","heure":"","titre":"Championnat du monde MotoGP 2027, GP de France","lieu":"Le Mans","detail":"22 Grands Prix, calendrier provisoire · pas de Coupe du monde séparée · 📺 Canal+"},"coupe-du-monde-foot-2030-06-13-coupe-du-monde-masculine-2030":{"fichier":"foot.html","vue":"france","type":"Coupe du monde","sport":"Foot","icone":"⚽","date":"2030-06-13","heure":"","titre":"Coupe du monde masculine 2030","lieu":"Espagne, Portugal, Maroc","detail":"13 juin-21 juillet 2030, matchs du centenaire en Amérique du Sud · France non qualifiée · 📺 chaîne non annoncée"},"coupe-europe-mma-2027-01-26-championnats-d-europe-mma-amateur-immaf":{"fichier":"mma.html","vue":"france","type":"Coupe d'Europe","sport":"MMA","icone":"🥋","date":"2027-01-26","heure":"","titre":"Championnats d'Europe MMA amateur IMMAF","lieu":"Belgrade, Serbie","detail":"26 janvier-4 février 2027 · pas de Coupe d'Europe unique en MMA professionnel · 📺 chaîne non annoncée"},"coupe-europe-rugby-2027-02-05-tournoi-des-6-nations-masculin-2027":{"fichier":"rugby.html","vue":"france","type":"Coupe d'Europe","sport":"Rugby","icone":"🏉","date":"2027-02-05","heure":"","titre":"Tournoi des 6 Nations masculin 2027","lieu":"Europe","detail":"5 février-13 mars 2027 · tournoi européen des nations, pas un championnat d'Europe officiel · 📺 France Télévisions"},"coupe-europe-athletisme-2027-03-04-championnats-d-europe-en-salle":{"fichier":"athletisme.html","vue":"france","type":"Coupe d'Europe","sport":"Athlétisme","icone":"🏃","date":"2027-03-04","heure":"","titre":"Championnats d'Europe en salle","lieu":"Valence, Espagne","detail":"4-7 mars 2027 · 📺 chaîne non annoncée"},"coupe-europe-volley-2027-05-16-cev-champions-league-masculine-fin-de-competition":{"fichier":"volley.html","vue":"national","type":"Coupe d'Europe","sport":"Volley","icone":"🏐","date":"2027-05-16","heure":"","titre":"CEV Champions League masculine, fin de compétition","lieu":"Lieu de la finale non confirmé","detail":"Clubs français : Montpellier HSC VB et Tours Volley-Ball · coupe d'Europe des clubs · 📺 chaîne non annoncée"},"coupe-europe-rugby-2027-05-22-champions-cup-finale":{"fichier":"rugby.html","vue":"principal","type":"Coupe d'Europe","sport":"Rugby","icone":"🏉","date":"2027-05-22","heure":"","titre":"Champions Cup, finale","lieu":"Parc OL, Lyon/Décines-Charpieu","detail":"8 clubs français · coupe d'Europe des clubs · 📺 beIN SPORTS, partie en clair France Télévisions"},"coupe-europe-basket-2027-05-28-euroleague-final-four":{"fichier":"nba.html","vue":"principal","type":"Coupe d'Europe","sport":"Basket","icone":"🏀","date":"2027-05-28","heure":"","titre":"EuroLeague, Final Four","lieu":"Abu Dhabi, Etihad Arena","detail":"28 et 30 mai 2027 · clubs français : Paris Basketball et ASVEL · coupe d'Europe des clubs · 📺 beIN SPORTS"},"coupe-europe-foot-2027-06-05-ligue-des-champions-finale":{"fichier":"foot.html","vue":"principal","type":"Coupe d'Europe","sport":"Foot","icone":"⚽","date":"2027-06-05","heure":"","titre":"Ligue des champions, finale","lieu":"Estadio Metropolitano, Madrid","detail":"Clubs français : Paris Saint-Germain, RC Lens, LOSC Lille · coupe d'Europe des clubs · 📺 Canal+, finale aussi sur M6"},"coupe-europe-handball-2027-06-12-ehf-champions-league-masculine-final4":{"fichier":"handball.html","vue":"national","type":"Coupe d'Europe","sport":"Handball","icone":"🤾","date":"2027-06-12","heure":"","titre":"EHF Champions League masculine, FINAL4","lieu":"Cologne","detail":"12-13 juin 2027 · clubs français : Paris Saint-Germain, HBC Nantes, Montpellier · coupe d'Europe des clubs · 📺 beIN SPORTS"},"coupe-europe-boxe-2027-06-16-tournoi-de-boxe-des-jeux-europeens":{"fichier":"boxe.html","vue":"france","type":"Coupe d'Europe","sport":"Boxe","icone":"🥊","date":"2027-06-16","heure":"","titre":"Tournoi de boxe des Jeux européens","lieu":"Istanbul","detail":"16-27 juin 2027, qualification olympique européenne · pas un championnat d'Europe · 📺 chaîne non annoncée"},"coupe-europe-basket-2027-06-16-eurobasket-feminin-2027":{"fichier":"nba.html","vue":"france","type":"Coupe d'Europe","sport":"Basket","icone":"🏀","date":"2027-06-16","heure":"","titre":"EuroBasket féminin 2027","lieu":"Belgique, Finlande, Lituanie, Suède","detail":"16-27 juin 2027 · France en qualifications, pas encore qualifiée au 27 décembre 2026 · championnat d'Europe des nations"},"coupe-europe-cyclisme-2027-09-28-championnats-d-europe-sur-route-uec":{"fichier":"cyclisme.html","vue":"france","type":"Coupe d'Europe","sport":"Cyclisme","icone":"🚴","date":"2027-09-28","heure":"","titre":"Championnats d'Europe sur route UEC","lieu":"Danemark, Herning","detail":"28 septembre-3 octobre 2027 · 📺 chaîne non annoncée"},"coupe-europe-handball-2028-01-13-ehf-euro-masculin-2028":{"fichier":"handball.html","vue":"france","type":"Coupe d'Europe","sport":"Handball","icone":"🤾","date":"2028-01-13","heure":"","titre":"EHF Euro masculin 2028","lieu":"Espagne, Portugal, Suisse","detail":"13-30 janvier 2028 · France non encore qualifiée · championnat d'Europe des nations"},"coupe-europe-water-polo-2028-01-01-euro-masculin-2028":{"fichier":"water-polo.html","vue":"france","type":"Coupe d'Europe","sport":"Water-polo","icone":"🤽","date":"2028-01-01","heure":"","titre":"Euro masculin 2028","lieu":"Monténégro confirmé, Grèce attendue","detail":"Janvier 2028, dates exactes non annoncées · CN Marseille en Champions League des clubs, Final Four à Belgrade en mai 2027 · 📺 chaîne non annoncée"},"coupe-europe-foot-2028-06-09-euro-masculin-2028":{"fichier":"foot.html","vue":"france","type":"Coupe d'Europe","sport":"Foot","icone":"⚽","date":"2028-06-09","heure":"","titre":"Euro masculin 2028","lieu":"Royaume-Uni et Irlande, finale à Wembley","detail":"9 juin-9 juillet 2028 · France non qualifiée · championnat d'Europe des nations"},"coupe-europe-athletisme-2028-06-03-championnats-d-europe-en-plein-air":{"fichier":"athletisme.html","vue":"france","type":"Coupe d'Europe","sport":"Athlétisme","icone":"🏃","date":"2028-06-03","heure":"","titre":"Championnats d'Europe en plein air","lieu":"Silésie, Pologne","detail":"3-8 juin 2028 · 📺 chaîne non annoncée"},"coupe-europe-volley-2028-01-01-eurovolley-2028":{"fichier":"volley.html","vue":"france","type":"Coupe d'Europe","sport":"Volley","icone":"🏐","date":"2028-01-01","heure":"","titre":"EuroVolley 2028","lieu":"Co-organisateurs en cours d'annonce","detail":"Pas d'EuroVolley indoor en 2027 · championnat d'Europe des nations"},"coupe-europe-tennis-2027-02-06-pas-d-euro-senior-de-tennis":{"fichier":"tennis.html","vue":"france","type":"Coupe d'Europe","sport":"Tennis","icone":"🎾","date":"2027-02-06","heure":"","titre":"Pas d'Euro senior de tennis","lieu":"—","detail":"Coupe Davis et Billie Jean King Cup sont des épreuves mondiales par équipes, voir la page Coupe du monde · 📺 chaîne non annoncée"},"coupe-europe-formule-1-2027-07-25-grand-prix-de-belgique":{"fichier":"f1.html","vue":"principal","type":"Coupe d'Europe","sport":"Formule 1","icone":"🏎️","date":"2027-07-25","heure":"15h00","titre":"Grand Prix de Belgique","lieu":"Spa-Francorchamps","detail":"Pas de Coupe d'Europe de F1 : manches européennes du championnat du monde · 📺 Canal+"},"coupe-europe-motogp-2027-05-16-grand-prix-de-france-motogp":{"fichier":"motogp.html","vue":"france","type":"Coupe d'Europe","sport":"MotoGP","icone":"🏍️","date":"2027-05-16","heure":"","titre":"Grand Prix de France MotoGP","lieu":"Le Mans","detail":"Pas de Coupe d'Europe MotoGP : Grands Prix européens du championnat du monde · 📺 Canal+"}};
(function(){
 function ouvrirCoupe(){
  const ancre=decodeURIComponent((location.hash||'').slice(1));
  const info=ARENA_COUPES[ancre];if(!info)return;
  const fichier=location.pathname.split('/').pop();
  if(info.vue==='regional'&&fichier===info.fichier){location.href=info.fichier.replace('.html','-regional.html')+'#'+ancre;return}
  if(info.fichier!==fichier&&fichier!==info.fichier.replace('.html','-regional.html'))return;
  const cont=document.getElementById('arena-vue-'+info.vue);
  const bouton=document.querySelector('.arena3 [data-vue="'+info.vue+'"]');
  if(!cont||!bouton)return;
  let carte=document.getElementById(ancre);
  if(!carte){
   carte=document.createElement('section');
   carte.className='card';carte.id=ancre;
   carte.style.border='2px solid #f2762e';
   carte.innerHTML='<h2>'+esc(info.icone)+' '+esc(info.type)+' \u00b7 '+esc(info.sport)+'</h2>'+
    '<div class="row"><span><b>'+esc(info.titre)+'</b>'+
    (info.detail?'<br><span class="muted">'+esc(info.detail)+'</span>':'')+
    '</span><span class="muted">'+fmtISO(info.date)+(info.heure?' \u00b7 '+esc(info.heure):' \u00b7 heure non relev\u00e9e')+
    (info.lieu?'<br>'+esc(info.lieu):'')+'</span></div>'+
    '<p class="muted">Information ouverte depuis la page '+esc(info.type)+' \u00b7 donn\u00e9es du 27 d\u00e9cembre 2026.</p>';
   const sous=cont.querySelector('.arena-sous');
   if(sous&&sous.nextSibling)cont.insertBefore(carte,sous.nextSibling);
   else if(sous)cont.appendChild(carte);
   else cont.insertBefore(carte,cont.firstChild);
  }
  bouton.click();
  setTimeout(()=>ouvrirEnHaut(()=>carte),60);
 }
 document.addEventListener('DOMContentLoaded',ouvrirCoupe);
 window.addEventListener('hashchange',ouvrirCoupe);
})();

/* Chaînes de diffusion v96 : noms des chaînes seulement, vérifiées le 27 décembre 2026 */
(function(){
 const DIFFUSION_KAYA={
 'nba.html':'NBA : beIN SPORTS, Prime Video, NBA League Pass selon les matchs · Betclic Élite : DAZN, La Chaîne L\u2019Équipe · Élite 2 : LNB TV · Wonderligue : Sport en France, LFB TV, france.tv · EuroLeague : beIN SPORTS · Équipe de France : beIN SPORTS',
 'rugby.html':'Top 14 : Canal+ · Pro D2 : Canal+ · Tournoi des 6 Nations : France 2, France 3 · Champions Cup : beIN SPORTS, France Télévisions · Nationale, Fédérale, Régionale : chaîne non annoncée',
 'foot.html':'Ligue 1 : Ligue 1+ · Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+ · Coupe de France : beIN SPORTS · Ligue des champions : Canal+, finale sur M6 · Équipe de France : TF1 · National, Régional : chaîne non annoncée',
 'f1.html':'Formule 1 : Canal+',
 'motogp.html':'MotoGP : Canal+',
 'tennis.html':'ATP : Eurosport · Roland-Garros : France Télévisions, Prime Video · Wimbledon : beIN SPORTS · WTA, Coupe Davis, Billie Jean King Cup 2027 : chaîne non annoncée',
 'volley.html':'Alterna Volstar : beIN SPORTS, LNV TV · Saforelle Volstar : Sport en France, LNV TV · Équipe de France, Ligue des nations 2027 : chaîne non annoncée',
 'handball.html':'StarLigue : beIN SPORTS, HandballTV · Ligue Butagaz Énergie : HandballTV, beIN SPORTS · Équipe de France et Mondiaux 2027 : beIN SPORTS',
 'cyclisme.html':'Tour de France : France Télévisions, Eurosport · Grandes courses : Eurosport, France Télévisions selon la course · Mondiaux Haute-Savoie 2027 : France Télévisions',
 'water-polo.html':'Élite masculine et féminine : streaming des clubs, YouTube selon les matchs · Équipe de France aux Mondiaux 2027 : France Télévisions',
 'boxe.html':'Boxe professionnelle : DAZN, RMC Sport selon le promoteur de la soirée · Championnat de France amateur élite : chaîne non annoncée',
 'mma.html':'UFC : RMC Sport · Hexagone MMA : RMC Sport · ARES : Canal+ Sport',
 'lutte.html':'Championnats de France seniors : Sport en France · Europe, Mondiaux et Ranking Series UWW : UWW+ · Régional : chaîne non annoncée',
 'athletisme.html':'Diamond League et championnats de France : L\u2019Équipe · Mondiaux 2027 : France Télévisions · Europe en salle 2027 : chaîne non annoncée',
 'coupe-du-monde.html':'Chaîne de diffusion indiquée dans chaque tuile quand elle est annoncée',
 'coupe-europe.html':'Chaîne de diffusion indiquée dans chaque tuile quand elle est annoncée',
 'jeux-olympiques.html':'Jeux olympiques : France Télévisions, Eurosport'
 };
 /* Boutons sport en direct + chaîne, affichés ici en haut (accueil et pages sport),
    à la place du gros bouton rouge, uniquement si un match est en cours (Ben, 27 déc. 2026). */
 const SOURCES_DIRECT_ACCUEIL=[
  {sport:'Rugby',competition:'Top 14',path:'rugby/270559',chaineDefaut:'Canal+'},
  {sport:'Rugby',competition:'Tournoi des 6 Nations',path:'rugby/180659',chaineDefaut:'France 2 · France 3'},
  {sport:'Foot',competition:'Ligue 1',path:'soccer/fra.1',chaineDefaut:'Ligue 1+'},
  {sport:'Basket',competition:'NBA',path:'basketball/nba',chaineDefaut:''}];
 const CHAINES27_ACCUEIL={'Pau vs Clermont Auvergne':'Canal+','Perpignan vs Lyon':'Canal+ Sport','Vannes vs La Rochelle':'Canal+ Live 4','Castres Olympique vs Bordeaux Begles':'Canal+ Live 3','Montpellier Herault vs Bayonne':'Canal+ Live 5','Racing 92 vs Stade Francais Paris':'Canal+ Sport','Stade Toulousain vs Toulon':'Canal+'};
 let majDirectEnCours=false;
 async function majBoutonsDirect(dz){
  if(majDirectEnCours)return;majDirectEnCours=true;
  try{
   const trouves=new Map();
   const jobs=SOURCES_DIRECT_ACCUEIL.map(async src=>{
    const ev=await scoreboardDays(src.path,[-1,0]);
    for(const e of ev){
     if(e.status.type.state!=='in')continue;
     let chaine=channels(e.competitions[0])||src.chaineDefaut;
     if(src.competition==='Top 14'&&e.date.startsWith('2026-12-27')&&CHAINES27_ACCUEIL[e.name])chaine=CHAINES27_ACCUEIL[e.name];
     const info=infoChaine(chaine);
     trouves.set(src.sport+'|'+(info?info.nom:''),{sport:src.sport,chaine});
    }});
   jobs.push((async()=>{for(const tour of ['atp','wta']){
    const d=await getJSON('https://site.api.espn.com/apis/site/v2/sports/tennis/'+tour+'/scoreboard');
    for(const e of (d.events||[]))for(const g of (e.groupings||[]))
     for(const comp of (g.competitions||[]))
      if(comp.status.type.state==='in'){const chaine=channels(comp);const info=infoChaine(chaine);
       trouves.set('Tennis|'+(info?info.nom:''),{sport:'Tennis',chaine});}
   }})());
   await Promise.allSettled(jobs);
   if(!trouves.size){dz.innerHTML='';dz.hidden=true;return}
   const sports=[...new Set([...trouves.values()].map(x=>x.sport))];
   dz.hidden=false;
   dz.innerHTML=sports.length>1
    ?'<a class="bouton-direct" href="direct.html?v=194">🔴 Voir les directs</a>'
    :'<a class="bouton-direct" href="direct.html?v=194#direct-'+esc(sports[0].toLowerCase())+'">🔴 '+esc(sports[0])+' en direct</a>';
  }catch(e){dz.innerHTML='';dz.hidden=true}
  majDirectEnCours=false;
 }
 function afficherDiffusion(){
  const fichier=location.pathname.split('/').pop().replace('-regional.html','.html');
  const texte=DIFFUSION_KAYA[fichier]||'';
  if(fichier==='direct.html')return;
  const contact=document.querySelector('.contact-lecteur');if(!contact)return;
  let dz=document.querySelector('.direct-zone');
  if(!dz){
   dz=document.createElement('div');dz.className='direct-zone';
   dz.hidden=true;
   contact.parentNode.insertBefore(dz,contact.nextSibling);
  }
  majBoutonsDirect(dz);
  setInterval(()=>{if(!document.hidden)majBoutonsDirect(dz)},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)majBoutonsDirect(dz)});
  const div=document.createElement('div');div.className='diffusion';
  const DIFF_ONGLET={
   'rugby.html':{monde:'Coupe du monde : groupe TF1',france:'Tournoi des 6 Nations : France 2, France 3',regional:'Régionale : chaîne non annoncée',national:'Pro D2 : Canal+ · Nationale, Fédérale : chaîne non annoncée',principal:'Top 14 : Canal+ · Pro D2 : Canal+ · Champions Cup : beIN SPORTS, France Télévisions · Nationale, Fédérale : chaîne non annoncée'},
   'foot.html':{monde:'Coupe du monde : chaîne non annoncée',france:'Équipe de France : TF1',regional:'Régional : chaîne non annoncée',national:'Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+ · National : chaîne non annoncée',principal:'Ligue 1 : Ligue 1+ · Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+ · Coupe de France : beIN SPORTS · Ligue des champions : Canal+, finale sur M6 · National : chaîne non annoncée'},
   'nba.html':{monde:'Coupe du monde : beIN SPORTS',france:'Équipe de France : beIN SPORTS',regional:'Régional : chaîne non annoncée',national:'Betclic Élite : DAZN, La Chaîne L\u2019Équipe · Élite 2 : LNB TV · Wonderligue : Sport en France, LFB TV, france.tv · EuroLeague : beIN SPORTS',principal:'NBA : beIN SPORTS, Prime Video, NBA League Pass selon les matchs'},
   'f1.html':{monde:'Championnat du monde : Canal+',france:'Formule 1 : Canal+',principal:'Formule 1 : Canal+'},
   'motogp.html':{monde:'Championnat du monde : Canal+',france:'MotoGP : Canal+',principal:'MotoGP : Canal+'},
   'tennis.html':{france:'Coupe Davis, Billie Jean King Cup 2027 : chaîne non annoncée',regional:'Régional : chaîne non annoncée',national:'Championnats de France et interclubs : chaîne non annoncée',principal:'ATP : Eurosport · Roland-Garros : France Télévisions, Prime Video · Wimbledon : beIN SPORTS · WTA : chaîne non annoncée'},
   'volley.html':{monde:'Coupe du monde : chaîne non annoncée',france:'Équipe de France, Ligue des nations 2027 : chaîne non annoncée',regional:'Régional : chaîne non annoncée',national:'Alterna Volstar : beIN SPORTS, LNV TV · Saforelle Volstar : Sport en France, LNV TV'},
   'handball.html':{monde:'Championnat du monde : beIN SPORTS',france:'Équipe de France et Mondiaux 2027 : beIN SPORTS',regional:'Régional : chaîne non annoncée',national:'StarLigue : beIN SPORTS, HandballTV · Ligue Butagaz Énergie : HandballTV, beIN SPORTS'},
   'cyclisme.html':{monde:'Championnats du monde : France Télévisions',france:'Mondiaux Haute-Savoie 2027 : France Télévisions',regional:'Régional : chaîne non annoncée',national:'Tour de France : France Télévisions, Eurosport · Grandes courses : Eurosport, France Télévisions selon la course'},
   'water-polo.html':{monde:'Coupe du monde : chaîne non annoncée',france:'Équipe de France aux Mondiaux 2027 : France Télévisions',regional:'Régional : chaîne non annoncée',national:'Élite masculine et féminine : streaming des clubs, YouTube selon les matchs'},
   'boxe.html':{monde:'Championnats du monde amateur : chaîne non annoncée',france:'Boxe amateur, Mondiaux 2027 : chaîne non annoncée',regional:'Régional : chaîne non annoncée',national:'Championnat de France amateur élite : chaîne non annoncée',principal:'Boxe professionnelle : DAZN, RMC Sport selon le promoteur de la soirée'},
   'mma.html':{monde:'Championnats du monde amateur IMMAF : chaîne non annoncée',france:'MMA amateur, Mondiaux et Europe IMMAF : chaîne non annoncée',regional:'Régional : chaîne non annoncée',national:'Hexagone MMA : RMC Sport · ARES : Canal+ Sport',principal:'UFC : RMC Sport'},
   'lutte.html':{monde:'Championnats du monde : UWW+',france:'Europe et Mondiaux UWW : UWW+',regional:'Régional : chaîne non annoncée',national:'Championnats de France seniors : Sport en France',principal:'Ranking Series, Europe et Mondiaux UWW : UWW+'},
   'athletisme.html':{monde:'Championnats du monde : France Télévisions',france:'Mondiaux 2027 : France Télévisions · Europe en salle 2027 : chaîne non annoncée',regional:'Régional : chaîne non annoncée',national:'Diamond League et championnats de France : L\u2019Équipe'}
  };
  const majDiffusion=()=>{
   const brut=location.pathname.split('/').pop();
   const vue=document.body.dataset.vueActive||(brut.indexOf('-regional.html')>0?'regional':'france');
   const sousActif=document.querySelector('.arena-sous .onglet.actif');
   const DIFF_SOUS={'rugby.html|🇫🇷 National':'Pro D2 : Canal+ · Nationale, Fédérale : chaîne non annoncée','foot.html|🇫🇷 National':'Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+ · National : chaîne non annoncée','nba.html|🇫🇷 National':'Betclic Élite : DAZN, La Chaîne L\u2019Équipe · Élite 2 : LNB TV · Wonderligue : Sport en France, LFB TV, france.tv · EuroLeague : beIN SPORTS','nba.html|🏀 NBA':'NBA : beIN SPORTS, Prime Video, NBA League Pass selon les matchs'};
   const t=(sousActif&&DIFF_SOUS[fichier+'|'+sousActif.textContent.trim()])||(DIFF_ONGLET[fichier]&&DIFF_ONGLET[fichier][vue])||texte;
   div.innerHTML=t?'<p><span class="chan">📺 Diffusion</span> · '+esc(t)+'</p>':'';
   div.hidden=!t;
  };
  majDiffusion();
  document.addEventListener('kaya-vue',majDiffusion);
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.arena-sous'))setTimeout(majDiffusion,0)},true);
  if(texte)dz.parentNode.insertBefore(div,dz.nextSibling);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',afficherDiffusion);
 else afficherDiffusion();
})();

/* Prochain tournoi en premier, tournois passés derrière une tuile (Ben, 28 déc. 2026).
   Données relevées au 27-28 décembre 2026, aucun détail inventé : quand le détail
   complet n'est pas relevé ici, la tuile le dit et renvoie aux sections de la page. */
(function(){
 const T={
 'rugby.html':{prochain:['🏉 Tournoi des 6 Nations 2027','5 février – 13 mars 2027 · France, Angleterre, Écosse, Irlande, Italie, pays de Galles · 📺 France 2 · France 3 · Programme, billetterie officielle et boutons calendrier dans l’onglet 6 Nations ci-dessous.'],passes:[['Nations Championship 2026','Finale : France 40 – 34 Afrique du Sud, 29 novembre 2026 à Twickenham · France première championne, 6 victoires, 1 défaite · Classement final : 1 France, 2 Afrique du Sud, 3 Nouvelle-Zélande, 4 Angleterre, 5 Irlande, 6 Australie, 7 Argentine, 8 Écosse, 9 pays de Galles, 10 Japon, 11 Italie, 12 Fidji · Détail des matchs dans l’onglet 6 Nations.'],['Tournoi des 6 Nations 2026','Classement final : France 21 points, Irlande 19, Écosse 16, Italie 9, Angleterre 8, pays de Galles 6 · Détail match par match non relevé dans Kaya Sports.']]},
 'foot.html':{prochain:['⚽ Ligue 1 · reprise du championnat','Prochains matchs dès le 2 janvier 2027, LOSC – Strasbourg le 3 janvier 2027 à 17 h 15 · 📺 Ligue 1+ · Programme, classement et billetterie officielle ci-dessous.'],passes:[['Ligue 1 2026-2027 · matchs déjà joués','Tous les résultats de la saison au tap sur « Tous les résultats de la saison » ci-dessous, scores en couleur.'],['Ligue 1 · classement avant la reprise','LOSC 7e avec 22 points au 23 décembre 2026 · Classement complet ci-dessous.']]},
 'nba.html':{prochain:['🏀 NBA · prochains matchs des Spurs','À Memphis, mercredi 30 décembre 2026 à 2 h 00, heure de Paris · Programme complet, favori et boutons calendrier ci-dessous.'],passes:[['NBA · nuit du 27 au 28 décembre 2026','San Antonio Spurs 132 – 96 Atlanta Hawks, sans Victor Wembanyama · Bilan Spurs : 28 victoires, 6 défaites, 1ers à l’Ouest.'],['NBA · Noël 2026','San Antonio Spurs 93 – 91 New York Knicks · Victor Wembanyama : 41 points, 13 rebonds, 2 contres.']]},
 'f1.html':{prochain:['🏎️ Formule 1 · saison 2027','Reprise le 14 mars 2027 à Bahreïn, 24 Grands Prix, fin le 12 décembre 2027 à Abou Dhabi · 📺 Canal+ · Calendrier et boutons calendrier ci-dessous.'],passes:[['Formule 1 · saison 2026','Champion : Kimi Antonelli, Mercedes, 442 points, 10 victoires · Constructeurs : Mercedes, 736 points · Victoires : Antonelli 10, Verstappen 5, Norris 3, Russell 3, Leclerc 1, Hamilton 1 · Dernier Grand Prix : Abou Dhabi, 6 décembre 2026, vainqueur Max Verstappen · Français : Isack Hadjar 8e, 130 points, Pierre Gasly 10e, 54 points · Détail Grand Prix par Grand Prix et classements complets dans cette vue.']]},
 'motogp.html':{prochain:['🏍️ MotoGP · saison 2027','Reprise le 7 mars 2027 en Thaïlande, 22 Grands Prix, Le Mans le 16 mai 2027, fin le 28 novembre 2027 à Valence · 📺 Canal+ · Calendrier ci-dessous.'],passes:[['MotoGP · saison 2026','Champion : Marc Márquez, Ducati, 459 points · Victoires : Bezzecchi 7, Márquez 7, Fernández 2, Acosta 1, Ogura 1, Di Giannantonio 1, Martín 1, Álex Márquez 1, 1 course annulée · Dernier Grand Prix : Valence, 29 novembre 2026, vainqueur Raúl Fernández · Détail Grand Prix par Grand Prix et classement complet dans cette vue.']]},
 'tennis.html':{prochain:['🎾 Tennis · tournois en cours et à venir','Tournois ATP et WTA en cours et des 4 prochaines semaines, résultats et prochains matchs ci-dessous, mis à jour par le navigateur quand la source répond.'],passes:[['Tennis · résultats récents','Résultats récents ATP et WTA ci-dessous · Palmarès complet des tournois passés non relevé dans Kaya Sports.']]},
 'volley.html':{prochain:['🏐 Volley · reprise des championnats','Volstar masculin, journée 13 le 30 décembre 2026 · Volstar féminin, programme les 29 et 30 décembre 2026 · Programme ci-dessous.'],passes:[['Volstar masculin 2026-2027 · après 12 journées','Tourcoing VB Lille Métropole 1er avec 29 points · Classement complet ci-dessous.'],['Volstar féminin 2026-2027 · après 14 journées','Classement complet ci-dessous, retrait de 3 points de Vandœuvre-Nancy inclus.']]},
 'handball.html':{prochain:['🤾 Championnat du monde masculin 2027','13 – 31 janvier 2027 en Allemagne · France à Stuttgart : Koweït le 14 janvier, Brésil le 16, Argentine le 18 · 📺 beIN SPORTS · Tournoi de France le 8 janvier 2027 contre la Grèce à Décines.'],passes:[['Daikin StarLigue masculine 2026-2027 · après 15 journées','Nantes et Paris en tête avec 28 points, Dunkerque 16e avec 3 points · Résultats de la journée 15 et classement complet ci-dessous.'],['Ligue Butagaz Énergie féminine','Classement, résultats et prochains matchs ci-dessous, mis à jour quand la source officielle répond.']]},
 'cyclisme.html':{prochain:['🚴 Cyclisme · saison 2027 France et Belgique','Première course : la Marseillaise le 31 janvier 2027 · 82 courses jusqu’au Chrono des Nations le 17 octobre 2027 · Calendrier et boutons calendrier ci-dessous.'],passes:[['Cyclisme · grandes courses 2026 France et Belgique','Podiums complets des 26 grandes courses relevées, au tap sur chaque course ci-dessous.'],['Tour de France 2026','Classement général final, top 10, ci-dessous.']]},
 'water-polo.html':{prochain:['🤽 Water-polo · Coupe du monde Division 2 masculine','Istanbul : Portugal, Malte et Roumanie les 18, 19 et 20 janvier 2027 · Amical France – Australie le 13 janvier 2027 à Paris · Programme ci-dessous.'],passes:[['Élite masculine 2026-2027 · phase aller','Marseille 1er invaincu avec 27 points, Strasbourg 21, Taverny 20, Douai 17 · Classement complet ci-dessous.'],['Élite féminine 2026-2027','Marseille 27 points, Lille 21, Nancy 18 · Classement complet ci-dessous.']]},
 'boxe.html':{prochain:['🥊 Boxe · prochains combats','Serrano – Cruz le 3 janvier 2027, unification Zayas – Baraou le 31 janvier 2027 · Programme ci-dessous.'],passes:[['Boxe · résultats de décembre 2026','Cédric Doumbé bat Jake Paul par KO au 6e round le 24 décembre 2026 à Dubaï · Chantelle Cameron bat Mikaela Mayer · Skye Nicolson bat Narymane Benloucif-Berche.']]},
 'mma.html':{prochain:['🥋 MMA · Hexagone MMA 50','8 janvier 2027 à Paris, Lapilus – Kobakhidze · 📺 RMC Sport · ARES 47 le 16 janvier 2027 à Marseille · Programme ci-dessous.'],passes:[['MMA · soirées de décembre 2026','UFC 335 et UFC Riyad en décembre 2026 · Détail des combats non relevé dans Kaya Sports.']]},
 'lutte.html':{prochain:['🤼 Championnats de France seniors 2027','23 et 24 janvier 2027 à Besançon, lutte libre, gréco-romaine et féminine · Finales samedi 17 h et dimanche 16 h · 📺 Sport en France · Programme ci-dessous.'],passes:[['Lutte · championnats de France par équipes 2026','Sotteville-lès-Rouen conserve le titre D1 le 20 décembre 2026 à Paris, 27-26 contre Maizières-lès-Metz · Tourcoing 5e de D1 · Reims gagne la D2.'],['Lutte · Mondiaux 2026 et Europe 2026','Mondiaux d’Astana : France sans médaille, Rakhim Magamadov 9e · Europe de Tirana : or Ibrahim Ghanem, bronze Kendra Dacher et Zelimkhan Khadjiev.']]},
 'arts-martiaux.html':{prochain:['🥋 Arts martiaux · prochains combats et championnats','Karaté, championnats de France seniors combat les 16 et 17 janvier 2027 à Villebon-sur-Yvette · Jiu-jitsu brésilien, Europe IBJJF du 13 au 23 janvier 2027 · Neuf sous-dossiers ci-dessous : judo, karaté, taekwondo, jiu-jitsu brésilien, aïkido, kung-fu / wushu, krav maga, sambo, capoeira.'],passes:[['Arts martiaux · résultats 2026','Judo, Mondiaux de Bakou : 4 médailles françaises · Karaté, Euro de Francfort : 7 médailles · Taekwondo, Euro de Munich : argent Cyrian Ravet · Sambo, Mondiaux de Tachkent : bronze Marvin Delienne · Détail discipline par discipline ci-dessous.']]},
 'athletisme.html':{prochain:['🏃 Athlétisme · grands rendez-vous 2027','Liévin, Paris indoor, championnats de France en salle, Europe en salle à Valence du 4 au 7 mars 2027, Diamond League Paris, France Elite, Mondiaux à Pékin · Boutons calendrier ci-dessous.'],passes:[['Athlétisme · records','Records du monde et de France, hommes et femmes, pour 24 épreuves, par discipline ci-dessous.']]},
 'coupe-du-monde.html':{prochain:['🏆 Prochaine Coupe du monde · Handball masculin 2027','13 – 31 janvier 2027 en Allemagne, finale à Cologne · France dans le groupe D à Stuttgart : Koweït, Brésil, Argentine · 📺 beIN SPORTS · Toutes les prochaines Coupes du monde par sport ci-dessous, une tuile par sport.'],passes:[['Coupes du monde passées','Résultats des éditions passées non relevés dans Kaya Sports : chaque tuile ci-dessous donne la prochaine édition de son sport, avec lien vers la page du sport.']]},
 'coupe-europe.html':{prochain:['⭐ Prochaine Coupe d’Europe · Championnats d’Europe MMA amateur 2027','26 janvier – 4 février 2027 à Belgrade · Puis Tournoi des 6 Nations du 5 février au 13 mars 2027 · Toutes les prochaines coupes d’Europe par sport ci-dessous, une tuile par sport.'],passes:[['Coupes d’Europe passées','Résultats des éditions passées non relevés dans Kaya Sports : chaque tuile ci-dessous donne la prochaine édition de son sport, avec lien vers la page du sport.']]},
 'jeux-olympiques.html':{prochain:['🏅 Prochains Jeux olympiques · Los Angeles 2028','14 – 30 juillet 2028 · Puis Alpes françaises 2030, Brisbane 2032, Utah 2034 · 📺 France Télévisions, Eurosport · 36 disciplines, boutons calendrier ci-dessous.'],passes:[['Jeux olympiques passés · Archives','61 éditions · D’Athènes 1896 et Chamonix 1924 à Paris 2024 et Milan-Cortina 2026 · Tableau des médailles par édition · Sports et podiums épreuve par épreuve · Bouton « Ouvrir les Archives » ci-dessus'],['Milan-Cortina 2026','Derniers Jeux d’hiver dans les données · 16 disciplines · Podiums complets dans les Archives, bouton ci-dessus']]},
 'jeux-olympiques-archives.html':{prochain:['🏅 Prochains Jeux olympiques · Los Angeles 2028','14 – 30 juillet 2028 · 📺 France Télévisions, Eurosport · Détail des disciplines sur la page Jeux olympiques.'],passes:[['Toutes les éditions passées','61 éditions en tuiles ci-dessous : tap sur une édition pour le tableau des médailles, puis tap sur un sport pour les podiums épreuve par épreuve.']]}
 };
 /* Contenu propre à chaque onglet (Ben, 28 déc. 2026) : sous les boutons,
    uniquement les informations de l'onglet cliqué. Le 6 Nations seulement
    dans Équipe de France, le régional seulement dans Régional, le Top 14
    seulement dans Top 14, et ainsi dans tous les sports. */
 const ONGLETS_T={
  'rugby.html':{national:{prochain:['🇫🇷 National · Pro D2, Nationale, Fédérale','Classements, résultats et prochains matchs de Pro D2, Nationale, Nationale 2 et Fédérale 1 à 3 ci-dessous · 📺 Pro D2 : Canal+.'],passes:[['National · résultats déjà joués','Résultats et classements des niveaux nationaux ci-dessous.']]},principal:{prochain:['🏉 Top 14 · reprise du championnat','14e journée samedi 2 janvier 2027 : La Rochelle – Pau à 14 h 30, multiplex à 16 h 35, Bayonne – Toulouse à 21 h · Dimanche 3 janvier 2027 Toulon – Montpellier à 21 h 05 · 📺 Canal+ · Programme, classement et billetterie officielle ci-dessous.'],passes:[['Top 14 · 13e journée, 27 décembre 2026','Pau 30-26 Clermont · Perpignan 17-15 Lyon · Vannes 32-30 La Rochelle · Castres 17-45 Bordeaux-Bègles · Montpellier 27-13 Bayonne · Racing 92 37-39 Stade Français · Toulouse 31-6 Toulon · Pau champion d’automne avec 46 points, Toulouse 43.'],['Top 14 · résultats déjà joués','Tous les résultats de la saison ci-dessous, scores en couleur.']]}},
  'foot.html':{national:{prochain:['🇫🇷 National · Ligue 2, Ligue 3, National','Classements, résultats et prochains matchs de Ligue 2, Ligue 3 et National ci-dessous · 📺 Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+.'],passes:[['National · résultats déjà joués','Résultats et classements des niveaux nationaux ci-dessous.']]},principal:{prochain:['⚽ Ligue 1 · reprise du championnat','Prochains matchs dès le 2 janvier 2027, LOSC – Strasbourg le 3 janvier 2027 à 17 h 15 · 📺 Ligue 1+ · Programme, classement et billetterie officielle ci-dessous.'],passes:[['Ligue 1 2026-2027 · matchs déjà joués','Tous les résultats de la saison ci-dessous, scores en couleur.']]},france:{prochain:['🇫🇷 Équipe de France · Coupe du monde féminine 2027','24 juin – 25 juillet 2027 au Brésil · France qualifiée, groupe F : Islande, Cameroun, Jamaïque · Euro masculin 2028 : France non qualifiée dans les données relevées.'],passes:[['Équipe de France · matchs passés','Résultats des matchs passés de l’équipe de France non relevés dans Kaya Sports.']]}},
  'nba.html':{principal:{prochain:['🏀 NBA · prochains matchs des Spurs','À Memphis, mercredi 30 décembre 2026 à 2 h 00, heure de Paris · Programme complet, favori et boutons calendrier ci-dessous.'],passes:[['NBA · nuit du 27 au 28 décembre 2026','San Antonio Spurs 132 – 96 Atlanta Hawks, sans Victor Wembanyama.']]},national:{prochain:['🇫🇷 National · Betclic Élite et niveaux français','Betclic Élite, Élite 2, Nationale masculine et féminine ci-dessous · 📺 Betclic Élite : DAZN, La Chaîne L’Équipe.'],passes:[['Basket France · résultats déjà joués','Résultats et classements des championnats français ci-dessous.']]},france:{prochain:['🇫🇷 Équipe de France · qualifications Coupe du monde 2027','Slovénie – France le 25 février 2027 · France – Estonie le 28 février 2027 à Strasbourg · 📺 beIN SPORTS · Bleus qualifiés pour la Coupe du monde 2027 au Qatar.'],passes:[['Équipe de France · matchs passés','Résultats des matchs passés de l’équipe de France non relevés dans Kaya Sports.']]}},
  'f1.html':{france:{prochain:['🇫🇷 Français en Formule 1 · saison 2027','Reprise le 14 mars 2027 à Bahreïn · Isack Hadjar et Pierre Gasly à suivre, Alpine côté constructeurs · 📺 Canal+.'],passes:[['Français · classement 2026','Isack Hadjar 8e avec 130 points · Pierre Gasly 10e avec 54 points · Alpine 6e constructeurs avec 89 points.']]}},
  'motogp.html':{france:{prochain:['🇫🇷 Grand Prix de France MotoGP 2027','16 mai 2027 au Mans · Fabio Quartararo et Johann Zarco à suivre · 📺 Canal+.'],passes:[['Français · classement 2026','Fabio Quartararo 14e avec 87 points · Johann Zarco 17e avec 66 points.']]}},
  'tennis.html':{national:{prochain:['🇫🇷 National · championnats de France et interclubs','Championnats de France par équipes et interclubs Nationale 1 à 4, distincts du Régional et des circuits ATP / WTA · Classements détaillés non relevés dans Kaya Sports.'],passes:[['National · éditions passées','Résultats passés des interclubs non relevés dans Kaya Sports.']]},france:{prochain:['🇫🇷 Coupe Davis · France – Chili','6 et 7 février 2027 à Caen · Billie Jean King Cup : France à l’échelon régional en 2027.'],passes:[['Équipe de France · rencontres passées','Résultats passés de Coupe Davis et Billie Jean King Cup non relevés dans Kaya Sports.']]}},
  'volley.html':{national:{prochain:['🏐 Volley · reprise des championnats','Volstar masculin, journée 13 le 30 décembre 2026 · Volstar féminin, programme les 29 et 30 décembre 2026 · Programme ci-dessous.'],passes:[['Volstar masculin 2026-2027 · après 12 journées','Tourcoing VB Lille Métropole 1er avec 29 points.'],['Volstar féminin 2026-2027 · après 14 journées','Classement complet ci-dessous.']]},france:{prochain:['🇫🇷 Équipe de France · Ligue des nations 2027','Prochain rendez-vous des Bleus et des Bleues en Ligue des nations 2027 · 📺 chaîne non annoncée · Détail ci-dessous.'],passes:[['Équipe de France · matchs passés','Résultats des matchs passés de l’équipe de France non relevés dans Kaya Sports.']]}},
  'handball.html':{national:{prochain:['🤾 Championnats · reprise','Daikin StarLigue masculine, journée 16 dès le 5 février 2027 · Ligue Butagaz Énergie féminine, classement, résultats et prochains matchs ci-dessous · 📺 beIN SPORTS, HandballTV.'],passes:[['Daikin StarLigue masculine 2026-2027 · après 15 journées','Nantes et Paris en tête avec 28 points, Dunkerque 16e avec 3 points · Résultats de la journée 15 et classement complet ci-dessous.'],['Ligue Butagaz Énergie féminine','Classement, résultats et prochains matchs ci-dessous.']]}},
  'cyclisme.html':{national:{prochain:['🚴 Cyclisme · saison 2027 France et Belgique','Première course : la Marseillaise le 31 janvier 2027 · 82 courses jusqu’au Chrono des Nations le 17 octobre 2027 · Calendrier et boutons calendrier ci-dessous.'],passes:[['Cyclisme · grandes courses 2026 France et Belgique','Podiums complets des 26 grandes courses relevées, au tap sur chaque course ci-dessous.']]},france:{prochain:['🇫🇷 Championnats du monde UCI Haute-Savoie 2027','24 août – 5 septembre 2027 · Course en ligne hommes élite le 29 août, femmes élite le 5 septembre · 📺 France Télévisions · Championnats d’Europe sur route du 28 septembre au 3 octobre 2027 à Herning.'],passes:[['Équipe de France · courses passées','Résultats passés des Bleus aux Mondiaux et aux Europe non relevés dans Kaya Sports.']]}},
  'water-polo.html':{national:{prochain:['🤽 Élite masculine et Élite féminine','Prochains matchs, classements et favoris ci-dessous · Streaming des clubs, YouTube selon les matchs.'],passes:[['Élite masculine 2026-2027 · phase aller','Marseille 1er invaincu avec 27 points, Strasbourg 21, Taverny 20, Douai 17 · Classement complet ci-dessous.'],['Élite féminine 2026-2027','Marseille 27 points, Lille 21, Nancy 18 · Classement complet ci-dessous.']]}},
  'boxe.html':{national:{prochain:['🇫🇷 Français en vue · championnat de France amateur élite','Français à suivre et championnat de France amateur élite ci-dessous · 📺 chaîne non annoncée.'],passes:[['Boxe · résultats de décembre 2026','Cédric Doumbé bat Jake Paul par KO au 6e round le 24 décembre 2026 à Dubaï.']]},france:{prochain:['🇫🇷 Équipe de France · boxe amateur','Mondiaux World Boxing du 10 au 26 avril 2027 à Astana · Jeux européens du 16 au 27 juin 2027 à Istanbul.'],passes:[['Boxe · résultats de décembre 2026','Cédric Doumbé bat Jake Paul par KO au 6e round le 24 décembre 2026 à Dubaï · Chantelle Cameron bat Mikaela Mayer · Skye Nicolson bat Narymane Benloucif-Berche.']]}},
  'mma.html':{national:{prochain:['🥋 MMA France · Hexagone MMA 50','8 janvier 2027 à Paris, Lapilus – Kobakhidze · 📺 RMC Sport · ARES 47 le 16 janvier 2027 à Marseille · Programme ci-dessous.'],passes:[['MMA France · soirées de décembre 2026','Détail des combats non relevé dans Kaya Sports.']]},principal:{prochain:['🌍 MMA International · prochains UFC','Prochaines soirées UFC ci-dessous, dont Benoît Saint Denis à Sydney et Nassourdine Imavov à Orlando · 📺 RMC Sport.'],passes:[['MMA International · soirées de décembre 2026','UFC 335 et UFC Riyad en décembre 2026 · Détail des combats non relevé dans Kaya Sports.']]}},
  'lutte.html':{national:{prochain:['🇫🇷 Championnats de France seniors 2027','23 et 24 janvier 2027 à Besançon · Français en vue ci-dessous · 📺 Sport en France.'],passes:[['Lutte · championnats de France par équipes 2026','Sotteville-lès-Rouen conserve le titre D1, 27-26 contre Maizières-lès-Metz · Tourcoing 5e de D1 · Reims gagne la D2.']]},france:{prochain:['🇫🇷 Équipe de France · Europe et Mondiaux 2027','Championnats d’Europe du 5 au 11 avril 2027 à Budapest · Mondiaux du 11 au 19 septembre 2027 à Las Vegas · 📺 UWW+.'],passes:[['Lutte · Mondiaux 2026 et Europe 2026','Mondiaux d’Astana : France sans médaille, Rakhim Magamadov 9e · Europe de Tirana : or Ibrahim Ghanem, bronze Kendra Dacher et Zelimkhan Khadjiev.']]},principal:{prochain:['🌍 International · Ranking Series et Mondiaux UWW','Ranking Series : Zagreb du 1er au 7 février 2027, Coralville du 2 au 8 juin, Oulan-Bator du 19 au 25 juillet · Mondiaux à Las Vegas du 11 au 19 septembre 2027 · 📺 UWW+.'],passes:[['Lutte · Mondiaux 2026 d’Astana','France sans médaille · Meilleur résultat français : Rakhim Magamadov, 9e en lutte libre 86 kg.']]}},
  'athletisme.html':{national:{prochain:['🏃 Athlétisme · grands rendez-vous 2027','Liévin, Paris indoor, championnats de France en salle, Diamond League Paris, France Elite · Boutons calendrier ci-dessous.'],passes:[['Athlétisme · records','Records du monde et de France, hommes et femmes, pour 24 épreuves, par discipline ci-dessous.']]},france:{prochain:['🇫🇷 Équipe de France · Europe en salle et Mondiaux 2027','Championnats d’Europe en salle à Valence du 4 au 7 mars 2027 · Mondiaux à Pékin en 2027 · 📺 France Télévisions pour les Mondiaux.'],passes:[['Équipe de France · épreuves passées','Résultats des épreuves passées de l’équipe de France non relevés dans Kaya Sports.']]}}
 };
 function afficherTournois(){
  const fichierBrut=location.pathname.split('/').pop();
  const fichier=fichierBrut.replace('-regional.html','.html');
  const data=T[fichier];if(!data)return;
  /* Page Archives JO (Ben, 29 déc. 2026) : c'est déjà la page des
     archives, pas de doublon encart prochain / vue Matchs passés par
     dessus ; les éditions y sont fermées à l'arrivée, au tap. */
  if(fichierBrut==='jeux-olympiques-archives.html')return;
  const main=document.querySelector('main');if(!main||document.querySelector('.tournois-ordre'))return;
  let vueActive=(fichierBrut.indexOf('-regional.html')>0&&fichier!=='f1.html'&&fichier!=='motogp.html')?'regional':(document.body.dataset.vueActive||'france');
  /* Sous-onglets de la compétition principale : même règle, uniquement
     les informations du sous-onglet cliqué. */
  const SOUS_T={
   'rugby.html|🏉 Top 14':{prochain:['🏉 Top 14 · reprise du championnat','14e journée samedi 2 janvier 2027 : La Rochelle – Pau à 14 h 30, multiplex à 16 h 35, Bayonne – Toulouse à 21 h · 📺 Canal+.'],passes:[['Top 14 · 13e journée, 27 décembre 2026','Pau 30-26 Clermont · Toulouse 31-6 Toulon · Pau champion d’automne avec 46 points.']],favLabel:'Top 14'},
   'rugby.html|🇫🇷 National':{prochain:['🇫🇷 National · Pro D2, Nationale, Fédérale','Classements, résultats et prochains matchs de Pro D2, Nationale, Nationale 2 et Fédérale 1 à 3 ci-dessous · 📺 Pro D2 : Canal+.'],passes:[['National · résultats déjà joués','Résultats et classements des niveaux nationaux ci-dessous.']],favLabel:'National'},
   'foot.html|⚽ Ligue 1':{prochain:['⚽ Ligue 1 · reprise du championnat','Prochains matchs dès le 2 janvier 2027, LOSC – Strasbourg le 3 janvier 2027 à 17 h 15 · 📺 Ligue 1+.'],passes:[['Ligue 1 2026-2027 · matchs déjà joués','Tous les résultats de la saison ci-dessous.']],favLabel:'Ligue 1'},
   'foot.html|🇫🇷 National':{prochain:['🇫🇷 National · Ligue 2, Ligue 3, National','Classements, résultats et prochains matchs de Ligue 2, Ligue 3 et National ci-dessous · 📺 Ligue 2 : beIN SPORTS · Ligue 3 : Ligue 1+.'],passes:[['National · résultats déjà joués','Résultats et classements des niveaux nationaux ci-dessous.']],favLabel:'National'},
   'nba.html|🏀 NBA':{prochain:['🏀 NBA · prochains matchs des Spurs','À Memphis, mercredi 30 décembre 2026 à 2 h 00, heure de Paris · Programme complet, favori et boutons calendrier ci-dessous.'],passes:[['NBA · nuit du 27 au 28 décembre 2026','San Antonio Spurs 132 – 96 Atlanta Hawks, sans Victor Wembanyama · Bilan Spurs : 28 victoires, 6 défaites.']],favLabel:'NBA'},
   'nba.html|🇫🇷 National':{prochain:['🇫🇷 National · Betclic Élite et niveaux français','Betclic Élite, Élite 2, Nationale masculine et féminine ci-dessous · 📺 Betclic Élite : DAZN, La Chaîne L’Équipe.'],passes:[['National · résultats déjà joués','Résultats et classements des championnats français ci-dessous.']],favLabel:'Basket France'},
   'handball.html|🤾 StarLigue':{prochain:['🤾 Daikin StarLigue · reprise','Journée 16 dès le 5 février 2027 · Classement, résultats et prochains matchs ci-dessous · 📺 beIN SPORTS, HandballTV.'],passes:[['Daikin StarLigue · après 15 journées','Nantes et Paris en tête avec 28 points, Dunkerque 16e avec 3 points.']],favLabel:'StarLigue'},
   'handball.html|🤾 Ligue Butagaz Énergie':{prochain:['🤾 Ligue Butagaz Énergie','Classement, résultats et prochains matchs ci-dessous · 📺 HandballTV, beIN SPORTS.'],passes:[['Ligue Butagaz Énergie · résultats déjà joués','Résultats et classement ci-dessous.']],favLabel:'Butagaz'},
   'volley.html|🏐 Alterna Volstar':{prochain:['🏐 Alterna Volstar masculin · journée 13','30 décembre 2026 · Programme, classement et favori ci-dessous · 📺 beIN SPORTS, LNV TV.'],passes:[['Alterna Volstar · après 12 journées','Tourcoing VB Lille Métropole 1er avec 29 points.']],favLabel:'masculin'},
   'volley.html|🏐 Saforelle Volstar':{prochain:['🏐 Saforelle Volstar féminin','Programme les 29 et 30 décembre 2026 · Classement et favori ci-dessous · 📺 Sport en France, LNV TV.'],passes:[['Saforelle Volstar · après 14 journées','Classement ci-dessous, retrait de 3 points de Vandœuvre-Nancy inclus.']],favLabel:'féminin'},
   'water-polo.html|🤽 Élite masculine':{prochain:['🤽 Élite masculine','Prochains matchs, classement et favori ci-dessous.'],passes:[['Élite masculine · phase aller','Marseille 1er invaincu avec 27 points, Strasbourg 21, Taverny 20, Douai 17.']],favLabel:'masculine'},
   'water-polo.html|🤽 Élite féminine':{prochain:['🤽 Élite féminine','Prochains matchs, classement et favori ci-dessous.'],passes:[['Élite féminine · classement','Marseille 27 points, Lille 21, Nancy 18.']],favLabel:'féminine'},
   'tennis.html|🎾 ATP':{prochain:['🎾 ATP · tournois en cours et à venir','Tournois ATP en cours et des 4 prochaines semaines, résultats et prochains matchs ci-dessous.'],passes:[['ATP · résultats récents','Résultats récents ATP ci-dessous.']],favLabel:'ATP'},
   'tennis.html|🎾 WTA':{prochain:['🎾 WTA · tournois en cours et à venir','Tournois WTA en cours et des 4 prochaines semaines, résultats et prochains matchs ci-dessous.'],passes:[['WTA · résultats récents','Résultats récents WTA ci-dessous.']],favLabel:'WTA'}
  };
  let sousActif='';
  const sousData=()=>(vueActive==='principal'||vueActive==='national')?SOUS_T[fichier+'|'+sousActif]:null;
  /* Onglet Coupe/Championnats du monde (Ben, 29 dec. 2026, capture
     Ligue 1 dans la Coupe du monde foot) : uniquement le mondial,
     aucun contenu de championnat national. */
  const MONDE_T={
   'foot.html':{prochain:['🏆 Coupe du monde féminine 2027','24 juin – 25 juillet 2027 au Brésil · France qualifiée, groupe F : Islande, Cameroun, Jamaïque · Détail ci-dessous.'],passes:[['Coupe du monde 2026','France demi-finaliste · Demi-finale : Espagne 2-0 France · Match pour la 3e place : Angleterre 6-4 France.'],['Coupe du monde 2022','Finale : Argentine 3-3 France après prolongation, 4-2 aux tirs au but.']]},
   'rugby.html':{prochain:['🏆 Coupe du monde masculine 2027','1er octobre – 13 novembre 2027 en Australie · France qualifiée, poule E : États-Unis, Japon, Samoa · 📺 groupe TF1 · Détail ci-dessous.'],passes:[['Coupe du monde 2023','Finale : Afrique du Sud 12-11 Nouvelle-Zélande · France quart de finaliste, France 28-29 Afrique du Sud.']]},
   'nba.html':{prochain:['🏆 Coupe du monde masculine FIBA 2027','27 août – 12 septembre 2027 à Doha, Qatar · France qualifiée · 📺 beIN SPORTS · Détail ci-dessous.'],passes:[['Qualifications Coupe du monde 2027','Estonie 73 – 81 France · France 130 – 126 Suède · Bleus officiellement qualifiés.']]},
   'volley.html':{prochain:['🏆 Coupe du monde féminine FIVB 2027','Août – 5 septembre 2027, États-Unis et Canada · France qualifiée, poule C à Québec · Coupe du monde masculine en Pologne du 9 au 26 septembre 2027, France poule G à Olsztyn · Détail ci-dessous.'],passes:[['Coupe du monde · résultats passés','Résultats passés de Coupe du monde non relevés dans Kaya Sports pour le moment.']]},
   'water-polo.html':{prochain:['🏆 Coupe du monde World Aquatics, phase finale','24 – 28 février 2027 à Athènes · Bleues non qualifiées, Bleus en Division 2 à Istanbul en janvier 2027 · Détail ci-dessous.'],passes:[['Coupe du monde · résultats passés','Résultats passés de Coupe du monde non relevés dans Kaya Sports pour le moment.']]},
   'handball.html':{prochain:['🏆 Championnat du monde masculin 2027','13 – 31 janvier 2027 en Allemagne · France qualifiée, groupe D à Stuttgart : Koweït, Brésil, Argentine · 📺 beIN SPORTS · Détail ci-dessous.'],passes:[['Championnat du monde · résultats passés','Résultats passés de championnat du monde non relevés dans Kaya Sports pour le moment.']]},
   'athletisme.html':{prochain:['🏆 Championnats du monde d’athlétisme 2027','10 – 19 septembre 2027 à Pékin · Sélection de France non arrêtée · 📺 France Télévisions · Détail ci-dessous.'],passes:[['Championnats du monde · Tokyo 2025','Jimmy Gressier, or du 10 000 m et bronze du 5 000 m.'],['Championnats du monde · Budapest 2023','Argent du relais 4×400 m masculin, record de France.']]},
   'lutte.html':{prochain:['🏆 Championnats du monde seniors 2027','11 – 19 septembre 2027 à Las Vegas · Lutte libre, gréco-romaine et féminine, premiers quotas olympiques Los Angeles 2028 · 📺 UWW+ · Détail ci-dessous.'],passes:[['Championnats du monde · Astana 2026','France sans médaille, meilleur résultat : Rakhim Magamadov, 9e en libre 86 kg.']]},
   'boxe.html':{prochain:['🏆 Championnats du monde de boxe amateur World Boxing','10 – 26 avril 2027 à Astana, Kazakhstan, qualification olympique · Détail ci-dessous.'],passes:[['Championnats du monde amateur · résultats passés','Résultats passés non relevés dans Kaya Sports pour le moment.']]},
   'mma.html':{prochain:['🏆 Championnats du monde MMA amateur IMMAF','Novembre 2027 à Tbilissi, Géorgie, dates exactes non annoncées · Détail ci-dessous.'],passes:[['Championnats du monde amateur · résultats passés','Résultats passés non relevés dans Kaya Sports pour le moment.']]},
   'cyclisme.html':{prochain:['🏆 Championnats du monde UCI Haute-Savoie Mont-Blanc','24 août – 5 septembre 2027 · Course en ligne hommes élite le 29 août, femmes élite le 5 septembre · 📺 France Télévisions · Détail ci-dessous.'],passes:[['Championnats du monde · résultats passés','Résultats passés des championnats du monde non relevés dans Kaya Sports pour le moment.']]},
   'f1.html':{prochain:['🏆 Championnat du monde de Formule 1 2027','Reprise le 14 mars 2027 à Bahreïn, 24 Grands Prix, fin le 12 décembre 2027 à Abou Dhabi · 📺 Canal+ · Détail ci-dessous.'],passes:[['Championnat du monde · saison 2026','Champion pilotes : Kimi Antonelli, Mercedes, 442 points, 10 victoires · Constructeurs : Mercedes, 736 points · 23 Grands Prix disputés, vainqueurs : Antonelli 10, Verstappen 5, Norris 3, Russell 3, Leclerc 1, Hamilton 1 · Détail Grand Prix par Grand Prix et classements complets dans cette vue.']]},
   'motogp.html':{prochain:['🏆 Championnat du monde MotoGP 2027','Reprise le 7 mars 2027 en Thaïlande, 22 Grands Prix, Le Mans le 16 mai 2027 · 📺 Canal+ · Détail ci-dessous.'],passes:[['Championnat du monde · saison 2026','Champion : Marc Márquez, Ducati, 459 points · 22 Grands Prix, 1 course annulée · Victoires : Bezzecchi 7, Márquez 7, Fernández 2 · Détail Grand Prix par Grand Prix et classement complet dans cette vue.']]}
  };
  const dataOnglet=vue=>{
   if(vue==='monde')return MONDE_T[fichier]||{prochain:['🏆 Coupe du monde','Détail ci-dessous.'],passes:[]};
   const o=ONGLETS_T[fichier];
   if(o&&o[vue])return o[vue];
   if(vue==='regional'){
    if(['boxe.html','mma.html','arts-martiaux.html'].includes(fichier))return{prochain:['⭐ Régional · prochains combats','Clubs, résultats et prochains combats par région ci-dessous · Choisis ta région dans les tuiles.'],passes:[['Régional · combats déjà disputés','Résultats des combats et championnats régionaux déjà disputés dans la région choisie ci-dessous.']]};
    if(fichier==='lutte.html')return{prochain:['⭐ Régional · prochains championnats','Clubs, championnats régionaux et prochains combats par région ci-dessous · Choisis ta région dans les tuiles.'],passes:[['Régional · championnats déjà disputés','Résultats des championnats et combats régionaux déjà disputés dans la région choisie ci-dessous.']]};
    return{prochain:['⭐ Régional · prochaines journées','Équipes, classements, résultats et prochains matchs par région ci-dessous · Choisis ta région dans les tuiles.'],passes:[['Régional · résultats déjà joués','Résultats et classements de la saison régionale dans la région choisie ci-dessous.']]};
   }
   return data;
  };
  const dataAffichee=()=>sousData()||dataOnglet(vueActive);
  /* Libellé des passés adapté au sport (Ben, 28 déc. 2026) : Grands Prix
     et courses en Formule 1 et MotoGP, courses en cyclisme, épreuves en
     athlétisme, tournois et matchs ailleurs, tennis compris. */
  const LIBELLES_PASSES={
   'f1.html':{tuile:'🗄️ Grands Prix passés · résultats et détails des courses',titre:'🗄️ Grands Prix passés',sous:'Résultats et détails des courses, Grand Prix par Grand Prix : champions, podiums et classements.',aria:'Grands Prix passés',hash:'#grands-prix-passes'},
   'motogp.html':{tuile:'🗄️ Grands Prix passés · résultats et détails des courses',titre:'🗄️ Grands Prix passés',sous:'Résultats et détails des courses, Grand Prix par Grand Prix : champions, podiums et classements.',aria:'Grands Prix passés',hash:'#grands-prix-passes'},
   'cyclisme.html':{tuile:'🗄️ Courses passées · résultats et détails des courses',titre:'🗄️ Courses passées',sous:'Résultats et détails des courses, course par course : vainqueurs et podiums.',aria:'Courses passées',hash:'#courses-passees'},
   'athletisme.html':{tuile:'🗄️ Épreuves passées · résultats et détails des épreuves',titre:'🗄️ Épreuves passées',sous:'Résultats et détails des épreuves, épreuve par épreuve.',aria:'Épreuves passées',hash:'#epreuves-passees'},
   'boxe.html':{tuile:'🗄️ Combats passés · résultats et détails des combats',titre:'🗄️ Combats passés',sous:'Résultats et détails des combats, soirée par soirée.',aria:'Combats passés',hash:'#combats-passes'},
   'mma.html':{tuile:'🗄️ Combats passés · résultats et détails des combats',titre:'🗄️ Combats passés',sous:'Résultats et détails des combats, soirée par soirée.',aria:'Combats passés',hash:'#combats-passes'},
   'arts-martiaux.html':{tuile:'🗄️ Combats et championnats passés · résultats et détails',titre:'🗄️ Combats et championnats passés',sous:'Résultats et détails des combats et championnats, discipline par discipline.',aria:'Combats et championnats passés',hash:'#combats-passes'},
   'tennis.html':{tuile:'🗄️ Tournois passés · résultats et détails des matchs',titre:'🗄️ Tournois passés',sous:'Résultats et détails des matchs, tournoi par tournoi.',aria:'Tournois passés',hash:'#tournois-passes'},
   'lutte.html':{tuile:'🗄️ Championnats passés · résultats et détails des combats',titre:'🗄️ Championnats passés',sous:'Résultats et détails des combats, championnat par championnat.',aria:'Championnats passés',hash:'#championnats-passes'}
  };
  const libellePasses=LIBELLES_PASSES[fichier]||{tuile:'🗄️ Matchs passés · résultats et détails des matchs',titre:'🗄️ Matchs passés',sous:'Résultats et détails des matchs, match par match.',aria:'Matchs passés',hash:'#matchs-passes'};
  /* F1 et MotoGP : des courses, pas des tournois (Ben, 28 déc. 2026).
     Cyclisme : courses. Athlétisme : épreuves. Autres sports : tournois. */
  const MOT_PROCHAIN={'f1.html':'Prochain Grand Prix','motogp.html':'Prochain Grand Prix','cyclisme.html':'Prochaine course','athletisme.html':'Prochaine épreuve','boxe.html':'Prochains combats','mma.html':'Prochains combats','arts-martiaux.html':'Prochains combats','lutte.html':'Prochain championnat','tennis.html':'Prochain tournoi'}[fichier]||'Prochain match';
  const MOT_MATCH={'f1.html':'prochaine course','motogp.html':'prochaine course','cyclisme.html':'prochaine course','athletisme.html':'prochaine épreuve','boxe.html':'prochain combat','mma.html':'prochain combat','arts-martiaux.html':'prochain combat','lutte.html':'prochain combat'}[fichier]||'prochain match';
  const sec=document.createElement('section');
  sec.className='card tournois-ordre';
  sec.innerHTML='<h2>⏭️ '+MOT_PROCHAIN+'</h2>'
   +'<div class="tournoi-prochain"><div class="big tournoi-titre"></div><p class="tournoi-texte"></p><div class="choix-favori-onglet"></div><div class="encart-favori" aria-live="polite"></div></div>'
   +'<button type="button" class="tuile-passes" aria-expanded="false" aria-haspopup="dialog">'+libellePasses.tuile+'</button>';

  /* Encart lié au favori (Ben, 28 déc. 2026) : le prochain tournoi affiche
     les informations du club, de l'équipe ou du joueur favori choisi sur
     l'appareil, et suit immédiatement tout changement de favori. Les infos
     sont relues dans les cartes déjà affichées de la page (classement,
     dernier résultat, prochain match avec ses boutons calendrier et
     billetterie officielle) : rien n'est inventé, ce qui n'est pas relevé
     est dit. Aucun favori : encart général et invitation à en choisir un. */
  const FAVS_ENCART={
   'foot.html':[['fav-foot','','⚽ Ligue 1','principal'],['fav-niveaux-foot','','🇫🇷 National','national']],
   'nba.html':[['fav-nba','San Antonio Spurs','🏀 NBA','principal'],['fav-joueur-nba','__joueur__','🏀 Joueur favori','principal'],['fav-niveaux-basket','','🇫🇷 Basket France','national']],
   'rugby.html':[['fav-rugby','','🏉 Top 14','principal'],['fav-niveaux-rugby','','🇫🇷 National','national'],['fav-6nations','','🏉 Tournoi des 6 Nations','france']],
   'f1.html':[['fav-f1','','🏎️ Écurie favorite','principal']],
   'motogp.html':[['fav-motogp','','🏍️ Écurie favorite','principal']],
   'tennis.html':[['fav-tennis-atp','','🎾 ATP','principal'],['fav-tennis-wta','','🎾 WTA','principal']],
   'volley.html':[['fav-volley-masculin','','🏐 Volstar masculin','national'],['fav-volley-feminin','','🏐 Volstar féminin','national']],
   'handball.html':[['fav-handball-starligue','','🤾 Daikin StarLigue','national'],['fav-handball-lfh','','🤾 Ligue Butagaz Énergie','national']],
   'cyclisme.html':[['fav-cyclisme','','🚴 Coureur favori','national']],
   'water-polo.html':[['fav-waterpolo-masculin','','🤽 Élite masculine','national'],['fav-waterpolo-feminin','','🤽 Élite féminine','national']],
   'boxe.html':[['fav-boxe','','🥊 Boxe','national']],
   'mma.html':[['fav-mma-france','','🥋 MMA France','national'],['fav-mma-international','','🥋 MMA International','principal']],
   'lutte.html':[['fav-lutte','','🤼 Lutte','national']],
   'athletisme.html':[['fav-athletisme','','🏃 Athlète favori','national']]
  };
  const AFF_ENCART={'Lille':'LOSC Lille','Pau':'Section Paloise (Pau)'};
  const normEncart=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function lireFavEncart(cle,defaut){
   let v=null;try{v=localStorage.getItem(cle)}catch(e){}
   if(cle==='fav-joueur-nba'){
    if(v===null)return 'Victor Wembanyama';
    try{const j=JSON.parse(v);return (j&&j.nom)||''}catch(e){return v||''}
   }
   return v===null?defaut:v;
  }
  function variantesEncart(nom){
   const out=new Set([nom,AFF_ENCART[nom]||'']);
   [nom,AFF_ENCART[nom]||''].forEach(base=>{
    const sansPar=base.replace(/\s*\([^)]*\)\s*/g,' ').trim();out.add(sansPar);
    const mots=sansPar.split(/\s+/);
    const generiques=['basket','rugby','foot','football','volley','handball','club','association','sport','sports','olympique','athletique','union','racing','stade','equipe','france'];
    if(mots.length>1&&!generiques.includes(normEncart(mots[mots.length-1])))out.add(mots[mots.length-1]); /* dernier mot seulement s'il identifie le club : « Basket » matchait Poissy Basket Association (Ben, 29 déc. 2026) */
   });
   return [...out].filter(x=>x&&normEncart(x).length>=3);
  }
  function contientFav(texte,nom){
   const t=' '+normEncart(texte)+' ';
   return variantesEncart(nom).some(v=>t.includes(' '+normEncart(v)+' ')); /* mots entiers : Pau ne matche pas PAUL Langevin (Racing) */
  }
  function cloneEncart(el){
   const c=el.cloneNode(true);
   c.removeAttribute('id'); /* racine comprise : sinon getElementById vise le clone, pas la carte d'origine */
   c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
   c.querySelectorAll('.compo,.compobtn,details.coordonnees-club').forEach(x=>x.remove());
   return c;
  }
  function infosFavoriEncart(nom){
   const zone=document.createElement('div');
   const racine=document.getElementById('arena-vue-'+vueActive)||main;
   const visible=el=>!el.closest('[hidden]');
   const lignes=[...racine.querySelectorAll('.row')].filter(el=>!sec.contains(el)&&visible(el)&&contientFav(el.textContent,nom));
   const estFutur=el=>{
    const suiv=el.nextElementSibling;
    if(suiv&&suiv.classList&&suiv.classList.contains('calzone')&&suiv.querySelector('button,a'))return true;
    return /calendrier|billetterie/i.test((suiv&&suiv.textContent)||'');
   };
   const estPasse=el=>/VICTOIRE|DÉFAITE|NUL/.test(el.textContent)||/\d+\s*[–-]\s*\d+/.test(el.textContent);
   /* Classement : texte dédié de la carte favori, sinon ligne du tableau. */
   let classement='';
   const elCl=document.getElementById('favclassement');
   if(elCl&&racine.contains(elCl)&&visible(elCl)&&elCl.textContent.trim()&&fichier!=='rugby.html')classement=elCl.textContent.trim();
   if(!classement){
    const tr=[...racine.querySelectorAll('tr')].find(el=>!sec.contains(el)&&visible(el)&&contientFav(el.textContent,nom)&&el.querySelectorAll('td').length>=3);
    if(tr)classement='Classement : '+[...tr.querySelectorAll('td')].map(td=>{const c=td.cloneNode(true);c.querySelectorAll('details.coordonnees-club,img.logo-club').forEach(x=>x.remove());return c.textContent.trim()}).filter(Boolean).join(' · ');
   }
   if(classement){const p=document.createElement('p');p.className='encart-fav-classement';p.textContent=classement;zone.appendChild(p)}
   const zoneCoords=document.createElement('div');zoneCoords.className='encart-fav-coords';zoneCoords.dataset.club=nom;zone.appendChild(zoneCoords);
   let prochain=lignes.find(estFutur);
   let titreProchain=MOT_PROCHAIN==='Prochains combats'?'Prochain combat':MOT_PROCHAIN;
   if(!prochain&&['f1.html','motogp.html','cyclisme.html','athletisme.html','tennis.html'].includes(fichier)){
    prochain=[...racine.querySelectorAll('.row')].find(el=>!sec.contains(el)&&visible(el)&&estFutur(el));
    if(prochain)titreProchain=MOT_PROCHAIN;
   }
   const dernier=lignes.find(el=>el!==prochain&&estPasse(el));
   const ajouter=(titre,el)=>{
    if(!el)return;
    const h=document.createElement('p');h.className='encart-fav-titre';h.textContent=titre;zone.appendChild(h);
    zone.appendChild(cloneEncart(el));
    const suiv=el.nextElementSibling;
    if(suiv&&suiv.classList&&suiv.classList.contains('calzone'))zone.appendChild(cloneEncart(suiv));
   };
   ajouter(titreProchain,prochain);
   const MOT_DERNIER={'f1.html':'Dernière course','motogp.html':'Dernière course','cyclisme.html':'Dernière course','athletisme.html':'Dernière épreuve','boxe.html':'Dernier combat','mma.html':'Dernier combat','arts-martiaux.html':'Dernier combat','lutte.html':'Dernier combat'}[fichier]||'Dernier résultat';
   ajouter(MOT_DERNIER,dernier);
   if(!prochain&&!dernier&&!classement){
    const p=document.createElement('p');p.className='muted';
    p.textContent='Prochain rendez-vous et classement de ce favori non relevés dans les données affichées ci-dessous.';
    zone.appendChild(p);
   }else if(!prochain){
    const p=document.createElement('p');p.className='muted';
    p.textContent=(MOT_MATCH.charAt(0).toUpperCase()+MOT_MATCH.slice(1))+' de ce favori non relevé'+(MOT_MATCH.startsWith('prochaine')?'e':'')+' dans les données affichées ci-dessous.';
    zone.appendChild(p);
   }
   return zone;
  }
  /* Choix du favori visible sous les boutons (Ben, 28 déc. 2026) :
     le sélecteur de l'onglet actif est remonté dans l'encart, noms entiers,
     « Aucun favori » sélectionnable, changement appliqué immédiatement à
     l'encart. Le contrôle d'origine reste dans son contenu, synchronisé. */
  let signatureChoixFav='';
  function rendreChoixFavori(){
   const zone=sec.querySelector('.choix-favori-onglet');if(!zone)return;
   const racine=document.getElementById('arena-vue-'+vueActive)||main;
   const visible=el=>!el.closest('[hidden]')&&!sec.contains(el);
   /* Basket France (Ben, 28 déc. 2026) : aucun joueur favori ni équipe NBA ici.
      Le sélecteur joueur, replié dans sa carte NBA, n'est remonté que si la
      carte NBA elle-même est visible ; un bloc masqué (autre sous-onglet)
      ne fournit jamais de choix à l'encart. */
   const visibleChoix=el=>{for(let n=el;n&&n!==racine;n=n.parentElement){if(n.hidden&&n.id!=='choixjoueurzone')return false}return !sec.contains(el)};
   const selects=[...racine.querySelectorAll('select')].filter(el=>visibleChoix(el)&&/choixfav|choix6n|choixeq|choixjoueur|equipejoueur|^fav-|-fav-/.test(el.id||''));
   const recherches=[...racine.querySelectorAll('input[type="search"]')].filter(el=>visible(el)&&/recherchefav|recherche-athlete|^rech-/.test(el.id||''));
   const signature=vueActive+'|'+sousActif+'|'+selects.map(el=>el.id+':'+el.options.length+':'+el.value).join(',')+'|'+recherches.map(el=>el.id).join(',');
   if(signature===signatureChoixFav&&zone.children.length)return;
   signatureChoixFav=signature;
   zone.innerHTML='';
   const styleChamp='width:100%;min-height:48px;background:#0f172a;color:#e2e8f0;border:1px solid #f2762e;border-radius:10px;padding:11px 12px;font-size:1rem;margin-top:4px';
   selects.forEach(orig=>{
    /* Joueur favori NBA (Ben, 28 déc. 2026) : l'équipe du joueur est déjà
       choisie (Spurs par défaut) mais l'effectif n'était chargé qu'au tap
       sur « Choisir un autre joueur » dans la carte d'origine, masquée par
       la fusion : la copie dans l'encart restait bloquée sur « Choisis
       d'abord une équipe… ». On charge l'effectif dès l'affichage de
       l'encart ; le menu copié se reconstruit quand les joueurs arrivent
       (signature options), Wembanyama sélectionné par défaut. */
    if(orig.id==='choixjoueur'){
     if(orig.options.length>1)delete orig.dataset.effectifDemande;
     else if(window.chargerEffectifJoueurNBA){
      const eq=document.getElementById('equipejoueur');
      const equipe=eq?eq.value:'';
      if(equipe&&orig.dataset.effectifDemande!==equipe){
       orig.dataset.effectifDemande=equipe;
       window.chargerEffectifJoueurNBA(equipe);
      }
     }
    }
    const lab=orig.closest('label');
    let texte=lab?lab.childNodes[0].textContent.trim():'';
    if(orig.id==='zone-niveaux-basket-choixfav')texte='Mon équipe française favorite :';
    else if(!texte||texte.length<3)texte=/equipejoueur/.test(orig.id)?'Équipe du joueur :':/joueur/.test(orig.id)?'Mon joueur favori :':'Mon équipe favorite :';
    const p=document.createElement('p');
    const l=document.createElement('label');l.textContent='⭐ '+texte.replace(/:\s*$/,'')+' :';
    /* Une seule zone de recherche (Ben, 29 dec. 2026) : le champ affiche
       le favori actuel, un tap ouvre la liste complete de l'onglet
       (« Aucun favori » compris), taper des 3 lettres (affine en tapant
       plus) propose les clubs du sport tous niveaux, tap = favori choisi. */
    const normFav=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    /* Initiales comprises : « roc » trouve R OL C Tourquennois. */
    const correspondFav=(nom,q)=>{const n=normFav(nom);return n.includes(q)||n.replace(/ /g,'').includes(q.replace(/ /g,''))||n.split(' ').map(m=>m.charAt(0)).join('').startsWith(q.replace(/ /g,''))};
    const zoneUnique=document.createElement('div');zoneUnique.className='choix-favori-zone';
    const rech=document.createElement('input');rech.type='search';rech.className='choix-favori-unique';
    rech.placeholder='🔎 Tape 3 lettres pour trouver ton club…';rech.style.cssText=styleChamp;
    rech.setAttribute('aria-label',texte+' Tape 3 lettres pour chercher, ou touche pour ouvrir la liste complète.');
    rech.autocomplete='off';
    const chevron=document.createElement('button');chevron.type='button';chevron.className='choix-favori-chevron';
    chevron.textContent='▾';chevron.setAttribute('aria-label','Ouvrir la liste complète');
    const slotLogo=document.createElement('span');slotLogo.className='logo-fav-slot logo-fav-slot-zone';
    zoneUnique.appendChild(slotLogo);zoneUnique.appendChild(rech);zoneUnique.appendChild(chevron);
    const propositions=document.createElement('div');propositions.className='choix-favori-propositions';
    l.appendChild(zoneUnique);p.appendChild(l);zone.appendChild(p);zone.appendChild(propositions);
    const texteActuel=()=>{
     const o=[...orig.options].find(x=>x.value===orig.value);
     return o?o.textContent.trim():(orig.value||'Aucun favori');
    };
    rech.value=texteActuel();
    slotLogo.dataset.logoClub=orig.value||'';
    const sportPage=fichier.replace(/-regional\.html$/,'').replace(/\.html$/,'');
    const estJoueur=/joueur/.test(orig.id);
    let listeOuverte=false;
    function choisirValeur(valeur){
     orig.value=valeur;
     orig.dispatchEvent(new Event('change',{bubbles:true}));
     signatureChoixFav='';
     propositions.innerHTML='';listeOuverte=false;rech.value=texteActuel();
     slotLogo.dataset.logoClub=orig.value||'';delete slotLogo.dataset.logoRempli;
     setTimeout(()=>{rendreChoixFavori();majEncartFavori()},60);
    }
    function boutonProposition(texteB,sousTexte,action,actuel){
     const b=document.createElement('button');b.type='button';b.className='choix-favori-proposition'+(actuel?' choix-favori-actuel':'');
     b.innerHTML='<span class="logo-fav-slot"></span><b></b>'+(sousTexte?'<br><span class="muted"></span>':'');
     b.firstChild.dataset.logoClub=texteB;
     b.querySelector('b').textContent=(actuel?'⭐ ':'')+texteB;
     if(sousTexte)b.querySelector('span').textContent=sousTexte;
     b.addEventListener('mousedown',e=>e.preventDefault());
     b.addEventListener('click',action);
     propositions.appendChild(b);
    }
    function ouvrirListe(){
     propositions.innerHTML='';listeOuverte=true;
     boutonProposition('Aucun favori','',()=>choisirValeur(''),!orig.value);
     [...orig.querySelectorAll('option')].forEach(o=>{
      if(!o.value)return;
      const groupe=o.parentElement&&o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:'';
      boutonProposition(o.textContent.trim(),groupe,()=>choisirValeur(o.value),o.value===orig.value);
     });
     const actuel=propositions.querySelector('.choix-favori-actuel');
     if(actuel)propositions.scrollTop=Math.max(0,actuel.offsetTop-60);
    }
    function fermerListe(){
     propositions.innerHTML='';listeOuverte=false;rech.value=texteActuel();
    }
    function proposer(){
     const q=normFav(rech.value);
     if(q.length<3){ouvrirListe();return}
     propositions.innerHTML='';listeOuverte=true;
     const vus=new Set();let compte=0;
     if(normFav('Aucun favori').includes(q))boutonProposition('Aucun favori','',()=>choisirValeur(''),!orig.value);
     [...orig.querySelectorAll('option')].forEach(o=>{
      if(compte>=12||!o.value)return;
      const nom=o.textContent.trim();
      if(!correspondFav(nom,q)||vus.has(normFav(nom)))return;
      vus.add(normFav(nom));compte++;
      const groupe=o.parentElement&&o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:'';
      boutonProposition(nom,groupe,()=>choisirValeur(o.value),o.value===orig.value);
     });
     if(estJoueur||compte>=12)return;
     const afficherIndex=()=>{
      if(normFav(rech.value)!==q)return;
      const idx=window.KAYA_VILLE_INDEX;if(!idx)return;
      const si=idx.sports.indexOf(sportPage);if(si<0)return;
      const trouves=idx.clubs.filter(c=>c[1]===si&&correspondFav(c[0],q)&&!vus.has(normFav(c[0])));
      trouves.sort((a,b)=>(normFav(a[0]).startsWith(q)?0:1)-(normFav(b[0]).startsWith(q)?0:1)||b[4]-a[4]||a[0].localeCompare(b[0],'fr'));
      trouves.slice(0,12-compte).forEach(c=>{
       const region=idx.regions[c[3]]||'';
       const lien=(c[4]===0?sportPage+'-regional.html':sportPage+'.html')+'#club='+encodeURIComponent(c[0])+'&type='+(c[4]===0?'regional':c[4]===1?'national':'principal')+(region?'&region='+encodeURIComponent(region):'');
       boutonProposition(c[0],(idx.niveaux[c[2]]||'')+(region?' · '+region:''),()=>{location.href=lien;setTimeout(()=>location.reload(),50)});
      });
      if(!propositions.children.length){
       const m=document.createElement('p');m.className='muted';m.textContent='Aucun club trouvé pour « '+rech.value.trim()+' » dans ce sport.';
       propositions.appendChild(m);
      }
     };
     if(window.KAYA_VILLE_INDEX)afficherIndex();
     else{
      const sc=document.createElement('script');sc.src='recherche-ville.js?v=194';sc.onload=afficherIndex;document.head.appendChild(sc);
     }
    }
    rech.addEventListener('focus',()=>{
     if(orig.id==='choixjoueur'&&orig.options.length<=1&&window.chargerEffectifJoueurNBA){
      const eq=document.getElementById('equipejoueur');
      delete orig.dataset.effectifDemande;
      if(eq&&eq.value){orig.dataset.effectifDemande=eq.value;window.chargerEffectifJoueurNBA(eq.value)}
     }
     rech.select();ouvrirListe();
    });
    rech.addEventListener('input',proposer);
    rech.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==rech)fermerListe()},150));
    rech.addEventListener('keydown',e=>{if(e.key==='Escape'){fermerListe();rech.blur()}});
    chevron.addEventListener('mousedown',e=>e.preventDefault());
    chevron.addEventListener('click',()=>{
     if(listeOuverte&&document.activeElement===rech)fermerListe();
     else{rech.focus();rech.select();ouvrirListe()}
    });
   });
   recherches.forEach(orig=>{
    const lab=orig.closest('label')||document.querySelector('label[for="'+orig.id+'"]');
    const texte=(lab?lab.childNodes[0].textContent.trim():'')||'Rechercher mon favori';
    const p=document.createElement('p');
    const l=document.createElement('label');l.textContent='⭐ '+texte.replace(/:\s*$/,'')+' :';
    const inp=document.createElement('input');inp.type='search';inp.className='choix-favori-visible';
    inp.placeholder=orig.placeholder||'';inp.style.cssText=styleChamp;inp.setAttribute('aria-label',texte);
    const resultats=document.createElement('div');resultats.className='choix-favori-resultats';
    const listeOrig=()=>{
     const id=orig.id.replace('recherchefav-','listefav-').replace('recherche-athlete','liste-athletes').replace(/^rech-/,'favliste-');
     return document.getElementById(id);
    };
    const copierListe=()=>{
     const liste=listeOrig();resultats.innerHTML='';
     if(!liste)return;
     [...liste.querySelectorAll('button')].slice(0,30).forEach(b=>{
      const c=document.createElement('button');c.type='button';c.textContent=b.textContent;
      c.style.cssText='width:100%;text-align:left;min-height:48px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:10px 12px;font-size:1rem;margin:4px 0';
      c.addEventListener('click',()=>{b.click();signatureChoixFav='';setTimeout(()=>{rendreChoixFavori();majEncartFavori()},60)});
      resultats.appendChild(c);
     });
    };
    inp.addEventListener('input',()=>{
     orig.value=inp.value;
     orig.dispatchEvent(new Event('input',{bubbles:true}));
     setTimeout(copierListe,60);
    });
    inp.addEventListener('focus',()=>setTimeout(copierListe,60));
    l.appendChild(inp);p.appendChild(l);zone.appendChild(p);zone.appendChild(resultats);
   });
   if(!selects.length&&!recherches.length&&vueActive==='regional'){
    /* Zone unique du favori dès l'arrivée dans Régional (Ben, 29 déc.
       2026 : « la zone de recherche a disparu dans regional »). Avant le
       choix d'une région, aucun sélecteur de club n'est visible : la zone
       cherche donc directement les clubs régionaux du sport dans l'index
       (type régional seulement), dès 3 lettres, affinée en tapant plus.
       Un tap ouvre la bonne région et pose le club comme favori, via le
       lien profond déjà traité. Ce n'est pas la deuxième zone « par sa
       ville » retirée le 29 déc. : une seule zone, celle du favori, plus
       les tuiles des régions ci-dessous. Dès qu'une région avec clubs est
       choisie, le sélecteur de cette région prend le relais dans la même
       zone unique. */
    const normReg=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    const sportReg=fichier.replace(/-regional\.html$/,'').replace(/\.html$/,'');
    const p=document.createElement('p');
    const l=document.createElement('label');l.textContent='⭐ Mon équipe favorite régionale :';
    const zoneUnique=document.createElement('div');zoneUnique.className='choix-favori-zone';
    const rech=document.createElement('input');rech.type='search';rech.className='choix-favori-unique';
    rech.placeholder='🔎 Tape 3 lettres pour trouver ton club…';rech.style.cssText=styleChamp;
    rech.setAttribute('aria-label','Mon équipe favorite régionale. Tape 3 lettres pour chercher ton club régional, ou choisis ta région ci-dessous.');
    rech.autocomplete='off';
    zoneUnique.appendChild(rech);
    const propositions=document.createElement('div');propositions.className='choix-favori-propositions';
    const aide=document.createElement('p');aide.className='muted choix-favori-aide';
    aide.textContent='Ou choisis ta région dans les tuiles ci-dessous.';
    l.appendChild(zoneUnique);p.appendChild(l);zone.appendChild(p);zone.appendChild(propositions);zone.appendChild(aide);
    const proposerReg=()=>{
     const q=normReg(rech.value);
     propositions.innerHTML='';
     if(q.length<3)return;
     const afficher=()=>{
      if(normReg(rech.value)!==q)return;
      const idx=window.KAYA_VILLE_INDEX;if(!idx)return;
      const si=idx.sports.indexOf(sportReg);if(si<0)return;
      const vus=new Set();
      const gentilesReg={'tourcoing':'tourquennois','marcq':'marcquois','lille':'lillois','dunkerque':'dunkerquois','valenciennes':'valenciennois','arras':'arrageois','amiens':'amienois','rouen':'rouennais','nantes':'nantais','bordeaux':'bordelais','toulouse':'toulousain','montpellier':'montpellierain','lyon':'lyonnais','marseille':'marseillais','nice':'nicois','rennes':'rennais','strasbourg':'strasbourgeois','dijon':'dijonnais','clermont':'clermontois','toulon':'toulonnais','perpignan':'perpignanais','bayonne':'bayonnais','pau':'palois','castres':'castrais','agen':'agenais','beziers':'biterrois','narbonne':'narbonnais','grenoble':'grenoblois','vannes':'vannetais','aurillac':'aurillacois','montauban':'montalbanais','dax':'dacquois','biarritz':'biarrot','bethune':'bethunois','compiegne':'compiegnois','laon':'laonnois','soissons':'soissonnais','boulogne':'boulonnais','calais':'calaisien','cambrai':'cambraisien','maubeuge':'maubeugeois'};
      const requetesReg=[q];if(gentilesReg[q])requetesReg.push(gentilesReg[q]);
      const correspondReg=nomBrut=>{const n=normReg(nomBrut);return requetesReg.some(r=>n.includes(r)||n.replace(/ /g,'').includes(r.replace(/ /g,''))||n.split(' ').map(m=>m.charAt(0)).join('').startsWith(r.replace(/ /g,'')))};
      const rangReg=nomBrut=>{const n=normReg(nomBrut);return (n.startsWith(q)||n.split(' ').map(m=>m.charAt(0)).join('').startsWith(q.replace(/ /g,'')))?0:(n.split(' ').some(m=>m.startsWith(q))?1:2)};
      const trouves=idx.clubs.filter(c=>{
       if(c[1]!==si||c[4]!==0)return false;
       const nom=normReg(c[0]);
       if(!correspondReg(c[0])&&!(c[5]&&correspondReg(c[5])))return false;
       const cle=nom+'|'+(idx.regions[c[3]]||'');
       if(vus.has(cle))return false;vus.add(cle);return true;
      });
      trouves.sort((a,b)=>rangReg(a[0])-rangReg(b[0])
       ||((idx.regions[a[3]]==='Hauts-de-France'||idx.regions[a[3]]==='Île-de-France')?0:1)-((idx.regions[b[3]]==='Hauts-de-France'||idx.regions[b[3]]==='Île-de-France')?0:1)
       ||a[0].localeCompare(b[0],'fr'));
      trouves.slice(0,12).forEach(c=>{
       const region=idx.regions[c[3]]||'';
       const lien=sportReg+'-regional.html#club='+encodeURIComponent(c[0])+'&type=regional'+(region?'&region='+encodeURIComponent(region):'');
       const b=document.createElement('button');b.type='button';b.className='choix-favori-proposition';
       b.innerHTML='<span class="logo-fav-slot"></span><b></b><br><span class="muted"></span>';
       b.firstChild.dataset.logoClub=c[0];
       b.querySelector('b').textContent=c[0];
       b.querySelector('span.muted').textContent=(idx.niveaux[c[2]]||'Régional')+(region?' · '+region:'');
       b.addEventListener('mousedown',e=>e.preventDefault());
       b.addEventListener('click',()=>{location.href=lien;setTimeout(()=>location.reload(),50)});
       propositions.appendChild(b);
      });
      if(!propositions.children.length){
       const m=document.createElement('p');m.className='muted';
       m.textContent='Aucun club régional trouvé pour « '+rech.value.trim()+' » dans ce sport.';
       propositions.appendChild(m);
      }
     };
     if(window.KAYA_VILLE_INDEX)afficher();
     else{
      const sc=document.createElement('script');sc.src='recherche-ville.js?v=194';sc.onload=afficher;document.head.appendChild(sc);
     }
    };
    rech.addEventListener('input',proposerReg);
    rech.addEventListener('keydown',e=>{if(e.key==='Escape'){propositions.innerHTML='';rech.blur()}});
   }
  }

  /* Fusion du doublon d'encart favori (Ben, 28 déc. 2026) : un seul
     encart par onglet, avec toutes les infos. L'ancienne carte favori
     noire de la page (choix, classement, prochain match déjà dans
     l'encart bleu) est masquée mais gardée dans la page pour les données
     et la synchronisation du choix ; son bouton Saison (et son ⓘ) et le
     palmarès éventuel sont rapatriés dans l'encart unique. Les cartes qui
     contiennent aussi du contenu propre (classements F1/MotoGP, stats du
     joueur NBA) restent visibles en carte normale, sans le choix en
     double ni le bouton Saison en double. Sans bloc favori dédié
     (régional, boxe principal), les infos de la carte d'origine sont
     clonées dans l'encart avant de la masquer : rien n'est perdu. */
  function rebrancherClone(clone,orig){
   const boutonsOrig=[...orig.querySelectorAll('button')];
   [...clone.querySelectorAll('button')].forEach((b,i)=>{
    if(b.classList.contains('info-btn')){
     b.addEventListener('click',()=>{
      const panel=clone.querySelector('.info-panel');
      if(panel){panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden))}
     });
     return;
    }
    const o=boutonsOrig[i]||boutonsOrig.find(x=>x.textContent===b.textContent);
    if(o&&!b.getAttribute('onclick'))b.addEventListener('click',()=>{
     o.click();
     const panelC=clone.querySelector('.info-panel'),panelO=orig.querySelector('.info-panel');
     if(panelC&&panelO){
      let n=0;
      const iv=setInterval(()=>{
       panelC.textContent=panelO.textContent;
       if(/✅|❌/.test(panelO.textContent))panelC.hidden=false;
       if(++n>60||/✅|❌/.test(panelO.textContent))clearInterval(iv);
      },500);
     }
    });
   });
  }
  function cloneRebranche(el){
   const c=cloneEncart(el);rebrancherClone(c,el);return c;
  }
  function fusionnerDoublonFavori(racine,cible,avecBlocs){
   const cartes=[...racine.querySelectorAll('section.card.fav,section.card[data-fusion-partielle]')]
    .filter(el=>!sec.contains(el)&&el.id!=='nations-championship'&&!el.closest('[hidden]'));
   const six=document.getElementById('choix6n');
   if(six&&racine.contains(six)&&!six.closest('[hidden]')){
    const c=six.closest('section.card');
    if(c&&!cartes.includes(c))cartes.push(c);
   }
   cartes.forEach(carte=>{
    const partielle=!!carte.querySelector('#joueurtitre')
     ||(['f1.html','motogp.html'].includes(fichier)&&!!carte.querySelector('table'));
    if(!avecBlocs){
     const titre=carte.querySelector(':scope > .big');
     if(titre&&titre.textContent.trim()){
      const h=document.createElement('p');h.className='encart-fav-nom';
      const nomTitre=titre.textContent.trim().replace(/^⭐\s*/,'');
      h.dataset.club=nomTitre;
      h.innerHTML='<span class="logo-fav-slot"></span>';
      h.firstChild.dataset.logoClub=nomTitre;
      h.appendChild(document.createTextNode(titre.textContent.trim()));
      cible.appendChild(h);
     }
     [...carte.children].forEach(enfant=>{
      if(enfant.classList.contains('big'))return;
      if(enfant.querySelector&&enfant.querySelector('select,input[type="search"]'))return;
      if(enfant.classList.contains('favliste'))return;
      if(enfant.id&&enfant.id.indexOf('favcompte-')===0)return;
      cible.appendChild(cloneRebranche(enfant));
     });
    }else{
     carte.querySelectorAll('.calsaison,.caltout').forEach(btn=>{
      const ligne=btn.closest('.info-ligne');
      cible.appendChild(cloneRebranche(ligne||btn));
     });
     const palmares=carte.querySelector('#favpalmares');
     if(palmares&&palmares.textContent.trim())cible.appendChild(cloneRebranche(palmares));
    }
    if(partielle){
     carte.dataset.fusionPartielle='1';
     carte.classList.remove('fav');
     carte.querySelectorAll('p').forEach(p=>{
      if(p.querySelector('select,input[type="search"]'))p.classList.add('fusion-encart');
     });
     carte.querySelectorAll('.calsaison,.caltout').forEach(btn=>{
      (btn.closest('.info-ligne')||btn.closest('p')||btn).classList.add('fusion-encart');
     });
    }else{
     carte.classList.add('fusion-encart');
    }
   });
  }
  function adapterTexteProchain(){
   const titre=sec.querySelector('.tournoi-titre'),texte=sec.querySelector('.tournoi-texte');
   if(!titre||!texte||sousData())return;
   if(fichier==='foot.html'&&vueActive==='principal'){
    const fav=lireFavEncart('fav-foot','');
    texte.textContent=fav==='Lille'
     ?'Prochains matchs dès le 2 janvier 2027, LOSC – Strasbourg le 3 janvier 2027 à 17 h 15 · 📺 Ligue 1+ · Programme, classement et billetterie officielle ci-dessous.'
     :'Prochains matchs dès le 2 janvier 2027 · 📺 Ligue 1+ · Programme, classement et billetterie officielle ci-dessous.';
   }
   if(fichier==='nba.html'&&vueActive==='principal'){
    const fav=lireFavEncart('fav-nba','San Antonio Spurs');
    if(fav==='San Antonio Spurs'){
     titre.textContent='🏀 NBA · prochains matchs des Spurs';
     texte.textContent='À Memphis, mercredi 30 décembre 2026 à 2 h 00, heure de Paris · Programme complet, favori et boutons calendrier ci-dessous.';
    }else{
     titre.textContent='🏀 NBA · prochains matchs';
     texte.textContent='Programme complet, favori et boutons calendrier ci-dessous.';
    }
   }
  }
  let encartEnCours=false;
  function majEncartFavori(){
   rendreChoixFavori();
   if(encartEnCours)return;encartEnCours=true;
   try{
    const cible=sec.querySelector('.encart-favori');if(!cible)return;
    let defs=(FAVS_ENCART[fichier]||[]).filter(d=>!d[3]||d[3]===vueActive);
    const sd=sousData();
    if(sd)defs=sd.favLabel?defs.filter(d=>d[2].indexOf(sd.favLabel)>=0):[];
    const racine=document.getElementById('arena-vue-'+vueActive)||main;
    adapterTexteProchain();
    /* Anti-clignotement (Ben, 29 déc. 2026) : ne reconstruire
       l'encart que si son contenu change vraiment. Sinon le logo
       du favori était recréé à chaque mutation de la page. */
    const signatureFusion=[...racine.querySelectorAll('section.card.fav,section.card[data-fusion-partielle]')]
     .filter(el=>!sec.contains(el)).map(el=>el.textContent).join('~');
    const signatureBase=vueActive+'|'+signatureFusion;
    if(!defs.length){
     if(cible.dataset.signatureEncart===signatureBase+'|sans-defs'&&cible.children.length)return;
     cible.dataset.signatureEncart=signatureBase+'|sans-defs';
     cible.innerHTML='';fusionnerDoublonFavori(racine,cible,false);return;
    }
    const choisis=defs.map(d=>{
     const nom=lireFavEncart(d[0],d[1]);let recherche=nom;
     if(d[0]==='fav-joueur-nba'){
      try{const j=JSON.parse(localStorage.getItem(d[0])||'null');recherche=(j&&j.equipe)||'San Antonio Spurs'}catch(e){recherche='San Antonio Spurs'}
     }
     return {nom:nom,recherche:recherche,label:d[2]};
    }).filter(x=>x.nom);
    if(!choisis.length){
     if(cible.dataset.signatureEncart===signatureBase+'|invite'&&cible.children.length)return;
     cible.dataset.signatureEncart=signatureBase+'|invite';
     cible.innerHTML='';
     const p=document.createElement('p');p.className='encart-fav-invite';
     p.textContent='⭐ Choisis ton favori ci-dessus : cet encart affichera '+(MOT_MATCH.startsWith('prochaine')?'sa ':'son ')+MOT_MATCH+', son classement et son dernier résultat.';
     cible.appendChild(p);
     fusionnerDoublonFavori(racine,cible,true);
     return;
    }
    const blocs=choisis.map(f=>{
     const bloc=document.createElement('div');bloc.className='encart-fav-bloc';
     const h=document.createElement('p');h.className='encart-fav-nom';
     h.dataset.club=f.recherche||f.nom;
     h.innerHTML='<span class="logo-fav-slot" data-logo-club=""></span>';
     h.firstChild.dataset.logoClub=f.recherche||f.nom;
     h.appendChild(document.createTextNode('⭐ '+(AFF_ENCART[f.nom]||f.nom)+' · '+f.label));
     bloc.appendChild(h);
     bloc.appendChild(infosFavoriEncart(f.recherche||f.nom));
     return bloc;
    });
    const signature=signatureBase+'|'+blocs.map(b=>b.textContent).join('~');
    if(cible.dataset.signatureEncart===signature&&cible.children.length)return;
    cible.dataset.signatureEncart=signature;
    cible.innerHTML='';
    blocs.forEach(b=>cible.appendChild(b));
    fusionnerDoublonFavori(racine,cible,true);
   }finally{encartEnCours=false}
  }
  majEncartFavori();
  /* Suivi immédiat : tout changement de favori, clic de choix ou
     réaffichage des cartes de la page met l'encart à jour sans recharger. */
  let minuteurEncart=null;
  const planifierEncart=()=>{clearTimeout(minuteurEncart);minuteurEncart=setTimeout(majEncartFavori,120)};
  document.addEventListener('change',planifierEncart,true);
  document.addEventListener('click',planifierEncart,true);
  if(window.MutationObserver)new MutationObserver(muts=>{
   if(muts.some(m=>!sec.contains(m.target)))planifierEncart();
  }).observe(main,{childList:true,subtree:true,characterData:true});

  const maj=main.querySelector('.majbar');
  if(maj&&maj.parentNode)maj.parentNode.insertBefore(sec,maj.nextSibling);else main.insertBefore(sec,main.firstChild);
  /* Vue dédiée des tournois passés (Ben, 28 déc. 2026) : rien de passé n'est
     visible sur la page par défaut, tout s'ouvre au clic sur la tuile, avec
     un bouton retour vers la page précédente du sport. Les blocs passés déjà
     présents dans la page sont déplacés dans cette vue, ids conservés. */
  const vue=document.createElement('div');
  vue.className='vue-passes';vue.hidden=true;vue.setAttribute('role','dialog');vue.setAttribute('aria-modal','true');vue.setAttribute('aria-label',libellePasses.aria);
  const textePasse=t=>esc(t.replace(/ci-dessous/g,'dans cette vue').replace('Détail des matchs dans l’onglet 6 Nations','Détail complet des matchs dans cette vue'));
  vue.innerHTML='<div class="vue-passes-inner"><button type="button" class="retour-passes">← Retour</button>'
   +'<h2>'+libellePasses.titre+'</h2><p class="muted">'+libellePasses.sous+'</p>'
   +'<div class="passes-details"></div>'
   +'<div class="passes-blocs"></div>'
   +'<button type="button" class="retour-passes retour-passes-bas">← Retour</button></div>';
  document.body.appendChild(vue);
  const blocs=vue.querySelector('.passes-blocs');
  const motifPasse=/Nations Championship 2026|Résultats 2026|Tour de France 2026|Classement (pilotes|constructeurs) 2026|Tous les résultats de la saison 2026|Derniers résultats marquants|Archives des Jeux|Toutes les éditions précédentes/;
  function rangerPasses(){
   main.querySelectorAll('section.card').forEach(el=>{
    const h=el.querySelector(':scope > h2')||el.querySelector('h2');
    if(h&&motifPasse.test(h.textContent)){
     el.dataset.vuePasse=(fichier.startsWith('jeux-olympiques')||['f1.html','motogp.html'].includes(fichier))?'':(/Nations Championship/.test(h.textContent)?'france':(['nba.html','rugby.html','foot.html','tennis.html','boxe.html','mma.html','lutte.html'].includes(fichier)?'principal':'national'));
     blocs.appendChild(el);
    }
   });
   /* Archives JO (Ben, 29 déc. 2026, tuile sans affichage) : le détail
      d'une édition doit vivre DANS la vue passés, juste après la grille
      des éditions, sinon il se rend dans la page derrière la vue plein
      écran et le tap semble ne rien afficher. */
   const detailEdition=document.getElementById('detail-edition');
   if(detailEdition&&!blocs.contains(detailEdition)){detailEdition.dataset.vuePasse='';blocs.appendChild(detailEdition)}
   [...blocs.children].forEach(el=>{
    if(el.id==='detail-edition'){el.hidden=el.dataset.ferme==='1'||!el.innerHTML.trim();return}
    el.hidden=!!el.dataset.vuePasse&&el.dataset.vuePasse!==vueActive;
   });
  }
  function rendreOnglet(){
   const d=dataAffichee();
   sec.querySelector('.tournoi-titre').textContent=d.prochain[0];
   sec.querySelector('.tournoi-texte').textContent=d.prochain[1];
   const det=vue.querySelector('.passes-details');
   /* Detail lisible, sans doublon (Ben, 29 dec. 2026) : classement final
      en liste numerotee ligne par ligne, segments separes, et pas de
      paragraphe de synthese quand le bloc detaille est deja dans la vue. */
   const formaterPasse=t=>{
    const segments=t.replace(/ci-dessous/g,'dans cette vue').split(' · ');
    const segmentsHtml=segments.map(seg=>{
     const m=seg.match(/Classement final : (.+)/);
     if(m){
      const items=m[1].split(', ').map(x=>x.trim()).filter(Boolean);
      const lignes=items.map((x,i)=>{
       const mm=x.match(/^(\d+)\s+(.+)$/);
       if(mm)return '<li><b>'+esc(mm[1])+'</b> '+esc(mm[2])+'</li>';
       const mp=x.match(/^(.+?)\s+(\d+)\s*points?$/);
       if(mp)return '<li><b>'+(i+1)+'</b> '+esc(mp[1])+' · '+esc(mp[2])+' points</li>';
       const mn=x.match(/^(.+?)\s+(\d+)$/);
       if(mn)return '<li><b>'+(i+1)+'</b> '+esc(mn[1])+' · '+esc(mn[2])+' points</li>';
       return '<li><b>'+(i+1)+'</b> '+esc(x)+'</li>';
      }).join('');
      return '<p><b>Classement final</b></p><ol class="classement-final">'+lignes+'</ol>';
     }
     return '<li>'+esc(seg)+'</li>';
    });
    const liste=segmentsHtml.filter(x=>x.startsWith('<li>'));
    const autres=segmentsHtml.filter(x=>!x.startsWith('<li>'));
    return (liste.length?'<ul class="passes-liste">'+liste.join('')+'</ul>':'')+autres.join('');
   };
   if(det){
    const titresBlocs=[...blocs.children].map(el=>{const h=el.querySelector('h2');return h?h.textContent:''});
    const boutonArchives=fichier==='jeux-olympiques.html'
     ?'<p><a href="jeux-olympiques-archives.html?v=194" style="display:block;text-align:center;background:#7c3aed;color:#fff;font-weight:800;text-decoration:none;border-radius:12px;padding:16px 12px;font-size:1.1rem">🗄️ Ouvrir les Archives · 61 éditions</a></p>'
     :'';
    det.innerHTML=boutonArchives+d.passes.filter(p=>!titresBlocs.some(t=>t&&p[0]&&t.indexOf(p[0].split(' · ')[0])>=0)).map(p=>'<details class="tournoi-passe"><summary>'+esc(p[0])+'</summary>'+formaterPasse(p[1])+'</details>').join('');
   }
   /* L'encart reste sous les boutons, jamais rangé dans une vue d'onglet */
   if(sec.parentNode!==main){
    const maj=main.querySelector('.majbar');
    if(maj&&maj.parentNode===main)maj.parentNode.insertBefore(sec,maj.nextSibling);
    else main.insertBefore(sec,main.firstChild);
   }
   rangerPasses();
   majEncartFavori();
  }
  document.addEventListener('kaya-vue',e=>{vueActive=e.detail;rendreOnglet()});
  document.addEventListener('click',e=>{
   const b=e.target.closest?e.target.closest('.arena-sous button'):null;
   if(b)setTimeout(()=>{sousActif=b.textContent.trim();rendreOnglet()},0);
  },true);
  const sousInit=document.querySelector('.arena-sous button.actif');
  if(sousInit)sousActif=sousInit.textContent.trim();
  rangerPasses();
  rendreOnglet();
  /* Certains blocs passés sont générés après coup par la page (boxe, MMA,
     water-polo) : on les range dès leur apparition, jamais visibles. */
  if(window.MutationObserver)new MutationObserver(()=>rangerPasses()).observe(main,{childList:true,subtree:true});
  const btn=sec.querySelector('.tuile-passes');
  let scrollAvant=0,pousse=false;
  function ouvrir(pousser){
   /* Vues non deployees d'emblee (Ben, 29 dec. 2026) : boutons fermes
      a l'arrivee, un tap deploie la section choisie, un tap la referme.
      Jamais de vue vide : sinon message honnete. */
   const detO=vue.querySelector('.passes-details');
   const blocsVisibles=[...blocs.children].some(el=>!el.hidden);
   if(detO&&!detO.children.length&&!blocsVisibles)detO.innerHTML='<p class="muted">Aucun résultat passé relevé pour le moment dans cet onglet.</p>';
   vue.querySelectorAll('details.tournoi-passe').forEach(d=>{d.open=false});
   scrollAvant=window.scrollY;vue.hidden=false;vue.scrollTop=0;
   document.body.style.overflow='hidden';btn.setAttribute('aria-expanded','true');
   if(pousser){try{history.pushState({kayaPasses:1},'',libellePasses.hash);pousse=true}catch(e){pousse=false}}
   const r=vue.querySelector('.retour-passes');if(r)r.focus({preventScroll:true});
  }
  function fermer(){
   vue.hidden=true;document.body.style.overflow='';btn.setAttribute('aria-expanded','false');
   window.scrollTo(0,scrollAvant);btn.focus({preventScroll:true});
  }
  btn.addEventListener('click',()=>ouvrir(true));
  vue.querySelectorAll('.retour-passes').forEach(r=>r.addEventListener('click',()=>{
   if(pousse){pousse=false;history.back()}else{fermer();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  }));
  window.addEventListener('popstate',()=>{if(!vue.hidden){pousse=false;fermer()}});
  if(location.hash===libellePasses.hash||location.hash==='#tournois-passes')ouvrir(false);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',afficherTournois);
 else afficherTournois();
})();


/* Boutons toujours en haut de la page (Ben, 28 déc. 2026, v114) :
   navigation, onglets principaux et sous-onglets sont regroupés dans une
   barre collante juste sous le bandeau logo/sponsor et le bouton direct,
   avant l'encart favori, le prochain tournoi, la tuile des passés et tout
   le contenu. Elle reste visible pendant le défilement. */
(function(){
 function placerBoutonsEnHaut(){
  const header=document.querySelector('header');
  const main=document.querySelector('main');
  if(!header||!main||document.querySelector('.barre-boutons-haut'))return;
  const bar=document.createElement('div');
  bar.className='barre-boutons-haut';
  bar.setAttribute('aria-label','Boutons de navigation et onglets');
  header.parentNode.insertBefore(bar,header.nextSibling);
  /* Bouton direct juste sous le bandeau, avant les boutons */
  const dz=document.querySelector('.direct-zone');
  if(dz)bar.parentNode.insertBefore(dz,bar);
  const navSport=document.querySelector('.nav-sport');
  if(navSport)bar.appendChild(navSport);
  const arena=document.querySelector('.arena3');
  if(arena){arena.hidden=false;bar.appendChild(arena)}
  /* Sous-onglets : ceux de la compétition principale suivent sa vue,
     ceux des Archives JO restent toujours visibles en haut */
  document.querySelectorAll('.arena-sous').forEach(sous=>{
   bar.appendChild(sous);
   const vue=document.getElementById('arena-vue-'+(sous.dataset.vueSous||'principal'));
   if(vue&&sous.querySelector('[data-vue],button')){
    const sync=()=>{sous.hidden=vue.hidden};
    sync();
    if(window.MutationObserver)new MutationObserver(sync).observe(vue,{attributes:true,attributeFilter:['hidden']});
    document.addEventListener('click',()=>setTimeout(sync,0),true);
   }
  });
  const retour=document.querySelector('.retour-regions');
  if(retour)bar.appendChild(retour);
  if(!bar.children.length){bar.remove();return}
  /* scroll-padding-top = hauteur reelle de la barre collante, suivie
     quand elle change (sous-onglets, Toutes regions, police agrandie) :
     aucun haut de carte ne passe plus dessous (Ben, 31 dec. 2026). */
  majScrollPadding();
  if(window.ResizeObserver)new ResizeObserver(majScrollPadding).observe(bar);
  window.addEventListener('resize',majScrollPadding);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',placerBoutonsEnHaut);
 else placerBoutonsEnHaut();
 window.addEventListener('load',placerBoutonsEnHaut);
})();

/* Coordonnées des clubs sur les pages sport (Ben, 29 déc. 2026) : le fichier
   coordonnees-clubs.js est chargé après l'affichage, puis chaque ligne de
   tableau / élément de liste dont le texte est exactement le nom d'un club
   relevé reçoit un dépliable « Coordonnées » (adresse, téléphone à toucher
   pour appeler, e-mail, président, site officiel). Aucun club sans relevé
   n'est modifié sur ces pages ; la recherche par ville dit « non relevées ». */
(function(){
 var fichier=(location.pathname.split('/').pop()||'').replace(/-regional\.html$/,'').replace(/\.html$/,'');
 if(!fichier||fichier==='index'||fichier==='direct'||fichier.indexOf('coupe')===0||fichier.indexOf('jeux')===0)return;
 function normC(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
 function escC(x){return String(x||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 /* Stades connus et verifies (Ben, 29 dec. 2026) : lien Google Maps sur le
    stade quand il est connu, sinon sur l'adresse relevee du club, sinon
    recherche nom + ville. Jamais de coordonnees inventees. */
 var STADES_CONNUS={'rugby|irlande':'Aviva Stadium, Dublin','rugby|france':'Stade de France, Saint-Denis','rugby|angleterre':'Twickenham Stadium, London','rugby|ecosse':'Murrayfield Stadium, Edinburgh','rugby|pays de galles':'Principality Stadium, Cardiff','rugby|italie':'Stadio Olimpico, Rome','foot|losc lille':'Decathlon Arena - Stade Pierre-Mauroy, Villeneuve-d\u2019Ascq','rugby|r ol c tourquennois':'Stade des Orions, Tourcoing','rugby|roc tourquennois':'Stade des Orions, Tourcoing'};
 function stadeConnu(nomClub){return STADES_CONNUS[fichier+'|'+normC(nomClub)]||''}
 function htmlC(c,nomClub,ville){
  c=c||{};
  var h='<details class="coordonnees-club"><summary><span class="coords-ouvrir">Coordonnées ▾</span><span class="coords-fermer">Réduire les coordonnées ▴</span></summary><div class="coords-contenu">';
  var stade=c.stade||c.lieu||stadeConnu(nomClub);
  if(stade)h+='<p>🏟️ '+escC(stade)+'</p>';
  if(c.a)h+='<p>📍 '+escC(c.a)+'</p>';
  /* Pas de bouton GPS dans les coordonnées (Ben, 29 déc. 2026) :
     uniquement sur la ligne Prochain match, pour s'y rendre. */
  if(c.t)h+='<p><a class="tel-club" href="tel:'+escC(c.th)+'">☎️ Appeler le '+escC(c.t)+'</a></p>';
  if(c.m)h+='<p><a class="mail-club" href="mailto:'+escC(c.m)+'">✉️ '+escC(c.m)+'</a></p>';
  if(c.a||c.t||c.m||c.p||c.s)h+='<p>👤 '+(c.p?escC(c.p):'Président non relevé')+'</p>';
  else h+='<p class="muted">Coordonnées non relevées pour le moment.</p>';
  if(c.s)h+='<p><a class="site-club" href="'+escC(c.s)+'" target="_blank" rel="noopener">🌐 Site officiel du club</a></p>';
  if(nomClub){var cible=(location.pathname.split('/').pop()||'index.html')+'#club='+encodeURIComponent(nomClub)+'&type=regional';h+='<p><a class="raccourci-club" href="raccourci.html?nom='+encodeURIComponent(nomClub)+'&sport='+encodeURIComponent(fichier)+'&url='+encodeURIComponent(cible)+(logoPour(nomClub)?'&logo='+encodeURIComponent(logoPour(nomClub)):'')+'">📱 Ajouter ce club à l’écran d’accueil</a></p>'}
  return h+'</div></details>';
 }
 function logoPour(nom){
   var logos=window.KAYA_LOGOS||{};
   var sansPar=String(nom||'').replace(/\s*\([^)]*\)\s*/g,' ').trim();
   var alias={'pau':'section paloise pau','lille':'losc lille','section paloise':'section paloise pau','roc tourquennois':'r ol c tourquennois','tourcoing':'r ol c tourquennois'};
   return logos[fichier+'|'+normC(nom)]||logos[fichier+'|'+normC(sansPar)]||(alias[normC(nom)]?logos[fichier+'|'+alias[normC(nom)]]:'')||(alias[normC(sansPar)]?logos[fichier+'|'+alias[normC(sansPar)]]:'')||'';
  }
 function boutonRaccourci(nomClub){
   var cible=(location.pathname.split('/').pop()||'index.html')+'#club='+encodeURIComponent(nomClub)+'&type=regional';
   var logo=logoPour(nomClub);
   var quoi=(fichier==='f1'||fichier==='motogp')?'cette écurie':'ce club';
   return '<p><a class="raccourci-club" href="raccourci.html?nom='+encodeURIComponent(nomClub)+'&sport='+encodeURIComponent(fichier)+'&url='+encodeURIComponent(cible)+(logo?'&logo='+encodeURIComponent(logo):'')+'">📱 Ajouter '+quoi+' à l’écran d’accueil</a></p>';
  }
 document.addEventListener('toggle',function(e){var d=e.target;if(d&&d.classList&&d.classList.contains('coordonnees-club')){var z=d.closest('.encart-fav-coords');if(z&&z.dataset.club){window.__coordsEncartOuvertes=window.__coordsEncartOuvertes||{};window.__coordsEncartOuvertes[z.dataset.club]=d.open}}},true);
  /* Tap ouvre, tap referme, toujours (Ben, 29 dec. 2026) : bascule explicite
     du summary, insensible aux re-rendus et aux autres gestionnaires. */
  document.addEventListener('click',function(e){
   var sum=e.target.closest?e.target.closest('details.coordonnees-club > summary'):null;
   if(!sum)return;
   var d=sum.parentElement;
   e.preventDefault();e.stopPropagation();
   d.open=!d.open;
  });
  /* Retour a fermees a l'arrivee sur une page/onglet (Ben, 29 dec. 2026) */
  function fermerCoordonnees(){window.__coordsEncartOuvertes={};setTimeout(function(){document.querySelectorAll('details.coordonnees-club[open]').forEach(function(d){d.open=false});window.__coordsEncartOuvertes={}},0)}
  document.addEventListener('kaya-vue',fermerCoordonnees);
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.arena-sous button,.onglet'))fermerCoordonnees()},true);
 /* Bouton Coordonnees sur la meme ligne que le nom de l'equipe
    (Ben, 29 dec. 2026, 15 h 06) : nom a gauche (tronque proprement
    si besoin, nom entier en title), bouton compact a droite, zone
    tactile 48 px, contenu deploye en pleine largeur sous la ligne.
    details en display:contents : le summary est l'element flex de
    droite, .coords-contenu passe a la ligne suivante quand ouvert. */
 function alignerCoordonnees(el){
  var det=el.querySelector(':scope > details.coordonnees-club, :scope > .ligne-nom-coords > details.coordonnees-club');
  if(!det)return;
  /* Idempotent (Ben, 29 déc. 2026 : « le logo du club clignote sans
     s'arreter ») : ne déplacer un noeud que s'il n'est pas déjà à sa
     place. Déplacer le logo à chaque passage réveillait
     l'observateur de mutations, qui relançait le passage en boucle
     et faisait clignoter le logo. */
  function deplacer(parent,noeud,ref){
   if(noeud.parentNode===parent&&noeud.nextSibling===ref)return;
   parent.insertBefore(noeud,ref);
  }
  var ligne=el.querySelector(':scope > .ligne-nom-coords');
  if(!ligne){ligne=document.createElement('span');ligne.className='ligne-nom-coords';el.insertBefore(ligne,el.firstChild)}
  Array.prototype.slice.call(el.childNodes).forEach(function(n){if(n!==ligne)deplacer(ligne,n,det.parentNode===ligne?det:null)});
  if(det.parentNode!==ligne)ligne.appendChild(det);
  var nom=ligne.querySelector(':scope > .nom-equipe-coords');
  if(!nom){nom=document.createElement('span');nom.className='nom-equipe-coords';ligne.insertBefore(nom,det)}
  Array.prototype.slice.call(ligne.childNodes).forEach(function(n){
   if(n===nom||n===det)return;
   if(n.nodeType===1&&(n.classList.contains('logo-club')||n.classList.contains('drapeau-pays')||n.classList.contains('drapeau-neutre')||n.classList.contains('initiales-club')||n.classList.contains('logo-fav-slot')))return;
   nom.appendChild(n);
  });
  /* Visuels avant le nom, ordre stable : ne rien deplacer si tous
     sont deja avant le nom. Deplacer chacun juste avant le nom a
     chaque passage faisait osciller logo et drapeau quand les deux
     sont presents, d'ou le clignotement signale par Ben le 29 dec.
     2026 a 15 h 26 (« drapeu clignote encore »). */
  var visuels=Array.prototype.slice.call(ligne.querySelectorAll(':scope > img.logo-club, :scope > img.drapeau-pays, :scope > .drapeau-neutre, :scope > .initiales-club, :scope > .logo-fav-slot'));
  var enfants=Array.prototype.slice.call(ligne.childNodes);
  if(!visuels.every(function(v){return enfants.indexOf(v)<enfants.indexOf(nom)})){
   visuels.forEach(function(v){ligne.insertBefore(v,nom)});
  }
  deplacer(ligne,det,null);
  var t=nom.textContent.trim().replace(/\s+/g,' ');if(t&&nom.title!==t)nom.title=t;
 }
 function remplirEncarts(){
   var coords=window.KAYA_COORDS||{};
   document.querySelectorAll('.encart-fav-coords').forEach(function(zone){
    var nom=zone.dataset.club||'';
    var sansPar=nom.replace(/\s*\([^)]*\)\s*/g,' ').trim();
    var c=coords[fichier+'|'+normC(nom)]||coords[fichier+'|'+normC(sansPar)];
    if(!c){var alias={'pau':'section paloise pau','lille':'losc lille','section paloise':'section paloise pau'};if(alias[normC(nom)])c=coords[fichier+'|'+alias[normC(nom)]]}
    var logo=logoPour(nom);
    var signature=nom+'|'+(c?c.a:'')+'|'+logo;
    if(zone.dataset.signature===signature&&zone.children.length)return;
    zone.dataset.signature=signature;
    var etatOuvert=(window.__coordsEncartOuvertes||{})[nom];
    zone.innerHTML=((c||stadeConnu(nom))?htmlC(c,nom):(fichier==='f1'||fichier==='motogp')?boutonRaccourci(nom):'<details class="coordonnees-club"><summary><span class="coords-ouvrir">Coordonnées ▾</span><span class="coords-fermer">Réduire les coordonnées ▴</span></summary><div class="coords-contenu"><p class="muted">Coordonnées non relevées pour le moment.</p>'+boutonRaccourci(nom)+'</div></details>');
    var d=zone.querySelector('details.coordonnees-club');if(d)d.open=(etatOuvert===true); /* fermees par defaut, ouverture seulement au tap (Ben, 29 dec. 2026) ; etat choisi respecte malgre le re-rendu de l'encart */
    /* Bouton sur la meme ligne que le nom du favori (Ben, 29 dec. 2026) */
    var blocFav=zone.closest('.encart-fav-bloc');var hFav=blocFav&&blocFav.querySelector('.encart-fav-nom');
    if(hFav&&d&&zone.parentNode!==hFav){
     hFav.classList.add('ligne-nom-coords');
     var nomFav=hFav.querySelector(':scope > .nom-equipe-coords');
     if(!nomFav){nomFav=document.createElement('span');nomFav.className='nom-equipe-coords';hFav.appendChild(nomFav)}
     Array.prototype.slice.call(hFav.childNodes).forEach(function(n){
      if(n===nomFav||n===zone)return;
      if(n.nodeType===1&&n.classList.contains('logo-fav-slot'))return;
      nomFav.appendChild(n);
     });
     var slotFav=hFav.querySelector(':scope > .logo-fav-slot');if(slotFav)hFav.insertBefore(slotFav,nomFav);
     var tFav=nomFav.textContent.trim().replace(/\s+/g,' ');if(tFav)nomFav.title=tFav;
     hFav.appendChild(zone);
    }
   });
  }
 function visuelClub(nom,grand){
  var logo=logoPour(nom);
  if(logo)return '<img class="logo-club'+(grand?' logo-club-grand':' logo-club-petit')+'" src="'+escC(logo)+'" alt="Logo '+escC(nom)+'" loading="lazy" onerror="this.remove()">';
  var drap=window.KAYA_DRAPEAUX||{};
  var propre=String(nom||'').replace(/\s*\([^)]*\)\s*/g,' ').trim();
  var code=drap[nom]||drap[propre];
  var pays=nom;
  if(!code){var connu=(window.KAYA_NOMS_ARCHIVES||{})[nom]||(window.KAYA_NOMS_ARCHIVES||{})[propre];
   if(connu){code=connu[0];pays=connu[1]}}
  if(code)return '<img class="drapeau-pays drapeau-fav" src="https://flagcdn.com/w80/'+escC(code)+'.png" alt="Drapeau '+escC(pays)+'" title="'+escC(pays)+'" loading="lazy" onerror="this.onerror=null;this.outerHTML=\'<span class=&quot;drapeau-neutre drapeau-fav&quot; title=&quot;'+escC(pays)+'\">🏳️</span>\'">';
  /* Bulles orange supprimees partout (Ben, 31 dec. 2026) : sans logo
     ni drapeau, aucun visuel de remplacement, le nom suffit. */
  return '';
 }
 function remplirSlots(){
  document.querySelectorAll('[data-logo-club]').forEach(function(slot){
   var nom=slot.dataset.logoClub||'';
   var signature=nom+'|'+logoPour(nom)+'|'+(window.KAYA_DRAPEAUX?'d':'');
   if(slot.dataset.logoRempli===signature)return;
   slot.dataset.logoRempli=signature;
   slot.innerHTML=visuelClub(nom,slot.classList.contains('logo-fav-slot'));
  });
 }
 /* Bouton GPS uniquement sur la ligne Prochain match de l'encart
    favori (Ben, 29 déc. 2026 : « le bouton gps doit etre uniquement
    sur la ligne prochain match pour pouvoir s'y rendre ») : itinéraire
    vers le stade du prochain match, lieu connu d'abord, sinon adresse
    relevée du club recevant, sinon nom du club recevant. Jamais dans
    les coordonnées, les classements ni les résultats passés, aucun
    doublon, idempotent pour ne pas faire clignoter la page. */
 function poserGpsProchain(){
  document.querySelectorAll('a.maps-club').forEach(function(a){
   if(!a.closest('.gps-prochain')){var p=a.closest('p');(p||a).remove()}
  });
  var coords=window.KAYA_COORDS||{};
  document.querySelectorAll('.encart-favori .encart-fav-titre').forEach(function(titre){
   if(!/prochain/i.test(titre.textContent))return;
   var ligne=titre.nextElementSibling;
   if(!ligne||!ligne.classList.contains('row'))return;
   var texte=ligne.textContent.replace(/\s+/g,' ').trim();
   var lieu=((texte.match(/📍\s*([^·]+)/)||[])[1]||'').replace(/\s*(lun|mar|mer|jeu|ven|sam|dim)\..*$/,'').trim();
   var equipes=ligne.querySelectorAll('.match-equipe');
   var recevant=equipes.length?equipes[0].textContent.replace(/\s+/g,' ').trim():'';
   if(!recevant){
    var m=texte.match(/^(.{2,60}?)\s*[–—-]\s*/);
    recevant=m?m[1].replace(/^[^A-Za-zÀ-ÿ]+/,'').trim():'';
   }
   recevant=recevant.replace(/\s*\([^)]*\)\s*$/,'').trim();
   var alias={'pau':'section paloise pau','lille':'losc lille','section paloise':'section paloise pau','roc tourquennois':'r ol c tourquennois'};
   var c=coords[fichier+'|'+normC(recevant)]||(alias[normC(recevant)]?coords[fichier+'|'+alias[normC(recevant)]]:null);
   var requete=(lieu&&lieu.trim())||(c&&(c.stade||c.lieu))||stadeConnu(recevant)||(c&&c.a)||recevant;
   if(!requete)return;
   var href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(requete);
   var suivant=ligne.nextElementSibling;
   var existant=null;
   while(suivant&&(suivant.classList.contains('calzone')||suivant.classList.contains('gps-prochain'))){
    if(suivant.classList.contains('gps-prochain'))existant=suivant;
    suivant=suivant.nextElementSibling;
   }
   if(existant){
    var lien=existant.querySelector('a.maps-club');
    if(lien&&lien.href===href)return;
    existant.remove();
   }
   var p=document.createElement('p');p.className='gps-prochain';
   p.innerHTML='<a class="maps-club" href="'+escC(href)+'" target="_blank" rel="noopener">🧭 Itinéraire GPS vers le stade</a>';
   var apres=ligne.nextElementSibling;
   if(apres&&apres.classList.contains('calzone'))apres.after(p);else ligne.after(p);
  });
 }
 /* Plus de bouton Coordonnées dans les classements (Ben, 29 déc. 2026
    à 15 h 42 : « Retirer les coordonnées de cette vue », classement
    Régionale 2 rugby). Coordonnées conservées dans l'encart favori et
    la recherche accueil, sur la même ligne que le nom. Lignes de
    classement compactes : rang, logo/drapeau, nom, J, V-N-D, Pts,
    favori surligné. */
 function dansClassement(el){
  if(!el||!el.closest)return false;
  if(el.closest('.classement-final'))return true;
  var table=el.closest('table');
  if(table){
   var entetes=Array.prototype.map.call(table.querySelectorAll('th'),function(th){return th.textContent.trim()});
   if(entetes.indexOf('Rang')>=0)return true;
  }
  var section=el.closest('section,.card');
  if(section){
   var titre=section.querySelector('h2,h3');
   if(titre&&/classement/i.test(titre.textContent)&&el.closest('.row'))return true;
  }
  return false;
 }
 function poser(){
  var coords=window.KAYA_COORDS||{};
  poserGpsProchain();
  document.querySelectorAll('details.coordonnees-club').forEach(function(d){
   if(!d.closest('.encart-fav-coords')&&dansClassement(d))d.remove();
  });
  /* Bulles orange supprimees partout (Ben, 31 dec. 2026) : aucune
     pastille d'initiales, classements et favoris compris. Le
     surlignage de la ligne favorite, lui, reste. */
  document.querySelectorAll('.initiales-club,.initiales-club-favori').forEach(function(p){p.remove()});
  remplirEncarts();
  remplirSlots();
  document.querySelectorAll('td,li,.match-equipe').forEach(function(el){if(!dansClassement(el)&&el.querySelector('details.coordonnees-club'))alignerCoordonnees(el)});
  document.querySelectorAll((fichier==='f1'||fichier==='motogp')?'td,li,.row > span:first-child':'td,li').forEach(function(el){
   if(el.closest('.tournois-ordre'))return;
   if(el.dataset.traitementFait)return;
   var clone=el.cloneNode(true);
   clone.querySelectorAll('details.coordonnees-club,img.logo-club,.initiales-club,img.drapeau-pays,button,a').forEach(function(x){x.remove()});
   var texte=clone.textContent.trim().replace(/\s+/g,' ').replace(/^\d+\.\s*/,'');
   if(!texte||texte.length>80)return;
   var c=coords[fichier+'|'+normC(texte)];
   var logo=logoPour(texte);
   /* Cellule du nom (lettres), jamais les cellules chiffres de la
      ligne favorite (rang, J, V-N-D, Pts). */
   var estNom=/[A-Za-z\u00C0-\u00FF]{2,}/.test(texte)&&!/^(nord|sud|est|ouest|domicile|exterieur|extérieur)$/i.test(texte);
   /* Premiere cellule nom de la ligne favorite, pas les autres
      cellules texte (hemisphere, ville...). */
   var premiereCelluleNom=false;
   if(estNom&&el.tagName==='TD'&&el.parentElement){
    var cellules=el.parentElement.querySelectorAll('td');
    for(var ci=0;ci<cellules.length;ci++){
     var tc=cellules[ci].textContent.trim().replace(/\s+/g,' ');
     if(/[A-Za-z\u00C0-\u00FF]{2,}/.test(tc)&&!/^(nord|sud|est|ouest|domicile|exterieur|extérieur)$/i.test(tc)){premiereCelluleNom=(cellules[ci]===el);break}
    }
   }
   var estPays=false;
   if(window.KAYA_DRAPEAUX){var nomsPays=Object.keys(window.KAYA_DRAPEAUX);for(var pi=0;pi<nomsPays.length;pi++){if(normC(nomsPays[pi])===normC(texte)){estPays=true;break}}}
   var estFavori=estNom&&premiereCelluleNom&&!estPays&&el.parentElement.classList.contains('hl');
   if(!c&&!logo&&!estFavori&&!stadeConnu(texte))return;
   /* Logo pose meme si les coordonnees sont arrivees avant le
      fichier des logos. Sans logo : rien, plus de bulle orange
      d'initiales sur la ligne favorite (Ben, 31 dec. 2026). */
   if(logo&&!el.querySelector('img.logo-club')){
    el.insertAdjacentHTML('afterbegin','<img class="logo-club logo-club-petit" src="'+escC(logo)+'" alt="" loading="lazy" onerror="this.remove()">');
   }
   if(!dansClassement(el)&&(c||stadeConnu(texte))&&!el.querySelector('details.coordonnees-club'))el.insertAdjacentHTML('beforeend',htmlC(c,texte));
   if(!dansClassement(el)&&el.querySelector('details.coordonnees-club'))alignerCoordonnees(el);
   if(window.KAYA_LOGOS&&window.KAYA_COORDS)el.dataset.traitementFait='1';
  });
 }
 var minuteur=null;
 function planifier(){clearTimeout(minuteur);minuteur=setTimeout(poser,250)}
 function charger(){
  if(window.KAYA_COORDS){poser();if(window.MutationObserver)new MutationObserver(planifier).observe(document.body,{childList:true,subtree:true});return}
  var s=document.createElement('script');
  s.src='coordonnees-clubs.js?v=194';var s2=document.createElement('script');s2.src='logos-clubs.js?v=194';s2.onload=poser;document.head.appendChild(s2);
  s.onload=function(){poser();if(window.MutationObserver)new MutationObserver(planifier).observe(document.body,{childList:true,subtree:true})};
  document.head.appendChild(s);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',charger);
 else charger();
})();

/* Drapeaux des equipes nationales et des archives (Ben, 29 decembre 2026) :
   drapeau du pays a cote du nom de chaque selection nationale affichee
   (cellule exacte, ligne de match « Pays – Pays », encart favori) et dans
   les archives de tous les sports : podiums JO et tableau des medailles
   (code CIO/FIFA entre parentheses), resultats de la France, finales et
   champions quand le pays est connu (nom du pays, athlete ou club releve
   dans drapeaux.js). Images flagcdn legeres, chargement paresseux ;
   Angleterre, Ecosse, pays de Galles et Irlande du Nord ont leurs
   drapeaux propres ; representation neutre ou entite historique sans
   drapeau actuel (ROC, AIN, URSS...) : badge neutre, jamais de faux
   drapeau. Pas de pastille initiales orange quand un drapeau est affiche. */
(function(){
 function normD(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()}
 var parNom=null;
 function table(){
  if(parNom)return parNom;parNom={};
  var d=window.KAYA_DRAPEAUX||{};
  Object.keys(d).forEach(function(nom){parNom[normD(nom)]={nom:nom,code:d[nom]}});
  return parNom;
 }
 var codesEnEchec={};
 function imgDrapeau(code,nom,classe){
  /* Echec de chargement stable (Ben, 29 dec. 2026 : « drapeu
     clignote encore ») : avant, onerror retirait l'image, la
     mutation relancait la pose 250 ms plus tard, la nouvelle
     image echouait a son tour, sans fin. Maintenant un code en
     echec donne un badge neutre stable, pose une seule fois. */
  if(codesEnEchec[code])return badgeNeutre(nom,classe);
  var img=document.createElement('img');
  img.className='drapeau-pays'+(classe?' '+classe:'');img.src='https://flagcdn.com/w80/'+code+'.png';
  img.alt='Drapeau '+nom;img.title=nom;img.loading='lazy';img.width=24;img.height=18;
  img.onerror=function(){
   codesEnEchec[code]=true;
   if(img.parentNode)img.parentNode.replaceChild(badgeNeutre(nom,classe),img);
  };
  return img;
 }
 function badgeNeutre(nom,classe){
  var span=document.createElement('span');
  span.className='drapeau-neutre'+(classe?' '+classe:'');
  span.textContent='🏳️';span.title=nom+' (représentation neutre)';
  span.setAttribute('aria-label',nom+', représentation neutre');
  return span;
 }
 function visuelPays(entree,classe){ /* entree = [code drapeau ou null, nom] */
  return entree[0]?imgDrapeau(entree[0],entree[1],classe):badgeNeutre(entree[1],classe);
 }
 function retirerPastille(noeud){
  var zone=noeud.parentElement&&noeud.parentElement.closest?noeud.parentElement.closest('td,li,.row'):null;
  if(zone){var p=zone.querySelector('.initiales-club');if(p)p.remove()}
 }
 function dejaDrapeauAvant(noeud){
  var prec=noeud.previousSibling;
  return !!(prec&&prec.nodeType===1&&(prec.classList.contains('drapeau-pays')||prec.classList.contains('drapeau-neutre')));
 }
 function poserExact(el){
  if(el.dataset.drapeauPose)return;
  if(el.closest('select,option,script,style,.nav-sport'))return;
  if(el.querySelector('img.drapeau-pays,img.logo-club'))return;
  var cloneTexte=el.cloneNode(true);
  cloneTexte.querySelectorAll('details,.initiales-club').forEach(function(x){x.remove()});
  var texte=cloneTexte.textContent.trim().replace(/\s+/g,' ').replace(/[.:]+$/,'');
  var entree=table()[normD(texte)];
  if(!entree)return;
  el.dataset.drapeauPose='1';
  var pastille=el.querySelector('.initiales-club');if(pastille)pastille.remove(); /* drapeau present : pastille initiales inutile (Ben, 29 dec. 2026) */
  el.insertBefore(imgDrapeau(entree.code,entree.nom),el.firstChild);
 }
 function poserMatch(el){
  if(el.dataset.drapeauxPose)return;
  if(el.querySelector('img.drapeau-pays,.drapeau-neutre'))return; /* deja pose par le scan archives */
  var texte=el.textContent||'';
  var morceaux=texte.split(/\s+[–—-]\s+/);
  if(morceaux.length<2)return;
  var trouves=morceaux.map(function(m){
   var propre=m.replace(/^[^A-Za-zÀ-ÿ]+/,'').replace(/\s+\d+.*$/,'').trim();
   return table()[normD(propre)]||null;
  });
  if(trouves.filter(Boolean).length<2)return;
  el.dataset.drapeauxPose='1';
  /* insere un drapeau avant chaque nom de pays dans les noeuds texte */
  var noms=Object.keys(window.KAYA_DRAPEAUX||{}).sort(function(a,b){return b.length-a.length});
  var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  var noeuds=[];while(walker.nextNode())noeuds.push(walker.currentNode);
  noeuds.forEach(function(noeud){
   var t=noeud.nodeValue;
   for(var i=0;i<noms.length;i++){
    var nom=noms[i],idx=t.indexOf(nom);
    if(idx<0)continue;
    var avant=t.slice(0,idx),apres=t.slice(idx);
    if(avant&&/[A-Za-zÀ-ÿ]/.test(avant.slice(-1)))continue;
    var parent=noeud.parentNode;if(!parent)break;
    if(avant)parent.insertBefore(document.createTextNode(avant),noeud);
    parent.insertBefore(imgDrapeau(window.KAYA_DRAPEAUX[nom],nom),noeud);
    noeud.nodeValue=apres;
    break;
   }
  });
 }
 /* Archives : code CIO/FIFA entre parentheses, ex. « Benjamin Karl (AUT) »,
    tableau des medailles « Norvege (NOR) ». Drapeau juste avant le code,
    donc a cote du nom ; ROC/AIN/historique : badge neutre honnete. */
 function poserCodes(){
  var codes=window.KAYA_CODES_PAYS||{};
  if(!Object.keys(codes).length)return;
  var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var noeuds=[];while(walker.nextNode())noeuds.push(walker.currentNode);
  noeuds.forEach(function(noeud){
   var parent=noeud.parentElement;
   if(!parent||parent.closest('select,option,script,style,.nav-sport,a,button,summary'))return;
   var t=noeud.nodeValue,offset=0;
   while(offset<t.length){
    var m=/\(([A-Z]{3})\)/.exec(t.slice(offset));
    if(!m)break;
    var idx=offset+m.index,entree=codes[m[1]];
    if(!entree){offset=idx+m[0].length;continue}
    if(idx===0&&dejaDrapeauAvant(noeud)){offset=idx+m[0].length;continue}
    if(idx===0&&parent.previousSibling&&parent.previousSibling.nodeType===1&&
       (parent.previousSibling.classList.contains('drapeau-pays')||parent.previousSibling.classList.contains('drapeau-neutre'))){
     offset=idx+m[0].length;continue;
    }
    var avant=t.slice(0,idx),apres=t.slice(idx);
    var par=noeud.parentNode;if(!par)break;
    if(avant)par.insertBefore(document.createTextNode(avant),noeud);
    par.insertBefore(visuelPays(entree,'drapeau-code'),noeud);
    retirerPastille(noeud);
    noeud.nodeValue=apres;t=apres;offset=m[0].length;
   }
  });
 }
 /* Archives : nom du pays, athlete ou club dont le pays est connu, dans le
    texte des sections archives et des vues passees. Un drapeau avant
    chaque occurrence ; « Coupe de France », « Stade de France »... exclus
    (precede de de/du/des), resumes exclus (emoji deja present). */
 var entreesArchives=null;
 function tableArchives(){
  if(entreesArchives)return entreesArchives;
  entreesArchives=[];
  var d=window.KAYA_DRAPEAUX||{};
  Object.keys(d).forEach(function(nom){
   if(nom.length<3)return;
   entreesArchives.push({nom:nom,entree:[d[nom],nom],pays:true});
  });
  var n=window.KAYA_NOMS_ARCHIVES||{};
  Object.keys(n).forEach(function(nom){
   entreesArchives.push({nom:nom,entree:n[nom],pays:false});
  });
  entreesArchives.sort(function(a,b){return b.nom.length-a.nom.length});
  return entreesArchives;
 }
 function estLettre(c){return !!c&&/[A-Za-zÀ-ÿ0-9]/.test(c)}
 function poserNomsArchives(){
  var entrees=tableArchives();
  if(!entrees.length)return;
  document.querySelectorAll('.archives-sport,#detail-edition,.tournoi-passe,.classement-final,.resultat-epreuve').forEach(function(racine){
   var walker=document.createTreeWalker(racine,NodeFilter.SHOW_TEXT);
   var noeuds=[];while(walker.nextNode())noeuds.push(walker.currentNode);
   noeuds.forEach(function(noeud){
    var parent=noeud.parentElement;
    if(!parent||parent.closest('select,option,script,style,.nav-sport,a,button,summary,.drapeau-neutre'))return;
    var t=noeud.nodeValue,offset=0;
    while(offset<t.length){
     var meilleur=null;
     for(var i=0;i<entrees.length;i++){
      var e=entrees[i],idx=t.indexOf(e.nom,offset);
      if(idx<0)continue;
      if(estLettre(t.charAt(idx-1))||estLettre(t.charAt(idx+e.nom.length)))continue;
      if(e.pays&&/(?:^|\s)(?:de|du|des|d['’])\s*$/i.test(t.slice(0,idx)))continue;
      if(idx===0&&dejaDrapeauAvant(noeud))continue;
      if(!meilleur||idx<meilleur.idx||(idx===meilleur.idx&&e.nom.length>meilleur.e.nom.length))meilleur={e:e,idx:idx};
     }
     if(!meilleur)break;
     var avant=t.slice(0,meilleur.idx),apres=t.slice(meilleur.idx);
     var par=noeud.parentNode;if(!par)break;
     if(avant)par.insertBefore(document.createTextNode(avant),noeud);
     par.insertBefore(visuelPays(meilleur.e.entree),noeud);
     retirerPastille(noeud);
     noeud.nodeValue=apres;t=apres;offset=meilleur.e.nom.length;
    }
   });
  });
 }
 /* Podiums francais des archives JO : drapeau francais devant chaque nom. */
 function poserFranceArchives(){
  document.querySelectorAll('#detail-edition details .row').forEach(function(ligne){
   var spans=ligne.querySelectorAll(':scope > span');
   var cible=spans[spans.length-1];
   if(!cible||cible.querySelector('img.drapeau-pays,.drapeau-neutre'))return;
   cible.insertBefore(imgDrapeau('fr','France'),cible.firstChild);
  });
 }
 /* Emoji drapeau des resumes archives (🇫🇷 Ligue 1, 🇺🇸 NBA, 🇪🇺 Europe)
    remplace par l'image du drapeau, meme code couleur partout. */
 function poserEmojiDrapeaux(){
  document.querySelectorAll('.archives-sport summary,#detail-edition p').forEach(function(el){
   var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   var noeuds=[];while(walker.nextNode())noeuds.push(walker.currentNode);
   noeuds.forEach(function(noeud){
    var t=noeud.nodeValue;
    var m=/([\uD83C][\uDDE6-\uDDFF])([\uD83C][\uDDE6-\uDDFF])/.exec(t);
    if(!m)return;
    var code=(String.fromCharCode(97+m[1].charCodeAt(1)-0xDDE6)+String.fromCharCode(97+m[2].charCodeAt(1)-0xDDE6));
    var nom=code==='eu'?'Europe':code.toUpperCase();
    var avant=t.slice(0,m.index),apres=t.slice(m.index+m[0].length);
    var par=noeud.parentNode;if(!par)return;
    if(avant)par.insertBefore(document.createTextNode(avant),noeud);
    par.insertBefore(imgDrapeau(code,nom),noeud);
    noeud.nodeValue=apres;
   });
  });
 }
 /* Drapeau du pays a la place des bulles orange (Ben, 31 dec. 2026) :
    pilote, sportif ou club dont la nationalite est connue, dans les
    classements, les lignes de resultats et l'encart favori. Jamais en
    plus d'un logo dans la meme cellule, jamais de faux drapeau pour
    les neutres (badge neutre), aucun doublon si deja pose. */
 function poserNomsConnus(){
  var n=window.KAYA_NOMS_ARCHIVES||{};
  var noms=Object.keys(n).sort(function(a,b){return b.length-a.length});
  if(!noms.length)return;
  document.querySelectorAll('td,li,.row,.match-equipe,.encart-fav-nom').forEach(function(racine){
   if(racine.closest('.archives-sport,#detail-edition'))return; /* deja fait par poserNomsArchives */
   var walker=document.createTreeWalker(racine,NodeFilter.SHOW_TEXT);
   var noeuds=[];while(walker.nextNode())noeuds.push(walker.currentNode);
   noeuds.forEach(function(noeud){
    var parent=noeud.parentElement;
    if(!parent||parent.closest('select,option,script,style,.nav-sport,a,button,summary,.drapeau-neutre,.badge'))return;
    var cellule=parent.closest('td,li,.match-equipe');
    if(cellule&&cellule.querySelector('img.logo-club'))return; /* logo deja la : pas de drapeau en plus */
    var t=noeud.nodeValue,offset=0;
    while(offset<t.length){
     var meilleur=null;
     for(var i=0;i<noms.length;i++){
      var nom=noms[i],idx=t.indexOf(nom,offset);
      if(idx<0)continue;
      if(estLettre(t.charAt(idx-1))||estLettre(t.charAt(idx+nom.length)))continue;
      if(idx===0&&dejaDrapeauAvant(noeud))continue;
      if(!meilleur||idx<meilleur.idx||(idx===meilleur.idx&&nom.length>meilleur.nom.length))meilleur={nom:nom,idx:idx};
     }
     if(!meilleur)break;
     var avant=t.slice(0,meilleur.idx),apres=t.slice(meilleur.idx);
     var par=noeud.parentNode;if(!par)break;
     if(avant)par.insertBefore(document.createTextNode(avant),noeud);
     par.insertBefore(visuelPays(n[meilleur.nom]),noeud);
     retirerPastille(noeud);
     noeud.nodeValue=apres;t=apres;offset=meilleur.nom.length;
    }
   });
  });
 }
 function poser(){
  if(!window.KAYA_DRAPEAUX)return;
  poserEmojiDrapeaux();
  poserCodes();
  poserNomsArchives();
  poserNomsConnus();
  poserFranceArchives();
  document.querySelectorAll('td,li,b,strong,h2,h3,.encart-fav-nom,.resultat-club b,.match-equipe').forEach(poserExact);
  document.querySelectorAll('.row,.resultat-club,p,li,td').forEach(poserMatch);
 }
 var minuteur=null;
 function planifier(){clearTimeout(minuteur);minuteur=setTimeout(poser,250)}
 function charger(){
  if(window.KAYA_DRAPEAUX){poser();if(window.MutationObserver)new MutationObserver(planifier).observe(document.body,{childList:true,subtree:true});return}
  var s=document.createElement('script');s.src='drapeaux.js?v=194';
  s.onload=function(){poser();if(window.MutationObserver)new MutationObserver(planifier).observe(document.body,{childList:true,subtree:true})};
  document.head.appendChild(s);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',charger);
 else charger();
})();

/* Kaya Sports installable (PWA) : service worker reseau d'abord + bouton d'installation */
(function(){
 if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
   navigator.serviceWorker.register('sw.js?v=194').catch(function(){});
  });
 }
 var invite=null;
 window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();invite=e;
 });
 window.addEventListener('appinstalled',function(){
  invite=null;
  var zone=document.getElementById('install-pwa');
  if(zone)zone.hidden=true;
 });
 function installee(){
  return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;
 }
 function instructions(){
  var ua=navigator.userAgent||'';
  if(/iPhone|iPad|iPod/i.test(ua)){
   return '<p><b>Sur iPhone / iPad (Safari) :</b></p><ol><li>Touche le bouton <b>Partager</b> en bas de Safari.</li><li>Choisis <b>« Sur l’écran d’accueil »</b>.</li><li>Touche <b>Ajouter</b> : l’icône Kaya Sports arrive sur ton écran d’accueil.</li></ol>';
  }
  return '<p><b>Sur Android (Chrome ou Brave) :</b></p><ol><li>Touche le menu <b>⋮</b> du navigateur, en haut à droite.</li><li>Choisis <b>« Ajouter à l’écran d’accueil »</b> ou <b>« Installer l’application »</b>.</li><li>Confirme : l’icône Kaya Sports arrive sur ton écran d’accueil.</li></ol><p class="muted">Si le menu ne propose ni l’un ni l’autre, recharge la page une fois, puis réessaie.</p>';
 }
 function poser(){
  var zone=document.getElementById('install-pwa');
  var bouton=document.getElementById('bouton-installer');
  if(!zone||!bouton)return;
  if(installee()){zone.hidden=true;return}
  bouton.addEventListener('click',function(){
   var aide=document.getElementById('install-instructions');
   if(invite){
    var p=invite;invite=null;
    p.prompt();
    if(p.userChoice)p.userChoice.then(function(choix){
     if(choix&&choix.outcome==='accepted'){zone.hidden=true}
     else if(aide){aide.innerHTML=instructions();aide.hidden=false}
    }).catch(function(){if(aide){aide.innerHTML=instructions();aide.hidden=false}});
   }else if(aide){
    aide.innerHTML=instructions();aide.hidden=false;
   }
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poser);
 else poser();
})();

/* Raccourci ecran d'accueil par sport et par club */
(function(){
 var SPORTS={'nba':'Basket','rugby':'Rugby','foot':'Foot','f1':'Formule 1','motogp':'MotoGP','tennis':'Tennis','volley':'Volley','handball':'Handball','cyclisme':'Cyclisme','water-polo':'Water-polo','boxe':'Boxe','lutte':'Lutte','mma':'MMA','arts-martiaux':'Arts martiaux','athletisme':'Athlétisme','coupe-du-monde':'Coupe du monde','coupe-europe':"Coupe d'Europe",'jeux-olympiques':'Jeux olympiques'};
 function page(){return (location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')}
 function poserSport(){
  var slug=page().replace(/-regional$/,'');
  var nom=SPORTS[slug];if(!nom)return;
  if(document.querySelector('.raccourci-sport'))return;
  var nav=document.querySelector('.nav-sport,header nav,header');
  if(!nav)return;
  var p=document.createElement('p');p.className='raccourci-sport';
  var a=document.createElement('a');a.className='raccourci-lien';
  a.href='raccourci-'+slug+'.html';
  a.textContent='📱 Ajouter '+nom+' à l’écran d’accueil';
  p.appendChild(a);
  if(nav.parentNode)nav.parentNode.insertBefore(p,nav.nextSibling);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poserSport);
 else poserSport();
})();

/* --- Présentation simplifiée (Ben, 29 déc. 2026 : « trop d'informations
   sur chaque sport, il faut simplifier ») ---
   Essentiel visible d'emblée : onglets, encart favori, prochain
   match/combat/course, classement, programme. Le détail reste là,
   rangé derrière un tap : blocs secondaires repliés, listes longues
   plafonnées avec bouton « Voir tout ». Aucune information perdue. */
(function(){
 const SECONDAIRES=/tous les résultats|historique|archives|records|palmarès|billetterie|français en vue|classement des joueurs|statistiques|compositions|événements datés/i;
 let enCours=false;
 function replierSecondaires(racine){
  racine.querySelectorAll('main section.card').forEach(carte=>{
   if(carte.dataset.simplifie||carte.classList.contains('fav')||carte.classList.contains('tournois-ordre'))return;
   const h=carte.querySelector(':scope > h2');
   if(!h||!SECONDAIRES.test(h.textContent))return;
   const reste=[...carte.childNodes].filter(n=>n!==h);
   if(!reste.length)return;
   const det=document.createElement('details');det.className='bloc-detail';
   const sum=document.createElement('summary');sum.textContent='Voir le détail ▾';det.addEventListener('toggle',()=>{sum.textContent=det.open?'Réduire le détail ▴':'Voir le détail ▾'});
   det.appendChild(sum);
   reste.forEach(n=>det.appendChild(n));
   carte.appendChild(det);carte.dataset.simplifie='1';
  });
 }
 function plafonnerListes(racine){
  const parents=new Set();
  racine.querySelectorAll('main .row').forEach(r=>{
   if(r.closest('.tournois-ordre,#section-favoris,.resultats-ville-grille,.encart-favori,details.bloc-detail'))return;
   if(r.parentElement)parents.add(r.parentElement);
  });
  /* Anti-doublon (Ben, 29 déc. 2026 : « veille toujours de ne pas
     faire de bouton en double ») : les parents portant déjà un bouton
     « Voir tout » sont aussi revisités, pour retirer tout doublon. */
  racine.querySelectorAll('main button.voir-tout').forEach(b=>{
   if(b.parentElement)parents.add(b.parentElement);
  });
  parents.forEach(parent=>{
   const lignes=[...parent.children].filter(el=>el.classList&&el.classList.contains('row'));
   const boutons=[...parent.children].filter(el=>el.classList&&el.classList.contains('voir-tout'));
   if(lignes.length<=8){
    boutons.forEach(b=>b.remove());
    lignes.forEach(r=>r.classList.remove('ligne-plafond'));
    delete parent.dataset.plafond;
    return;
   }
   const signature=lignes.length+'|'+(lignes[0].textContent||'').slice(0,40);
   const extras=lignes.slice(8);
   /* Même liste déjà plafonnée : le bouton a pu déménager avec les
      lignes quand un bloc Prochains/Derniers les a enveloppées, le
      marqueur restant sur l'ancien parent. On garde UN seul bouton,
      on retire les doublons, on resynchronise son libellé. */
   if(boutons.length&&boutons[0]._cibles&&extras.every(r=>boutons[0]._cibles.includes(r))){
    boutons.slice(1).forEach(b=>b.remove());
    parent.dataset.plafond=signature;
    const btn=boutons[0];
    const ouvert=!extras[0].classList.contains('ligne-plafond');
    btn.dataset.ouvert=ouvert?'1':'';
    const libelle=ouvert?'Réduire ▴':'Voir tout ('+lignes.length+') ▾';
    if(btn.textContent!==libelle)btn.textContent=libelle;
    if(btn.parentNode!==parent||btn.nextSibling!==null)parent.appendChild(btn);
    return;
   }
   /* Liste nouvelle ou re-rendue : anciens boutons retirés avant d'en
      poser un seul, sinon ils s'empilent à chaque re-rendu. */
   boutons.forEach(b=>b.remove());
   parent.dataset.plafond=signature;
   lignes.forEach(r=>r.classList.remove('ligne-plafond'));
   const cibles=[];
   extras.forEach(r=>{cibles.push(r);
    const suiv=r.nextElementSibling;
    if(suiv&&suiv.classList&&suiv.classList.contains('calzone'))cibles.push(suiv);});
   cibles.forEach(el=>el.classList.add('ligne-plafond'));
   const btn=document.createElement('button');
   btn.type='button';btn.className='voir-tout';
   btn.dataset.plafondSignature=signature;btn._cibles=cibles;
   const maj=ouvert=>{btn.textContent=ouvert?'Réduire ▴':'Voir tout ('+lignes.length+') ▾'};
   maj(false);
   btn.addEventListener('click',()=>{
    const ouvert=btn.dataset.ouvert==='1';
    cibles.forEach(el=>el.classList.toggle('ligne-plafond',ouvert));
    btn.dataset.ouvert=ouvert?'':'1';maj(!ouvert);
   });
   parent.appendChild(btn);
  });
 }
 function simplifier(){
  if(enCours||!document.body)return;enCours=true;
  try{replierSecondaires(document);plafonnerListes(document)}finally{enCours=false}
 }
 let minuteur=null;
 function demarrer(){
  simplifier();
  if(window.MutationObserver)new MutationObserver(()=>{
   if(enCours)return;clearTimeout(minuteur);minuteur=setTimeout(simplifier,250);
  }).observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
 else demarrer();
})();

/* --- Coupes intégrées dans chaque sport (Ben, 29 déc. 2026) ---
   Plus de tuile Coupes séparée : chaque coupe/championnat vit dans la
   page de son sport, dans le bon onglet, avec le nom officiel adapté
   (Coupe du monde, Championnats du monde pour l'athlétisme, le judo,
   le cyclisme…, Tournoi des 6 Nations, Ligue des champions…) et les
   équipes/sélections correspondantes quand elles sont relevées. */
(function(){
 const SUPPLEMENT=[
  {fichier:'arts-martiaux.html',vue:'france',titre:'Championnats du monde seniors de judo 2027',date:'2027-06-07',heure:'',lieu:'Astana, Kazakhstan',detail:'7-14 juin 2027 · individuels et équipes mixtes · équipe de France de judo · 📺 RMC Sport (à reconfirmer)'},
  {fichier:'arts-martiaux.html',vue:'france',titre:'Championnats d’Europe seniors de karaté 2027',date:'2027-03-24',heure:'',lieu:'Palais des Sports de Marseille',detail:'24-28 mars 2027 · équipe de France de karaté · 📺 chaîne non annoncée'}
 ];
 function nomAdapte(titre){
  if(/championnats du monde/i.test(titre))return 'Championnats du monde';
  if(/championnat du monde/i.test(titre))return 'Championnat du monde';
  if(/coupe du monde/i.test(titre))return 'Coupe du monde';
  if(/6 nations/i.test(titre))return 'Tournoi des 6 Nations';
  if(/ligue des champions/i.test(titre))return 'Ligue des champions';
  if(/champions cup/i.test(titre))return 'Champions Cup';
  if(/euroleague/i.test(titre))return 'EuroLeague';
  if(/champions league/i.test(titre))return 'Champions League';
  if(/coupe davis/i.test(titre))return 'Coupe Davis';
  if(/championnats d.europe/i.test(titre))return 'Championnats d’Europe';
  if(/euro/i.test(titre))return 'Euro';
  if(/grand prix/i.test(titre))return 'Grand Prix';
  return titre;
 }
 function ligneCoupe(it){
  const ev={uid:'coupe-'+calSlug(it.titre+'-'+it.date)+'@pages-sport.ben',titre:it.titre,
   dureeMin:180,description:it.titre+(it.detail?'\n'+it.detail:'')+'\nSource : Kaya Sports, données du 27 décembre 2026. Un report ultérieur ne mettra pas l’événement à jour tout seul.',lieu:it.lieu||''};
  if(it.heure)ev.debut=parisVersUTC(it.date,it.heure);else{ev.jourEntier=it.date;ev.debutSeul=!/finale/i.test(it.titre)}
  const quand=fmtISO(it.date)+(it.heure?' · '+esc(it.heure):' · heure non relevée');
  return '<div class="row"><span><b>'+esc(it.titre)+'</b>'+(it.detail?'<br><span class="muted">'+esc(it.detail)+'</span>':'')+
   (it.lieu&&it.lieu!=='—'?'<br><span class="muted">📍 '+esc(it.lieu)+'</span>':'')+'</span><span class="muted">'+quand+'</span></div>'+calBouton(ev);
 }
 function poser(){
  const fichier=(location.pathname.split('/').pop()||'index.html').replace('-regional.html','.html');
  if(fichier==='index.html'||fichier.startsWith('coupe-')||fichier.startsWith('raccourci'))return;
  const items=Object.values(typeof ARENA_COUPES!=='undefined'?ARENA_COUPES:{}).concat(SUPPLEMENT)
   .filter(it=>it.fichier===fichier&&it.date>='2026-12-29')
   .sort((a,b)=>a.date.localeCompare(b.date));
  if(!items.length)return;
  const parVue={};
  items.forEach(it=>{(parVue[it.vue||'france']=parVue[it.vue||'france']||[]).push(it)});
  Object.entries(parVue).forEach(([vue,liste])=>{
   const cont=document.getElementById('arena-vue-'+vue)||document.querySelector('main');
   if(!cont||cont.querySelector('.bloc-coupes-integrees[data-vue="'+vue+'"]'))return;
   const noms=[...new Set(liste.map(it=>nomAdapte(it.titre)))];
   const sec=document.createElement('section');
   sec.className='card bloc-coupes-integrees';sec.dataset.vue=vue;
   sec.innerHTML='<h2>🏆 '+esc(noms.join(' · '))+'</h2>'+liste.map(ligneCoupe).join('');
   cont.appendChild(sec);
  });
  if(fichier==='foot.html')poserCompetitionsFoot();
 }
 /* Foot détaillé par type de compétition (Ben, 29 déc. 2026), avec les
     équipes correspondantes relevées ; rien d'inventé, le non-suivi est dit. */
 function poserCompetitionsFoot(){
  const cont=document.getElementById('arena-vue-principal')||document.querySelector('main');
  if(!cont||cont.querySelector('.bloc-competitions-foot'))return;
  const evLDC={uid:'foot-ligue-des-champions-finale-2027@pages-sport.ben',titre:'Ligue des champions, finale',jourEntier:'2027-06-05',
   description:'Clubs français engagés : Paris Saint-Germain, RC Lens, LOSC Lille\n📺 Canal+, finale aussi sur M6\nSource : Kaya Sports, données du 27 décembre 2026.',lieu:'Estadio Metropolitano, Madrid'};
  const sec=document.createElement('section');
  sec.className='card bloc-competitions-foot';
  sec.innerHTML='<h2>⚽ Compétitions foot, par type</h2>'
   +'<h3>Championnats</h3>'
   +'<div class="row"><span><b>Ligue 1</b><br><span class="muted">Équipes, classement et prochains matchs dans cet onglet, ci-dessus.</span></span></div>'
   +'<div class="row"><span><b>Ligue 2 · Ligue 3 · National 1 · National 2</b><br><span class="muted">Équipes, classements et programmes dans l’onglet National.</span></span></div>'
   +'<div class="row"><span><b>Régional 1 · Régional 2 · Régional 3 · District</b><br><span class="muted">Équipes et classements par région dans l’onglet Régional, district quand il est relevé.</span></span></div>'
   +'<h3>Coupes nationales</h3>'
   +'<div class="row"><span><b>Coupe de France</b><br><span class="muted">📺 beIN SPORTS · tableau et prochains matchs non suivis dans Kaya Sports pour le moment.</span></span></div>'
   +'<div class="row"><span><b>Coupe Gambardella</b><br><span class="muted">Non suivie dans Kaya Sports pour le moment.</span></span></div>'
   +'<h3>Coupes d’Europe</h3>'
   +'<div class="row"><span><b>Ligue des champions</b><br><span class="muted">Clubs français engagés : Paris Saint-Germain, RC Lens, LOSC Lille · finale le 5 juin 2027 à Madrid · 📺 Canal+, finale aussi sur M6</span></span><span class="muted">'+fmtISO('2027-06-05')+'</span></div>'+calBouton(evLDC)
   +'<div class="row"><span><b>Ligue Europa · Ligue Conférence</b><br><span class="muted">Clubs français et prochains matchs non relevés dans Kaya Sports pour le moment.</span></span></div>'
   +'<h3>Équipe de France</h3>'
   +'<div class="row"><span><b>Coupe du monde féminine 2027</b><br><span class="muted">France qualifiée, groupe F : Islande, Cameroun, Jamaïque · détail dans l’onglet Équipe de France.</span></span></div>'
   +'<div class="row"><span><b>Coupe du monde masculine 2030 · Euro masculin 2028</b><br><span class="muted">Détail dans l’onglet Équipe de France.</span></span></div>'
   +'<div class="row"><span><b>Ligue des nations · éliminatoires</b><br><span class="muted">Prochains rendez-vous non relevés dans Kaya Sports pour le moment.</span></span></div>';
  cont.appendChild(sec);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(poser,350));
 else setTimeout(poser,350);
})();

/* Archives visibles par sport (Ben, 29 dec. 2026) : bouton « Archives »
   au meme endroit sur chaque page sport, dans la barre de navigation a
   cote du choix du sport, ouvrant archives.html sur le sport de la page.
   Sur l'accueil, aucun acces archives (Ben, 29 dec. 2026 a 14 h 01 :
   « L'acces aux archives doit etre uniquement dans chaque sport ») :
   ni gros bouton, ni lien sous les tuiles, favoris compris. */
(function(){
 var fichier=(location.pathname.split('/').pop()||'index.html');
 var IDS={'nba.html':'basket','rugby.html':'rugby','foot.html':'foot','f1.html':'f1','motogp.html':'motogp','tennis.html':'tennis','volley.html':'volley','handball.html':'handball','cyclisme.html':'cyclisme','water-polo.html':'water-polo','boxe.html':'boxe','lutte.html':'lutte','mma.html':'mma','arts-martiaux.html':'arts-martiaux','athletisme.html':'athletisme','jeux-olympiques.html':'jeux-olympiques','jeux-olympiques-archives.html':'jeux-olympiques'};
 function poser(){
  if(document.querySelector('.btn-archives'))return;
  if(fichier==='index.html'||fichier==='')return;
  var base=fichier.replace('-regional.html','.html');
  var id=IDS[base];if(!id)return;
  var nav=document.querySelector('.nav-sport');if(!nav)return;
  var a=document.createElement('a');
  a.className='btn-archives';
  a.href=(id==='jeux-olympiques'?'jeux-olympiques-archives.html?v=194':'archives.html?v=194#'+id);
  a.textContent='🗄️ Archives';
  a.setAttribute('aria-label','Archives de ce sport');
  nav.appendChild(a);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poser);
 else poser();
 window.addEventListener('load',poser);
 /* Tap archives garanti (Ben, 29 dec. 2026) : si un autre gestionnaire
    bloque le lien, on navigue quand meme vers les archives. */
 document.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('a.btn-archives'):null;
  if(!a)return;
  var href=a.getAttribute('href');
  setTimeout(function(){if(location.href.indexOf('archives.html')<0)location.href=href},60);
 },true);
})();

/* Prochains / derniers bien distincts (Ben, 29 dec. 2026, capture Bleus
   basket) : deux blocs visuellement differents partout, fonds et icones
   distincts, titres marques, ordre constant prochains d'abord puis
   derniers resultats. Vocabulaire conserve : matchs, combats, courses,
   epreuves, Grand Prix. Les scores et badges VICTOIRE/DEFAITE/NUL des
   resultats, la chaine et le bouton calendrier des prochains restent. */
(function(){
 function normBloc(x){return String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()}
 function typeTitre(texte){
  var t=normBloc(texte).replace(/^[^\p{L}\p{N}]+/u,'');
  if(/passes|archives/.test(t))return null;
  if(/^(prochain|prochaine|prochains|prochaines)\b/.test(t)||/· prochains?\b/.test(t)||/^calendrier 2027\b/.test(t)||/calendrier complet des journees restantes/.test(t))return 'prochains';
  if(/^(dernier|derniere|derniers|dernieres)\b/.test(t)||/resultats recents/.test(t)||/^tous les resultats\b/.test(t)||/^resultats 2026\b/.test(t)||/^en direct et resultats\b/.test(t))return 'derniers';
  return null;
 }
 function estTitre(el){return el&&(el.tagName==='H2'||el.tagName==='H3'||el.classList.contains('encart-fav-titre'))}
 function marquer(titre,type){
  titre.classList.add(type==='prochains'?'titre-prochains':'titre-derniers');
  if(/^\s*(⏭️|🏁)/.test(titre.textContent||''))titre.classList.add('sans-icone-bloc');
 }
 function blocPour(titre,type){
  var parent=titre.parentElement;if(!parent)return null;
  if(parent.classList.contains('bloc-prochains')||parent.classList.contains('bloc-derniers')){marquer(titre,type);return parent}
  /* Carte dont le titre principal dit prochains/derniers : toute la carte. */
  if(titre.tagName==='H2'&&parent.tagName==='SECTION'&&parent.classList.contains('card')){
   var internes=[].slice.call(parent.querySelectorAll(':scope > h3, :scope > p.encart-fav-titre'));
   var oppose=internes.some(function(h){var x=typeTitre(h.textContent);return x&&x!==type});
   if(!oppose){parent.classList.add(type==='prochains'?'bloc-prochains':'bloc-derniers');marquer(titre,type);return parent}
  }
  /* Sinon : envelopper le titre et ce qui le suit jusqu'au titre suivant. */
  var bloc=document.createElement('div');
  bloc.className=type==='prochains'?'bloc-prochains':'bloc-derniers';
  parent.insertBefore(bloc,titre);
  var noeud=titre;
  while(noeud){
   var suivant=noeud.nextSibling;
   bloc.appendChild(noeud);
   if(!suivant)break;
   if(suivant.nodeType===1&&(estTitre(suivant)||suivant.tagName==='SECTION'||suivant.classList.contains('bloc-prochains')||suivant.classList.contains('bloc-derniers')))break;
   noeud=suivant;
  }
  marquer(titre,type);
  return bloc;
 }
 function ordonner(racine){
  /* Paires voisines seulement : prochains juste avant derniers, sans
     casser l'appariement quand plusieurs competitions se suivent. */
  var blocs=[].slice.call(racine.querySelectorAll('.bloc-derniers'));
  blocs.forEach(function(dernier){
   var parent=dernier.parentElement;if(!parent)return;
   var noeud=dernier.nextElementSibling,saute=0;
   while(noeud&&saute<3&&!noeud.classList.contains('bloc-prochains')&&
     (noeud.classList.contains('info-ligne')||(noeud.tagName==='P'&&noeud.classList.contains('muted')))){
    noeud=noeud.nextElementSibling;saute++;
   }
   if(noeud&&noeud.classList.contains('bloc-prochains')&&noeud.parentElement===parent)
    parent.insertBefore(noeud,dernier);
  });
 }
 var enCours=false;
 function appliquer(racine){
  if(enCours||!racine||!racine.querySelectorAll)return;
  enCours=true;
  try{
   var titres=[].slice.call(racine.querySelectorAll('h2,h3,p.encart-fav-titre'));
   titres.forEach(function(titre){
    if(titre.closest('.tournois-ordre,.vue-passes,.archives-sport,nav,summary'))return;
    var type=typeTitre(titre.textContent);if(!type)return;
    blocPour(titre,type);
   });
   ordonner(racine);
  }finally{enCours=false}
 }
 function demarrer(){
  appliquer(document.body);
  var minuteur=null;
  new MutationObserver(function(){
   if(enCours)return;
   clearTimeout(minuteur);
   minuteur=setTimeout(function(){appliquer(document.body)},60);
  }).observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
 else demarrer();
})();


/* Couleurs sur les resultats des archives et des vues passees (Ben,
   29 dec. 2026, capture archives basket Coupe de France en texte blanc :
   « tu dois aussi mettre les couleurs pour les resultats »). Meme regle
   que les pages sport : score du vainqueur en vert (.win), du perdant en
   rouge (.loss), nul en orange (.draw), noms lisibles. Champion et
   vainqueur d'un combat en vert, battu en rouge. Les dates en intervalle
   (27-28 decembre) et les annees (2026-2027) ne sont pas des scores. */
(function(){
 var MOIS='janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre';
 var RE_SCORE=new RegExp('(?<![\\d-])(\\d{1,3})(?!\\d)\\s*[-\\u2013]\\s*(\\d{1,3})(?![\\d-])(?!\\s*(?:'+MOIS+')\\b)','g');
 function classe(a,b){return a>b?'win':a<b?'loss':'draw'}
 function span(cls,texte){var s=document.createElement('b');s.className=cls;s.textContent=texte;return s}
 function remplacer(noeud,morceaux){
  var frag=document.createDocumentFragment();
  morceaux.forEach(function(m){frag.appendChild(typeof m==='string'?document.createTextNode(m):m)});
  noeud.parentNode.replaceChild(frag,noeud);
 }
 function colorierNoms(noeud){
  var t=noeud.nodeValue,m;
  m=t.match(/^(.*?Champion[^:]*: )([^,]+)(.*)$/);
  if(m){remplacer(noeud,[m[1],span('win',m[2]),m[3]]);return true}
  m=t.match(/^([^,]{2,60}?) bat ([^,]{2,60}?)(?= par |,|$)(.*)$/);
  if(m){remplacer(noeud,[span('win',m[1]),' bat ',span('loss',m[2]),m[3]]);return true}
  return false;
 }
 function colorierScores(noeud,pointsVerts){
  var t=noeud.nodeValue,morceaux=[],dernier=0,m,change=false;
  RE_SCORE.lastIndex=0;
  while((m=RE_SCORE.exec(t))){
   morceaux.push(t.slice(dernier,m.index));
   var a=parseInt(m[1],10),b=parseInt(m[2],10);
   morceaux.push(span(classe(a,b),m[1]),' - ',span(classe(b,a),m[2]));
   dernier=m.index+m[0].length;change=true;
  }
  if(change){morceaux.push(t.slice(dernier));remplacer(noeud,morceaux);return true}
  if(pointsVerts){
   m=t.match(/^(.*?)(\d+)( points.*)$/);
   if(m){remplacer(noeud,[m[1],span('win',m[2]),m[3]]);return true}
  }
  return false;
 }
 function noeudsTexte(li){
  var out=[],marche=document.createTreeWalker(li,NodeFilter.SHOW_TEXT);
  while(marche.nextNode()){
   var n=marche.currentNode,p=n.parentElement;
   if(p&&p.closest('a,.win,.loss,.draw,summary,script,style'))continue;
   out.push(n);
  }
  return out;
 }
 function colorierLi(li){
  if(li.dataset.colorie)return;li.dataset.colorie='1';
  var premierFinal=li.parentElement&&li.parentElement.classList.contains('classement-final')&&li===li.parentElement.firstElementChild;
  var champion=/Champion/.test(li.textContent);
  noeudsTexte(li).forEach(function(n){if(n.parentNode)colorierNoms(n)});
  noeudsTexte(li).forEach(function(n){if(n.parentNode)colorierScores(n,premierFinal||champion)});
 }
 function appliquer(racine){
  (racine||document).querySelectorAll('.passes-liste li,.classement-final li,.tournoi-passe li,.archives-sport li').forEach(colorierLi);
 }
 function demarrer(){
  appliquer(document);
  var minuteur=null;
  new MutationObserver(function(){
   clearTimeout(minuteur);
   minuteur=setTimeout(function(){appliquer(document)},80);
  }).observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
 else demarrer();
})();


/* Presentation inspiree Flashscore, sans paris, visuel colore conserve
   (Ben, 29 dec. 2026 : « concerve mon visuel colore et applique mon
   choix », les 3 idees) :
   1. lignes de match compactes, heure a gauche, equipes au centre,
      score aligne a droite, logos/drapeaux et codes couleurs conserves
      (vert vainqueur, rouge perdant, orange nul, prochains bleu,
      derniers violet), bouton calendrier compact inchange ;
   2. barre de dates horizontale sur les pages sport, hier,
      aujourd'hui, demain et jours suivants quand les donnees existent,
      un tap filtre les matchs du jour, etat honnete si aucun match ;
   3. favoris epingles en haut de l'accueil, compacts (index.html +
      style.css), choix du visiteur conserve. */
(function(){
 var MOIS={janvier:0,janv:0,fevrier:1,fevr:1,mars:2,avril:3,avr:3,mai:4,juin:5,juillet:6,juil:6,aout:7,septembre:8,sept:8,octobre:9,oct:9,novembre:10,nov:10,decembre:11,dec:11};
 function sansAccents(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
 function isoDe(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function aujourdHuiParis(){
  var p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  return p;
 }
 function parseDate(texte){
  var t=sansAccents(texte),m;
  m=t.match(/(20\d{2})-(\d{2})-(\d{2})/);
  if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=t.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  m=t.match(/\b(\d{1,2})(?:er)?\s+(janvier|janv|fevrier|fevr|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)\.?(?:\s+(20\d{2}))?/);
  if(!m)return null;
  var jour=+m[1],mois=MOIS[m[2]];
  if(m[3])return m[3]+'-'+String(mois+1).padStart(2,'0')+'-'+String(jour).padStart(2,'0');
  var auj=new Date(aujourdHuiParis()+'T12:00:00');
  var candidat=new Date(auj.getFullYear(),mois,jour,12);
  var diff=(candidat-auj)/864e5;
  if(diff>240)candidat=new Date(auj.getFullYear()-1,mois,jour,12);
  else if(diff<-240)candidat=new Date(auj.getFullYear()+1,mois,jour,12);
  return isoDe(candidat);
 }
 function heureDe(texte){
  /* Pas de \b final : le lieu colle a l'heure dans textContent
     (« 15h00Hippodrome des Flandres », <br> sans espace) faisait
     perdre l'heure du prochain match du ROC (Ben, 30 dec. 2026 :
     « dans rugby il y a les dates mais pas les heures ! »). */
  var t=String(texte||''),m=t.match(/\b(\d{1,2})\s*[h:]\s*(\d{2})(?!\d)/);
  if(m)return (+m[1])+' h '+m[2];
  m=t.match(/\b(\d{1,2})\s*h(?![a-z\u00e0-\u00ff0-9])/i);
  return m?(+m[1])+' h 00':null;
 }
 function etiquetteDate(iso){
  var d=new Date(iso+'T12:00:00');
  return new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short'}).format(d).replace(/\./g,'');
 }
 function compacterLigne(row){
  if(row.dataset.compact)return;
  if(row.closest('.archives-sport,.resultat-epreuve,.classement-final,#section-favoris,.recherche-accueil,select'))return;
  var spans=row.querySelectorAll(':scope > span');
  if(spans.length<1)return;
  var premier=spans[0];
  var muted=null;
  for(var i=spans.length-1;i>=1;i--){if(spans[i].classList.contains('muted')){muted=spans[i];break}}
  var textePremier=premier.textContent||'';
  if(!/\s[–—-]\s/.test(textePremier))return;
  var quandTexte=muted?muted.textContent:'';
  var iso=parseDate(quandTexte)||parseDate(row.textContent);
  if(iso)row.dataset.jour=iso;
  var html=premier.innerHTML;
  var badge='';
  html=html.replace(/<b class="[^"]*badge[^"]*">.*?<\/b>/,function(b){badge=b;return ''});
  var morceaux=html.split(/<br\s*\/?>/i);
  var principal=morceaux[0].trim();
  var sous=morceaux.slice(1).join('<br>').trim();
  if(muted){
   var q=muted.innerHTML.split(/<br\s*\/?>/i);
   if(q.length>1)sous=(sous?sous+'<br>':'')+'<span class="muted">'+q.slice(1).join('<br>')+'</span>';
  }
  var equipeA=null,equipeB=null,scoreA='',scoreB='';
  var m=principal.match(/^([\s\S]*?)\s*<b class="(win|loss|draw)">(\d+)<\/b>\s*[–—-]\s*<b class="(win|loss|draw)">(\d+)<\/b>\s*([\s\S]*)$/);
  if(m){equipeA=m[1];scoreA='<b class="'+m[2]+'">'+m[3]+'</b>';scoreB='<b class="'+m[4]+'">'+m[5]+'</b>';equipeB=m[6];}
  else{
   m=principal.match(/^([\s\S]*?)\s+(\d{1,3})\s*[–—-]\s*(\d{1,3})\s+([\s\S]*)$/);
   if(m){
    var a=+m[2],b=+m[3];
    equipeA=m[1];equipeB=m[4];
    scoreA='<b class="'+(a>b?'win':a<b?'loss':'draw')+'">'+m[2]+'</b>';
    scoreB='<b class="'+(b>a?'win':b<a?'loss':'draw')+'">'+m[3]+'</b>';
   }else{
    m=principal.match(/^([\s\S]*?)\s+[–—-]\s+([\s\S]*)$/);
    if(!m)return;
    equipeA=m[1];equipeB=m[2];
   }
  }
  equipeA=equipeA.trim();equipeB=equipeB.trim();
  if(!equipeA||!equipeB)return;
  var heure=heureDe(quandTexte)||heureDe(textePremier);
  /* Date toujours a cote de l'heure (Ben, 30 dec. 2026 : « je vois
     l'heure mais pas la date », Foot Regional 3 Poule D) : la date
     relevee dans les donnees, jamais inventee ; inconnue, elle est
     dite honnetement. */
  var etiquette;
  if(/en direct/i.test(quandTexte))etiquette='En direct';
  else if(iso&&heure)etiquette='<span class="match-date">'+etiquetteDate(iso)+'</span><span class="match-h">'+heure+'</span>';
  else if(heure)etiquette='<span class="match-date">date non relevée</span><span class="match-h">'+heure+'</span>';
  else if(iso)etiquette='<span class="match-date">'+etiquetteDate(iso)+'</span><span class="match-h match-nonrelevee">heure non relevée</span>';
  else{
   etiquette='<span class="match-date">date non relevée</span><span class="match-h match-nonrelevee">heure non relevée</span>';
   var reste=quandTexte.trim();
   if(reste)sous='<span class="muted">'+reste.replace(/</g,'&lt;')+'</span>'+(sous?'<br>'+sous:'');
  }
  row.dataset.compact='1';
  row.classList.add('match-compact');
  row.innerHTML='<span class="match-heure">'+etiquette+'</span>'
   +'<span class="match-equipes"><span class="match-equipe">'+equipeA+'</span>'
   +'<span class="match-equipe">'+equipeB+(badge?' '+badge:'')+'</span>'
   +(sous?'<span class="match-sous">'+sous+'</span>':'')+'</span>'
   +'<span class="match-scores">'+(scoreA?'<span>'+scoreA+'</span><span>'+scoreB+'</span>':'')+'</span>';
 }
 /* Barre de dates : pages sport seulement (onglets presents), pas
    l'accueil, pas les archives, pas les raccourcis. */
 var fichier=(location.pathname.split('/').pop()||'index.html').toLowerCase();
 var estPageSport=!/^(index|archives|jeux-olympiques-archives|raccourci|direct)/.test(fichier);
 var jourChoisi='tous',barre=null,msgVide=null;
 function lignesDatees(){
  return Array.prototype.slice.call(document.querySelectorAll('.row[data-jour]'));
 }
 function appliquerFiltre(){
  var visibles=0;
  lignesDatees().forEach(function(row){
   var cache=jourChoisi!=='tous'&&row.dataset.jour!==jourChoisi;
   row.classList.toggle('filtre-date-cache',cache);
   var suivant=row.nextElementSibling;
   while(suivant&&(suivant.classList.contains('calzone')||suivant.classList.contains('compo'))){
    suivant.classList.toggle('filtre-date-cache',cache);
    suivant=suivant.nextElementSibling;
   }
   if(!cache&&row.getClientRects().length)visibles++;
  });
  if(msgVide){
   if(jourChoisi!=='tous'&&visibles===0){
    msgVide.hidden=false;
    msgVide.textContent='Aucun match relevé le '+etiquetteDate(jourChoisi)+' dans cet onglet. Touche « Tous » pour revoir tout le programme et les résultats.';
   }else msgVide.hidden=true;
  }
  if(barre)barre.querySelectorAll('button').forEach(function(b){
   b.classList.toggle('actif',b.dataset.jour===jourChoisi);
   b.setAttribute('aria-pressed',b.dataset.jour===jourChoisi?'true':'false');
  });
 }
 function construireBarre(){
  if(!estPageSport)return;
  var main=document.querySelector('main');
  if(!main)return;
  var auj=aujourdHuiParis();
  var base=new Date(auj+'T12:00:00');
  var jours={};
  [-1,0,1].forEach(function(o){jours[isoDe(new Date(base.getTime()+o*864e5))]=true});
  lignesDatees().forEach(function(row){
   var iso=row.dataset.jour;
   var diff=(new Date(iso+'T12:00:00')-base)/864e5;
   if(diff>=-1&&diff<=14)jours[iso]=true;
  });
  var liste=Object.keys(jours).sort().slice(0,12);
  if(!barre){
   barre=document.createElement('div');
   barre.className='barre-dates';
   barre.setAttribute('role','group');
   barre.setAttribute('aria-label','Filtrer les matchs par date');
   msgVide=document.createElement('p');
   msgVide.className='msg-date-vide';
   msgVide.hidden=true;
   var ancre=main.querySelector('.encart-favori,.card,section');
   if(ancre){main.insertBefore(barre,ancre);main.insertBefore(msgVide,ancre);}
   else{main.appendChild(barre);main.appendChild(msgVide);}
   barre.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('button[data-jour]'):null;
    if(!b)return;
    jourChoisi=b.dataset.jour;
    appliquerFiltre();
   });
  }
  var signature=liste.join(',');
  if(barre.dataset.signature===signature)return;
  barre.dataset.signature=signature;
  var hier=isoDe(new Date(base.getTime()-864e5));
  var demain=isoDe(new Date(base.getTime()+864e5));
  var html='<button type="button" data-jour="tous">Tous</button>';
  liste.forEach(function(iso){
   var libelle=iso===hier?'Hier':iso===auj?"Aujourd'hui":iso===demain?'Demain':etiquetteDate(iso);
   var classe=iso<auj?'date-passee':iso===auj?'date-aujourdhui':'date-future';
   html+='<button type="button" data-jour="'+iso+'" class="'+classe+'">'+libelle+'</button>';
  });
  barre.innerHTML=html;
  appliquerFiltre();
 }
 function appliquer(){
  document.querySelectorAll('.row').forEach(compacterLigne);
  construireBarre();
  if(jourChoisi!=='tous')appliquerFiltre();
 }
 var minuteur=null;
 function planifier(){
  clearTimeout(minuteur);
  /* Laisser les drapeaux/logos se poser (250 ms) avant de compacter,
     pour les conserver dans les lignes. */
  minuteur=setTimeout(appliquer,420);
 }
 function demarrer(){
  planifier();
  if(window.MutationObserver)new MutationObserver(planifier).observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
 else demarrer();
})();

/* Matchs du jour sur l'accueil (Ben, 29 dec. 2026, 15 h 26 :
   « le visuel des jours de match doit s'afficher sur la page
   d'acceuil pour afficher les match du jour tous sport
   confondu ») : bloc apres les favoris epingles, barre de dates
   horizontale Tous / Hier / Aujourd'hui / Demain et jours
   suivants releves, defilable au doigt, lignes compactes heure
   a gauche, sport etiquete, equipes, score a droite en couleur
   (vert vainqueur, rouge perdant, orange nul), logos et
   drapeaux, favoris en premier. Donnees existantes seulement :
   ESPN cote visiteur (rugby Top 14 et 6 Nations, foot Ligue 1,
   basket NBA, tennis ATP/WTA) et Ligue Butagaz handball, comme
   la page des directs ; aucun match invente, couverture ecrite
   dans le bloc. Re-rendu seulement si le contenu change, pour
   ne rien faire clignoter. Aucun pari, aucun bouton en double. */
(function(){
 var fichier=(location.pathname.split('/').pop()||'index.html').toLowerCase();
 if(fichier!=='index.html'&&fichier!=='')return;
 var SOURCES=[
  {sport:'Rugby',emoji:'🏉',competition:'Top 14',page:'rugby.html',path:'rugby/270559',chaineDefaut:'Canal+'},
  {sport:'Rugby',emoji:'🏉',competition:'Tournoi des 6 Nations',page:'rugby.html',path:'rugby/180659',chaineDefaut:'France 2 · France 3'},
  {sport:'Foot',emoji:'⚽',competition:'Ligue 1',page:'foot.html',path:'soccer/fra.1',chaineDefaut:'Ligue 1+'},
  {sport:'Basket',emoji:'🏀',competition:'NBA',page:'nba.html',path:'basketball/nba',chaineDefaut:''}];
 function jourParis(date){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
 }
 function isoPlus(iso,n){
  var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 }
 function etiquette(iso){
  var d=new Date(iso+'T12:00:00');
  return new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short'}).format(d).replace(/\./g,'');
 }
 function norm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
 function favoris(){
  var sports=[],clubs=[];
  try{sports=JSON.parse(localStorage.getItem('sports-favoris-accueil')||'[]')}catch(e){}
  try{clubs=JSON.parse(localStorage.getItem('clubs-favoris-accueil')||'[]')}catch(e){}
  return {sports:Array.isArray(sports)?sports:[],clubs:Array.isArray(clubs)?clubs:[]};
 }
 var SPORT_ID={'Rugby':'rugby','Foot':'foot','Basket':'nba','Tennis':'tennis','Handball':'handball'};
 function rangFavori(m,fav){
  var noms=[norm(m.e1),norm(m.e2)];
  for(var i=0;i<fav.clubs.length;i++){
   var c=norm(fav.clubs[i].nom);
   if(c&&noms.some(function(n){return n===c||n.indexOf(c)>=0||c.indexOf(n)>=0}))return 0;
  }
  if(fav.sports.indexOf(SPORT_ID[m.sport])>=0)return 1;
  return 2;
 }
 async function chargerESPN(src){
  var ev=await scoreboardDays(src.path,[-1,0,1,2]);
  return ev.map(function(e){
   var c=e.competitions[0],live=e.status.type.state==='in',done=e.status.type.completed;
   return {sport:src.sport,emoji:src.emoji,competition:src.competition,page:src.page,date:e.date,
    e1:c.competitors[0].team.displayName,e2:c.competitors[1].team.displayName,
    logo1:(c.competitors[0].team||{}).logo||'',logo2:(c.competitors[1].team||{}).logo||'',
    s1:live||done?c.competitors[0].score:null,s2:live||done?c.competitors[1].score:null,
    chaine:channels(c)||src.chaineDefaut,enCours:live,termine:done,
    detail:live?(e.status.type.shortDetail||'En direct'):''};
  });
 }
 async function chargerTennis(tour){
  var d=await getJSON('https://site.api.espn.com/apis/site/v2/sports/tennis/'+tour+'/scoreboard');
  var out=[];
  (d.events||[]).forEach(function(e){
   (e.groupings||[]).forEach(function(g){
    if(!/Singles/i.test((g.grouping&&g.grouping.displayName)||''))return;
    (g.competitions||[]).forEach(function(comp){
     var noms=comp.competitors.map(function(c){return (c.athlete&&c.athlete.displayName)||''});
     if(noms.length<2||noms.some(function(n){return !n||n==='TBD'}))return;
     var live=comp.status.type.state==='in',done=comp.status.type.completed;
     var sets=function(i){return (comp.competitors[i].linescores||[]).map(function(l){return l.value}).join(' ')};
     out.push({sport:'Tennis',emoji:'🎾',competition:(tour==='atp'?'ATP':'WTA')+' · '+e.name,page:'tennis.html',date:comp.date,
      e1:noms[0],e2:noms[1],logo1:'',logo2:'',
      s1:live||done?sets(0):null,s2:live||done?sets(1):null,
      chaine:channels(comp),enCours:live,termine:done,
      detail:live?(comp.status.type.shortDetail||'En direct'):''});
    });
   });
  });
  return out;
 }
 async function chargerHandball(){
  var r=await fetch('https://ligue-feminine-handball.fr/wp-json/lfh/v1/rencontres?poule_id=98&per_page=200');
  if(!r.ok)throw new Error(r.status);
  var d=await r.json();
  return (d.data||[]).map(function(m){
   var date=m.date.replace(' ','T').replace(/\.\d+$/,'')+'Z';
   var joue=m.equipe1Score!==null&&m.equipe1Score!==undefined;
   return {sport:'Handball',emoji:'🤾',competition:'Ligue Butagaz Énergie',page:'handball.html',date:date,
    e1:m.equipe1.libelle,e2:m.equipe2.libelle,logo1:'',logo2:'',
    s1:joue?m.equipe1Score:null,s2:joue?m.equipe2Score:null,
    chaine:(m.chainesTv||[]).map(function(c){return c.nom.replace(/bein sports/i,'beIN Sports')}).join(' · '),
    enCours:false,termine:joue,detail:''};
  });
 }
 function classesScore(m){
  var a=parseFloat(m.s1),b=parseFloat(m.s2);
  if(isNaN(a)||isNaN(b)||a===b)return ['draw','draw'];
  return a>b?['win','loss']:['loss','win'];
 }
 function ligne(m,auj){
  var iso=jourParis(new Date(m.date));
  var heure='<span class="match-date">'+esc(etiquette(iso))+'</span><span class="match-h">'+esc(m.enCours?'🔴 '+(m.detail||'En direct'):fmtT(new Date(m.date)))+'</span>';
  var cls=classesScore(m);
  var logo=function(src,nom){
   return src?'<img class="logo-club logo-club-petit" src="'+esc(src)+'" alt="" loading="lazy" onerror="this.remove()">':'';
  };
  var badge=m.enCours?' <b class="loss badge">EN DIRECT</b>':(m.termine?' <b class="draw badge">TERMINÉ</b>':'');
  var sous=m.emoji+' '+esc(m.sport)+' · '+esc(m.competition)
   +(m.chaine?'<br><span class="chan">📺 '+esc(m.chaine)+'</span>':'')
   +' <a class="direct-retour" href="'+m.page+'?v=194">Voir le sport →</a>';
  return '<div class="row match-compact" data-jour="'+iso+'" data-compact="1">'
   +'<span class="match-heure">'+heure+'</span>'
   +'<span class="match-equipes"><span class="match-equipe">'+logo(m.logo1,m.e1)+esc(m.e1)+'</span>'
   +'<span class="match-equipe">'+logo(m.logo2,m.e2)+esc(m.e2)+badge+'</span>'
   +'<span class="match-sous">'+sous+'</span></span>'
   +'<span class="match-scores">'+(m.s1!==null&&m.s1!==undefined?'<span><b class="'+cls[0]+'">'+esc(m.s1)+'</b></span><span><b class="'+cls[1]+'">'+esc(m.s2)+'</b></span>':'')
   +'</span></div>';
 }
 var jourChoisi=null,tous=[],section=null,barre=null,zone=null,msg=null,signature='';
 function rendre(){
  if(!section)return;
  var auj=jourParis(new Date());
  if(!jourChoisi)jourChoisi=auj;
  var jours={};jours[isoPlus(auj,-1)]=true;jours[auj]=true;jours[isoPlus(auj,1)]=true;
  tous.forEach(function(m){
   var iso=jourParis(new Date(m.date));
   if(iso>=isoPlus(auj,-1)&&iso<=isoPlus(auj,3))jours[iso]=true;
  });
  var listeJours=Object.keys(jours).sort();
  var fav=favoris();
  var visibles=tous.filter(function(m){
   var iso=jourParis(new Date(m.date));
   if(iso<isoPlus(auj,-1)||iso>isoPlus(auj,3))return false;
   return jourChoisi==='tous'||iso===jourChoisi;
  }).sort(function(a,b){
   return rangFavori(a,fav)-rangFavori(b,fav)
    ||(b.enCours-a.enCours)
    ||a.date.localeCompare(b.date)
    ||a.sport.localeCompare(b.sport);
  });
  var sig=jourChoisi+'|'+listeJours.join(',')+'|'+visibles.map(function(m){return m.date+m.e1+m.e2+m.s1+'-'+m.s2+m.enCours}).join('~');
  if(sig===signature)return;
  signature=sig;
  var hier=isoPlus(auj,-1),demain=isoPlus(auj,1);
  barre.innerHTML='<button type="button" data-jour="tous">Tous</button>'+listeJours.map(function(iso){
   var libelle=iso===hier?'Hier':iso===auj?"Aujourd'hui":iso===demain?'Demain':etiquette(iso);
   var classe=iso<auj?'date-passee':iso===auj?'date-aujourdhui':'date-future';
   return '<button type="button" data-jour="'+iso+'" class="'+classe+'">'+libelle+'</button>';
  }).join('');
  barre.querySelectorAll('button').forEach(function(b){
   var actif=b.dataset.jour===jourChoisi;
   b.classList.toggle('actif',actif);
   b.setAttribute('aria-pressed',actif?'true':'false');
  });
  zone.innerHTML=visibles.map(function(m){return ligne(m,auj)}).join('');
  if(!visibles.length){
   msg.hidden=false;
   msg.textContent=jourChoisi==='tous'
    ?'Aucun match relevé sur ces jours dans les sports couverts.'
    :'Aucun match relevé le '+etiquette(jourChoisi)+' dans les sports couverts. Touche « Tous » pour voir les autres jours.';
  }else msg.hidden=true;
 }
 var chargement=false;
 async function charger(){
  if(chargement)return;chargement=true;
  try{
   var jobs=SOURCES.map(chargerESPN).concat([chargerTennis('atp'),chargerTennis('wta'),chargerHandball()]);
   var res=await Promise.allSettled(jobs);
   var liste=[],ok=0;
   res.forEach(function(r){if(r.status==='fulfilled'){ok++;liste.push.apply(liste,r.value)}});
   tous=liste;
   var note=section.querySelector('.matchs-jour-note');
   if(note)note.textContent=ok===0
    ?'Les sources de scores ne répondent pas pour le moment, réessaie dans un instant.'
    :'Rugby Top 14 et 6 Nations, foot Ligue 1, basket NBA, tennis ATP/WTA et handball Ligue Butagaz, quand les sources répondent. Les autres sports sont dans leurs pages, aucun match inventé.';
   rendre();
  }finally{chargement=false}
 }
 function demarrer(){
  var main=document.querySelector('main');if(!main)return;
  if(document.getElementById('section-matchs-jour'))return;
  section=document.createElement('section');
  section.className='card matchs-jour';section.id='section-matchs-jour';
  section.innerHTML='<h2 class="titre-section-accueil">📅 Matchs du jour, tous sports</h2>'
   +'<div class="barre-dates barre-dates-accueil" role="group" aria-label="Choisir le jour des matchs"></div>'
   +'<p class="msg-date-vide" hidden></p>'
   +'<div class="matchs-jour-liste"><p class="muted">Chargement des matchs…</p></div>'
   +'<p class="muted matchs-jour-note"></p>';
  barre=section.querySelector('.barre-dates');
  zone=section.querySelector('.matchs-jour-liste');
  msg=section.querySelector('.msg-date-vide');
  barre.addEventListener('click',function(e){
   var b=e.target.closest?e.target.closest('button[data-jour]'):null;
   if(!b)return;
   jourChoisi=b.dataset.jour;
   rendre();
  });
  var favorisSection=document.getElementById('section-favoris');
  var intro=main.querySelector('.intro-accueil');
  if(favorisSection&&favorisSection.parentNode===main)favorisSection.after(section);
  else if(intro)intro.after(section);
  else main.insertBefore(section,main.firstChild);
  charger();
  setInterval(function(){
   if(document.hidden)return;
   if(tous.some(function(m){return m.enCours}))charger();
  },60000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);
 else demarrer();
})();
