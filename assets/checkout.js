/* Demo-Checkout: KEINE echte Zahlung, es werden keine Zahlungsdaten erhoben. */
(function(){
  'use strict';
  var cfg = window.CHECKOUT_CONFIG;
  var form = document.getElementById('checkout-form');
  var success = document.getElementById('success');
  var summary = document.getElementById('summary');
  var params = new URLSearchParams(location.search);
  var pre = params.get('plan');
  if (pre && form.querySelector('input[value="'+pre+'"]')) form.querySelector('input[value="'+pre+'"]').checked = true;
  function selected(){ var r = form.querySelector('input[name=plan]:checked'); return cfg.plans.find(function(p){return p.id===(r&&r.value);}); }
  function render(){ var p = selected(); summary.textContent = p ? (p.name + ' – ' + p.priceLabel) : 'Bitte Tarif wählen.'; }
  form.addEventListener('change', render); render();
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var p = selected();
    var ack = document.getElementById('ack');
    var err = document.getElementById('form-error');
    if (!p){ err.textContent = 'Bitte wähle einen Tarif.'; return; }
    if (!ack.checked){ err.textContent = 'Bitte bestätige, dass dies nur eine Demo ist.'; ack.focus(); return; }
    err.textContent = '';
    try { localStorage.setItem(cfg.storageKey, JSON.stringify({plan:p.id, name:p.name, at:new Date().toISOString(), demo:true})); } catch(_){}
    form.hidden = true; success.hidden = false;
    document.getElementById('success-plan').textContent = p.name;
    document.getElementById('demo-ref').textContent = 'DEMO-' + Math.random().toString(36).slice(2,8).toUpperCase();
    success.querySelector('h2').focus();
  });
  document.getElementById('reset-plan').addEventListener('click', function(){
    try { localStorage.removeItem(cfg.storageKey); } catch(_){}
    location.href = location.pathname;
  });
})();
