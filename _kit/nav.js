/* Equilibrio · le menu (pages et sous-pages). Aucune donnée : ouvre, ferme, et cache « Le jeu » ou « Bons cadeaux » si Hirwin les a éteints dans son espace. */
(function(){
'use strict';
var d=document,h=d.documentElement,p=d.getElementById('nv-p'),b=d.querySelector('.nv-menu');
function tous(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))}
/* Réglages d'Hirwin déjà lus par le site (même mémoire que eq.js), pour les pages sans eq.js */
try{var R=(JSON.parse(localStorage.getItem('eq-site-v2')||'null')||{}).reglages||{},a=new Date(),j=a.getFullYear()+'-'+('0'+(a.getMonth()+1)).slice(-2)+'-'+('0'+a.getDate()).slice(-2);
 if(R.jeu_toujours==='non'&&!(R.conges_debut&&R.conges_debut<=j&&j<=R.conges_fin))tous('[data-lien-jeu]').forEach(function(e){e.hidden=true});
 if(R.bons_actif==='non')tous('[data-lien-bons]').forEach(function(e){e.hidden=true});
}catch(e){}
if(new Date()>new Date(2026,11,29))tous('[data-lien-fetes]').forEach(function(e){e.hidden=true});
/* Panneau */
if(p&&b&&p.showModal){
 var ferme=function(){if(p.open)p.close()};
 b.addEventListener('click',function(){p.showModal();h.classList.add('nv-fige');b.setAttribute('aria-expanded','true');p.querySelector('.co').scrollTop=0});
 p.addEventListener('close',function(){h.classList.remove('nv-fige');b.setAttribute('aria-expanded','false')});
 p.addEventListener('click',function(e){if(e.target===p||e.target.closest('[data-nv-ferme]')||e.target.closest('a'))ferme()});
 addEventListener('pageshow',function(e){if(e.persisted)ferme()});
 matchMedia('(min-width:1061px)').addEventListener('change',function(m){if(m.matches)ferme()});
}
/* Sous-menus au clic et au clavier (au survol : CSS) */
var gr=tous('.nv-liens .gr');
function range(sauf){gr.forEach(function(g){if(g!==sauf){g.classList.remove('ouvert');g.querySelector('.nv-plus').setAttribute('aria-expanded','false')}})}
gr.forEach(function(g){var c=g.querySelector('.nv-plus');
 c.addEventListener('click',function(){var o=g.classList.toggle('ouvert');c.setAttribute('aria-expanded',String(o));range(g)});
 g.addEventListener('focusout',function(e){if(!g.contains(e.relatedTarget))range()});
 g.addEventListener('keydown',function(e){if(e.key==='Escape'&&g.classList.contains('ouvert')){range();c.focus()}})});
d.addEventListener('click',function(e){if(!e.target.closest('.nv-liens .gr'))range();else if(e.target.closest('.nv-sous a'))range()});
})();
