(function () {
  'use strict';
  var L = window.KDLogic, KEY = 'klausurdrill.v1';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3000); }
  function say(m) { $('#sr').textContent = m; }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  var state = (function () { try { var s = L.parseBackup(localStorage.getItem(KEY)); s.current = JSON.parse(localStorage.getItem(KEY)).current; return s; } catch (e) { return { modules: [], current: null }; } })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Speicher voll – bitte Backup erstellen und alte Module löschen.'); } }
  function mod() { return state.modules.find(function (m) { return m.id === state.current; }) || state.modules[0] || null; }
  try { var pl = JSON.parse(localStorage.getItem('klausurdrill.plan')); if (pl && pl.name) $('#plan-pill').textContent = 'Demo-Plan: ' + pl.name; } catch (e) {}

  function newModule(name) { var m = { id: uid(), name: name, exams: [], questions: [], sessions: [] }; state.modules.push(m); state.current = m.id; save(); return m; }
  function ensureModule() { return mod() || newModule('Mein Modul'); }
  function addExam(label, text, source) {
    var m = ensureModule(), ex = { id: uid(), label: label || ('Klausur ' + (m.exams.length + 1)), text: text, source: source, addedAt: new Date().toISOString() };
    var qs = L.splitQuestions(text);
    m.exams.push(ex);
    qs.forEach(function (q) { m.questions.push({ id: uid(), examId: ex.id, label: q.label, text: q.text, points: q.points, mastery: 0, answer: '' }); });
    save(); return qs.length;
  }

  /* Tabs */
  var tabs = $$('[role=tab]');
  function selectTab(tab) { tabs.forEach(function (t) { var on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute('aria-controls')).hidden = !on; }); render(); }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) { var j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : -1; if (j >= 0) { e.preventDefault(); tabs[j].focus(); selectTab(tabs[j]); } });
  });

  /* Module */
  $('#mod-form').addEventListener('submit', function (e) { e.preventDefault(); var n = $('#mod-name').value.trim(); if (!n) return; newModule(n); $('#mod-name').value = ''; render(); toast('Modul angelegt.'); });
  $('#mod-select').addEventListener('change', function () { state.current = this.value; save(); render(); });

  /* PDF-Import (lokal mit pdf.js) */
  var pdfjs = null;
  function loadPdfjs() {
    if (pdfjs) return Promise.resolve(pdfjs);
    return import('./vendor/pdfjs/pdf.min.mjs').then(function (lib) { lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href; pdfjs = lib; return lib; });
  }
  function pdfText(file) {
    return Promise.all([loadPdfjs(), file.arrayBuffer()]).then(function (r) { return r[0].getDocument({ data: new Uint8Array(r[1]) }).promise; }).then(function (doc) {
      var pages = []; for (var i = 1; i <= doc.numPages; i++) pages.push(i);
      return pages.reduce(function (p, n) { return p.then(function (acc) { return doc.getPage(n).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
        return acc + tc.items.map(function (it) { return (it.str || '') + (it.hasEOL ? '\n' : ''); }).join('') + '\n\n'; }); }); }, Promise.resolve(''));
    });
  }
  function handleFiles(files) {
    files = Array.prototype.slice.call(files || []); if (!files.length) return;
    say('Lese ' + files.length + ' Datei(en) …');
    files.reduce(function (p, f) {
      return p.then(function () {
        var isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
        return (isPdf ? pdfText(f) : f.text()).then(function (txt) {
          if (!txt.replace(/\s/g, '').length) { toast('„' + f.name + '“: kein Text gefunden (Scan?). Bitte Text manuell einfügen.'); return; }
          var n = addExam(f.name.replace(/\.(pdf|txt)$/i, ''), txt, isPdf ? 'pdf' : 'text');
          toast('„' + f.name + '“: ' + n + ' Fragen erkannt.');
        }).catch(function (err) { toast('„' + f.name + '“ konnte nicht gelesen werden.'); if (window.console) console.warn(err); });
      });
    }, Promise.resolve()).then(function () { render(); say('Import abgeschlossen.'); });
  }
  $('#pdf-input').addEventListener('change', function () { handleFiles(this.files); this.value = ''; });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { handleFiles(e.dataTransfer.files); });
  $('#text-form').addEventListener('submit', function (e) {
    e.preventDefault(); var t = $('#ex-text').value;
    if (t.trim().length < 20) { $('#ex-error').textContent = 'Bitte mindestens eine vollständige Frage einfügen.'; return; }
    $('#ex-error').textContent = ''; var n = addExam($('#ex-label').value.trim(), t, 'text');
    $('#ex-text').value = ''; $('#ex-label').value = ''; render(); toast(n + ' Fragen erkannt.');
  });
  $('#exam-list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-del-exam]'); if (!b) return; var m = mod();
    if (!confirm('Klausur samt erkannten Fragen entfernen?')) return;
    m.exams = m.exams.filter(function (x) { return x.id !== b.dataset.delExam; }); m.questions = m.questions.filter(function (q) { return q.examId !== b.dataset.delExam; }); save(); render();
  });

  /* Fragen bearbeiten */
  $('#q-list').addEventListener('change', function (e) {
    var id = e.target.dataset.q, k = e.target.dataset.k; if (!id || !k) return;
    var q = mod().questions.find(function (x) { return x.id === id; }); q[k] = e.target.value.trim(); if (k === 'text' && !q.text) return toast('Fragetext darf nicht leer sein.');
    save(); if (k === 'topic') render();
  });
  $('#q-list').addEventListener('click', function (e) { var b = e.target.closest('button[data-del-q]'); if (!b) return; var m = mod(); m.questions = m.questions.filter(function (x) { return x.id !== b.dataset.delQ; }); save(); render(); });

  /* Render */
  function freqBadge(f, n) { return '<span class="freq' + (f >= 2 && f === n ? ' hot' : '') + '">in ' + f + ' von ' + n + ' Klausur' + (n === 1 ? '' : 'en') + '</span>'; }
  function mBadge(q) { var t = ['neu/nicht gewusst', 'unsicher', 'fast sicher', 'sicher'][q.mastery || 0]; return '<span class="m m' + (q.mastery || 0) + '">' + t + '</span>'; }
  function render() {
    var m = mod();
    $('#mod-select').innerHTML = state.modules.length ? state.modules.map(function (x) { return '<option value="' + x.id + '"' + (m && x.id === m.id ? ' selected' : '') + '>' + esc(x.name) + ' (' + x.exams.length + ' Klausuren)</option>'; }).join('') : '<option value="">– noch kein Modul –</option>';
    if (m) state.current = m.id;
    var an = m ? L.analyze(m) : null, n = m ? m.exams.length : 0;
    // Import-Tab
    $('#exam-list').innerHTML = m && m.exams.length ? '<ul style="list-style:none;padding:0;margin:0">' + m.exams.map(function (x) {
      var c = m.questions.filter(function (q) { return q.examId === x.id; }).length;
      return '<li class="qrow" style="display:flex;justify-content:space-between;gap:.6rem;align-items:center"><span><strong>' + esc(x.label) + '</strong><br><span class="muted" style="font-size:.85rem">' + (x.source === 'pdf' ? 'PDF' : 'Text') + ' · ' + c + ' Fragen</span></span><button class="btn small danger" type="button" data-del-exam="' + x.id + '" aria-label="Klausur ' + esc(x.label) + ' entfernen">Entfernen</button></li>';
    }).join('') + '</ul>' : '<p class="empty">Noch keine Klausuren. Lade PDFs hoch, füge Text ein oder lade unter „Daten“ das fiktive Beispielmodul.</p>';
    $('#q-count').textContent = m ? m.questions.length + ' Fragen' : '';
    $('#q-list').innerHTML = m && m.questions.length ? m.questions.map(function (q, i) {
      var ex = m.exams.find(function (x) { return x.id === q.examId; }), pq = an.perQuestion[q.id];
      return '<div class="qrow"><div class="row" style="justify-content:space-between;align-items:center;gap:.4rem"><span class="muted" style="font-size:.85rem">' + esc(ex ? ex.label : '') + ' · ' + esc(q.label || '') + (q.points ? ' · ' + q.points + ' P.' : '') + '</span><span>' + freqBadge(pq.frequency, n) + ' ' + mBadge(q) + '</span></div>' +
        '<div class="field" style="margin:.5rem 0"><label for="qt-' + q.id + '" class="sr-only">Fragetext ' + (i + 1) + '</label><textarea id="qt-' + q.id + '" data-q="' + q.id + '" data-k="text" rows="2">' + esc(q.text) + '</textarea></div>' +
        '<div class="row"><div class="field" style="flex:1 1 160px"><label for="qtp-' + q.id + '">Thema</label><input id="qtp-' + q.id + '" data-q="' + q.id + '" data-k="topic" value="' + esc(q.topic || '') + '" placeholder="' + esc(pq.autoTopic) + ' (automatisch)"></div>' +
        '<div class="field" style="flex:3 1 260px"><label for="qa-' + q.id + '">Musterlösung (Stichpunkte, optional)</label><input id="qa-' + q.id + '" data-q="' + q.id + '" data-k="answer" value="' + esc(q.answer || '') + '"></div>' +
        '<div class="field" style="flex:0 0 auto;display:flex;align-items:end"><button class="btn small danger" type="button" data-del-q="' + q.id + '" aria-label="Frage ' + (i + 1) + ' löschen">Löschen</button></div></div></div>';
    }).join('') : '<p class="empty">Noch keine Fragen erkannt.</p>';
    // Häufigkeit
    if (!m || !m.questions.length) { $('#heat').innerHTML = '<p class="empty">Noch keine Daten.</p>'; $('#top-q').innerHTML = ''; }
    else {
      $('#heat').innerHTML = '<p class="muted">' + n + ' Klausur' + (n === 1 ? '' : 'en') + ' · ' + m.questions.length + ' Fragen · Themen nach Anzahl der Klausuren, in denen sie vorkommen.</p><div class="heat">' + an.topics.slice(0, 15).map(function (t) {
        return '<span>' + esc(t.topic) + '</span><div class="b" role="img" aria-label="' + esc(t.topic) + ': in ' + t.exams + ' von ' + n + ' Klausuren"><span style="width:' + t.score + '%"></span></div><span class="muted" style="font-size:.88rem;white-space:nowrap">' + t.exams + '/' + n + ' · ' + t.questions + ' Fr.</span>';
      }).join('') + '</div>' + (n < 2 ? '<p class="note" style="margin-top:1rem">Mit mindestens 2–3 Klausuren werden wiederkehrende Themen sichtbar.</p>' : '');
      $('#top-q').innerHTML = an.clusters.slice(0, 10).map(function (c) {
        var q = m.questions.find(function (x) { return x.id === c.questionIds[0]; });
        return '<li style="margin-bottom:.6rem">' + esc(q.text) + ' ' + freqBadge(c.exams, n) + (c.questionIds.length > 1 ? ' <span class="muted" style="font-size:.85rem">(' + c.questionIds.length + ' Varianten)</span>' : '') + '</li>';
      }).join('');
    }
    // Drill-Info
    if (m) { var w = m.questions.filter(L.isWeak).length; $('#drill-info').textContent = m.questions.length + ' Fragen, davon ' + w + ' Schwachstellen (noch nicht „fast sicher“).'; }
    $('#drill-start').disabled = !m || !m.questions.length;
    // Sessions
    $('#sessions').innerHTML = m && m.sessions.length ? '<table><thead><tr><th scope="col">Datum</th><th scope="col">Art</th><th scope="col" class="num">Ergebnis</th></tr></thead><tbody>' + m.sessions.slice(-15).reverse().map(function (s) {
      return '<tr><td>' + new Date(s.date).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + '</td><td>' + (s.mode === 'mock' ? 'Simulation' : 'Drill') + '</td><td class="num">' + (s.mode === 'mock' ? String(s.percent).replace('.', ',') + ' %' : s.known + '/' + s.total + ' gewusst') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<p class="empty">Noch keine Durchläufe.</p>';
    renderSheet(m, an);
  }

  /* Drill */
  var drill = null;
  $('#drill-start').addEventListener('click', function () {
    var m = mod(), mode = document.querySelector('input[name=dmode]:checked').value, an = L.analyze(m);
    var ids = L.drillQueue(m, an, { weakOnly: mode === 'weak', onePerCluster: mode === 'unique' });
    if (!ids.length) { toast('Keine passenden Fragen – keine Schwachstellen mehr? 🎉'); return; }
    drill = { ids: ids, i: 0, known: 0, an: an };
    $('#drill-setup').hidden = true; $('#drill-done').hidden = true; $('#drill-run').hidden = false; showDrill();
  });
  function showDrill() {
    var m = mod(), q = m.questions.find(function (x) { return x.id === drill.ids[drill.i]; }), pq = drill.an.perQuestion[q.id];
    $('#drill-pos').textContent = 'Frage ' + (drill.i + 1) + ' von ' + drill.ids.length;
    $('#drill-q').innerHTML = '<p class="muted" style="font-size:.85rem;margin:0 0 .4rem">' + esc(pq.topic) + ' · ' + freqBadge(pq.frequency, m.exams.length) + ' ' + mBadge(q) + '</p>' + esc(q.text);
    $('#drill-answer').hidden = true;
    $('#drill-actions').innerHTML = '<button class="btn" type="button" id="reveal">Aufdecken</button>';
    $('#drill-q').focus();
  }
  $('#drill-actions').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var m = mod(), q = m.questions.find(function (x) { return x.id === drill.ids[drill.i]; });
    if (b.id === 'reveal') {
      $('#drill-answer').hidden = false;
      $('#drill-answer').innerHTML = '<p><strong>Deine Musterlösung:</strong> ' + (q.answer ? esc(q.answer) : '<em class="muted">noch keine hinterlegt – ergänze sie im Tab „Altklausuren“.</em>') + '</p>';
      $('#drill-actions').innerHTML = '<span style="font-weight:600;align-self:center">Wie gut wusstest du es?</span><button class="btn" type="button" data-r="gewusst">Gewusst</button><button class="btn secondary" type="button" data-r="unsicher">Unsicher</button><button class="btn danger" type="button" data-r="nicht">Nicht gewusst</button>';
      $('#drill-actions button[data-r]').focus(); return;
    }
    if (b.dataset.r) {
      q.mastery = L.rate(q.mastery, b.dataset.r); if (b.dataset.r === 'gewusst') drill.known++; save();
      drill.i++; if (drill.i < drill.ids.length) showDrill(); else finishDrill();
    }
  });
  function finishDrill() {
    var m = mod(); m.sessions.push({ id: uid(), date: new Date().toISOString(), mode: 'drill', known: drill.known, total: drill.ids.length }); save();
    $('#drill-run').hidden = true; $('#drill-done').hidden = false;
    $('#drill-done').innerHTML = '<h2 tabindex="-1">Drill beendet</h2><p>' + drill.known + ' von ' + drill.ids.length + ' gewusst. Schwachstellen jetzt: ' + m.questions.filter(L.isWeak).length + '.</p><button class="btn" type="button" id="drill-again">Nochmal</button>';
    $('#drill-done h2').focus(); drill = null; render();
  }
  $('#drill-done').addEventListener('click', function (e) { if (e.target.id === 'drill-again') { $('#drill-done').hidden = true; $('#drill-setup').hidden = false; } });
  $('#drill-stop').addEventListener('click', function () { if (drill && drill.i > 0) finishDrill(); else { drill = null; $('#drill-run').hidden = true; $('#drill-setup').hidden = false; } });

  /* Simulation */
  var mock = null, tick = null;
  $('#mock-setup').addEventListener('submit', function (e) {
    e.preventDefault(); var m = mod(); if (!m || !m.questions.length) return toast('Erst Klausuren hinzufügen.');
    var an = L.analyze(m), n = Math.max(1, parseInt($('#mock-n').value, 10) || 5), min = Math.max(1, parseInt($('#mock-min').value, 10) || 20);
    var ids = L.drillQueue(m, an, { onePerCluster: true, limit: n }); if (ids.length < n) ids = L.drillQueue(m, an, { limit: n });
    mock = { ids: ids, endAt: Date.now() + min * 60000, answers: {} };
    $('#mock-qs').innerHTML = ids.map(function (id, i) { var q = m.questions.find(function (x) { return x.id === id; }); return '<div class="qrow"><p style="margin:0 0 .5rem"><strong>' + (i + 1) + '.</strong> ' + esc(q.text) + '</p><label for="ma-' + id + '" class="sr-only">Antwort zu Frage ' + (i + 1) + '</label><textarea id="ma-' + id + '" data-mock="' + id + '" rows="3" placeholder="Deine Antwort in Stichpunkten"></textarea></div>'; }).join('');
    $('#mock-setup').hidden = true; $('#mock-review').hidden = true; $('#mock-run').hidden = false;
    var warned = false;
    function upd() { var left = (mock.endAt - Date.now()) / 1000; $('#mock-timer').textContent = '⏱ ' + L.formatTime(left); $('#mock-timer').classList.toggle('low', left < 60); if (left < 60 && !warned) { warned = true; say('Noch eine Minute.'); } if (left <= 0) { toast('Zeit abgelaufen.'); submitMock(); } }
    upd(); clearInterval(tick); tick = setInterval(upd, 1000);
    $('#mock-qs textarea').focus();
  });
  $('#mock-submit').addEventListener('click', submitMock);
  function submitMock() {
    if (!mock) return; clearInterval(tick); var m = mod();
    $$('[data-mock]').forEach(function (t) { mock.answers[t.dataset.mock] = t.value; });
    mock.grades = {}; $('#mock-run').hidden = true; $('#mock-review').hidden = false;
    $('#mock-review').innerHTML = '<h2 tabindex="-1">Selbstbewertung</h2><p class="muted">Vergleiche deine Antwort mit deiner Musterlösung. Nicht volle Punkte → Frage wird Schwachstelle.</p>' + mock.ids.map(function (id, i) {
      var q = m.questions.find(function (x) { return x.id === id; });
      return '<div class="qrow"><p style="margin:0 0 .4rem"><strong>' + (i + 1) + '.</strong> ' + esc(q.text) + '</p><p style="margin:.2rem 0"><strong>Deine Antwort:</strong> ' + (mock.answers[id] ? esc(mock.answers[id]) : '<em class="muted">leer</em>') + '</p><p style="margin:.2rem 0"><strong>Musterlösung:</strong> ' + (q.answer ? esc(q.answer) : '<em class="muted">keine hinterlegt</em>') + '</p>' +
        '<fieldset style="border:0;padding:0;margin:.4rem 0 0"><legend class="sr-only">Bewertung Frage ' + (i + 1) + '</legend>' + [[0, 'Falsch'], [0.5, 'Teilweise'], [1, 'Richtig']].map(function (o) { return '<label style="display:inline-flex;gap:.35rem;margin-right:1rem;font-weight:500"><input type="radio" name="g-' + id + '" data-grade="' + id + '" value="' + o[0] + '"> ' + o[1] + '</label>'; }).join('') + '</fieldset></div>';
    }).join('') + '<p id="mock-result" style="font-weight:800;font-size:1.2rem" aria-live="polite"></p><div class="row"><button class="btn" type="button" id="mock-save">Ergebnis speichern</button><button class="btn ghost" type="button" id="mock-new">Neue Simulation</button></div>';
    $('#mock-review h2').focus(); updMock();
  }
  function updMock() { var r = L.scoreMock(mock.ids, mock.grades); $('#mock-result').textContent = r.graded + '/' + r.total + ' bewertet · ' + String(r.percent).replace('.', ',') + ' %'; return r; }
  $('#mock-review').addEventListener('change', function (e) { var id = e.target.dataset.grade; if (!id) return; mock.grades[id] = parseFloat(e.target.value); updMock(); });
  $('#mock-review').addEventListener('click', function (e) {
    if (e.target.id === 'mock-new') { mock = null; $('#mock-review').hidden = true; $('#mock-setup').hidden = false; return; }
    if (e.target.id !== 'mock-save' || !mock) return;
    var m = mod(), r = updMock();
    if (r.graded < r.total && !confirm('Nicht alle Fragen bewertet. Unbewertete zählen als falsch. Speichern?')) return;
    r.missed.forEach(function (id) { var q = m.questions.find(function (x) { return x.id === id; }); if (q) q.mastery = Math.min(q.mastery || 0, mock.grades[id] === 0.5 ? 1 : 0); });
    mock.ids.forEach(function (id) { if (mock.grades[id] === 1) { var q = m.questions.find(function (x) { return x.id === id; }); q.mastery = L.rate(q.mastery, 'gewusst'); } });
    m.sessions.push({ id: uid(), date: new Date().toISOString(), mode: 'mock', percent: r.percent, total: r.total }); save();
    toast('Gespeichert: ' + String(r.percent).replace('.', ',') + ' %. ' + r.missed.length + ' Frage(n) als Schwachstelle markiert.');
    mock = null; $('#mock-review').hidden = true; $('#mock-setup').hidden = false; render();
  });

  /* Spickzettel */
  function renderSheet(m, an) {
    if (!m || !m.questions.length) { $('#sheet').innerHTML = '<p class="empty">Noch keine Daten.</p>'; return; }
    var n = m.exams.length, by = {};
    m.questions.forEach(function (q) { var t = an.perQuestion[q.id].topic; (by[t] = by[t] || []).push(q); });
    $('#sheet').innerHTML = '<p class="print-only"><strong>' + esc(m.name) + '</strong> – Spickzettel (' + n + ' Klausuren), erstellt mit KlausurDrill am ' + new Date().toLocaleDateString('de-DE') + '</p>' +
      an.topics.map(function (t) {
        var seen = {}, qs = by[t.topic].filter(function (q) { var c = an.perQuestion[q.id].clusterId; if (seen[c]) return false; seen[c] = 1; return true; });
        return '<section style="margin-bottom:1rem;break-inside:avoid"><h3 style="margin:.4rem 0;font-size:1.05rem">' + esc(t.topic) + ' <span class="freq">' + t.exams + '/' + n + '</span></h3><ul style="margin:0;padding-left:1.2rem">' + qs.map(function (q) {
          return '<li style="margin-bottom:.3rem">' + esc(q.text) + (q.answer ? '<br><span class="muted">→ ' + esc(q.answer) + '</span>' : '') + '</li>'; }).join('') + '</ul></section>';
      }).join('');
  }
  $('#btn-print').addEventListener('click', function () { window.print(); });

  /* Daten */
  $('#btn-sample').addEventListener('click', function () {
    var S = window.KD_SAMPLE, m = newModule(S.name);
    S.exams.forEach(function (e) { addExam(e.label, e.text, 'text'); });
    var ans = { 'Break-even': 'Menge, ab der Erlöse = Kosten; BEP = Fixkosten / Deckungsbeitrag je Stück', 'Marketing-Mix': 'Product, Price, Place, Promotion', 'SWOT': 'Stärken/Schwächen (intern), Chancen/Risiken (extern)', 'GmbH': 'Haftung auf Gesellschaftsvermögen beschränkt', 'Bilanz': 'Aktiva = Mittelverwendung, Passiva = Mittelherkunft (EK + FK)' };
    m.questions.forEach(function (q) { Object.keys(ans).forEach(function (k) { if (q.text.indexOf(k) !== -1 && !q.answer) q.answer = ans[k]; }); });
    save(); render(); toast('Fiktives Beispielmodul geladen.');
  });
  $('#btn-json').addEventListener('click', function () { download('klausurdrill-backup.json', JSON.stringify(state, null, 2), 'application/json'); });
  $('#import-json').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var s = L.parseBackup(r.result); state.modules = s.modules; state.current = s.modules[0] && s.modules[0].id; save(); render(); toast(s.modules.length + ' Modul(e) geladen.'); } catch (e) { toast('Import fehlgeschlagen: ' + e.message); } };
    r.readAsText(f); this.value = '';
  });
  $('#btn-del-mod').addEventListener('click', function () { var m = mod(); if (!m || !confirm('Modul „' + m.name + '“ löschen?')) return; state.modules = state.modules.filter(function (x) { return x !== m; }); state.current = state.modules[0] ? state.modules[0].id : null; save(); render(); });
  $('#btn-clear').addEventListener('click', function () { if (!confirm('Wirklich ALLE Module löschen?')) return; state = { modules: [], current: null }; save(); render(); toast('Alle Daten gelöscht.'); });

  render();
})();
