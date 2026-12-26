const $=id=>document.getElementById(id);
const fmtD=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short'}).format(d);
const fmtT=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}).format(d);
const fmtFull=d=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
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
function matchRow(e,hl,chaine,entourer,favNom){const c=e.competitions[0],done=e.status.type.completed,live=e.status.type.state==='in';
 const scores=c.competitors.map(x=>parseFloat(x.score));
 const t=c.competitors.map((x,i)=>{let cls='';
  if(done&&scores[0]!==scores[1])cls=scores[i]>scores[1-i]?'win':'loss';
  else if(done)cls='draw';
  return `${esc(x.team.displayName)}${done||live?' <b class="'+cls+'">'+esc(x.score)+'</b>':''}`}).join(' – ');
 const when=done?fmtD(new Date(e.date)):(live?'En direct · '+esc(e.status.type.shortDetail||''):fmtD(new Date(e.date))+' · '+fmtT(new Date(e.date)));
 let badge='';favNom=favNom||window.FAV_NOM;if(done&&hl&&favNom){const idx=c.competitors.findIndex(x=>x.team.displayName.includes(favNom)||favNom.includes(x.team.displayName));
 if(idx>=0){const r=scores[idx]>scores[1-idx]?['VICTOIRE','win']:scores[idx]<scores[1-idx]?['DÉFAITE','loss']:['NUL','draw'];
  badge=' <b class="'+r[1]+' badge">'+r[0]+'</b>'}}
 const ch=chaine||channels(c);return `<div class="row${hl?' favrow':''}" ${hl?'style="font-weight:700"':''}><span>${t}${badge}${ch?'<br><span class="chan">📺 '+esc(ch)+'</span>':''}</span><span class="muted">${when}</span></div>${done||live?'<div class="compo"><button class="compobtn" onclick="toggleCompo(this,\''+e.id+'\')">👥 Compositions</button><div class="compozone" hidden></div></div>':''}`}
async function refreshAll(jobs,silencieux){const btn=$('maj');if(!silencieux){btn.disabled=true;btn.textContent='Mise à jour…'}let ok=0;
 const res=await Promise.allSettled(jobs.map(j=>j()));
 res.forEach(r=>{if(r.status==='fulfilled')ok++});
 if(ok>0){$('majdate').textContent='Mis à jour '+fmtFull(new Date())}
 $('msg').textContent=ok===jobs.length?'':(ok>0?'Certaines sections n\'ont pas répondu : leurs dernières données restent affichées.':'Récupération impossible pour le moment, réessaie avec « Mettre à jour ». Les dernières données restent affichées.');
 $('msg').className=ok===jobs.length?'muted':'err';if(!silencieux){btn.disabled=false;btn.textContent='↻ Mettre à jour'}}

