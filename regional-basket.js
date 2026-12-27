/* Basket : équipes de France et bloc discret des clubs pros de la région.
   Instantané relevé le 26 décembre 2026, à rafraîchir après chaque journée.
   Sources : FFBB / Équipe de France, LNB, Le Figaro. Aucun faux direct.
   Les championnats régionaux amateurs sont dans regional-basket-hdf.js et
   regional-basket-idf.js, présentés comme les régionales rugby. */
(function(){
'use strict';
function section(titre,corps){return '<section class="card"><h2>'+titre+'</h2>'+corps+'</section>'}
function matchs(liste,competition,fav){return liste.map(function(m){return ligneRegional(m,fav,competition,120)}).join('')}

/* Bloc discret en bas de l'onglet Régionale Hauts-de-France : les clubs
   professionnels et nationaux de la région, sans casser le modèle rugby. */
window.ajouteProsBasket=function(zoneId){
 var zone=document.getElementById(zoneId);if(!zone)return;
 var fav='BCM Gravelines-Dunkerque';
 var h=section('Clubs pros de la région',
  '<p class="muted">Données relevées le 26 décembre 2026, à rafraîchir après chaque journée.</p>'+
  '<h3>Betclic Élite</h3>'+
  '<p>Gravelines-Dunkerque 15e (3 victoires, 10 défaites), Saint-Quentin 16e (3-11), Paris 1er au 26 décembre 2026.</p>'+
  matchs([['2026-12-23','Limoges CSP',87,'BCM Gravelines-Dunkerque',77],
          ['2026-12-26','Paris Basketball',120,'Saint-Quentin Basket-Ball',92],
          ['2026-12-27','BCM Gravelines-Dunkerque',null,'Élan Béarnais Pau-Lacq-Orthez',null,'16h00'],
          ['2027-01-09','Saint-Quentin Basket-Ball',null,'BCM Gravelines-Dunkerque',null,'18h00']],'Betclic Élite',fav)+
  '<p class="muted">📺 DAZN</p>'+
  '<h3>Élite 2 (Pro B)</h3>'+
  '<p>Denain 8e (9-7) après 16 journées au 26 décembre 2026.</p>'+
  matchs([['2026-12-22','UJAP Quimper 29',75,'Denain Voltaire Basket',74],
          ['2026-12-27','Denain Voltaire Basket',null,'Saint-Chamond Basket',null,'17h00'],
          ['2027-01-09','JA Vichy-Clermont',null,'Denain Voltaire Basket',null,'20h30']],'Élite 2','Denain Voltaire Basket')+
  '<h3>La Boulangère Wonderligue</h3>'+
  '<p>Charleville-Mézières 1re (11-3), Villeneuve d\u2019Ascq 5e (7-7) au 20 décembre 2026.</p>'+
  matchs([['2026-12-20','Landerneau Bretagne Basket',77,'ESB Villeneuve d\u2019Ascq Lille Métropole',72],
          ['2027-01-09','Flammes Carolo Basket Charleville-Mézières',null,'Landerneau Bretagne Basket',null,'20h00'],
          ['2027-01-10','ESB Villeneuve d\u2019Ascq Lille Métropole',null,'Basket Lattes Montpellier Agglo',null,'15h15']],'La Boulangère Wonderligue','ESB Villeneuve d\u2019Ascq Lille Métropole')+
  '<p class="muted">📺 Sport en France pour Villeneuve d\u2019Ascq – Lattes Montpellier</p>'+
  '<h3>Nationale masculine 1, poule A</h3>'+
  '<p>Loon-Plage 1er, Boulogne-sur-Mer 3e, Berck 6e, Charleville 9e, Orchies 10e au 26 décembre 2026. Prochaine journée les 8 et 9 janvier 2027.</p>'+
  matchs([['2026-12-15','SOM Boulogne-sur-Mer',85,'AS Loon Plage Basket',81],
          ['2026-12-22','SOM Boulogne-sur-Mer',86,'Saint-Vallier Basket Drôme',62]],'Nationale masculine 1','SOM Boulogne-sur-Mer')+
  '<p><b>ESSM Le Portel</b> : société professionnelle liquidée en juin 2026, association repartie en Prénationale Hauts-de-France, voir les championnats régionaux ci-dessus. '+
  '<b>Lille Métropole Basket Clubs</b> : Nationale masculine 2, groupe C, 10e avec 18 points au 26 décembre 2026, et équipe en Prénationale ci-dessus.</p>');
 zone.insertAdjacentHTML('beforeend',h);
};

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
window.initBasketFrance=rendFrance;
})();
