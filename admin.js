/* ADCR Awards — админка: статусы работ, ручная отметка оплаты и добавление счетов.
   Работает с теми же демо-данными, что и кабинет участника (lk.js). */
(function () {
  'use strict';
  var L = window.ADCR_LK; if (!L || !document.getElementById('adm')) return;
  var $ = function (s) { return document.querySelector(s); };
  var db = L.store.get, esc = L.esc, fmt = L.fmt;
  var owners = function () { var o = []; db().works.forEach(function (w) { if (o.indexOf(w.owner) < 0) o.push(w.owner); }); return o; };
  var opts = function (list, cur) { return list.map(function (v) { var val = Array.isArray(v) ? v[0] : v, lab = Array.isArray(v) ? v[1] : v; return '<option value="' + esc(val) + '"' + (val === cur ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join(''); };
  var PAY_OPTS = [['due', 'Не оплачено'], ['billed', 'Счёт выставлен'], ['paid', 'Оплачено']];

  function renderWorks() {
    var o = $('#admOwner').value, p = $('#admPay').value;
    var rows = db().works.filter(function (w) { return (!o || w.owner === o) && (!p || w.pay === p); });
    $('#admWorks').innerHTML = rows.length ? rows.map(function (w) {
      return '<tr><td><b>' + esc(w.title) + '</b><small>№ ' + w.id + '</small></td><td>' + esc(w.owner) + '</td><td>' + esc(L.catLine(w)) + '<small>' + esc(w.nom) + '</small></td>' +
        '<td>' + fmt(L.price(w.cat, w.team)) + ' ₽</td>' +
        '<td><select class="input" data-status="' + w.id + '" aria-label="Статус работы">' + opts(L.STATUSES, w.status) + '</select></td>' +
        '<td><select class="input" data-pay="' + w.id + '" aria-label="Статус оплаты">' + opts(PAY_OPTS, w.pay) + '</select></td></tr>';
    }).join('') : '<tr><td colspan="6" class="adm-empty">Нет работ по фильтру</td></tr>';
  }

  function renderBills() {
    $('#admBills').innerHTML = db().bills.map(function (b, i) {
      return '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.date) + '</td><td>' + esc(b.owner) + '</td><td>' + esc(L.billWhat(b)) + '</td><td>' + esc(b.method || '') + '</td><td>' + fmt(b.sum) + ' ₽</td>' +
        '<td><select class="input" data-bill="' + i + '" aria-label="Статус счёта">' + opts(['Не оплачен', 'Оплачен'], b.status) + '</select></td></tr>';
    }).join('');
  }

  function renderForm() {
    var o = $('#bOwner').value;
    var list = db().works.filter(function (w) { return w.owner === o && w.pay !== 'paid'; });
    $('#bWorks').innerHTML = list.length ? list.map(function (w) {
      return '<label class="check"><input type="checkbox" value="' + w.id + '" checked><span class="check__box" aria-hidden="true"></span><span>' + esc(w.title) + ' · ' + esc(w.nom) + ' — ' + fmt(L.price(w.cat, w.team)) + ' ₽</span></label>';
    }).join('') : '<p class="adm-empty">У участника нет неоплаченных работ.</p>';
    calcSum();
  }
  function picked() { return Array.prototype.map.call(document.querySelectorAll('#bWorks input:checked'), function (i) { return L.workById(Number(i.value)); }); }
  function calcSum() { $('#bSum').value = picked().reduce(function (a, w) { return a + L.price(w.cat, w.team); }, 0) || ''; }

  function renderAll() {
    var o = owners();
    var cur = $('#admOwner').value;
    $('#admOwner').innerHTML = '<option value="">Все участники</option>' + opts(o, cur);
    var bo = $('#bOwner').value || o[0];
    $('#bOwner').innerHTML = opts(o, bo);
    renderWorks(); renderBills(); renderForm();
  }

  $('#admOwner').addEventListener('change', renderWorks);
  $('#admPay').addEventListener('change', renderWorks);
  $('#admWorks').addEventListener('change', function (e) {
    var id = Number(e.target.getAttribute('data-status') || e.target.getAttribute('data-pay')); if (!id) return;
    var w = L.workById(id);
    if (e.target.hasAttribute('data-status')) w.status = e.target.value; else w.pay = e.target.value;
    L.store.save(); renderAll();
  });
  $('#admBills').addEventListener('change', function (e) {
    var b = db().bills[Number(e.target.getAttribute('data-bill'))]; if (!b) return;
    b.status = e.target.value;
    b.works.forEach(function (id) { var w = L.workById(id); if (w) w.pay = b.status === 'Оплачен' ? 'paid' : 'billed'; });
    L.store.save(); renderAll();
  });
  $('#bOwner').addEventListener('change', renderForm);
  $('#bWorks').addEventListener('change', calcSum);
  $('#bDate').value = L.today();
  $('#admForm').addEventListener('change', function (e) {
    if (e.target.type !== 'file') return;
    var l = e.target.closest('.file'); l.classList.toggle('is-filled', !!e.target.files.length);
    l.querySelector('span').textContent = e.target.files.length ? e.target.files[0].name : 'Выберите файл';
  });
  $('#admForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var ws = picked(), num = $('#bNum'), sum = Number(String($('#bSum').value).replace(/\s/g, ''));
    num.classList.toggle('is-error', !num.value.trim());
    if (!ws.length || !num.value.trim() || !sum) return;
    var paid = document.querySelector('input[name="bStatus"]:checked').value === 'paid';
    ws.forEach(function (w) { w.pay = paid ? 'paid' : 'billed'; });
    var file = document.querySelector('#admForm input[type=file]').files.length;
    db().bills.unshift({ id: num.value.trim(), owner: $('#bOwner').value, date: $('#bDate').value || L.today(), works: ws.map(function (w) { return w.id; }), sum: sum, status: paid ? 'Оплачен' : 'Не оплачен', method: $('#bMethod').value, doc: file ? 'Файл счёта' : (paid ? 'Чек' : 'Счёт') });
    L.store.save();
    e.target.reset(); $('#bDate').value = L.today();
    document.querySelector('#admForm .file span').textContent = 'Выберите файл';
    document.querySelector('#admForm .file').classList.remove('is-filled');
    var s = $('#bSaved'); s.hidden = false; setTimeout(function () { s.hidden = true; }, 2500);
    renderAll();
  });
  $('#admReset').addEventListener('click', function () { L.store.reset(); renderAll(); });

  /* активный пункт меню по скроллу */
  var links = Array.prototype.slice.call(document.querySelectorAll('.lk-tabs a'));
  window.addEventListener('scroll', function () {
    var cur = links[0];
    links.forEach(function (a) { var t = document.querySelector(a.getAttribute('href')); if (t && t.getBoundingClientRect().top < 140) cur = a; });
    links.forEach(function (a) { var on = a === cur; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }, { passive: true });

  renderAll();
})();
