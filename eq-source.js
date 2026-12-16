/* Equilibrio · d'où viennent les visiteurs (réseaux sociaux, Google, pubs).
   Lit les étiquettes utm_* du lien (ou, à défaut, le site d'où l'on arrive), les garde le temps de la visite (sessionStorage,
   aucun cookie, aucun pixel, rien de personnel) et compte une visite par session au serveur. La réservation, le bon cadeau
   et le jeu envoient ensuite cette provenance avec la demande : on sait quel post a amené quelle table. */
(function(){
 var API='https://script.google.com/macros/s/AKfycbzgZawvwCCx422HWRS9OVxZZA3gacCVsxzL70LTnNrcWsO4JefFVEjhS7r1O39ecMU6/exec',K='eq-src';
 function lire(){try{return JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){return null}}
 window.eqSource=lire;
 try{
  if(lire())return;
  var q=new URLSearchParams(location.search),o={},r='';
  ['source','medium','campaign','content'].forEach(function(k){var v=q.get('utm_'+k);if(v)o[k]=v.toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,60)});
  var AL={fb:'facebook',ig:'instagram',an:'audience_network',msg:'messenger'};if(o.source&&AL[o.source])o.source=AL[o.source];   // Meta {{site_source_name}}
  if(!o.source){try{r=new URL(document.referrer).hostname}catch(e){}
   if(/(^|\.)instagram\.com$/.test(r))o.source='instagram';else if(/(^|\.)(facebook\.com|fb\.me|fb\.com)$/.test(r))o.source='facebook';
   else if(/(^|\.)google\./.test(r))o.source='google';else if(/(^|\.)whatsapp\./.test(r))o.source='whatsapp';
   if(o.source)o.medium='referral'}
  if(!o.source)return;
  o.page=location.pathname.slice(0,40);
  sessionStorage.setItem(K,JSON.stringify(o));
  fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({type:'visite',src:o}),keepalive:true}).catch(function(){});
 }catch(e){}
})();
