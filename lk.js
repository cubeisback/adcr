/* ADCR Awards — личный кабинет участника и админка (демо-данные в localStorage).
   Разделы переключаются по адресу: lk.html#works, #submit, #bills, #profile, #company, #associations, #voting.
   На бэкенде данные из store заменяются ответами API. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var today = function () { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); };

  /* ============================================================ справочники */
  var CATS = {
    ad: { name: 'Реклама', rd: true, icon: 'icon-advertising', who: 'Агентства и компании, работающие в РФ', price: '34 000 ₽',
      subs: [{ name: 'Кино и видео', noms: ['Мастерство – режиссура, кинематография и монтаж', 'Мастерство – музыка и звук', 'Мастерство – анимация, визуальные эффекты, трёхмерная графика'] },
             { name: 'Интегрированные кампании', noms: ['Интегрированная кампания', 'Социальная реклама'] }] },
    design: { name: 'Дизайн', rd: true, icon: 'icon-design', who: 'Агентства, студии и компании, работающие в РФ', price: '34 000 ₽',
      subs: [{ name: 'Диджитал дизайн', noms: ['Диджитал дизайн для некоммерческих и благотворительных организаций', 'Дизайн пользовательского интерфейса и опыт пользователя для веб-сайтов', 'Дизайн пользовательского интерфейса для мобильных устройств', 'Креативное использование искусственного интеллекта в диджитал дизайне', 'Мастерство визуализации данных', 'Мастерство: лучшие визуальные решения, эффекты, анимация'] },
             { name: 'Коммуникационный дизайн', noms: ['Айдентика', 'Дизайн упаковки'] }] },
    stud: { name: 'Студенты', rd: false, icon: 'icon-students', who: 'Учащиеся и выпускники рекламных школ и профильных вузов до 25 лет', price: 'от 4 000 ₽',
      subs: [{ name: 'Дизайн', noms: ['Айдентика', 'Плакат', 'Шрифт и типографика'] }, { name: 'Реклама', noms: ['Рекламная кампания', 'Видео'] }] },
    young: { name: 'Молодые креаторы', rd: false, icon: 'icon-creators', who: 'Креаторы без профильного образования, без ограничения по возрасту', price: 'от 7 000 ₽',
      subs: [{ name: 'Дизайн', noms: ['Айдентика', 'Плакат', 'Шрифт и типографика'] }, { name: 'Реклама', noms: ['Рекламная кампания', 'Видео'] }] }
  };
  var CAT_ORDER = ['ad', 'design', 'stud', 'young'];
  var price = function (cat, team) {
    var k = Math.min(Math.max(team || 1, 1), 3) - 1;
    if (cat === 'stud') return [4000, 6000, 8000][k];
    if (cat === 'young') return [7000, 10500, 14000][k];
    return 34000;
  };
  var catLine = function (w) { return CATS[w.cat].name + ' / ' + CATS[w.cat].subs[w.sub].name; };
  /* оплата работы: due — не оплачена, billed — счёт выставлен, paid — оплачена */
  var PAY_LABEL = { due: 'Не оплачено', billed: 'Счёт выставлен', paid: 'Оплачено' };
  var STATUSES = ['Новая', 'На доработке', 'Проверена', 'Отклонена'];

  /* ============================================================ хранилище (демо) */
  var KEY = 'adcr-lk-demo-v2';
  var ME = 'Студия «Линия»';
  var SEED = {
    uid: 100,
    works: [
      { id: 1, title: 'Ребрендинг кооператива «Поле»', cat: 'design', sub: 1, nom: 'Айдентика', status: 'Проверена', pay: 'paid', team: 1, cover: 'assets/cases/krylya-lyubvi.jpg', owner: 'Студия «Линия»' },
      { id: 2, title: 'Ребрендинг кооператива «Поле»', cat: 'design', sub: 1, nom: 'Дизайн упаковки', status: 'Новая', pay: 'due', team: 1, cover: 'assets/cases/krylya-lyubvi.jpg', owner: 'Студия «Линия»' },
      { id: 3, title: 'Кампания «Город слышит»', cat: 'ad', sub: 0, nom: 'Мастерство – музыка и звук', status: 'Новая', pay: 'due', team: 1, cover: 'assets/cases/dogumentalki.jpg', owner: 'Студия «Линия»' },
      { id: 4, title: 'Шрифт «Северный»', cat: 'stud', sub: 0, nom: 'Шрифт и типографика', status: 'Проверена', pay: 'paid', team: 2, cover: 'assets/cases/lososiny.jpg', owner: 'Студия «Линия»' },
      { id: 5, title: 'Сериал «Догументалки»', cat: 'ad', sub: 1, nom: 'Интегрированная кампания', status: 'Новая', pay: 'due', team: 1, cover: 'assets/cases/dogumentalki.jpg', owner: 'Агентство «Север»' },
      { id: 6, title: 'Плакаты для фестиваля «Волна»', cat: 'young', sub: 0, nom: 'Плакат', status: 'На доработке', pay: 'due', team: 3, cover: null, owner: 'Мария Иванова' },
      { id: 7, title: 'Айдентика книжного «Полка»', cat: 'stud', sub: 0, nom: 'Айдентика', status: 'Новая', pay: 'due', team: 1, cover: 'assets/cases/lososiny.jpg', owner: 'Иван Петров' }
    ],
    bills: [
      { id: '2719', owner: 'Студия «Линия»', date: '03.12.2026', works: [1], sum: 34000, status: 'Оплачен', method: 'Счёт на сайте', doc: 'Счёт-оферта' },
      { id: '2724', owner: 'Студия «Линия»', date: '10.12.2026', works: [4], sum: 6000, status: 'Оплачен', method: 'Timepad', doc: 'Чек' }
    ]
  };
  var store = (function () {
    var data;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || !data.works) data = JSON.parse(JSON.stringify(SEED));
    return {
      get: function () { return data; },
      save: function () { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
      reset: function () { data = JSON.parse(JSON.stringify(SEED)); this.save(); }
    };
  })();
  var db = store.get;
  var workById = function (id) { return db().works.filter(function (w) { return w.id === id; })[0]; };
  var billWhat = function (b) { return b.works.map(function (id) { var w = workById(id); return w ? w.nom : 'Работа удалена'; }).join(', '); };
  window.ADCR_LK = { CATS: CATS, price: price, fmt: fmt, esc: esc, store: store, catLine: catLine, PAY_LABEL: PAY_LABEL, STATUSES: STATUSES, workById: workById, billWhat: billWhat, today: today };

  /* ============================================================ мобильное меню (как на главной) */
  (function () {
    var btn = document.getElementById('navBurger'), menu = document.getElementById('navMenuMobile');
    if (!btn || !menu) return;
    function set(open) {
      document.documentElement.classList.toggle('is-mnav', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    btn.addEventListener('click', function () { set(!document.documentElement.classList.contains('is-mnav')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) set(false); });
  })();

  /* кнопки: пятно света под курсором, как на главной */
  document.addEventListener('pointermove', function (e) {
    var b = e.target.closest && e.target.closest('.btn');
    if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* шапка темнеет при скролле, как на главной */
  (function () {
    var n = $('.nav'); if (!n) return;
    var f = function () { n.classList.toggle('is-scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', f, { passive: true }); f();
  })();

  if (!$('#lk')) return; // дальше — только кабинет участника

  /* ============================================================ роутинг по разделам */
  var SCREENS = ['works', 'submit', 'done', 'bills', 'profile', 'company', 'associations', 'voting'];
  var form = { cat: null, sub: 0, nom: null, editId: null, members: [1] };
  var current = null;

  function go(name, keepForm) {
    if (SCREENS.indexOf(name) < 0) name = 'works';
    if (name === 'submit' && !keepForm && current !== 'submit') resetForm({});
    current = name;
    $$('.lk-screen').forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-screen') === name); });
    var tab = name === 'done' ? 'submit' : name;
    $$('#lkTabs a').forEach(function (a) { var on = a.getAttribute('data-tab') === tab; a.classList.toggle('is-active', on); if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
    render();
  }
  function route() { go((location.hash || '#works').slice(1)); }
  function nav(name, keepForm) {
    if (location.hash.slice(1) === name) go(name, keepForm);
    else { skipNext = keepForm; location.hash = name; }
    var top = $('.lk-head').offsetHeight - $('.nav').offsetHeight;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
  }
  var skipNext = false;
  window.addEventListener('hashchange', function () { var k = skipNext; skipNext = false; go(location.hash.slice(1), k); });

  /* ============================================================ отрисовка */
  var ICONS = {
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var myWorks = function () { return db().works.filter(function (w) { return w.owner === ME; }); };
  var unpaid = function () { return myWorks().filter(function (w) { return w.pay !== 'paid'; }); };
  var payable = function () { return myWorks().filter(function (w) { return w.pay === 'due'; }); };
  var sumOf = function (list) { return list.reduce(function (a, w) { return a + price(w.cat, w.team); }, 0); };
  var coverHtml = function (w) { return w.cover ? '<img src="' + esc(w.cover) + '" alt="" loading="lazy">' : '<span class="work__mono" aria-hidden="true">' + esc(CATS[w.cat].name.charAt(0)) + '</span>'; };

  function render() {
    var due = unpaid();
    var badge = $('#billsBadge');
    badge.hidden = !due.length; badge.textContent = due.length;
    if (current === 'works') renderWorks();
    if (current === 'submit') renderForm();
    if (current === 'done') renderDone();
    if (current === 'bills') renderBills();
  }

  function renderWorks() {
    var works = myWorks(), due = unpaid().filter(function (w) { return w.pay === 'due'; });
    $('#worksUnpaid').hidden = !due.length;
    $('#worksUnpaidText').innerHTML = 'Не оплачено работ: <b>' + due.length + '</b> на сумму <b>' + fmt(sumOf(due)) + ' ₽</b>. Оплатить можно одним платежом.';
    $('#worksEmpty').hidden = works.length > 0;
    $('#worksGrid').innerHTML = works.map(function (w) {
      return '<article class="work">' +
        '<div class="work__cover">' + coverHtml(w) + '<span class="work__status' + (w.status === 'Проверена' ? ' work__status--checked' : '') + '">' + esc(w.status) + '</span></div>' +
        '<p class="work__cat">' + esc(catLine(w)) + '</p>' +
        '<h3 class="work__title">' + esc(w.title) + '</h3>' +
        '<p class="work__nom">' + esc(w.nom) + '</p>' +
        '<div class="work__foot"><span class="work__pay' + (w.pay === 'due' ? ' work__pay--due' : '') + '">' + PAY_LABEL[w.pay] + '</span><div class="work__acts">' +
          '<button type="button" class="ico-btn" data-act="preview" data-id="' + w.id + '" aria-label="Предпросмотр" title="Предпросмотр">' + ICONS.eye + '</button>' +
          '<button type="button" class="ico-btn" data-act="edit" data-id="' + w.id + '" aria-label="Редактировать" title="Редактировать">' + ICONS.edit + '</button>' +
          '<button type="button" class="ico-btn" data-act="copy" data-id="' + w.id + '" aria-label="Скопировать" title="Скопировать в другую номинацию">' + ICONS.copy + '</button>' +
          (w.pay === 'paid' ? '' : '<button type="button" class="ico-btn" data-act="del" data-id="' + w.id + '" aria-label="Удалить" title="Удалить">' + ICONS.del + '</button>') +
        '</div></div></article>';
    }).join('');
  }

  $('#worksGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var w = workById(Number(b.getAttribute('data-id'))); if (!w) return;
    var act = b.getAttribute('data-act');
    if (act === 'preview') openPreview(w.title, catLine(w) + ' · ' + w.nom, w.cover);
    if (act === 'edit') { resetForm({ cat: w.cat, sub: w.sub, nom: w.nom, editId: w.id, title: w.title, team: w.team }); nav('submit', true); }
    if (act === 'copy') { resetForm({ cat: w.cat, sub: w.sub, nom: null, title: w.title, team: w.team }); nav('submit', true); }
    if (act === 'del') {
      if (!window.confirm('Удалить работу «' + w.title + '»?')) return;
      db().works = db().works.filter(function (x) { return x.id !== w.id; }); store.save(); render();
    }
  });

  /* ---------------------------------------------------- подача работы */
  $('#catTiles').innerHTML = CAT_ORDER.map(function (k) {
    var c = CATS[k];
    return '<button type="button" class="cat" data-cat="' + k + '" aria-pressed="false"><img class="cat__icon" src="assets/categories/' + c.icon + '.svg" alt="" width="44" height="44"><span class="cat__name">' + c.name + '</span><span class="cat__who">' + c.who + '</span><span class="cat__price">' + c.price + '</span></button>';
  }).join('');
  $('#catTiles').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b) return;
    form.cat = b.getAttribute('data-cat'); form.sub = 0; form.nom = null; renderForm();
  });

  function resetForm(p) {
    form = { cat: p.cat || null, sub: p.sub || 0, nom: p.nom || null, editId: p.editId || null, members: [] };
    for (var i = 0; i < (p.team || 1); i++) form.members.push(++db().uid);
    var f = $('#workForm'); f.reset();
    $('#fTitle').value = p.title || '';
    $$('.file', f).forEach(function (l) { l.classList.remove('is-filled'); });
    $('#team').innerHTML = '';
    form.members.forEach(addMemberRow);
  }

  function addMemberRow(id) {
    var mk = form.cat && !CATS[form.cat].rd;
    var row = document.createElement('div');
    row.className = 'member' + (mk ? ' member--mk' : '');
    row.setAttribute('data-member', id);
    row.innerHTML = '<div class="field"><label class="field__label">ФИО *</label><input class="input" aria-label="ФИО"></div>' +
      '<div class="field" data-only="mk"><label class="field__label">Возраст *</label><input class="input" type="number" min="14" max="99" aria-label="Возраст"></div>' +
      '<div class="field"><label class="field__label">Должность *</label><input class="input" aria-label="Должность"></div>' +
      '<div class="field"><label class="field__label">Соцсети</label><input class="input" aria-label="Соцсети"></div>' +
      '<button type="button" class="ico-btn" data-remove aria-label="Удалить участника">' + ICONS.x + '</button>';
    $('#team').appendChild(row);
  }
  $('#addMember').addEventListener('click', function () { var id = ++db().uid; form.members.push(id); addMemberRow(id); renderForm(); });
  $('#team').addEventListener('click', function (e) {
    var b = e.target.closest('[data-remove]'); if (!b || form.members.length < 2) return;
    var row = b.closest('[data-member]'), id = Number(row.getAttribute('data-member'));
    form.members = form.members.filter(function (x) { return x !== id; }); row.remove(); renderForm();
  });

  $('#fSub').addEventListener('change', function () { form.sub = Number(this.value); form.nom = null; renderForm(); });
  $('#fNoms').addEventListener('change', function (e) { if (e.target.name === 'nom') { form.nom = e.target.value; renderForm(); } });
  $('#fAgree').addEventListener('change', function () { renderForm(); });
  $('#workForm').addEventListener('change', function (e) {
    if (e.target.type !== 'file') return;
    var l = e.target.closest('.file'), n = e.target.files.length;
    l.classList.toggle('is-filled', n > 0);
    l.querySelector('span').textContent = n === 1 ? e.target.files[0].name : n > 1 ? 'Выбрано файлов: ' + n : (e.target.multiple ? 'Выберите файлы' : 'Выберите файл');
  });

  function renderForm() {
    var c = form.cat ? CATS[form.cat] : null;
    $$('#catTiles .cat').forEach(function (b) { var on = b.getAttribute('data-cat') === form.cat; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#noCatHint').hidden = !!c;
    $('#workForm').hidden = !c;
    $('#submitTitle').textContent = form.editId ? 'Редактировать работу' : 'Подать работу';
    if (!c) return;
    var f = $('#workForm');
    $$('[data-only]', f).forEach(function (el) { el.hidden = el.getAttribute('data-only') !== (c.rd ? 'rd' : 'mk'); });
    $$('.member', f).forEach(function (m) { m.classList.toggle('member--mk', !c.rd); });
    var sub = $('#fSub');
    sub.innerHTML = c.subs.map(function (s, i) { return '<option value="' + i + '">' + esc(s.name) + '</option>'; }).join('');
    sub.value = String(form.sub);
    $('#fNoms').innerHTML = c.subs[form.sub].noms.map(function (n) {
      return '<label class="radio"><input type="radio" name="nom" value="' + esc(n) + '"' + (form.nom === n ? ' checked' : '') + '><span class="radio__dot" aria-hidden="true"></span><span>' + esc(n) + '</span></label>';
    }).join('');
    $('#fCommWrap').hidden = !(c.rd && form.nom && form.nom.indexOf('Мастерство –') === 0);
    $('#fD4Label').textContent = (c.rd ? 'Результаты проекта' : 'Итоговый вывод: на что жюри обратить внимание') + ' *';
    $('#teamTitle').textContent = c.rd ? 'Состав креативной команды' : 'Участники';
    $('#teamHint').textContent = c.rd ? 'Без ограничения по числу участников. Instagram и другие запрещённые в РФ соцсети помечайте звёздочкой. Жюри эти данные не видит.' : 'Укажите всех, включая себя. Возраст подтверждается документом на adcrclub@akarussia.ru. Жюри эти данные не видит.';
    $('#fPrice').textContent = fmt(price(form.cat, form.members.length)) + ' ₽';
    $('#fPayNote').textContent = (c.rd ? '' : 'Цена зависит от числа участников: 1, 2 или 3 и более. ') + 'Оплатить можно после отправки в разделе «Счета и оплата»: выберите одну или несколько работ и оплатите одним платежом.';
    $('#fSend').textContent = form.editId ? 'Сохранить изменения' : 'Отправить работу';
    $('#fSend').classList.toggle('is-disabled', !(form.nom && $('#fAgree').checked));
  }

  $('#fPreview').addEventListener('click', function () {
    var c = CATS[form.cat];
    openPreview($('#fTitle').value || 'Название работы', c.name + ' / ' + c.subs[form.sub].name + (form.nom ? ' · ' + form.nom : ''), null, c.name.charAt(0));
  });

  $('#workForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.nom || !$('#fAgree').checked) return;
    var t = $('#fTitle');
    if (!t.value.trim()) { t.classList.add('is-error'); t.focus(); return; }
    t.classList.remove('is-error');
    var team = form.members.length;
    if (form.editId) {
      var w = workById(form.editId);
      w.title = t.value.trim(); w.sub = form.sub; w.nom = form.nom; w.team = team;
    } else {
      db().works.unshift({ id: ++db().uid, title: t.value.trim(), cat: form.cat, sub: form.sub, nom: form.nom, status: 'Новая', pay: 'due', team: team, cover: null, owner: ME });
    }
    store.save();
    nav('done');
  });
  $('#fTitle').addEventListener('input', function () { this.classList.remove('is-error'); });

  function renderDone() {
    var due = payable(), b = $('#donePay');
    b.hidden = !due.length;
    b.textContent = 'Оплатить ' + fmt(sumOf(due)) + ' ₽';
  }

  /* ---------------------------------------------------- счета и оплата */
  var sel = null; // null — выбраны все неоплаченные
  var payState = null;

  function chosen() { var ids = sel || payable().map(function (w) { return w.id; }); return payable().filter(function (w) { return ids.indexOf(w.id) >= 0; }); }

  function renderBills() {
    var due = unpaid(), list = payable(), ch = chosen();
    var method = ($('input[name="payMethod"]:checked') || {}).value || 'invoice';
    $('#payRows').innerHTML = due.map(function (w) {
      var locked = w.pay !== 'due', on = !locked && ch.indexOf(w) >= 0;
      return '<label class="check pay-row' + (locked ? ' is-locked' : '') + '"><input type="checkbox" data-pay="' + w.id + '"' + (on ? ' checked' : '') + (locked ? ' disabled' : '') + '><span class="check__box" aria-hidden="true"></span>' +
        '<span class="pay-row__info"><span class="pay-row__title">' + esc(w.title) + '</span><span class="pay-row__cat">' + esc(catLine(w) + ' · ' + w.nom) + '</span></span>' +
        '<span class="pay-row__sum">' + fmt(price(w.cat, w.team)) + ' ₽' + (locked ? '<span class="pay-row__state">' + PAY_LABEL[w.pay] + '</span>' : '') + '</span></label>';
    }).join('');
    $('#payEmpty').hidden = due.length > 0;
    $('#payAllWrap').hidden = list.length < 2;
    $('#payAll').checked = list.length > 0 && ch.length === list.length;
    $('#payAll').indeterminate = ch.length > 0 && ch.length < list.length;
    $('#payTotal').textContent = fmt(sumOf(ch)) + ' ₽';
    $('#payLine').textContent = ch.length ? 'Выбрано работ: ' + ch.length + ' из ' + list.length : list.length ? 'Выберите работы для оплаты' : 'Нет работ для оплаты';
    var btn = $('#payBtn');
    btn.textContent = method === 'card' ? 'Оплатить ' + fmt(sumOf(ch)) + ' ₽' : 'Выставить счёт';
    btn.classList.toggle('is-disabled', !ch.length);
    $('#payForm').hidden = !!payState; $('#payDone').hidden = !payState;
    if (payState) {
      $('#payDoneTitle').textContent = payState === 'card' ? 'Оплата прошла' : 'Счёт выставлен';
      $('#payDoneText').textContent = payState === 'card' ? 'Оплата получена, чек отправлен на почту.' : 'Счёт-оферта отправлена на почту. После оплаты бухгалтерия отметит работы как оплаченные.';
      $('#payDoneDoc').textContent = payState === 'card' ? 'Скачать чек' : 'Скачать счёт-оферту';
    }
    $('#billsRows').innerHTML = db().bills.filter(function (b) { return b.owner === ME; }).map(function (b) {
      return '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.date) + '</td><td>' + esc(billWhat(b)) + '</td><td><span class="tag' + (b.status === 'Оплачен' ? ' tag--on' : '') + '">' + esc(b.status) + '</span></td><td>' + fmt(b.sum) + ' ₽</td><td><a href="#">' + esc(b.doc) + '</a></td></tr>';
    }).join('');
  }

  $('#payRows').addEventListener('change', function (e) {
    var id = Number(e.target.getAttribute('data-pay')); if (!id) return;
    var ids = chosen().map(function (w) { return w.id; });
    sel = e.target.checked ? ids.concat(id) : ids.filter(function (x) { return x !== id; });
    renderBills();
  });
  $('#payAll').addEventListener('change', function () { sel = this.checked ? null : []; renderBills(); });
  $$('input[name="payMethod"]').forEach(function (r) { r.addEventListener('change', renderBills); });
  $('#payBtn').addEventListener('click', function () {
    var ch = chosen(); if (!ch.length) return;
    var method = $('input[name="payMethod"]:checked').value, ids = ch.map(function (w) { return w.id; });
    ch.forEach(function (w) { w.pay = method === 'card' ? 'paid' : 'billed'; });
    var d = db();
    d.bills.unshift({ id: String(2725 + d.bills.length), owner: ME, date: today(), works: ids, sum: sumOf(ch), status: method === 'card' ? 'Оплачен' : 'Не оплачен', method: method === 'card' ? 'Карта / СБП' : 'Счёт на сайте', doc: method === 'card' ? 'Чек' : 'Счёт-оферта' });
    store.save(); payState = method; sel = null; render();
  });
  $('#payDoneOk').addEventListener('click', function () { payState = null; renderBills(); });

  /* ---------------------------------------------------- предпросмотр */
  var lastFocus = null;
  function openPreview(title, line, cover, mono) {
    lastFocus = document.activeElement;
    $('#pvTitle').textContent = title; $('#pvCat').textContent = line;
    $('#pvCover').innerHTML = cover ? '<img src="' + esc(cover) + '" alt="">' : '<span class="work__mono" aria-hidden="true">' + esc(mono || '') + '</span>';
    $('#preview').hidden = false; $('#pvClose').focus();
  }
  function closePreview() { $('#preview').hidden = true; if (lastFocus) lastFocus.focus(); }
  $('#pvClose').addEventListener('click', closePreview);
  $('#preview').addEventListener('click', function (e) { if (e.target === this) closePreview(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#preview').hidden) closePreview(); });

  /* ---------------------------------------------------- формы профиля, компании, ассоциаций */
  $('#addSoc').addEventListener('click', function () {
    var i = document.createElement('input'); i.className = 'input'; i.placeholder = 'Ссылка на профиль'; i.setAttribute('aria-label', 'Ссылка на соцсеть');
    $('#socLinks').appendChild(i); i.focus();
  });
  $$('form[data-save]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = $('.form__saved', f); s.hidden = false;
      clearTimeout(f._t); f._t = setTimeout(function () { s.hidden = true; }, 2500);
    });
  });

  route();
})();
