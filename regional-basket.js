/* Basket régional Hauts-de-France / Île-de-France et équipes de France.
   Instantané relevé le 26 décembre 2026, à rafraîchir après chaque journée.
   Sources : LNB (via SQBB), ScoutBasketball, Postup.fr, Sunday Heroes,
   FFBB / Équipe de France, Le Figaro. Aucun faux direct. */
(function(){
'use strict';
var CLUBS=['BCM Gravelines-Dunkerque','Saint-Quentin Basket-Ball','Denain Voltaire Basket',
 'ESB Villeneuve d\u2019Ascq Lille Métropole','Flammes Carolo Basket Charleville-Mézières',
 'SOM Boulogne-sur-Mer','AS Loon Plage Basket','Berck Rang-du-Fliers Basket','BC Orchies',
 'Lille Métropole Basket Clubs','ESSM Le Portel','Paris Basketball','Nanterre 92','Levallois Metropolitans'];
var fav=getFav('basket-regional-fav','BCM Gravelines-Dunkerque');
if(CLUBS.indexOf(fav)<0)fav=CLUBS[0];

function tableClassement(lignes,cols){
 var h='<table><tr><th>#</th><th>Équipe</th>'+cols.map(function(c){return '<th class="n">'+c+'</th>'}).join('')+'</tr>';
 lignes.forEach(function(l,i){
  var hl=l[0]===fav;
  h+='<tr'+(hl?' class="hl"':'')+'><td>'+(i+1)+'</td><td>'+esc(l[0])+(hl?' ⭐':'')+'</td>'+
     l.slice(1).map(function(v){return '<td class="n">'+esc(v)+'</td>'}).join('')+'</tr>';
 });
 return h+'</table>';
}
function matchs(liste,competition){
 return liste.map(function(m){return ligneRegional(m,fav,competition,120)}).join('');
}
function section(titre,corps){
 return '<section class="card"><h2>'+titre+'</h2>'+corps+'</section>';
}

var BETCLIC=[
 ['Paris Basketball',14,'13-1'],['Le Mans Sarthe Basket',13,'10-3'],['Nanterre 92',13,'9-4'],
 ['JDA Dijon Basket',13,'9-4'],['LDLC ASVEL Lyon-Villeurbanne',12,'8-4'],['Chorale Roanne Basket',14,'9-5'],
 ['SIG Strasbourg',14,'8-6'],['Cholet Basket',13,'7-6'],['Élan Chalon-sur-Saône',13,'6-7'],
 ['JL Bourg-en-Bresse',12,'4-8'],['SLUC Nancy Basket',13,'4-9'],['Élan Béarnais Pau-Lacq-Orthez',13,'4-9'],
 ['Boulazac Basket Dordogne',13,'4-9'],['Limoges CSP',13,'4-9'],
 ['BCM Gravelines-Dunkerque',13,'3-10'],['Saint-Quentin Basket-Ball',14,'3-11']];
var ELITE2=[
 ['Orléans Loiret Basket',16,'13-3'],['ADA Blois Basket 41',16,'11-5'],['Hermine Nantes Atlantique',16,'11-5'],
 ['Hyères-Toulon Var Basket',16,'11-5'],['Olympique Antibes Basket',16,'10-6'],['Champagne Châlons-Reims Basket',16,'10-6'],
 ['UJAP Quimper 29',16,'10-6'],['Denain Voltaire Basket',16,'9-7'],['JA Vichy-Clermont',16,'9-7'],
 ['Levallois Metropolitans',16,'8-8'],['Union Poitiers Basket 86',16,'8-8'],['Aix-Maurienne Savoie Basket',16,'7-9'],
 ['ALM Évreux Basket',16,'7-9'],['SPO Rouen Basket',16,'7-9'],['Caen Basket Calvados',16,'6-10'],
 ['Saint-Chamond Basket',16,'6-10'],['STB Le Havre',16,'5-11'],['Fos Ouest Provence Basket',16,'4-12'],
 ['BC Gries-Souffelweyersheim',16,'4-12'],['Stade Rochelais Basket',16,'4-12']];
var WONDER=[
 ['Flammes Carolo Basket Charleville-Mézières',14,'11-3','25'],['Basket Lattes Montpellier Agglo',14,'11-3','25'],
 ['Basket Landes',14,'9-5','23'],['Tango Bourges Basket',13,'9-4','22'],
 ['ESB Villeneuve d\u2019Ascq Lille Métropole',14,'7-7','21'],['LDLC ASVEL Féminin',14,'7-7','21'],
 ['Landerneau Bretagne Basket',14,'6-8','20'],['UF Angers Basket 49',13,'6-7','19'],
 ['Charnay Bourgogne Sud Basket',14,'5-9','19'],['Toulouse Métropole Basket',14,'4-10','18'],
 ['C\u2019Chartres Métropole Basket Féminin',12,'5-7','17'],['BC La Tronche-Meylan',14,'2-12','16']];
var NM1=[
 ['AS Loon Plage Basket','26'],['SCABB Saint-Chamond Andrézieux-Bouthéon','26'],['SOM Boulogne-sur-Mer','25'],
 ['Saint-Vallier Basket Drôme','24'],['Mulhouse Basket Agglomération','23'],['Berck Rang-du-Fliers Basket','21'],
 ['Pays Salonais Basket 13','21'],['Val de Seine Basket','21'],['Étoile Charleville-Mézières','21'],
 ['BC Orchies','19'],['LyonSO Basket','18'],['Besançon Avenir Comtois Basket','18']];

function rendRegional(){
 var h='<p class="muted">Clubs professionnels et nationaux des Hauts-de-France et d\u2019Île-de-France. '+
  'Données relevées le <b>26 décembre 2026</b>, à rafraîchir après chaque journée : elles ne se mettent pas à jour toutes seules.</p>';
 h+='<section class="card fav"><div class="big">⭐ '+esc(fav)+'</div>'+
    '<p><label>Mon équipe régionale favorite : <select id="choixfavregional"></select></label></p></section>';
 h+=section('Betclic Élite — classement au 26 décembre 2026 (14e journée en cours)',
  tableClassement(BETCLIC,['J','V-D'])+
  '<h3>Derniers résultats des clubs du Nord</h3>'+
  matchs([['2026-12-23','Limoges CSP',87,'BCM Gravelines-Dunkerque',77],
          ['2026-12-26','Paris Basketball',120,'Saint-Quentin Basket-Ball',92]],'Betclic Élite')+
  '<h3>Prochains matchs</h3>'+
  matchs([['2026-12-27','BCM Gravelines-Dunkerque',null,'Élan Béarnais Pau-Lacq-Orthez',null,'16h00'],
          ['2027-01-09','Saint-Quentin Basket-Ball',null,'BCM Gravelines-Dunkerque',null,'18h00']],'Betclic Élite')+
  '<p class="muted">📺 DAZN</p>');
 h+=section('Élite 2 (Pro B) — classement au 26 décembre 2026, 16 journées',
  tableClassement(ELITE2,['J','V-D'])+
  '<h3>Derniers résultats</h3>'+
  matchs([['2026-12-22','UJAP Quimper 29',75,'Denain Voltaire Basket',74],
          ['2026-12-22','Levallois Metropolitans',97,'ALM Évreux Basket',74]],'Élite 2')+
  '<h3>Prochains matchs</h3>'+
  matchs([['2026-12-27','Denain Voltaire Basket',null,'Saint-Chamond Basket',null,'17h00'],
          ['2027-01-09','JA Vichy-Clermont',null,'Denain Voltaire Basket',null,'20h30']],'Élite 2'));
 h+=section('La Boulangère Wonderligue — classement au 20 décembre 2026, 14e journée',
  tableClassement(WONDER,['J','V-D','Pts'])+
  '<h3>Derniers résultats</h3>'+
  matchs([['2026-12-20','Basket Landes',56,'Flammes Carolo Basket Charleville-Mézières',57],
          ['2026-12-20','Landerneau Bretagne Basket',77,'ESB Villeneuve d\u2019Ascq Lille Métropole',72]],'La Boulangère Wonderligue')+
  '<h3>Prochains matchs</h3>'+
  matchs([['2027-01-09','Flammes Carolo Basket Charleville-Mézières',null,'Landerneau Bretagne Basket',null,'20h00'],
          ['2027-01-10','ESB Villeneuve d\u2019Ascq Lille Métropole',null,'Basket Lattes Montpellier Agglo',null,'15h15']],'La Boulangère Wonderligue')+
  '<p class="muted">📺 Sport en France pour Villeneuve d\u2019Ascq – Lattes Montpellier</p>');
 h+=section('Nationale masculine 1, poule A — classement au 26 décembre 2026',
  tableClassement(NM1,['Pts'])+
  '<h3>Derniers résultats des clubs du Nord</h3>'+
  matchs([['2026-12-15','SOM Boulogne-sur-Mer',85,'AS Loon Plage Basket',81],
          ['2026-12-22','SOM Boulogne-sur-Mer',86,'Saint-Vallier Basket Drôme',62]],'Nationale masculine 1')+
  '<p class="muted">Prochaine journée les 8 et 9 janvier 2027.</p>');
 h+=section('Le Portel et Lille',
  '<p><b>ESSM Le Portel</b> : la société professionnelle a été liquidée en juin 2026 après dix saisons dans l\u2019élite. '+
  'L\u2019association repart en Prénationale Hauts-de-France, 2e de sa poule à la trêve, en course pour la montée en Nationale 3.</p>'+
  '<p><b>Lille Métropole Basket Clubs</b> : Nationale masculine 2, groupe C, 10e avec 18 points (5 victoires, 8 défaites) au 26 décembre 2026.</p>');
 h+='<p class="muted">Sources : LNB, ScoutBasketball, Postup.fr, Sunday Heroes, relevées le 26 décembre 2026.</p>';
 $('zone-regional').innerHTML=h;
 remplirChoix('choixfavregional',CLUBS.map(function(c){return [c,c]}),fav,function(v){
  fav=v;setFav('basket-regional-fav',v);rendRegional();
 });
}

function rendFrance(){
 var h='<p class="muted">Bleus et Bleues, données relevées le <b>26 décembre 2026</b>.</p>';
 h+=section('🇫🇷 Les Bleus — qualifications Coupe du monde 2027',
  '<p>Les Bleus sont <b>officiellement qualifiés pour la Coupe du monde 2027 au Qatar</b> (27 août – 12 septembre 2027).</p>'+
  '<h3>Derniers résultats</h3>'+
  ligneRegional(['2026-11-27','Estonie',73,'France',81],'France','Qualifications Coupe du monde 2027',120)+
  ligneRegional(['2026-11-30','France',130,'Suède',126],'France','Qualifications Coupe du monde 2027',120)+
  '<h3>Prochains matchs</h3>'+
  ligneRegional(['2027-02-25','Slovénie',null,'France',null],'France','Qualifications Coupe du monde 2027',120)+
  ligneRegional(['2027-02-28','France',null,'Estonie',null],'France','Qualifications Coupe du monde 2027',120)+
  '<p class="muted">France – Estonie à Strasbourg. 📺 beIN SPORTS</p>');
 h+=section('🇫🇷 Les Bleues — qualifications EuroBasket 2027',
  '<p>Trois victoires en trois matchs, en tête du groupe M. EuroBasket féminin du 16 au 27 juin 2027 en Belgique, Finlande, Lituanie et Suède.</p>'+
  '<h3>Derniers résultats</h3>'+
  ligneRegional(['2026-11-11','France',104,'Grande-Bretagne',57],'France','Qualifications EuroBasket 2027',120)+
  ligneRegional(['2026-11-14','Luxembourg',49,'France',100],'France','Qualifications EuroBasket 2027',120)+
  ligneRegional(['2026-11-17','Ukraine',60,'France',108],'France','Qualifications EuroBasket 2027',120)+
  '<h3>Prochains matchs</h3>'+
  ligneRegional(['2027-02-10','Grande-Bretagne',null,'France',null],'France','Qualifications EuroBasket 2027',120)+
  ligneRegional(['2027-02-13','France',null,'Luxembourg',null,'21h00'],'France','Qualifications EuroBasket 2027',120)+
  ligneRegional(['2027-02-16','France',null,'Ukraine',null,'21h00'],'France','Qualifications EuroBasket 2027',120)+
  '<p class="muted">📺 beIN SPORTS</p>');
 h+='<p class="muted">Sources : FFBB, Équipe de France, Le Figaro, relevées le 26 décembre 2026. '+
    'Heures non encore annoncées pour les matchs sans horaire : événement en journée entière.</p>';
 $('zone-france').innerHTML=h;
}
window.initBasketRegional=rendRegional;
window.initBasketFrance=rendFrance;
})();