function autoRefresh(jobs){setInterval(()=>{if(document.hidden)return;const bientot=window.__prochainMatch&&window.__prochainMatch-Date.now()<600000;if(window.__matchEnCours||bientot)refreshAll(jobs,true)},60000)}
function getFav(cle,defaut){try{return localStorage.getItem(cle)||defaut}catch(e){return defaut}}
function setFav(cle,val){try{localStorage.setItem(cle,val)}catch(e){}}
function remplirChoix(id,equipes,actuelle,auChangement){const s=$(id);if(!s)return;
 s.innerHTML=equipes.map(e=>`<option value="${esc(e[0])}"${e[0]===actuelle?' selected':''}>${esc(e[1])}</option>`).join('');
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
function ligneRegional(m,fav){
 const dom=m[1],ext=m[3],sd=m[2],se=m[4],joue=sd!==null&&sd!==undefined&&sd!=='';
 const cls=(a,b)=>a>b?'win':a<b?'loss':'draw';
 const estFav=dom===fav||ext===fav;
 let badge='';
 if(joue&&estFav){const sf=dom===fav?sd:se,sa=dom===fav?se:sd;const r=sf>sa?['VICTOIRE','win']:sf<sa?['DÉFAITE','loss']:['NUL','draw'];badge=' <b class="'+r[1]+' badge">'+r[0]+'</b>'}
 const score=joue?' <b class="'+cls(sd,se)+'">'+esc(sd)+'</b> – <b class="'+cls(se,sd)+'">'+esc(se)+'</b> ':' – ';
 const quand=fmtISO(m[0])+(m[5]?' · '+esc(m[5]):'');
 return '<div class="row'+(estFav?' favrow':'')+'"'+(estFav?' style="font-weight:700"':'')+'><span>'+esc(dom)+score+esc(ext)+badge+'</span><span class="muted">'+quand+'</span></div>'}
function initRegional(cfg){
 const zone=$(cfg.zone);if(!zone)return;
 const data=cfg.data,poules=data.poules;
 const clePoule=p=>p.niveau+'|'+p.poule;
 let fav=getFav(cfg.favCle,cfg.favDefaut);
 const trouveFav=()=>{for(const p of poules){const c=p.classement.find(r=>r[1]===fav);if(c)return{poule:p,ligne:c}}return null};
 if(!trouveFav())fav=cfg.favDefaut;
 let actuel=(trouveFav()||{poule:poules[0]}).poule;
 const niveaux=[...new Set(poules.map(p=>p.niveau))];
 zone.innerHTML=
  '<section class="card fav"><div class="big" id="'+cfg.zone+'-favtitre"></div>'+
  '<p><label>Mon équipe favorite : <select id="'+cfg.zone+'-choixfav"></select></label></p>'+
  '<p id="'+cfg.zone+'-favclassement"></p><div id="'+cfg.zone+'-favmatchs"></div></section>'+
  '<div class="regchoix"><label>Niveau<br><select id="'+cfg.zone+'-niveau"></select></label>'+
  '<label>Poule<br><select id="'+cfg.zone+'-poule"></select></label></div>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titreres"></h2><div id="'+cfg.zone+'-resultats"></div></section>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titreprog"></h2><div id="'+cfg.zone+'-programme"></div></section>'+
  '<section class="card"><h2 id="'+cfg.zone+'-titrecl"></h2><div id="'+cfg.zone+'-classement"></div></section>'+
  '<p class="muted">Données du '+esc(data.dateAffichee)+' · source : '+esc(data.source)+'. Aucune source publique ne permet de récupérer ces championnats automatiquement dans le navigateur : cette partie est mise à jour à la demande après chaque journée.</p>';
 const selFav=$(cfg.zone+'-choixfav');
 selFav.innerHTML=poules.map(p=>'<optgroup label="'+esc(p.niveau+(p.poule==='unique'?'':' · Poule '+p.poule))+'">'+
  [...p.classement].sort((a,b)=>a[1].localeCompare(b[1],'fr')).map(r=>'<option value="'+esc(r[1])+'"'+(r[1]===fav?' selected':'')+'>'+esc(r[1])+'</option>').join('')+'</optgroup>').join('');
 const selNiv=$(cfg.zone+'-niveau'),selPoule=$(cfg.zone+'-poule');
 function remplitPoules(){const ps=poules.filter(p=>p.niveau===selNiv.value);
  selPoule.innerHTML=ps.map(p=>'<option value="'+esc(p.poule)+'">'+esc(p.poule==='unique'?'Poule unique':'Poule '+p.poule)+'</option>').join('');
  selPoule.value=actuel.niveau===selNiv.value?actuel.poule:ps[0].poule}
 selNiv.innerHTML=niveaux.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 selNiv.value=actuel.niveau;remplitPoules();
 function affiche(){
  const tf=trouveFav();
  $(cfg.zone+'-favtitre').textContent='⭐ '+fav;
  if(tf){const r=tf.ligne;$(cfg.zone+'-favclassement').textContent='Classement : '+r[0]+(r[0]===1?'er':'e')+' de '+tf.poule.niveau+(tf.poule.poule==='unique'?'':' · Poule '+tf.poule.poule)+' · '+r[2]+' points';
   const res=tf.poule.resultats.filter(m=>m[1]===fav||m[3]===fav);
   const prog=tf.poule.programme.filter(m=>m[2]===fav||m[3]===fav).map(m=>[m[0],m[2],null,m[3],null,m[1]]);
   $(cfg.zone+'-favmatchs').innerHTML=[...res.slice(-1),...prog.slice(0,1)].map(m=>ligneRegional(m,fav)).join('')||'<p class="muted">Aucun match récent ou à venir dans les données.</p>'}
  const p=actuel,titre=p.niveau+(p.poule==='unique'?' · poule unique':' · Poule '+p.poule);
  $(cfg.zone+'-titreres').textContent=titre+' · résultats récents';
  $(cfg.zone+'-titreprog').textContent=titre+' · prochains matchs';
  $(cfg.zone+'-titrecl').textContent=titre+' · classement';
  $(cfg.zone+'-resultats').innerHTML=p.resultats.length?p.resultats.map(m=>ligneRegional(m,fav)).join(''):'Aucun résultat récent.';
  $(cfg.zone+'-programme').innerHTML=p.programme.length?p.programme.map(m=>ligneRegional([m[0],m[2],null,m[3],null,m[1]],fav)).join(''):'Aucun match programmé.';
  $(cfg.zone+'-classement').innerHTML='<table><tr><th>#</th><th>Équipe</th><th class="n">J</th><th class="n">V-N-D</th><th class="n">Pts</th></tr>'+
   p.classement.map(r=>'<tr class="'+(r[1]===fav?'hl':'')+'"><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td class="n">'+esc(r[3])+'</td><td class="n">'+esc(r[4])+'-'+esc(r[5])+'-'+esc(r[6])+'</td><td class="n"><b>'+esc(r[2])+'</b></td></tr>').join('')+'</table>'}
 selFav.onchange=()=>{fav=selFav.value;setFav(cfg.favCle,fav);const tf=trouveFav();if(tf){actuel=tf.poule;selNiv.value=actuel.niveau;remplitPoules()}affiche()};
 selNiv.onchange=()=>{remplitPoules();actuel=poules.find(p=>p.niveau===selNiv.value&&p.poule===selPoule.value);affiche()};
 selPoule.onchange=()=>{actuel=poules.find(p=>p.niveau===selNiv.value&&p.poule===selPoule.value);affiche()};
 affiche()}
