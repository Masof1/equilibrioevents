/* Equilibrio v2 · ce que le site lit chez Irwin (horaires, congés, carte, photos, logo, liens) + la vraie réservation.
   Serveur : Google Apps Script (compte Mathys), source cash/clients/equilibrio/serveur/Code.gs */
(function(){
'use strict';
var RAC=new URL('.',document.currentScript.src).href;   /* racine du site, depuis n'importe quelle sous-page */
var API='https://script.google.com/macros/s/AKfycbzgZawvwCCx422HWRS9OVxZZA3gacCVsxzL70LTnNrcWsO4JefFVEjhS7r1O39ecMU6/exec';
var IG='https://www.instagram.com/equilibrionamur/',TEL='0493 55 77 27',TELI='+32493557727';
var JL=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],JC=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],MC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
var DEF={reglages:{jeu_toujours:'oui',midi_0:'',soir_0:'',midi_1:'',soir_1:'',midi_2:'',soir_2:'18:30-21:00',midi_3:'11:30-14:30',soir_3:'18:30-21:00',midi_4:'11:30-14:30',soir_4:'18:30-21:30',midi_5:'11:30-15:00',soir_5:'18:30-21:30',midi_6:'11:30-15:00',soir_6:'18:30-21:30',conges_debut:'',conges_fin:'',conges_message:'',annonce:'',instagram:'',facebook:'https://www.facebook.com/equilibrionamur',max_couverts:'8'},carte:[],photos:[],logo:''};
/* réglages d'Hirwin au 18/12 : affichés le temps que le serveur réponde */
var DEPART={"reglages": {"midi_0": "", "soir_0": "", "midi_1": "", "soir_1": "", "midi_2": "", "soir_2": "18:30-21:00", "midi_3": "11:30-14:30", "soir_3": "18:30-21:00", "midi_4": "11:30-14:30", "soir_4": "18:30-21:30", "midi_5": "11:30-15:00", "soir_5": "18:30-21:30", "midi_6": "11:30-15:00", "soir_6": "18:30-21:30", "conges_debut": "2027-01-01", "conges_fin": "2027-01-18", "conges_message": "", "services_fermes": "2026-12-24:soir,2026-12-25:midi,2026-12-25:soir,2026-12-30:soir,2026-12-31:soir", "annonce": "", "max_couverts": "8", "jeu_toujours": "oui", "jeu_c1": "Un tapas offert", "jeu_c2": "−10 % sur l'addition", "jeu_c3": "−5 % sur l'addition"}, "carte": [], "photos": [], "logo": ""};
var reduit=matchMedia('(prefers-reduced-motion:reduce)').matches;
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function img(id,w){return 'https://lh3.googleusercontent.com/d/'+id+'=w'+(w||1600)}
function cle(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function jour0(d){var x=new Date(d);x.setHours(0,0,0,0);return x}
function lit(k){var m=String(k||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function dateLongue(d){return JL[d.getDay()]+' '+d.getDate()+' '+MO[d.getMonth()]}
function dateCourte(d){return (d.getDate()===1?'1er':d.getDate())+' '+MO[d.getMonth()]}
function hh(m){var h=Math.floor(m/60),n=m%60;return h+' h'+(n?' '+('0'+n).slice(-2):'')}
function plages(s){return String(s||'').split(/[\/,;]/).map(function(x){var m=x.match(/(\d{1,2})[:h.](\d{2})?\s*[-–]\s*(\d{1,2})[:h.]?(\d{2})?/);return m?[(+m[1])*60+(+m[2]||0),(+m[3])*60+(+m[4]||0)]:null}).filter(Boolean)}
var R=DEF.reglages,CONGES=null;
function services(j){return plages(R['midi_'+j]).concat(plages(R['soir_'+j]))}
function enConges(d){return CONGES&&d>=CONGES.a&&d<=CONGES.b}
/* 19/12 : un seul service fermé un jour donné (réglage services_fermes, « 2026-12-24:soir ») ; les jours entiers restent les congés */
var FS={};
function lireFermes(v){var o={};String(v||'').split(',').forEach(function(x){var m=x.trim().match(/^(\d{4}-\d{2}-\d{2}):(midi|soir)$/);if(m)(o[m[1]]=o[m[1]]||{})[m[2]]=1});return o}
function midiDu(d){return (FS[cle(d)]||{}).midi?[]:plages(R['midi_'+d.getDay()])}
function soirDu(d){return (FS[cle(d)]||{}).soir?[]:plages(R['soir_'+d.getDay()])}
function servicesDu(d){return midiDu(d).concat(soirDu(d))}
/* 23/12 : cuisine non-stop jusqu'à 19 h le 30 (Hirwin, 18/12) et 18 h le 31 (Hirwin, 23/12) : affiché ainsi tant que leur soir est fermé ; les heures de réservation restent celles du midi */
var JUSQUA={'2026-12-30':1140,'2026-12-31':1080};
function finDu(d){return !enConges(d)&&(FS[cle(d)]||{}).soir&&midiDu(d).length&&JUSQUA[cle(d)]||0}
/* 26/12 : complet (réglage services_complets, même écriture) = ouvert, mais plus aucune nouvelle table. Les horaires affichés ne bougent jamais ; REFUS garde ce que le serveur vient de refuser. */
var CS={},REFUS={};
function complets(d){var a=CS[cle(d)]||{},b=REFUS[cle(d)]||{};if(b.le&&Date.now()-b.le>33e4)b={};return {midi:a.midi||b.midi,soir:a.soir||b.soir}}
function tablesMidi(d){return complets(d).midi?[]:midiDu(d)}
function tablesSoir(d){return complets(d).soir?[]:soirDu(d)}
function tablesDu(d){return tablesMidi(d).concat(tablesSoir(d))}
function motComplet(d){if(enConges(d))return '';var c=complets(d),m=c.midi&&midiDu(d).length,s=c.soir&&soirDu(d).length;return !m&&!s?'':!tablesDu(d).length?'complet':m?'complet le midi':'complet le soir'}
function midiVu(d){var m=enConges(d)?[]:midiDu(d),f=finDu(d);return f?[[m[0][0],f]]:m}
function soirVu(d){return enConges(d)?[]:soirDu(d)}
function motDuJour(d){if(!FS[cle(d)]||enConges(d))return '';var n=servicesDu(d).length,f=finDu(d);if(n===services(d.getDay()).length)return '';return !n?'fermé':f?'ouvert jusqu\'à '+hh(f):midiDu(d).length?'fermé le soir':'fermé le midi'}
function joursParticuliers(n){var r=[],a=jour0(new Date());for(var i=0;i<n;i++){var d=new Date(a);d.setDate(d.getDate()+i);var m=motDuJour(d),c=motComplet(d);if(m||c)r.push({d:d,f:finDu(d),t:m&&dateCourte(d)+' : '+m,l:dateCourte(d)+' : '+[m,c].filter(Boolean).join(', ')})}return r}

/* ---------- Horaires, statut, congés ---------- */
function horaires(){
 var tb=$('#eq-h-corps');if(!tb)return;var ordre=[1,2,3,4,5,6,0],auj=new Date().getDay();
 tb.innerHTML=ordre.map(function(j){var m=j===auj?midiVu(jour0(new Date())):plages(R['midi_'+j]),s=j===auj?soirVu(jour0(new Date())):plages(R['soir_'+j]);
  function c(p,t){return p.length?'<td>'+p.map(function(x){return hh(x[0])+' – '+hh(x[1])}).join('<br>')+'</td>':'<td class="ferme">'+t+'</td>'}
  var ferme=!m.length&&!s.length;
  return '<tr'+(j===auj?' class="auj"':'')+'><th>'+JL[j]+'</th>'+(ferme?'<td class="ferme" colspan="2">fermé</td>':c(m,'fermé')+c(s,'fermé'))+'</tr>'}).join('');
 var fermes=ordre.filter(function(j){return !services(j).length}).map(function(j){return JL[j]});
 var fj=fermes.length?'Fermé le '+fermes.join(' et le '):'Ouvert tous les jours';
 $$('[data-fermes]').forEach(function(e){e.textContent=fj});
}
function statut(){
 var d=new Date(),j=d.getDay(),h=d.getHours()*60+d.getMinutes(),t,c,ouvert=false,auj=jour0(d);
 if(enConges(auj)){var r=new Date(CONGES.b);r.setDate(r.getDate()+1);t='En congés · on rouvre le '+dateLongue(r);c='En congés'}
 else{var cs=complets(auj),s=midiVu(auj).map(function(p){return [p[0],p[1],cs.midi&&(p[1]>960?'complet aujourd\'hui':'complet ce midi')]}).concat(soirDu(auj).map(function(p){return [p[0],p[1],cs.soir&&'complet ce soir']})),i;
  for(i=0;i<s.length;i++)if(h>=s[i][0]&&h<s[i][1]){t=s[i][2]?'Ouvert jusqu\'à '+hh(s[i][1])+' · '+s[i][2]:'Ouvert maintenant · jusqu\'à '+hh(s[i][1]);c=s[i][2]?maj1(s[i][2]):'Ouvert jusqu\'à '+hh(s[i][1]);ouvert=true;break}
  if(!t)for(i=0;i<s.length;i++)if(h<s[i][0]){t=(s[i][0]<17*60?'Ouvre ce midi à ':'Ouvre ce soir à ')+hh(s[i][0])+(s[i][2]?' · complet':'');c=s[i][2]?maj1(s[i][2]):'Ouvre à '+hh(s[i][0]);break}
  if(!t)for(var k=1;k<200;k++){var dd=new Date(auj);dd.setDate(dd.getDate()+k);var ss=servicesDu(dd);if(ss.length&&!enConges(dd)){t='Ouvre '+(k===1?'demain':k<7?JL[dd.getDay()]:'le '+dateLongue(dd))+' à '+hh(ss[0][0])+(!tablesDu(dd).length?' · déjà complet':complets(dd).midi&&midiDu(dd).length?' · complet le midi':' · réservez dès maintenant');c='Rouvre '+(k===1?'demain':k<7?JC[dd.getDay()]:'le '+dateCourte(dd))+' à '+hh(ss[0][0]);break}}}
 $$('.statut,.statut2,.b-etat').forEach(function(e){e.classList.toggle('ouvert',ouvert);var sp=e.querySelector('span'),v=e.classList.contains('b-etat')?c:t;if(sp&&v)sp.textContent=v});
}
function maj1(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function plageConges(){var a=CONGES.a,b=CONGES.b;if(+a===+b)return 'le '+dateCourte(a);var m=a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear();if(m&&(b-a)<=864e5*1.5)return 'les '+dateCourte(a).split(' ')[0]+' et '+dateCourte(b);return 'du '+(m?dateCourte(a).split(' ')[0]:dateCourte(a))+' au '+dateCourte(b)}
function bandeau(){
 var b=$('#eq-annonce');if(!b)return;var msg='',txt='',auj=jour0(new Date());
 if(CONGES&&auj<=CONGES.b){var r=new Date(CONGES.b);r.setDate(r.getDate()+1);
  txt=(auj>=CONGES.a?'En congés jusqu\'au '+dateCourte(CONGES.b):'Fermé '+plageConges())+' · réouverture le '+dateLongue(r)}   /* 21/12 : le message d\'Hirwin reste dans la réservation, plus derrière les dates (il redisait les congés) */
 else if(R.annonce)txt=R.annonce;
 var jt=joursParticuliers(31),jp=joursParticuliers(8).filter(function(x){return x.t&&!x.f}).slice(0,2),cv=CONGES&&auj<CONGES.a,tc=CONGES&&auj<=CONGES.b?txt:'';
 if(jp.length){var av=jp.map(function(x){return x.t}).join(' · ');txt=!txt?av:cv?(CONGES.a<jp[0].d?plageConges()+' : fermé · '+av:av+' · '+plageConges()+' : fermé'):av+' · '+txt}
 var hf=$('#eq-h-fetes');if(hf){var fl=jt.map(function(x){return esc(x.l)});if(tc)fl[CONGES.a<=(jt[0]||{d:CONGES.a}).d?'unshift':'push'](esc(tc));hf.hidden=!fl.length;hf.querySelector('span').innerHTML=fl.join('<br>')}   /* 21/12 : fermetures des fêtes visibles dans « Horaires et accès » */
 b.hidden=!txt;var sp=b.querySelector('span');sp.textContent=txt;if(msg){var m=document.createElement('span');m.className='a-msg';m.textContent=' · '+msg;sp.appendChild(m)}   /* au téléphone, les sous-pages gardent les dates seules */
}
function liens(){
 var fb=R.facebook||DEF.reglages.facebook,ig=R.instagram||IG;
 $$('[data-fb]').forEach(function(a){a.href=fb});
 $$('[data-ig]').forEach(function(a){if(ig){a.href=ig;a.hidden=false}else a.hidden=true});
 $$('[data-ig-ligne]').forEach(function(p){p.hidden=!ig});
 $$('[data-ig-reels]').forEach(function(a){if(!a.dataset.defaut)a.dataset.defaut=a.getAttribute('href');a.href=/^https:\/\//.test(R.reel_url||'')?R.reel_url:a.dataset.defaut});
 $$('[data-video-ig]').forEach(function(a){if(!a.dataset.defaut)a.dataset.defaut=a.getAttribute('href');var t=a.querySelector('[data-video-txt]');if(t&&!t.dataset.defaut)t.dataset.defaut=t.textContent;var u=/^https:\/\//.test(R.video_ig||'');a.href=u?R.video_ig:a.dataset.defaut;if(t)t.textContent=u&&R.video_ig_texte?R.video_ig_texte:t.dataset.defaut});
 $$('[data-social]').forEach(function(a){a.href=ig||fb;var l=a.querySelector('[data-social-nom]');if(l)l.textContent=ig?'Instagram':'Facebook'});
}

/* ---------- Jeu de l'équipe : toute l'année si Hirwin l'allume, sinon pendant les congés. Place (18/12) : juste sous la carte, et dans le menu de chaque page ; aperçus ?conge=demo et ?jeu=demo ---------- */
var DEMO_CG=/[?&]conge=demo\b/.test(location.search),DEMO_JT=/[?&]jeu=demo\b/.test(location.search),JEU_DES=new Date(2026,11,26);
function lienAnnonce(cg){var an=$('#eq-annonce');if(cg&&an&&!an.querySelector('.a-jeu')){var l=document.createElement('a');l.className='a-jeu';l.href=RAC+'jeu/';l.textContent='Jouez avec nous →';an.appendChild(document.createTextNode(' · '));an.appendChild(l)}}
function jeu(){
 var z=$('#eq-jeu'),auj=jour0(new Date()),cg=!!(CONGES&&auj>=CONGES.a&&auj<=CONGES.b),tj=!cg&&(DEMO_JT||R.jeu_toujours==='oui'),on=cg||tj,avant=false;
 /* 18/12 : le jeu reste juste sous la carte et dans le menu de toutes les pages, congés ou pas (des clientes ne l'avaient pas trouvé) */
 $$('[data-lien-jeu]').forEach(function(a){a.hidden=!on});document.body.classList.toggle('en-conges',cg);lienAnnonce(cg);if(!z)return;z.hidden=!on;if(z.classList.contains('ac-carton')){$$('#eq-jeu-lien,[data-jeu-lien]').forEach(function(a){a.href=RAC+'jeu/'+(DEMO_CG?'?demo=1':DEMO_JT?'?toujours=demo':'')});return}z.classList.toggle('toujours',tj);z.classList.toggle('bientot',avant);if(!on)return;
 var p=z.querySelector('.eq-jeu-txt>p:not(.caps)'),lien=$('#eq-jeu-lien'),txtLien=lien&&[].filter.call(lien.childNodes,function(n){return n.nodeType===3&&n.textContent.trim()})[0];
 if(!lien.dataset.txt&&txtLien)lien.dataset.txt=txtLien.textContent;
 if(cg){var r=new Date(CONGES.b);r.setDate(r.getDate()+1);$('#eq-jeu-quand').textContent='En congés · retour le '+dateCourte(r)}
 else if(avant){
  $('#eq-jeu-quand').textContent='Dès le 26 décembre';
  $('#eq-jeu-titre').innerHTML='Après les fêtes, <em>jouez avec nous</em>';
  if(p)p.textContent='À partir du 26 décembre, trouvez le plat préféré de chacun de l\'équipe. On ne perd jamais : moins il vous faut d\'essais, plus le cadeau est beau. Il vous attend à votre prochaine visite, pendant 30 jours.';
 }
 else{
  $('#eq-jeu-quand').textContent='Le jeu de l\'équipe';
  $('#eq-jeu-titre').innerHTML='Qui aime <em>quoi</em>&nbsp;? Jouez avec nous';
  if(p)p.textContent='Devinez le plat préféré de chacun. On ne perd jamais.';
 }
 var u=RAC+'jeu/'+(DEMO_CG?'?demo=1':DEMO_JT?'?toujours=demo':'');
 $$('#eq-jeu-lien,[data-jeu-lien]').forEach(function(a){if(avant){a.removeAttribute('href');a.setAttribute('aria-disabled','true')}else{a.href=u;a.removeAttribute('aria-disabled')}});
 if(txtLien)txtLien.textContent=avant?'Le jeu ouvre le 26 décembre':lien.dataset.txt;
}

/* ---------- Carte du moment, photos, logo ---------- */
function carte(d){
 var z=$('#eq-carte-pages');if(!z)return;if(!z.dataset.defaut)z.dataset.defaut=z.innerHTML;
 var m=$('#eq-carte-maj');
 if(!d.carte||!d.carte.length){if(z.dataset.v!=='0'){z.innerHTML=z.dataset.defaut;z.classList.remove('plus');z.dataset.v='0'}if(m)m.hidden=true;return}
 var k=d.carte.join(',');if(z.dataset.v===k)return;z.dataset.v=k;z.classList.toggle('plus',d.carte.length>2);
 z.innerHTML=d.carte.map(function(id,i){return '<button type="button" class="cdm-page p'+(i%2+1)+'" data-page="'+i+'" data-src="'+img(id,2000)+'" aria-label="Agrandir la carte, page '+(i+1)+'"><img src="'+img(id,1000)+'" alt="La carte du moment d\'Equilibrio, page '+(i+1)+'" loading="lazy"><span class="zoom">Agrandir</span></button>'}).join('');
 if(m&&d.carteMaj){var x=new Date(d.carteMaj);m.textContent='Mise à jour le '+dateCourte(x)+' '+x.getFullYear();m.hidden=false}
}

function photos(d){
 var z=$('#eq-photos');if(!z||!d.photos||!d.photos.length)return;
 var reel=z.querySelector('.reel');z.innerHTML=d.photos.map(function(id){return '<figure><img src="'+img(id,900)+'" alt="Chez Equilibrio" loading="lazy"></figure>'}).join('');$$('img',z).forEach(function(i){i.addEventListener('error',function(){var f=i.closest('figure');if(f)f.remove()})});if(reel)z.insertBefore(reel,z.firstChild);
}
function logo(d){$$('.eq-marque').forEach(function(a){var i=a.querySelector('img.logo');if(d.logo){if(!i){i=document.createElement('img');i.className='logo';i.alt='Equilibrio';a.prepend(i)}i.src=(d.logo==='1BjIy2NkAz3pVpoP5Yh8-62xMsEhXv-Jj'?RAC+'img/logo-equilibrio.png':img(d.logo,400));a.classList.add('a-logo')}else if(i){i.src=RAC+'img/logo-equilibrio.png'}})}

/* ---------- v3 : textes réglables par Hirwin (data-r), photos par section (data-slot) ---------- */
function textes(){
 $$('[data-r]').forEach(function(e){var k=e.getAttribute('data-r');if(!e.hasAttribute('data-defaut'))e.setAttribute('data-defaut',e.textContent);var v=R[k];e.textContent=(v!=null&&String(v).trim())?v:e.getAttribute('data-defaut')});
 $$('.cdm-note').forEach(function(li){var i=li.getAttribute('data-note'),t=R['carte_n'+i+'_titre'],x=R['carte_n'+i+'_texte'];li.hidden=(t!=null&&x!=null&&!String(t).trim()&&!String(x).trim())});
 /* 11/12 : « Deux plats, deux voyages » (trajet « Chine > Pérou », piment, alt de la photo) et bons cadeaux */
 $$('[data-trajet]').forEach(function(p){if(!p.hasAttribute('data-defaut'))p.setAttribute('data-defaut',p.innerHTML);var v=String(R[p.getAttribute('data-trajet')]||'').trim();
  if(!v){p.innerHTML=p.getAttribute('data-defaut');return}var e=v.split(/\s*(?:>|→|,)\s*/).filter(Boolean).slice(0,5);p.innerHTML='<span class="voy-vh">Le trajet : </span>';
  e.forEach(function(x,i){if(i){var k=document.createElement('i');k.setAttribute('aria-hidden','true');p.appendChild(k)}var s=document.createElement('span');s.textContent=x;p.appendChild(s)})});
 $$('[data-pim]').forEach(function(s){if(!s.hasAttribute('data-defaut'))s.setAttribute('data-defaut',s.hidden?'non':'oui');var v=R[s.getAttribute('data-pim')];s.hidden=(v==='oui'||v==='non'?v:s.getAttribute('data-defaut'))!=='oui'});
 $$('img[data-alt]').forEach(function(i){if(!i.hasAttribute('data-alt0'))i.setAttribute('data-alt0',i.alt);var v=String(R[i.getAttribute('data-alt')]||'').trim();i.alt=v||i.getAttribute('data-alt0')});
 var of=document.getElementById('offrir');if(of)of.hidden=R.bons_actif==='non';$$('[data-lien-bons]').forEach(function(a){a.hidden=R.bons_actif==='non'});
}
function slots(d){var em=d.emplacements||{};$$('img[data-slot]').forEach(function(i){var k=i.getAttribute('data-slot');if(!i.hasAttribute('data-orig')){i.setAttribute('data-orig',i.getAttribute('src'));i.setAttribute('data-orig-set',i.getAttribute('srcset')||'')}
 if(em[k]){if(!i.dataset.repli){i.dataset.repli=1;i.addEventListener('error',function(){if(i.getAttribute('src')!==i.getAttribute('data-orig')){i.src=i.getAttribute('data-orig');i.setAttribute('srcset',i.getAttribute('data-orig-set')||i.getAttribute('data-orig')+' 700w')}})}i.setAttribute('srcset',img(em[k],1400)+' 1400w');i.src=img(em[k],1400)}else if(i.getAttribute('src')!==i.getAttribute('data-orig')){i.src=i.getAttribute('data-orig');i.setAttribute('srcset',i.getAttribute('data-orig-set')||i.getAttribute('data-orig')+' 700w')}})}
function appliquer(d){
 R={};for(var k in DEF.reglages)R[k]=DEF.reglages[k];for(k in (d.reglages||{}))if(d.reglages[k]!==undefined)R[k]=d.reglages[k];
 var a=lit(R.conges_debut),b=lit(R.conges_fin);CONGES=a&&b&&b>=a?{a:a,b:b}:null;FS=lireFermes(R.services_fermes);CS=lireFermes(R.services_complets);
 if(DEMO_CG){var t0=jour0(new Date());CONGES={a:t0,b:new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+13)}}
 var an=$('#eq-annonce');if(an)an.innerHTML='<span></span>';horaires();statut();bandeau();liens();textes();slots(d);carte(d);photos(d);logo(d);jeu();fetes();if(window.EQ_RESA)window.EQ_RESA.maj();
 if(an&&!DEMO_CG)try{localStorage.setItem('eq-bandeau',an.hidden?'':an.innerHTML)}catch(e){}   /* la prochaine page le pose à sa hauteur dès l'ouverture */
}

/* ---------- Menu des fêtes (traiteur, dépliant du 11/12) : visible jusqu'au 28/12, dernier jour de commande ; aperçu ?fetes=fin ---------- */
var FETES_FIN=new Date(2026,11,28);
function fetes(){var f=$('#fetes'),fini=/[?&]fetes=fin\b/.test(location.search)||jour0(new Date())>FETES_FIN;if(f)f.hidden=fini;$$('[data-fetes-fini]').forEach(function(a){a.hidden=!fini});$$('[data-fetes-tete],#kb-commander').forEach(function(a){a.hidden=fini});$$('[data-lien-fetes]').forEach(function(a){a.hidden=fini})}

/* ---------- Réservation ---------- */
function resa(el){
 var auj=jour0(new Date()),S={e:0,date:null,heure:null,n:2,f:{},envoi:false,err:'',ok:null,vu:{},err0:''},anim=true;
 /* Chaque champ dit ce qui ne va pas et comment le corriger (jamais d'erreur muette) */
 function errChamp(k){var v=String(S.f[k]||'').trim(),ch;
  if(k==='prenom')return v?'':'Indiquez votre prénom.';
  if(k==='nom')return v?'':'Indiquez votre nom de famille.';
  if(k==='tel'){ch=v.replace(/\D/g,'');if(!v)return '';/* soir-1112 : téléphone facultatif */if(/[a-z]/i.test(v))return 'Le numéro ne doit contenir que des chiffres (ex. 0493 55 77 27).';if(ch.length<9)return 'Il manque des chiffres : un numéro belge en compte 9 ou 10 (ex. 0493 55 77 27).';if(ch.length>15)return 'Ce numéro a trop de chiffres : vérifiez-le.';return ''}
  if(k==='email'){if(!v)return 'Indiquez votre e-mail.';if(/\s/.test(v))return 'Retirez les espaces de l\'adresse e-mail.';if(v.indexOf('@')<0)return 'Il manque le @ (ex. prenom@gmail.com).';if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))return 'L\'adresse est incomplète après le @ (ex. prenom@gmail.com).';if(/@(gmial|gmai|gamil|gmal|gmaill|gnail|hotmial|hotmal|hotmai|hotnail|outlok|outloo|iclod|icoud)\.(com|fr|be)$|@(gmail|hotmail|outlook|icloud)\.(con|cm)$/i.test(v))return 'Une faute de frappe après le @ ? Vérifiez : gmail.com, hotmail.com, outlook.com…';return ''}
  return ''}
 var CHAMPS=['prenom','nom','tel','email'],ACOMPTE_DES=6,ACOMPTE=150;/* retouches-1112 : acompte de 150 € dès 6 personnes (visio du 11/12) */
 function majErr(k){var e=el.querySelector('#e-'+k),i=el.querySelector('[name="'+k+'"]');if(!e||!i)return;var m=S.vu[k]?errChamp(k):'';e.textContent=m;e.hidden=!m;if(m)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid')}
 var titres=['Votre table','Vos coordonnées','C\'est envoyé'];
 function max(){return Math.max(1,+R.max_couverts||16)}
 function creneaux(l){var r=[];l.forEach(function(p){for(var m=p[0];m<=p[1]-60;m+=30)r.push(('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2))});return r}
 function slots(d){return d?creneaux(tablesDu(d)):[]}
 /* complet : une heure encore à venir est prise, et plus aucune n'est libre ce jour-là */
 function jourComplet(d){if(!d||enConges(d)||libre(d)||jour0(d)<jour0(new Date()))return false;var c=complets(d),l=creneaux((c.midi?midiDu(d):[]).concat(c.soir?soirDu(d):[]));if(cle(d)!==cle(jour0(new Date())))return l.length>0;var n=new Date(),m=n.getHours()*60+n.getMinutes()+30;return l.some(function(t){var p=t.split(':');return +p[0]*60+ +p[1]>m})}
 function proches(d){return jours().filter(function(j){return j.ok&&cle(j.d)!==cle(jour0(new Date()))}).sort(function(a,b){return Math.abs(a.d-d)-Math.abs(b.d-d)}).slice(0,3).sort(function(a,b){return a.d-b.d})}
 function panneauComplet(d){var l=proches(d);return '<div class="k-complet"><h3 tabindex="-1" id="k-complet">'+(S.refus===cle(d)?'Votre demande n\'est pas partie':'Complet '+dateLongue(d))+'</h3>'+(S.refus===cle(d)?'<p>'+maj1(dateLongue(d))+' vient d\'afficher complet. Vos coordonnées sont gardées.</p>':'')+(l.length?'<p class="k-lab">Choisissez une autre date</p><div class="k-autres">'+l.map(function(j){var m=tablesMidi(j.d).length,s=tablesSoir(j.d).length;return '<button type="button" class="k-puce" data-jour="'+cle(j.d)+'" data-autre><b>'+maj1(dateLongue(j.d))+'</b><span>'+(m&&s?'midi et soir':m?'midi':'soir')+'</span></button>'}).join('')+'</div>':'<p><a class="k-bouton" href="tel:'+TELI+'">Appeler le '+TEL+'</a></p>')+'</div>'}
 function jours(){var r=[],longs=CONGES&&(CONGES.b-CONGES.a)>3.5*864e5;for(var i=0;r.length<21&&i<=120;i++){var d=new Date(auj);d.setDate(d.getDate()+i);if(longs&&enConges(d)&&r.length&&r[r.length-1].fin)continue;var ok=slots(d).length>0&&!enConges(d);if(ok&&i===0){var n=new Date();ok=slots(d).some(function(t){var p=t.split(':');return +p[0]*60+ +p[1]>n.getHours()*60+n.getMinutes()+30})}var cp=!ok&&jourComplet(d);if(!r.length&&!ok&&!cp&&!enConges(d))continue;/* premier jour ouvert : pas de cases mortes en tête (05/12) */r.push({d:d,ok:ok,cp:cp,cg:enConges(d),fin:longs&&enConges(d)?CONGES.b:null})}return r}
 /* 21/12 · Astra : une heure passée (ou à moins de 30 min) n'est jamais gardée ni envoyée */
 function passe(){if(!S.date||!S.heure)return false;var n=new Date(),a=jour0(n),j=jour0(S.date);if(j<a)return true;if(+j!==+a)return false;var p=S.heure.split(':');return (+p[0]*60+ +p[1])<=n.getHours()*60+n.getMinutes()+30}
 function valide(){if(S.e===0){if(passe())S.heure=null;return S.date&&S.heure}return CHAMPS.every(function(k){return !errChamp(k)})}
 function lignes(){var L=[['Date',S.date&&!(S.e===0&&jourComplet(S.date))&&dateLongue(S.date)],['Heure',S.heure&&S.heure.replace(':',' h ')],['Couverts',S.n+' '+(S.n>1?'personnes':'personne')]];if(S.n>=ACOMPTE_DES)L.push(['Acompte',ACOMPTE+' € à verser après accord']);var nm=((S.f.prenom||'')+' '+(S.f.nom||'')).trim();if(S.e>0&&nm)L.push(['Au nom de',nm]);return L}
 function resume(){return '<h3>Votre demande</h3><dl>'+lignes().map(function(l){return '<div><dt>'+l[0]+'</dt><dd class="'+(l[1]?'':'vide')+'">'+(l[1]?esc(l[1]):'à choisir')+'</dd></div>'}).join('')+'</dl>'+(S.e<2?'<p>Réponse par e-mail.</p>':'')}
 function etapes(){return '<ol class="k-etapes">'+titres.map(function(t,i){return '<li class="'+(i<S.e?'k-ok':i===S.e?'en-cours':'')+'">'+t+'</li>'}).join('')+'</ol>'}
 function fermePanneau(){var r=new Date(CONGES.b);r.setDate(r.getDate()+1);return '<div class="k-merci k-panneau eq-conges"><svg class="eq-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v2M5.6 5.6l1.4 1.4M3 12h2M18.4 5.6 17 7M21 12h-2"/><path d="M4 20h16"/><path d="M7 20a5 5 0 0 1 10 0"/></svg><h3>On est en congés</h3><p>Les réservations en ligne rouvrent le '+dateLongue(r)+'.'+(R.conges_message?' '+esc(R.conges_message):'')+'</p><div class="k-actions" style="justify-content:center"><a class="k-bouton" href="tel:'+TELI+'">Appeler le '+TEL+'</a></div></div>'}
 function corps(){
  var auj2=jour0(new Date());
  if(cle(auj2)!==cle(auj)){auj=auj2;if(S.e===0&&S.date&&jour0(S.date)<auj){S.date=null;S.heure=null;var pj=jours().filter(function(j){return j.ok})[0];if(pj)S.date=pj.d}}
  nettoie();
  if(CONGES&&auj2>=CONGES.a&&auj2<=CONGES.b&&!jours().some(function(j){return j.ok}))return fermePanneau();
  if(S.e===2)return '<div class="k-merci k-panneau"><svg class="k-coche" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M20 33l8 8 16-17"/></svg><h3 tabindex="-1" id="k-merci">Merci '+esc(S.f.prenom)+', '+(S.ok&&S.ok.deja?'nous avons déjà votre demande':'c\'est envoyé&nbsp;!')+'</h3><p>'+(S.ok&&S.ok.remplace?'Elle remplace votre demande du '+esc(S.ok.remplace)+'.<br>':'')+(S.ok&&S.ok.deja?(S.ok.confirmee?'Votre table est confirmée.':'Elle ne compte qu\'une fois.')+' Une deuxième table&nbsp;? Appelez le <a href="tel:'+TELI+'" style="white-space:nowrap">'+TEL+'</a>.<br>':'')+(S.ok&&S.ok.confirmee?'':'Réponse par e-mail à <b>'+esc(S.f.email)+'</b>.')+(S.n>=ACOMPTE_DES?'<br>Acompte de '+ACOMPTE+'&nbsp;€&nbsp;: l\'équipe vous dit comment le verser.':'')+'</p>'+(S.date&&cle(S.date)===cle(jour0(new Date()))?jourMeme():'')+'<div class="k-actions" style="justify-content:center"><button type="button" class="k-retour" data-re>Faire une autre demande</button></div></div>';
  if(S.e===1){var f=S.f;
   function champ(k,lab,att){var m=S.vu[k]?errChamp(k):'';return '<label>'+lab+'<input name="'+k+'" '+att+' value="'+esc(f[k]||'')+'"'+(k==='tel'?'':' required')+' aria-describedby="e-'+k+'"'+(m?' aria-invalid="true"':'')+'><span class="k-err" id="e-'+k+'" aria-live="polite"'+(m?'':' hidden')+'>'+esc(m)+'</span></label>'}
   var ch=champ('prenom','Prénom','autocomplete="given-name"')+champ('nom','Nom','autocomplete="family-name"')
    +champ('tel','Téléphone <small>(facultatif)</small>','type="tel" inputmode="tel" autocomplete="tel" placeholder="04xx xx xx xx"')+champ('email','E-mail','type="email" inputmode="email" autocomplete="email" placeholder="pour recevoir la confirmation"')
    +'<label class="plein">Un mot pour l\'équipe <small>(facultatif)</small><textarea name="note" maxlength="600" placeholder="ex. un anniversaire, une allergie, une table en terrasse">'+esc(f.note||'')+'</textarea></label>'
    +'<label class="eq-miel" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>';
   return '<div class="'+(anim?'k-panneau':'')+'"><div class="k-champs">'+ch+'</div>'+(S.err?'<p class="eq-err" role="alert">'+esc(S.err)+' <a href="tel:'+TELI+'">Appeler le '+TEL+'</a></p>':'')+'<div class="k-actions"><button type="button" class="k-retour" data-ret>Retour</button><button type="button" class="k-bouton" data-env'+(S.envoi?' disabled':'')+'>'+(S.envoi?'<span class="eq-tourne" aria-hidden="true"></span>Envoi en cours…':'Envoyer ma demande')+'</button></div><div class="eq-nouv-l"><label class="eq-nouv"><input type="checkbox" name="sans_nouvelles"'+(S.f.sans_nouvelles?' checked':'')+'><span>Ne pas recevoir nos nouveautés</span></label><a class="eq-donnees" href="'+RAC+'confidentialite.html#nouveautes" target="_blank" rel="noopener">Vos données</a></div></div>'}
  if(S.n>max()){S.n=max();S.mx=true}   /* Hirwin a baissé le maximum entre-temps : on le dit */
  var js=jours(),cg=CONGES&&js.some(function(j){return j.cg});
  var haut=S.partie&&!valide(),h=(haut?'<p class="k-err k-err0" role="alert" style="margin:0 0 18px">'+esc(S.partie)+'</p>':'')+'<p class="k-lab">Quel jour ?<small>'+esc(($('[data-fermes]')||{}).textContent||'')+'</small></p><div class="k-defile">'+js.map(function(j){var on=S.date&&cle(S.date)===cle(j.d);return '<button type="button" class="k-jour'+(j.cg?' cg':j.cp?' cp':'')+'" data-jour="'+cle(j.d)+'" aria-pressed="'+!!on+'"'+(j.ok||j.cp?'':' disabled')+''+(j.fin?' aria-label="Congés jusqu\'au '+dateCourte(j.fin)+'"':'')+'><small'+(j.fin?' style="text-transform:none;letter-spacing:0"':'')+'>'+(j.fin?'jusqu\'au':JC[j.d.getDay()].replace('.',''))+'</small><b>'+(j.fin||j.d).getDate()+'</b><i>'+(j.cg?'congés':j.ok?MC[j.d.getMonth()]:j.cp?'complet':'fermé')+'</i></button>'}).join('')+'</div>'+'';
  if(jourComplet(S.date))return '<div class="'+(anim?'k-panneau':'')+'">'+h+panneauComplet(S.date)+'</div>';
  h+=jourMeme();
  var sl=slots(S.date),n=new Date();
  if(S.date&&sl.length&&/ le /.test(motComplet(S.date)))h+='<p class="k-reste" data-un-complet>'+(complets(S.date).midi?'Complet le midi, il reste des tables le soir.':'Complet le soir, il reste des tables le midi.')+'</p>';
  h+='<p class="k-lab">À quelle heure ?'+(S.date?'':'<small>Choisissez d\'abord un jour</small>')+'</p><div class="k-grille">'+(S.date?sl:['12:00','12:30','13:00','19:00','19:30','20:00']).map(function(t){var off=!S.date;if(S.date&&cle(S.date)===cle(jour0(n))){var p=t.split(':');off=(+p[0]*60+ +p[1])<=n.getHours()*60+n.getMinutes()+30}return '<button type="button" class="k-puce" data-heure="'+t+'" aria-pressed="'+(S.heure===t)+'"'+(off?' disabled':'')+'>'+t.replace(':',' h ')+'</button>'}).join('')+'</div>';
  if(S.date&&motDuJour(S.date)&&sl.length)h+='<p class="k-aide" data-un-service>Ce jour-là, on est '+motDuJour(S.date)+'.'+(finDu(S.date)?' Après '+sl[sl.length-1].replace(':',' h ').replace(' h 00',' h')+', <a href="tel:'+TELI+'">appelez-nous</a>.':'')+'</p>';
  h+='<p class="k-lab">Combien de personnes ?</p>'+(S.mx?'<p class="k-err k-err0" data-mx role="alert" style="margin:0 0 14px">En ligne, le maximum est maintenant de '+S.n+' '+(S.n>1?'personnes':'personne')+' par table.</p>':'')+'<div class="k-pas"><button type="button" data-pas="-1" aria-label="Moins"'+(S.n<=1?' disabled':'')+'>−</button><output>'+S.n+' '+(S.n>1?'personnes':'personne')+'</output><button type="button" data-pas="1" aria-label="Plus"'+(S.n>=max()?' disabled':'')+'>+</button></div><p class="k-aide">Plus de '+max()+'&nbsp;? <a href="tel:+32493557727">Appelez-nous</a>'+(max()<20?' (salle jusqu\'à 20).':'.')+'</p>'+(S.n>=ACOMPTE_DES?'<p class="k-aide eq-acompte" data-acompte>Dès '+ACOMPTE_DES+' personnes&nbsp;: acompte de <b>'+ACOMPTE+'&nbsp;€</b>, déduit de l\'addition.</p>':'');
  return '<div class="'+(anim?'k-panneau':'')+'">'+h+''+(S.err0&&!haut&&!valide()?'<p class="k-err k-err0" role="alert">'+esc(S.err0)+'</p>':'')+'<div class="k-actions"><span></span><button type="button" class="k-bouton'+(valide()?'':' k-attente')+'" data-suiv>'+(valide()?'Continuer':S.date?'Choisissez une heure':'Choisissez un jour')+'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></div>'}
 /* G-0188 (11/12) : table pour aujourd'hui = inviter à appeler (Hirwin gère mieux la journée) */
 function jourMeme(){if(!S.date||cle(S.date)!==cle(jour0(new Date()))){S.jm=false;return ''}var neuf=!S.jm;S.jm=true;return '<p class="eq-jm'+(neuf?' entre':'')+'" data-jour-meme><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg><span>Pour aujourd\'hui, appelez le <a href="tel:'+TELI+'">'+TEL+'</a>.</span></p>'}
 function rendu(){var af=document.activeElement,da=af&&el.contains(af)&&af.dataset||{},ou=af&&af.id==='k-complet'?'#k-complet':da.jour?'[data-jour="'+da.jour+'"]':da.heure?'[data-heure="'+da.heure+'"]':da.pas?'[data-pas="'+da.pas+'"]':'';var sx=(el.querySelector('.k-defile')||{}).scrollLeft;el.innerHTML='<div class="k-corps">'+etapes()+corps()+'</div><aside class="k-resume" aria-live="polite">'+resume()+'</aside>';var d2=el.querySelector('.k-defile');if(d2&&sx)d2.scrollLeft=sx;anim=false;if(S.envoi)$$('input,textarea,.k-retour',el).forEach(function(x){x.disabled=true;if(x.dataset&&'ret' in x.dataset)x.style.opacity=.4}); /* 25/12 : envoi en cours, rien ne change plus : le reçu montre ce qui est parti */if(ou){var rf=el.querySelector(ou);if(rf&&rf.disabled)rf=el.querySelector('[data-pas]:not([disabled])');if(rf)rf.focus({preventScroll:true})}
  if(S.voir&&S.e===0){S.voir=false;setTimeout(function(){var t=el.querySelector('#k-complet,.k-err0');if(t){t.setAttribute('tabindex','-1');t.focus({preventScroll:true})}el.scrollIntoView({block:'start',behavior:reduit?'auto':'smooth'})},120)}}
 /* 26/12 : retour au choix du jour et de l'heure, tout de suite (un double toucher n'envoie plus une demande sans heure), coordonnées gardées */
 function reprendre(m){S.e=0;S.err='';S.err0=S.partie=m;S.auto=false;S.voir=true;anim=true;rendu();if(history.state&&history.state.resa)history.back()}
 function envoyer(){
  if(S.f.site){S.f.site='';S.err='Votre navigateur a rempli un champ caché, rien n\'est parti. Touchez « Envoyer ma demande » encore une fois.';rendu();return}   /* champ caché rempli par le navigateur : jamais un bouton muet */
  if(!S.date||!S.heure||passe()){S.heure=null;reprendre('Cette heure est passée entre-temps : choisissez-en une autre.');return}
  if(navigator.onLine===false){S.err=S.doute?'Vous n\'êtes pas connecté à internet. Votre demande est peut-être arrivée tout à l\'heure : dès que le réseau revient, renvoyez-la, elle ne comptera qu\'une fois.':'Vous n\'êtes pas connecté à internet : rien n\'est parti. Réessayez dès que le réseau revient.';rendu();return} /* 23/12 : hors ligne, on sait que rien n'est parti */
  S.envoi=true;S.err='';rendu();var debut=Date.now();
  var corps={type:'resa',jour:cle(S.date),heure:S.heure,couverts:S.n,prenom:S.f.prenom,nom:S.f.nom,tel:S.f.tel,email:S.f.email,note:S.f.note||'',sans_nouvelles:!!S.f.sans_nouvelles,site:S.f.site||'',remplace:S.doute?S.doute.map(function(q){return {jour:q.jour,heure:q.heure,depuis:Math.max(0,debut-q.parti)}}):undefined,src:window.eqSource&&eqSource()};
  var ctl=window.AbortController?new AbortController():null,minu=setTimeout(function(){if(ctl)ctl.abort()},25000);
  fetch(API,{method:'POST',body:JSON.stringify(corps),signal:ctl&&ctl.signal}).then(function(r){return r.json()}).then(function(d){if(!d||typeof d.ok!=='boolean')throw 0;clearTimeout(minu);S.envoi=false;
   if(d.ok){S.ok=d;S.doute=null;S.e=2;anim=true;rendu();if(history.state&&history.state.resa)history.replaceState(null,'');$('#k-merci').focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:reduit?'auto':'smooth'})}
   else if(d&&d.complet){var rf=REFUS[d.jour]=REFUS[d.jour]||{};rf[d.service]=1;rf.le=Date.now();S.heure=null;S.auto=false;S.refus=cle(S.date);S.ferme=!jourComplet(S.date);S.err0=S.ferme?'Votre demande n\'est pas partie. '+d.erreur:'';S.voir=true;if(history.state&&history.state.resa)history.replaceState(null,'');S.e=0;anim=true;rendu();relireReglages()}
   else if(!d.garde&&(d.max||/ferm|pas disponible/.test(d.erreur||''))){S.heure=null;reprendre('Votre demande n\'est pas partie. '+d.erreur+' Vos coordonnées sont gardées.');relireReglages()}   /* 26/12 : jour fermé pendant que le client écrivait */
   else{S.err=(d&&d.erreur)||'La demande n\'est pas partie.';rendu()}})
  .catch(function(){clearTimeout(minu);S.envoi=false;S.doute=(S.doute||[]).concat({jour:corps.jour,heure:corps.heure,parti:debut});S.err='Pas de réponse : votre demande est peut-être arrivée. Renvoyez-la, elle ne comptera qu\'une fois.';rendu()});   /* 26/12 : le serveur v28 reconnaît la même demande */
 }
 el.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b||b.disabled||S.envoi)return;var d=b.dataset;
  if(d.jour){S.date=lit(d.jour);S.refus=S.partie='';if(S.ferme||jourComplet(S.date))S.err0='';if('autre' in d)setTimeout(function(){var c=el.querySelector('.k-defile [data-jour="'+d.jour+'"]');if(!c)return;var z=c.parentNode;z.scrollLeft=c.offsetLeft-z.offsetLeft-(z.clientWidth-c.offsetWidth)/2;c.focus({preventScroll:true});var y=c.getBoundingClientRect().top;if(y<90)scrollBy({top:y-130,behavior:reduit?'auto':'smooth'})},30);S.auto=S.ferme=false;if(S.heure&&(slots(S.date).indexOf(S.heure)<0||passe()))S.heure=null;if(S.heure)S.err0=''}
  else if(d.heure){S.heure=d.heure;S.auto=false;S.err0=S.partie=''}
  else if(d.pas)S.auto=S.mx=false,S.n=Math.max(1,Math.min(max(),S.n+ +d.pas));
  else if('suiv' in d){if(!valide()){S.err0=S.date?'Touchez une heure ci-dessus pour continuer.':'Touchez un jour ci-dessus pour continuer.';rendu();var g=el.querySelector(S.date?'.k-grille':'.k-defile');if(g)g.scrollIntoView({block:'center',behavior:reduit?'auto':'smooth'});return}S.err0='';S.e=1;anim=true;if(!(history.state&&history.state.resa))history.pushState({resa:1},'');rendu();var f=el.querySelector('input');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:reduit?'auto':'smooth'});return}
  else if('ret' in d){if(history.state&&history.state.resa){history.back();return}S.e=0;S.err='';anim=true}
  else if('env' in d){CHAMPS.forEach(function(k){S.vu[k]=true;majErr(k)});var x=CHAMPS.filter(function(k){return errChamp(k)})[0];if(x){var ix=el.querySelector('[name="'+x+'"]');if(ix){ix.focus({preventScroll:true});ix.scrollIntoView({block:'center',behavior:reduit?'auto':'smooth'})}return}envoyer();return}
  else if('re' in d){S={e:0,date:null,heure:null,n:2,f:{prenom:S.f.prenom,nom:S.f.nom,tel:S.f.tel,email:S.f.email,sans_nouvelles:S.f.sans_nouvelles},envoi:false,err:'',ok:null,vu:{},err0:''};anim=true}
  else return;rendu()});
 el.addEventListener('input',function(ev){var t=ev.target;if(!t.name)return;S.f[t.name]=t.type==='checkbox'?t.checked:t.value;if(S.vu[t.name])majErr(t.name);el.querySelector('.k-resume').innerHTML=resume()});
 el.addEventListener('focusout',function(ev){var t=ev.target;if(!t.name||CHAMPS.indexOf(t.name)<0)return;if(String(t.value||'').trim()||S.vu[t.name]){S.vu[t.name]=true;majErr(t.name)}});
 addEventListener('popstate',function(){var v=!!(history.state&&history.state.resa);if(S.e===2||S.envoi)return;if(S.e===1&&!v){S.e=0;S.err=''}else if(S.e===0&&v&&valide())S.e=1;else return;anim=true;rendu()});
 if(history.state&&history.state.resa)history.replaceState(null,'');   /* 26/12 : page rechargée à l'étape 2 */
 var p0=jours().filter(function(j){return j.ok})[0];if(p0){S.date=p0.d;S.auto=true}
 setInterval(function(){if(S.e===0&&cle(jour0(new Date()))!==cle(auj))rendu()},60000);
 rendu();
 function ouvert1(){var p1=jours().filter(function(j){return j.ok})[0];return p1?p1.d:null}
 function libre(d){if(enConges(d)||d<jour0(new Date()))return false;var s=slots(d);if(cle(d)!==cle(jour0(new Date())))return s.length>0;var n=new Date(),m=n.getHours()*60+n.getMinutes()+30;return s.some(function(t){var p=t.split(':');return +p[0]*60+ +p[1]>m})}
 function nettoie(){if(S.e!==0||!S.date)return;if(!libre(S.date)){S.heure=null;if(!S.auto&&jourComplet(S.date))S.err0='';else if(S.auto)S.date=ouvert1();else{S.date=null;S.ferme=true;S.err0=S.partie||'Ce jour n\'est plus proposé : choisissez-en un autre.'}}
  else if(S.heure&&slots(S.date).indexOf(S.heure)<0){S.heure=null;S.err0='Cette heure n\'est plus proposée : choisissez-en une autre.'}}
 return {maj:function(){if(S.e===0){if(S.auto&&!S.heure)S.date=null;nettoie();if(!S.date&&!S.ferme){S.date=ouvert1();S.auto=true}rendu()}}};
}

/* ---------- Barre du bas visible dès l'arrivée sur téléphone (appeler, réserver) ---------- */
function barreHaut(){var b=$('.k-barre');if(!b)return;var z=$$('main .btn.mag,#k-resa,#fetes-commande');function vu(e){var r=e.getBoundingClientRect();return r.height>0&&r.top<innerHeight-24&&r.bottom>70}   /* DA § 4 : la barre s'efface devant un bouton rose ou un formulaire */
 function f(){b.classList.add('haut');b.classList.toggle('cache',z.some(vu)||document.documentElement.classList.contains('nv-fige'))}addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f();setTimeout(f,900)}
/* ---------- v3 : la carte en grand (visionneuse) ---------- */
function visio(){
 var dl=$('#eq-visio');if(!dl||!dl.showModal)return;var L=[],i=0,im=$('#eq-visio-img'),n=$('#eq-visio-n');
 var zo=$('#eq-visio-zone');
 function zoom(on,x,y){if(!zo)return;var r=im.getBoundingClientRect(),fx=r.width?(x-r.left)/r.width:.5,fy=r.height?(y-r.top)/r.height:.3;zo.classList.toggle('grossi',on);if(on){zo.scrollLeft=fx*im.offsetWidth-zo.clientWidth/2;zo.scrollTop=fy*im.offsetHeight-zo.clientHeight/2}}
 if(zo)im.addEventListener('click',function(e){zoom(!zo.classList.contains('grossi'),e.clientX,e.clientY)});
 function voir(){zoom(false);if(zo){zo.scrollTop=0;zo.scrollLeft=0}im.src=L[i].src;im.alt=L[i].alt;n.textContent=(i+1)+' / '+L.length;$$('[data-v="-1"],[data-v="1"]',dl).forEach(function(b){b.hidden=L.length<2;b.disabled=(b.dataset.v==='-1'&&i===0)||(b.dataset.v==='1'&&i===L.length-1)});document.body.classList.add('visio-ouverte')}
 function grand(b){var g=b.getAttribute('data-src'),x=b.querySelector('img');if(g&&!(x&&x.hasAttribute('data-orig')&&x.getAttribute('src')!==x.getAttribute('data-orig')))return g;var ss=(x.getAttribute('srcset')||'').split(',').pop().trim().split(' ')[0];return ss||x.currentSrc||x.src}
 document.addEventListener('click',function(e){var b=e.target.closest('.cdm-page');var bo=e.target.closest('[data-boissons]');
  if(b){L=$$('#eq-carte-pages .cdm-page').map(function(p){return {src:grand(p),alt:p.querySelector('img').alt}});i=+b.getAttribute('data-page')||0;voir();dl.showModal();return}
  if(bo){L=[{src:RAC+'img/v3/menu-p1-hd.webp',alt:'Apéritifs, softs et cocktails d\'Equilibrio'},{src:RAC+'img/v3/menu-p4-hd.webp',alt:'La carte des vins, digestifs et boissons chaudes'}];i=0;voir();dl.showModal()}});
 dl.addEventListener('close',function(){document.body.classList.remove('visio-ouverte')});
 dl.addEventListener('click',function(e){var v=e.target.closest('[data-v]');if(e.target===dl||(v&&v.dataset.v==='x')){dl.close();return}if(v&&!v.disabled){i=Math.max(0,Math.min(L.length-1,i+ +v.dataset.v));voir()}});
 dl.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){i=Math.max(0,Math.min(L.length-1,i+(e.key==='ArrowRight'?1:-1)));voir()}});
}
/* ---------- v3 : carrousel des produits (défile seul, s'arrête au survol, au toucher ou au clavier) ---------- */
function carrousel(){
 var z=$('#eq-prods');if(!z)return;var rail=z.querySelector('.prods-rail');var vit=reduit?0:.45,cour=0,pause=0,vu=false,t0=0,acc=0,survol=false;
 if(!reduit){Array.prototype.slice.call(rail.children).forEach(function(k){var c=k.cloneNode(true);c.removeAttribute('id');c.setAttribute('aria-hidden','true');$$('a,button',c).forEach(function(x){x.setAttribute('tabindex','-1')});rail.appendChild(c)})}
 function moitie(){return rail.scrollWidth/2}
 function arret(ms){pause=Math.max(pause,performance.now()+(ms||0))}
 z.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')survol=true});
 z.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){survol=false;arret(600)}});
 z.addEventListener('pointerdown',function(){arret(5000)});
 z.addEventListener('touchstart',function(){arret(5000)},{passive:true});
 z.addEventListener('wheel',function(){arret(4000)},{passive:true});
 z.addEventListener('focusin',function(){arret(8000)});
 if('IntersectionObserver' in window)new IntersectionObserver(function(e){vu=e[0].isIntersecting}).observe(z);else vu=true;
 function pas(t){var dt=t0?Math.min(48,t-t0):16;t0=t;
  var cible=(vit&&vu&&!survol&&t>pause&&!document.hidden)?vit:0;cour+=(cible-cour)*Math.min(1,dt/260);if(cour<.01&&!cible)cour=0;
  if(cour){acc+=cour*dt/16;var n=Math.floor(acc);if(n){acc-=n;z.scrollLeft+=n;if(z.scrollLeft>=moitie())z.scrollLeft-=moitie()}}
  requestAnimationFrame(pas)}
 requestAnimationFrame(pas);
 $$('[data-pr]').forEach(function(b){b.addEventListener('click',function(){arret(6000);var w=(rail.querySelector('.prod')||{}).offsetWidth||320;var x=z.scrollLeft+(+b.dataset.pr)*(w+20);if(x<0)x+=moitie();z.scrollTo({left:x,behavior:reduit?'auto':'smooth'})})});
 z.addEventListener('scroll',function(){if(!reduit&&z.scrollLeft>=moitie())z.scrollLeft-=moitie()},{passive:true});
}
/* ---------- Plan Google Maps : chargé seulement quand on le demande (aucun traceur de Google avant) ---------- */
function plan(){$$('[data-plan]').forEach(function(b){b.addEventListener('click',function(){var f=document.createElement('iframe');f.src=b.getAttribute('data-plan');f.title='Plan Google Maps : Equilibrio, rue du Collège 3, Namur';f.setAttribute('allowfullscreen','');f.referrerPolicy='no-referrer-when-downgrade';f.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;border:0;border-radius:inherit';b.replaceWith(f)})})}
/* ---------- Démarrage ---------- */
visio();carrousel();plan();
var cache=null;try{cache=JSON.parse(localStorage.getItem('eq-site-v2')||'null')}catch(e){}
var el=$('#k-resa');if(el)window.EQ_RESA=resa(el);
barreHaut();
appliquer(cache||DEPART);
var NRL=0;
function relireReglages(){var n=++NRL;fetch(API).then(function(r){return r.json()}).then(function(d){if(n===NRL&&d&&d.ok){try{localStorage.setItem('eq-site-v2',JSON.stringify(d))}catch(e){}appliquer(d)}}).catch(function(){})}
relireReglages();
})();

/* case « nouveautés » (18/12) */(function(){var s=document.createElement('style');s.textContent='.k-bouton.k-attente:hover:not(:disabled){background:rgba(28,26,55,.06)}.eq-nouv{display:flex!important;flex-direction:row!important;align-items:flex-start;gap:12px;min-height:44px;cursor:pointer;text-align:left}.eq-nouv input{width:22px!important;height:22px!important;min-height:0!important;flex:none;margin:2px 0 0;padding:0;accent-color:currentColor}.eq-nouv small{display:block;font-size:13px;opacity:.8;margin-top:2px;font-weight:400}.eq-nouv.sous{margin-top:14px;font-size:16px;font-weight:500}.eq-nouv-l{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 16px;margin-top:12px}.eq-nouv-l .eq-nouv{align-items:center!important;font-size:16px;font-weight:500;margin:0}.eq-nouv-l .eq-nouv input{margin:0!important}.eq-donnees{display:inline-flex;align-items:center;min-height:44px;font-size:13px;color:inherit;opacity:.75;text-decoration:underline}';document.head.appendChild(s)})();
