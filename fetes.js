/* Commande en ligne du traiteur des fêtes (18/12/2026). Autonome : lit le menu de #fetes et ouvre la commande par étapes dans #fetes-commande, une décision à la fois.
   Sans JavaScript, ou si un plat du menu n'est pas reconnu, la page garde le menu et la ligne téléphone, WhatsApp, e-mail ; le bouton « Commander » reste caché.
   Prix et total : recalculés par le serveur (commandeFetes). Changer un plat ou un prix = le changer aux trois endroits (page, ici, serveur) ; le banc le vérifie. */
(function(){
'use strict';
var API='https://script.google.com/macros/s/AKfycbzgZawvwCCx422HWRS9OVxZZA3gacCVsxzL70LTnNrcWsO4JefFVEjhS7r1O39ecMU6/exec';
var FIN=Date.UTC(2026,11,28,23),TEL='0493 55 77 27',MAX_P=20,MAX_Q=30,MAX_M=6;
var F={D:{nom:'Découverte',prix:38,n:4},G:{nom:'Gourmande',prix:50,n:6}};
var P={croquettes:['Croquettes de manioc',10],corviche:['Corviche',12],chicharron:['Chicharrón de porc',12],papa:['Papa rellena',10],empanadas:['Empanadas',12],ailes:['Ailes de poulet BBQ',10],
 patacones:['Patacones de banane plantain',8],steak:['Steak végétarien et sa mousseline',10],papavege:['Papa rellena végétarienne',10],empanadasvege:['Empanadas végétariennes',10],terrine:['Terrine de champignons',9]};
var S=document.getElementById('fetes'),C=S&&S.querySelector('.fetes-cartes'),Z=document.getElementById('fetes-commande'),GO=document.getElementById('fc-go');
if(!S||!C||!Z||!GO||Date.now()>=FIN)return;
var LI0=[].slice.call(C.querySelectorAll('li'));
if(!LI0.length||LI0.some(function(l){var p=P[l.getAttribute('data-t')];return !p||parseInt(l.querySelector('em').textContent,10)!==p[1]}))return;

function $(s){return S.querySelector(s)}
function $$(s){return [].slice.call(S.querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pl(n,m){return n+' '+m+(n>1?'s':'')}
function eur(n){return n+'&nbsp;€'}
function calme(){return matchMedia('(prefers-reduced-motion:reduce)').matches}
function neuf(){return {f:'',p:2,t:[],q:{}}}
function vierge(){return {menus:[neuf()],a:0,e:0,jour:'',heure:''}}
function hTxt(h){return h.replace(':00','\u00a0h').replace(':30','\u00a0h\u00a030').replace(/^0/,'')}
function jTxt(j){return j==='2026-12-30'?'mercredi 30 décembre':'jeudi 31 décembre'}

/* E.e : 0 = le menu, 1 formule, 2 personnes, 3 tapas, 4 retrait, 5 coordonnées et envoi, 6 merci */
var E=vierge(),envoi=false,UID={},tPlein=0,tLent=0,PAUSE=false,FERME='',REFUS={}; /* 23/12 : jours et créneaux refusés par le serveur, oubliés au rechargement. 21/12 · Astra : PAUSE = commandes en pause chez Hirwin, vérifiée par chaque geste. 22/12 : FERME = le serveur vient de répondre « fermé » à l'envoi, le client reste devant sa commande et ce message */
try{var g=JSON.parse(sessionStorage.getItem('eq-fetes')||'null');if(g&&g.menus&&g.menus.length&&g.menus.every(function(m){return (m.f===''||m.f==='C'||F[m.f])&&m.p>=1&&Array.isArray(m.t)&&m.t.every(function(k){return P[k]})&&m.q&&Object.keys(m.q).every(function(k){return P[k]})})){E=g;E.a=Math.max(0,Math.min(E.a|0,E.menus.length-1));E.e=history.state&&history.state.fc>0&&history.state.fc<6?history.state.fc:0;if(E.e>1&&!A().f)E.e=1;if(E.e===2&&A().f==='C')E.e=3}}catch(e){}
function tard(j,h){return j==='2026-12-31'&&h>'18:00'} /* 23/12 : dernier retrait à 18 h le 31 (Hirwin), 19 h le 30 */
var perdue=tard(E.jour,E.heure);if(perdue)E.heure='';
function ferm(j,h){var f=j==='2026-12-31'?18:19,r=f*60-h.slice(0,2)*60-h.slice(3);return r===0?' (fermeture)':r>0&&r<60?' (on ferme à '+f+' h)':''}
function garde(){try{sessionStorage.setItem('eq-fetes',JSON.stringify(E))}catch(e){}}

function A(){return E.menus[E.a]}
function nb(m){if(m.f!=='C')return m.t.length;var n=0;for(var k in m.q)n+=m.q[k];return n}
function prix(m){if(!m.f)return 0;if(m.f!=='C')return m.p*F[m.f].prix;var s=0;for(var k in m.q)s+=m.q[k]*P[k][1];return s}
function total(){return E.menus.reduce(function(s,m){return s+prix(m)},0)}
function manque(m){return !m.f?1:m.f==='C'?(nb(m)?0:1):F[m.f].n-nb(m)}
function seul(){for(var f in F){if(E.menus.reduce(function(s,m){return s+(m.f===f?m.p:0)},0)===1)return f}return ''}
function minP(){return E.menus.some(function(m,i){return i!==E.a&&m.f===A().f})?1:2}

/* ---------- Construction ---------- */
function tuile(f,nom,p,det){return '<button type="button" class="fc-tuile" data-f="'+f+'"><span class="t-nom">'+nom+'</span><span class="t-prix">'+p+'</span><span class="t-det">'+det+'</span></button>'}
function pas(a,ap,lab){return '<button type="button" '+a+' aria-label="'+lab[0]+'">−</button><output'+ap+'></output><button type="button" '+a.replace('"-1"','"1"')+' aria-label="'+lab[1]+'">+</button>'}
var HEURES=[],heures='<option value="">Choisir l\'heure</option>';for(var h=600;h<=1140;h+=30){var hh=('0'+Math.floor(h/60)).slice(-2)+':'+(h%60?'30':'00');HEURES.push(hh);heures+='<option value="'+hh+'">'+hTxt(hh)+'</option>'}
function champ(n,lab,aide,attrs,large,zone){return '<div class="fc-ch'+(large?' large':'')+'"><label for="fc-'+n+'">'+lab+(aide?' <small>'+aide+'</small>':'')+'</label>'+(zone?'<textarea id="fc-'+n+'" name="'+n+'" rows="2" '+attrs+'></textarea>':'<input id="fc-'+n+'" name="'+n+'" '+attrs+'>')+'<p class="fc-err" id="fc-e-'+n+'" hidden></p></div>'}
Z.innerHTML='<div class="fc-tete"><button type="button" class="fc-retour" data-retour><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>Retour</button><p class="fc-rang" id="fc-rang"></p><div class="fc-jauge" aria-hidden="true"><i></i></div></div>'
 +'<div class="fc-etape" data-e="1"><h3 tabindex="-1" id="fc-t1">Quelle formule&nbsp;?</h3><div class="fc-tuiles">'+tuile('D','Découverte',eur(38)+'<small> par personne</small>','4 tapas au choix')+tuile('G','Gourmande',eur(50)+'<small> par personne</small>','6 tapas au choix')+tuile('C','À la carte','8 à 12&nbsp;€<small> le tapa</small>','Juste ce que vous voulez')+'</div></div>'
 +'<div class="fc-etape" data-e="2"><h3 tabindex="-1">Pour combien de personnes&nbsp;?</h3><p class="fc-sous" id="fc-s2"></p><div class="fc-pas fc-grand" role="group" aria-label="Nombre de personnes">'+pas('data-p="-1"',' id="fc-p" aria-live="polite"',['Une personne de moins','Une personne de plus'])+'</div></div>'
 +'<div class="fc-etape" data-e="3"><h3 tabindex="-1" id="fc-t3"></h3><p class="fc-sous" id="fc-s3"></p><div class="fc-onglets" role="group" aria-label="Menu affiché"><button type="button" data-o="c">Classique</button><button type="button" data-o="v">Végétarien</button></div><div class="fc-menus"></div><p class="fc-allerg">Allergènes&nbsp;: Hirwin au <a href="tel:+32493557727">'+TEL.replace(/ /g,'&nbsp;')+'</a>.</p></div>'
 +'<div class="fc-etape" data-e="4"><h3 tabindex="-1">Quand <span class="fc-lie">venez-vous</span> chercher votre commande&nbsp;?</h3><p class="fc-sous">Au restaurant, rue du Collège 3 à Namur.</p><div class="fc-jours" role="radiogroup" aria-label="Jour du retrait"><label><input type="radio" name="fc-jour" value="2026-12-30"><span><b>Mercredi 30</b>décembre</span></label><label><input type="radio" name="fc-jour" value="2026-12-31"><span><b>Jeudi 31</b>décembre</span></label></div><p class="fc-err" id="fc-e-jour" hidden></p>'
 +'<div class="fc-ch fc-heure" id="fc-bloc-heure"><label for="fc-heure">Vers quelle heure&nbsp;?</label><select id="fc-heure">'+heures+'</select><p class="fc-err" id="fc-e-heure" hidden></p></div></div>'
 +'<div class="fc-etape" data-e="5"><h3 tabindex="-1">À quel nom&nbsp;?</h3><form id="fc-form" novalidate><div class="fc-champs">'
 +champ('prenom','Prénom','','maxlength="40" autocomplete="given-name"')+champ('nom','Nom','','maxlength="60" autocomplete="family-name"')
 +champ('email','E-mail','La confirmation arrive ici','type="email" inputmode="email" maxlength="120" autocomplete="email" autocapitalize="off" spellcheck="false"',1)
 +champ('tel','Téléphone','Facultatif','type="tel" inputmode="tel" maxlength="30" autocomplete="tel"',1)
 +champ('note','Une remarque&nbsp;?','Facultatif','maxlength="500" placeholder="Une allergie, une précision…"',1,1)+'<p class="fc-allerg">Allergènes&nbsp;: Hirwin au <a href="tel:+32493557727">'+TEL.replace(/ /g,'&nbsp;')+'</a>. Une allergie&nbsp;? Notez-la ci-dessus.</p>'
 +'<label class="fc-pot" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label></div>'
 +'<aside class="fc-ticket" aria-label="Votre commande"><p class="fc-quand" id="fc-quand"></p><div id="fc-lignes"></div><div class="fc-plus" id="fc-plus"></div><p class="fc-total"><span>Total</span><b id="fc-total"></b></p><div class="fc-alerte" id="fc-alerte" role="alert" hidden></div>'
 +'<button type="submit" class="btn mag" id="fc-ok">Envoyer ma commande</button><p class="fc-note" id="fc-mot">Hirwin relit votre commande et vous la confirme par e-mail.</p></aside></form></div>'
 +'<div class="fc-etape fc-merci" data-e="6" id="fc-merci"></div>'
 +'<div class="fc-fente"><div class="fc-suivi"><p id="fc-etat" role="status"></p><button type="button" class="btn mag" id="fc-suite"></button></div></div>';
[].forEach.call(C.querySelectorAll('.fetes-carte'),function(c,j){
 var v=c.classList.contains('vege'),d=document.createElement('div');d.className='fc-menu '+(v?'v':'c');
 d.innerHTML='<div class="fc-mt"><h4>'+c.querySelector('h3').innerHTML+'</h4><button type="button" class="fc-lien" data-tout></button></div><ul>'+[].map.call(c.querySelectorAll('li'),function(l,i){var k=l.getAttribute('data-t'),id='fc-x'+j+i,t=l.querySelector('div');
  return '<li data-t="'+k+'"><input type="checkbox" id="'+id+'" value="'+k+'" aria-labelledby="'+id+'-n"><label class="fc-voile" for="'+id+'" aria-hidden="true"></label><div class="fc-plat"><b id="'+id+'-n">'+t.querySelector('b').innerHTML+'</b>'+(t.querySelector('.vg')?' <i class="vg">végane</i>':'')+'<span>'+t.querySelector('span').innerHTML+(v&&C.querySelector('.fetes-carte:not(.vege) li[data-t="'+k+'"]')?'. Aussi dans le menu classique.':'')+'</span></div><em>'+eur(P[k][1])+'</em><div class="fc-pas fc-qte" role="group" aria-labelledby="'+id+'-n">'+pas('data-q="-1" data-k="'+k+'"','',['Une portion de moins','Une portion de plus'])+'</div></li>'}).join('')+'</ul>';
 $('.fc-menus').appendChild(d)});
var form=$('#fc-form'),ok=$('#fc-ok'),MOT=$('#fc-mot').textContent,LI=$$('.fc-menu li'),onglet='c';
$('.fc-go').hidden=false;

/* ---------- Étapes ---------- */
function ordre(){return A().f==='C'?[1,3,4,5]:[1,2,3,4,5]}
/* Une étape = une entrée de l'historique {fc étape, i rang, b rang du menu, d rang du récapitulatif quitté}. « Modifier », « Changer », « Ajouter » ouvrent un détour depuis
   le récapitulatif ; fini, on revient sur CE récapitulatif au lieu d'en empiler un second : « Retour » recule toujours. */
var POS=history.state&&history.state.i||0,saut=false,tSaut=0;
function sauter(k){clearTimeout(tSaut);saut=true;tSaut=setTimeout(function(){saut=false},900);history.go(k)}
function aller(n,retour){var h=history.state||{},de=E.e,b=de&&h.b!=null?h.b:POS,d=de===5?POS:de?h.d:null;E.e=n;
 if(!retour){if(n===5&&d!=null&&d<POS)sauter(d-POS);
  else{if(h.fc!==de||h.b!==b)history.replaceState({fc:de,i:POS,b:b,d:de?h.d:null},'');history.pushState({fc:n,i:++POS,b:b,d:d},'')}}
 alerte();rendre();montrer()}
/* commande vide ou finie : le menu, et les entrées de l'ancienne commande sont sautées */
function auMenu(){var h=history.state||{};aller(0,true);if(h.b<POS)sauter(h.b-POS)}
function suivante(){var m=A();if(E.e===1)return m.f==='C'?3:2;if(E.e===2)return 3;if(E.e===3)return E.jour&&E.heure?5:4;return 5}
function montrer(){var e=E.e,t=e?Z.querySelector('[data-e="'+e+'"] h3'):GO,v=e&&!FERME?Z:S,h=v.getBoundingClientRect().top; /* 23/12 : restaurant fermé, sa consigne (au-dessus de l'étape) reste à l'écran */
 if(h<70||h>innerHeight*.3)v.scrollIntoView({behavior:'auto',block:'start'});if(t)t.focus({preventScroll:true})}
addEventListener('popstate',function(ev){var s=ev.state||{},n=s.fc||0,k=s.i-POS,avance=k>0;POS=s.i!=null?s.i:POS+1;saut=false;
 if(n===E.e)return;if(E.e===6||n===6){E=vierge();garde();return auMenu()}if(envoi)return;if(PAUSE){if(E.e)aller(0,true);return}
 if(avance&&s.d!=null&&n>0&&n<4&&!E.mod)return sauter(-k); /* « Suivant » vers un détour fini ou abandonné : on reste, sinon il réécrirait une autre formule */
 if(n>3||n>1&&!A().f)nettoie();if(n>1&&!A().f)return auMenu();
 if(n===2&&A().f==='C')return sauter(avance&&E.e?1:-1); /* à la carte : pas de question sur les personnes ; au menu, les rangs d'avant un rechargement ne comptent plus : on recule */
 aller(n,true)});

/* ---------- Rendu ---------- */
/* un menu ajouté puis abandonné disparaît */
/* 21/12 · Astra : une formule modifiée puis abandonnée reprend son état d'avant ; 24/12 : même si elle est complète (76 € devenait 114 €). Validée à l'étape 3 = gardée. */
function rends(){var o=E.mod;if(!o)return;E.mod=null;if(!E.menus[o.i])return;if(o.m)E.menus[o.i]=o.m;else if(E.menus.length>1){E.menus.splice(o.i,1);E.a=0}} /* o.m vide = formule ajoutée puis abandonnée : retirée */
function nettoie(){rends();if(E.menus.length<2)return;var a=A();E.menus=E.menus.filter(function(x){return x.f&&nb(x)});if(!E.menus.length)E.menus=[neuf()];E.a=Math.max(0,E.menus.indexOf(a))}
function rendre(){
 if(E.e===5||E.e===4)nettoie();
 var e=E.e,m=A(),c=m.f==='C',mq=manque(m),plusieurs=E.menus.length>1,o=ordre();
 S.classList.toggle('fc-cours',e>0);Z.hidden=!e;S.setAttribute('data-fc',e);
 $$('.fc-etape').forEach(function(x){x.hidden=+x.getAttribute('data-e')!==e});
 $('.fc-tete').hidden=e===6;$('.fc-fente').hidden=e<2||e>4;
 $('#fc-rang').textContent=(plusieurs&&e<4?'Menu '+(E.a+1)+', ':'')+(plusieurs&&e<4?'é':'É')+'tape '+(o.indexOf(e)+1)+' sur '+o.length;$('.fc-jauge i').style.transform='scaleX('+(o.indexOf(e)+1)/o.length+')';
 if(e===1)$$('.fc-tuile').forEach(function(b){b.classList.toggle('sel',b.dataset.f===m.f);b.setAttribute('aria-pressed',b.dataset.f===m.f)});
 if(e===2){$('#fc-p').textContent=m.p;$('#fc-s2').textContent='Formule '+F[m.f].nom+(minP()===2?', dès 2 personnes.':'.');$('.fc-grand [data-p="-1"]').disabled=m.p<=minP();$('.fc-grand [data-p="1"]').disabled=m.p>=MAX_P}
 if(e===3){
  $('#fc-t3').textContent=c?'Choisissez vos tapas':'Choisissez '+F[m.f].n+' tapas';
  $('#fc-s3').textContent=c?'Autant de portions que vous voulez.':m.p>1?'Classique, végétarien ou les deux. Les mêmes '+F[m.f].n+' pour tous.':'Classique, végétarien ou les deux.';
  $('.fc-menus').className='fc-menus '+(c?'carte ':'formule-n ')+'o-'+onglet;
  LI.forEach(function(l){var k=l.getAttribute('data-t'),q=m.q[k]||0,x=l.querySelector('input'),pris=c?q>0:m.t.indexOf(k)>=0,u=l.querySelector('.fc-qte');
   x.checked=!c&&pris;x.disabled=c;l.classList.toggle('pris',pris);u.querySelector('output').textContent=q;u.classList.toggle('zero',!q);u.querySelector('[data-q="-1"]').disabled=!q;u.querySelector('[data-q="1"]').disabled=q>=MAX_Q});
  $$('[data-tout]').forEach(function(b){b.hidden=m.f!=='G';b.textContent=cles(b).every(function(k){return m.t.indexOf(k)>=0})?'Tout décocher':'Prendre les 6'});
  $$('[data-o]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.o===onglet)})}
 if(e===4){if(REFUS[E.jour+' '+E.heure]||tard(E.jour,E.heure))E.heure='';if(perdue){perdue=false;if(E.jour==='2026-12-31'&&!E.heure)erreur('heure','Le 31, dernier retrait à 18 h. Choisissez une heure plus tôt.')}var plein=$$('[name="fc-jour"]').map(function(r){r.disabled=!!REFUS[r.value];r.checked=r.value===E.jour;return r.disabled}).every(Boolean);
  [].forEach.call($('#fc-heure').options,function(o){o.disabled=!!REFUS[E.jour+' '+o.value]||tard(E.jour,o.value);if(o.value)o.textContent=hTxt(o.value)+(/fermeture/.test(ferm(E.jour,o.value))?' (fermeture)':'')});$('#fc-heure').value=E.heure;$('#fc-bloc-heure').hidden=!E.jour;
  if(plein)$('.fc-fente').hidden=true}
 if(e===5)ticket();
 etat();var s=$('#fc-suite');s.textContent=e===3&&mq?(c?'Ajoutez un tapa':mq>0?'Encore '+pl(mq,'tapa'):'Décochez '+pl(-mq,'tapa')):'Continuer';s.classList.toggle('attend',e===3&&mq!==0);s.setAttribute('aria-disabled',e===3&&mq!==0);
 garde();suivre();
}
function etat(msg){var m=A(),e=E.e,c=m.f==='C',x=$('#fc-etat');x.classList.toggle('plein',!!msg);if(!m.f){x.innerHTML='';return}
 x.innerHTML=msg?'<b>'+msg+'</b>':e===3?'<b>'+(c?pl(nb(m),'portion'):nb(m)+' sur '+F[m.f].n)+'</b><span>'+eur(prix(m))+'</span>':'<b>'+eur(e===4?total():prix(m))+'</b><span>'+(e===4?'Total de la commande':m.p+' × '+eur(F[m.f]?F[m.f].prix:0))+'</span>'}
function cles(b){return [].map.call(b.closest('.fc-menu').querySelectorAll('li'),function(l){return l.getAttribute('data-t')})}
function noms(x){return x.f==='C'?Object.keys(P).filter(function(k){return x.q[k]}).map(function(k){return x.q[k]+' × '+P[k][0]}):x.t.map(function(k){return P[k][0]})}
function titre(x){return x.f==='C'?'À la carte':x.p+' × formule '+F[x.f].nom}
function ticket(){var plusieurs=E.menus.length>1,carte=E.menus.some(function(x){return x.f==='C'});
 $('#fc-quand').innerHTML=E.jour&&E.heure?'<b>'+jTxt(E.jour).replace(/^./,function(a){return a.toUpperCase()})+', vers '+hTxt(E.heure)+ferm(E.jour,E.heure)+'</b><button type="button" class="fc-lien" data-vers="4" aria-label="Changer le jour ou l\'heure">Changer</button>':'<b>Jour et heure du retrait</b><button type="button" class="fc-lien" data-vers="4">Choisir</button>';
 $('#fc-lignes').innerHTML=E.menus.map(function(x,i){if(!x.f)return '';var r=manque(x),n=noms(x);
  return '<div class="fc-l"><p class="fc-l1"><b>'+titre(x)+'</b><span>'+eur(prix(x))+'</span></p>'+(n.length?'<p class="fc-l2">'+n.join(', ')+'</p>':'')+(r?'<p class="fc-l3">'+(r<0?'Il y a '+pl(-r,'tapa')+' de trop':x.f==='C'?'Aucun tapa choisi':'Il manque '+pl(r,'tapa'))+'</p>':'')
   +'<p class="fc-l4"><button type="button" class="fc-lien" data-modif="'+i+'" aria-label="Modifier : '+titre(x)+'">Modifier</button>'+(plusieurs?'<button type="button" class="fc-lien" data-retire="'+i+'" aria-label="Retirer : '+titre(x)+'">Retirer</button>':'')+'</p></div>'}).join('');
 $('#fc-plus').innerHTML=E.menus.length<MAX_M?'<button type="button" class="fc-lien" data-ajout="">Ajouter une formule avec d\'autres tapas</button>'+(carte?'':'<button type="button" class="fc-lien" data-ajout="C">Ajouter un tapa à la carte</button>'):'';
 $('#fc-total').innerHTML=eur(total())}

/* ---------- Gestes ---------- */
function refuse(){var s=$('.fc-suivi');s.classList.remove('non');void s.offsetWidth;s.classList.add('non')}
Z.addEventListener('change',function(e){var t=e.target,m=A();
 if(t.type==='checkbox'){var i=m.t.indexOf(t.value);clearTimeout(tPlein);
  if(i>=0)m.t.splice(i,1);else if(m.t.length>=F[m.f].n){t.checked=false;refuse();etat('Déjà '+F[m.f].n+'. Décochez-en un pour changer.');tPlein=setTimeout(function(){etat()},3200);return}else m.t.push(t.value);rendre()}
 else if(t.name==='fc-jour'){E.jour=t.value;var trop=tard(E.jour,E.heure);erreur('jour');erreur('heure',trop?'Le 31, dernier retrait à 18 h. Choisissez une heure plus tôt.':'');rendre();var b=$('#fc-bloc-heure'),r=b.getBoundingClientRect();if(r.bottom>innerHeight-100)b.scrollIntoView({behavior:calme()?'auto':'smooth',block:innerHeight<500?'start':'center'})}
 else if(t.id==='fc-heure'){E.heure=t.value;erreur('heure');garde()}});
form.addEventListener('input',function(e){if(e.target.name)erreur(e.target.name);var w=Z.querySelector('[data-wa]');if(w)w.href=whatsapp()});
GO.addEventListener('click',function(){if(PAUSE)return;if(E.e&&E.e!==6)return montrer(); /* 23/12 : commande commencée, on y revient sans changer d'étape */rends(); /* page quittée en plein détour : il est abandonné */if(E.menus.length===1&&!A().f)E.a=0;aller(E.menus.every(function(m){return !manque(m)})?(E.jour&&E.heure?5:4):1)});
Z.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||envoi||saut)return;if(PAUSE){if(E.e)aller(0,true);return}var m=A(),d=b.dataset;
 if('retour' in d)retour();
 else if(d.f){m.f=d.f;onglet='c';if(m.f!=='C'&&m.p<minP())m.p=minP();$$('.fc-tuile').forEach(function(x){x.classList.toggle('sel',x===b)});aller(suivante())}
 else if(d.p){m.p=Math.max(minP(),Math.min(MAX_P,m.p+ +d.p));rendre()}
 else if(d.q){var n=Math.max(0,Math.min(MAX_Q,(m.q[d.k]||0)+ +d.q));if(n)m.q[d.k]=n;else delete m.q[d.k];rendre();if(b.disabled)b.parentNode.querySelector('button:not(:disabled)').focus({preventScroll:true})}
 else if('tout' in d){var ks=cles(b);m.t=ks.every(function(k){return m.t.indexOf(k)>=0})?[]:ks;rendre()}
 else if(d.o){onglet=d.o;rendre()}
 else if(b.id==='fc-suite'){if(E.e===3){if(manque(m))return refuse();E.mod=null}
  if(E.e===4){if(!E.jour){erreur('jour','Choisissez le mercredi 30 ou le jeudi 31.');return refuse()}if(!E.heure){erreur('heure','Choisissez une heure, même à peu près.');$('#fc-heure').focus();return refuse()}}
  aller(suivante())}
 else if('ajout' in d){var x=neuf();x.f=d.ajout;if(!x.f)x.p=1;E.menus.push(x);E.a=E.menus.length-1;E.mod={i:E.a};onglet='c';aller(x.f?3:1)}
 else if(d.modif){E.a=+d.modif;E.mod={i:E.a,m:JSON.parse(JSON.stringify(A()))};aller(1)}
 else if(d.vers)aller(+d.vers);
 else if(d.retire){E.menus.splice(+d.retire,1);E.a=0;alerte();rendre();var s=seul();if(s)alerte('La formule '+F[s].nom+' se prépare dès 2 personnes, il n\'en reste qu\'une. Appuyez sur « Modifier » pour en ajouter une.');Z.querySelector('[data-e="5"] h3').focus({preventScroll:true})}
 else if(b.id==='fc-fin'){E=vierge();garde();auMenu()}});
function retour(){var h=history.state||{};if(h.i>h.b)sauter(-1);else{var o=ordre(),i=o.indexOf(E.e);aller(i>0?o[i-1]:0,true)}}

/* ---------- Erreurs ---------- */
function erreur(n,t){var p=$('#fc-e-'+n);if(!p)return;p.hidden=!t;p.textContent=t||'';(n==='jour'?$$('[name="fc-jour"]'):[$('#fc-'+n)]).forEach(function(x){if(t){x.setAttribute('aria-invalid','true');x.setAttribute('aria-describedby','fc-e-'+n)}else{x.removeAttribute('aria-invalid');x.removeAttribute('aria-describedby')}})}
var TELA='<a href="tel:+32493557727">'+TEL.replace(/ /g,'&nbsp;')+'</a>'; /* un numéro dans un message : il se touche et ne se coupe pas */
function alerte(t,secours){var a=$('#fc-alerte'),vif=!!t;t=t||FERME; /* 23/12 : « fermé » ne s'efface plus */
 a.hidden=!t;a.innerHTML=t?'<p>'+esc(t).replace(TEL,TELA)+'</p>'+(secours?'<p><a href="'+whatsapp()+'" data-wa target="_blank" rel="noopener">L\'envoyer par WhatsApp</a></p><p><a href="tel:+32493557727">Appeler le '+TEL.replace(/ /g,'&nbsp;')+'</a></p>':''):'';if(vif)a.scrollIntoView({behavior:calme()?'auto':'smooth',block:'center'})}
function whatsapp(){return 'https://wa.me/32493557727?text='+encodeURIComponent('Bonjour, voici ma commande pour les fêtes :\n'+E.menus.map(function(m){return titre(m)+' : '+noms(m).join(', ')+' ('+prix(m)+' €)'}).join('\n')+'\nTotal : '+total()+' €\nRetrait : '+jTxt(E.jour)+' vers '+hTxt(E.heure)+ferm(E.jour,E.heure)+'\n'+form.prenom.value.trim()+' '+form.nom.value.trim()+(form.email.value.trim()?'\nE-mail : '+form.email.value.trim():'')+(form.tel.value.trim()?'\nTéléphone : '+form.tel.value.trim():'')+(form.note.value.trim()?'\nRemarque : '+form.note.value.trim():''))}
/* 21/12 · Astra : le message WhatsApp de secours est refait au clic et à chaque saisie, avec ce qui est écrit à ce moment-là */
Z.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-wa]');if(a)a.href=whatsapp()},true);

/* ---------- Envoi ---------- */
function empreinte(t){var a=5381,b=52711;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return a.toString(36)+b.toString(36)+t.length}
function occupe(o){envoi=o;clearTimeout(tLent);ok.disabled=o;form.setAttribute('aria-busy',o);$$('#fc-form input,#fc-form textarea,#fc-form .fc-lien,[data-retour]').forEach(function(x){x.disabled=o});
 ok.innerHTML=o?'<i class="fc-tourne" aria-hidden="true"></i>Envoi…':'Envoyer ma commande';if(o)tLent=setTimeout(function(){ok.innerHTML='<i class="fc-tourne" aria-hidden="true"></i>Encore quelques secondes…'},3500)}
form.addEventListener('submit',function(e){e.preventDefault();if(envoi||saut)return;alerte();if(FERME)return alerte(FERME);
  if(PAUSE||Date.now()>=FIN)return alerte('Les commandes en ligne sont '+(PAUSE?'en pause':'closes')+'. Appelez-nous au '+TEL+' : on prend votre commande par téléphone.');
 var x=E.menus.filter(manque)[0],s=seul(),v=function(n){return form[n].value.trim()},faux=[];
 ['prenom','nom','email','tel'].forEach(function(n){erreur(n)});
 if(!v('prenom'))faux.push(['prenom','Indiquez votre prénom.']);
 if(!v('nom'))faux.push(['nom','Indiquez votre nom.']);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email')))faux.push(['email',v('email')?'Cette adresse semble incorrecte. Exemple : julie@gmail.com':'Indiquez votre e-mail, la confirmation arrive par là.']);
 if(v('tel')&&v('tel').replace(/\D/g,'').length<8)faux.push(['tel','Ce numéro semble incomplet. Corrigez-le ou laissez-le vide.']);
 faux.forEach(function(f){erreur(f[0],f[1])});
 if(faux.length){var c=$('#fc-'+faux[0][0]);c.focus({preventScroll:true});c.closest('.fc-ch').scrollIntoView({behavior:calme()?'auto':'smooth',block:'center'});return}
 if(x)return alerte((x.f?titre(x):'Un menu')+' : '+(x.f==='C'||!x.f?'rien n\'est choisi.':manque(x)>0?'il manque '+pl(manque(x),'tapa')+'.':'il y a '+pl(-manque(x),'tapa')+' de trop.')+' Appuyez sur « Modifier ».');
 if(s)return alerte('La formule '+F[s].nom+' se prépare dès 2 personnes. Appuyez sur « Modifier » pour en ajouter une.');
 if(!E.jour||!E.heure)return aller(4);
 var d={type:'commande',menus:E.menus.map(function(m){return m.f==='C'?{f:'C',q:m.q}:{f:m.f,p:m.p,t:m.t}}),jour:E.jour,heure:E.heure,prenom:v('prenom'),nom:v('nom'),email:v('email'),tel:v('tel'),note:v('note'),site:form.site.value};
 /* même commande renvoyée (coupure, page rechargée) : même numéro d'envoi, le serveur n'en garde qu'une. Seule une empreinte est gardée, pas les données. La provenance n'y entre pas (22/12 : activer « ne pas me suivre » entre deux envois changeait le numéro, donc commande en double) */
 var sig=empreinte(JSON.stringify(d));try{if(!UID.id)UID=JSON.parse(sessionStorage.getItem('eq-fetes-envoi')||'{}')}catch(x){}if(UID.sig!==sig&&!UID.doute)UID={sig:sig,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)};d.uid=UID.id;d.src=window.eqSource?window.eqSource():null;
 /* 23/12 · Astra : envoi resté sans réponse = peut-être reçu. Le serveur répond « ok » à un numéro déjà reçu sans lire le nouveau contenu, et l'oublie après 6 h :
    on ne renvoie donc que la même commande, dans les 5 h ; sinon, on appelle */
 if(UID.doute&&(UID.sig!==sig||Date.now()-UID.t>18e6))return alerte('Votre première commande est peut-être arrivée, et une modification envoyée d\'ici pourrait être ignorée. Appelez-nous au '+TEL+' : nous vérifions avec vous.');
 if(navigator.onLine===false)return alerte('Vous n\'êtes pas connecté à internet. Votre commande reste ici : réessayez dès que le réseau revient.');
 var doutait=UID.doute;UID.t=UID.t||Date.now();note(true);
 occupe(true);var ctl=window.AbortController?new AbortController():null,mi=setTimeout(function(){if(ctl)ctl.abort()},40000);
 fetch(API,{method:'POST',body:JSON.stringify(d),signal:ctl&&ctl.signal}).then(function(r){if(!r.ok)throw 500;return r.json().catch(function(x){throw x&&x.name==='AbortError'?x:500})}).then(function(r){clearTimeout(mi);occupe(false);
  if(r&&r.ok)return merci(d,r);
  note(r&&r.champ?false:doutait); /* refus d'une valeur : rien n'a été enregistré */
  if(r&&r.ferme){fermer(r.erreur||'Les commandes en ligne sont fermées.');alerte(FERME);var tl=$('#fc-alerte a');if(tl)tl.focus({preventScroll:true});return} /* pause ou clôture décidée pendant la visite */
  if(r&&(r.champ==='jour'||r.champ==='heure')){var champ=r.champ,mot=r.erreur||(champ==='jour'?'Ce jour n\'est plus disponible. Veuillez en choisir un autre.':'Cette heure n\'est plus disponible. Veuillez en choisir une autre.');
   REFUS[champ==='jour'?d.jour:d.jour+' '+d.heure]=true;
   if(!REFUS[d.jour]&&HEURES.every(function(x){return REFUS[d.jour+' '+x]||tard(d.jour,x)})){REFUS[d.jour]=true;champ='jour';mot='Plus aucune heure n\'est disponible ce jour-là. Veuillez en choisir un autre.'}
   if(REFUS[d.jour])E.jour='';E.heure='';garde();erreur('jour');erreur('heure');
   if(REFUS['2026-12-30']&&REFUS['2026-12-31']){fermer('Les 30 et 31 décembre ne sont plus disponibles en ligne.');aller(4);return} /* plus aucun jour : tout passe par téléphone */
   aller(4);erreur(champ,mot);return} /* 23/12 · Astra : la valeur refusée s'efface, le client en choisit une autre */
  if(r&&r.champ&&$('#fc-e-'+r.champ)){erreur(r.champ,r.erreur||'Veuillez vérifier ce champ.');$('#fc-'+r.champ).focus();return}
  alerte((r&&r.erreur)||'Petit souci de notre côté. Votre commande reste ici : réessayez dans une minute.',!(r&&r.ferme));ok.focus({preventScroll:true})
 }).catch(function(x){clearTimeout(mi);(x===500?Promise.resolve(true):joignable()).then(function(net){occupe(false);
  alerte((net?'Notre service de commande ne répond pas.':'La connexion a coupé.')+' Votre commande est peut-être arrivée. Renvoyez-la sans rien changer (elle ne sera pas enregistrée deux fois), ou appelez-nous au '+TEL+' pour vérifier.',true);ok.focus({preventScroll:true})})})});
function fermer(mot){FERME=mot.indexOf(TEL)<0?mot+' Appelez-nous au '+TEL+'.':mot;parTelephone(FERME);ok.style.display=$('#fc-mot').style.display='none'}
function note(doute){UID.doute=!!doute;try{sessionStorage.setItem('eq-fetes-envoi',JSON.stringify(UID))}catch(x){}}
/* Le navigateur cache les erreurs de Google (elles ressemblent à une coupure) : si notre site, lui, répond, la panne est de notre côté */
function joignable(){return new Promise(function(f){setTimeout(function(){f(false)},4000);fetch(location.pathname,{method:'HEAD',cache:'no-store'}).then(function(){f(true)},function(){f(false)})})}
function merci(d,r){
 $('#fc-merci').innerHTML='<svg class="fc-fait" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25"/><path d="M15 27l8 8 15-17"/></svg><h3 tabindex="-1">Merci '+esc(d.prenom)+', Hirwin a votre commande</h3>'
  +'<p>Il la relit et vous la confirme par e-mail à <b>'+esc(d.email)+'</b>.'+(r.accuse?' Le détail vient de vous être envoyé.':'')+'</p>'
  +'<div class="fc-recap"><p class="fc-quand"><b>'+jTxt(d.jour).replace(/^./,function(a){return a.toUpperCase()})+', vers '+hTxt(d.heure)+ferm(d.jour,d.heure)+'</b></p><p class="fc-l2">Rue du Collège 3, 5000 Namur</p>'+E.menus.map(function(x){return '<div class="fc-l"><p class="fc-l1"><b>'+titre(x)+'</b><span>'+eur(prix(x))+'</span></p><p class="fc-l2">'+noms(x).join(', ')+'</p></div>'}).join('')+'<p class="fc-total"><span>Total</span><b>'+eur(r.total||total())+'</b></p>'+(r.ref?'<p class="fc-l2">Référence '+esc(r.ref)+'</p>':'')+'</div><button type="button" class="fc-lien" id="fc-fin">Revenir au menu des fêtes</button>';
 /* 23/12 · Astra : commande envoyée = panier et formulaire vidés, aucun chemin ne la rouvre */
 UID={};E=vierge();E.e=6;onglet='c';form.reset();var h=history.state||{};history.replaceState({fc:6,i:POS,b:h.b},'');rendre();try{sessionStorage.removeItem('eq-fetes');sessionStorage.removeItem('eq-fetes-envoi')}catch(e){}montrer()}

/* ---------- Ce qui flotte en bas de l'écran ----------
   Pendant la commande : la barre « 3 sur 6 · Continuer » tant que sa place n'est pas visible. Sur téléphone, au menu : le bouton « Commander » lui-même, quand il sort de l'écran.
   La barre « Appeler · Réserver » du site se cache pendant ce temps. (position:sticky est neutralisé par l'overflow du site, d'où le calcul.) */
var tS=0;function suivre(){if(tS)return;tS=requestAnimationFrame(function(){tS=0;var H=innerHeight,z=Z.getBoundingClientRect(),f=$('.fc-fente').getBoundingClientRect(),g=$('.fc-go').getBoundingClientRect(),r=S.getBoundingClientRect(),cours=E.e>0,dedans=r.top<H*.5&&r.bottom>H*.5;
 S.classList.toggle('fc-flotte',cours&&E.e>1&&E.e<5&&z.top<H*.6&&f.bottom>H-8);
 S.classList.toggle('fc-go-flotte',!cours&&!S.classList.contains('fc-pause')&&matchMedia('(max-width:860px)').matches&&dedans&&(g.top<0||g.bottom>H-8));
 document.body.classList.toggle('fc-ecran',cours?z.top<H*.9&&z.bottom>80:dedans&&!S.classList.contains('fc-pause'))})}
addEventListener('scroll',suivre,{passive:true});addEventListener('resize',suivre);

/* Plus de commande en ligne (pause, clôture) : le bouton laisse place au message, et les « Commander » de la barre du bas et du haut de page,
   qui pointaient vers un bouton disparu, appellent le restaurant (22/12 · Astra) */
function parTelephone(mot){var p=document.createElement('p');p.className='fc-ferme';p.textContent=mot;p.innerHTML=p.innerHTML.replace(TEL,TELA);
 S.classList.add('fc-pause');var g=$('.fc-go');g.textContent='';g.appendChild(p);[].forEach.call(document.querySelectorAll('#kb-commander,a[data-fc]'),function(x){x.href='tel:+32493557727';x.textContent='Commander par téléphone'})}
/* Réglages d'Hirwin : commandes en pause, mode de paiement (rien n'est affiché tant qu'il n'a pas choisi) */
fetch(API).then(function(r){return r.json()}).then(function(s){var r=s&&s.reglages;if(!r)return;
 if(r.fetes_actif==='non'&&E.e!==6&&!FERME){PAUSE=true;if(E.e&&!envoi)aller(0,true); /* pendant un envoi : la réponse du serveur décide, le client reste devant sa commande */
  parTelephone('Les commandes en ligne sont en pause. Appelez-nous au '+TEL+'.')}
 $('#fc-mot').textContent=MOT+(r.fetes_paiement==='retrait'?' Vous payez au restaurant, en venant la chercher.':r.fetes_paiement==='virement'?' Il vous envoie aussi les informations pour le virement.':'')}).catch(function(){});
if(E.e&&history.state.fc!==E.e)history.replaceState({fc:E.e,i:POS,b:history.state.b,d:history.state.d},''); /* état réparé à l'ouverture */
rendre();
})();
