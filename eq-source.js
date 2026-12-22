/* Equilibrio · d'où viennent les visiteurs (réseaux sociaux, Google, pubs, autres sites).
   Lit les étiquettes utm_* du lien (ou, à défaut, le site d'où l'on arrive), les garde le temps de la visite (sessionStorage,
   aucun cookie, aucun pixel, rien de personnel) et compte une visite par session au serveur. La réservation, le bon cadeau
   et le jeu envoient ensuite cette provenance avec la demande : on sait quel post a amené quelle table.
   18/12 : les autres sites (namurtourisme.be, happycow.net…) sont comptés sous leur nom ; une messagerie n'est plus prise pour Google. */
(function(){
 var API='https://script.google.com/macros/s/AKfycbzgZawvwCCx422HWRS9OVxZZA3gacCVsxzL70LTnNrcWsO4JefFVEjhS7r1O39ecMU6/exec',K='eq-src';
 /* 22/12 : « ne pas me suivre » (même contrôle que parcours.js, promis page Confidentialité) : rien compté, rien gardé, rien joint à une demande */
 var NON=navigator.doNotTrack==1||navigator.globalPrivacyControl;
 function lire(){if(NON)return null;try{return JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){return null}}
 window.eqSource=lire;lire.api=API;
 try{
  if(NON){sessionStorage.removeItem(K);return}
  if(lire())return;
  var q=new URLSearchParams(location.search),o={},r='';
  ['source','medium','campaign','content'].forEach(function(k){var v=q.get('utm_'+k);if(v)o[k]=v.toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,60)});
  var AL={fb:'facebook',ig:'instagram',an:'audience_network',msg:'messenger'};if(o.source&&AL[o.source])o.source=AL[o.source];   // Meta {{site_source_name}}
  if(!o.source){try{r=new URL(document.referrer).hostname.toLowerCase().replace(/^(www|m|l|lm)\./,'')}catch(e){}
   if(/(^|\.)instagram\.com$/.test(r))o.source='instagram';else if(/(^|\.)(facebook\.com|fb\.me|fb\.com)$/.test(r))o.source='facebook';
   else if(/^(mail|webmail|outlook)\.|\.mail\.|^com\.google\.android\.gm$/.test(r))o.source='mail';
   else if(/(^|\.)google\.|googlequicksearchbox/.test(r))o.source='google';else if(/(^|\.)whatsapp\./.test(r))o.source='whatsapp';
   else if(r&&r!==location.hostname.replace(/^www\./,''))o.source=r.replace(/[^a-z0-9._-]/g,'').slice(0,60);
   if(o.source)o.medium=o.source==='mail'?'email':'referral'}
  if(!o.source)return;
  o.page=location.pathname.slice(0,40);
  sessionStorage.setItem(K,JSON.stringify(o));
  fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({type:'visite',src:o}),keepalive:true}).catch(function(){});
 }catch(e){}
})();
