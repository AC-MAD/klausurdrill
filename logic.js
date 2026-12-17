/* KlausurDrill – reine Logik (Browser + Node). Keine KI: Fragen-Erkennung und Häufigkeit per Heuristik. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KDLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOP = ('aber alle allem allen aller alles also andere anderen auch auf aus bei beim beide beiden bereits bitte damit dann darauf daraus darf darum dass davon dazu dein deine dem den denen denn der deren des dessen die dies diese diesem diesen dieser dieses doch dort durch eine einem einen einer eines einige euch falls fuer gegen geben gibt habe haben hast hat hatte hier hinter ihre ihrem ihren ihrer immer indem infolge innerhalb jede jedem jeden jeder jedes jetzt kann kein keine keinen koennen kurz lassen machen man mehr mehrere mit muss muessen nach neben nein nicht noch nun nur oben oder ohne sehr seien sein seine seinem seinen seiner seit selbst sich sie sind sobald sodass solche soll sollen sondern sowie ueber um und uns unter viel vom von vor waehrend war waren warum was weil welche welchem welchen welcher welches wenn wer werden wie wieder wir wird wo wurde wurden zum zur zwei drei vier fuenf zwischen ' +
    'aufgabe aufgaben frage fragen teilaufgabe punkte punkt minuten hilfsmittel klausur pruefung pruefungen name matrikelnummer seite erlaeutern erlaeutere erklaeren erklaere nennen nenne beschreiben beschreibe begruenden begruende berechnen berechne bestimmen bestimme diskutieren diskutiere skizzieren skizziere definieren definiere grenzen erstellen erstelle geben stellen stelle beispiel beispiele folgende folgenden folgender folgendes gegeben jeweils insgesamt bitte anhand kurze kurzen moeglich wesentlichen zeigen zeige ').split(/\s+/).reduce(function (o, w) { if (w) o[w] = 1; return o; }, {});

  function fold(s) { return String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); }
  function stem(w) { if (w.length > 6) w = w.replace(/(ungen|en|er|es|e|n|s)$/, ''); return w; }

  /** Begriffe einer Frage (normalisiert, ohne Stoppwörter) */
  function terms(text) {
    var out = {}, words = fold(text).match(/[a-z][a-z0-9-]{3,}/g) || [];
    words.forEach(function (w) { w = w.replace(/^-+|-+$/g, ''); if (w.length < 4 || STOP[w] || /^\d/.test(w)) return; var s = stem(w); if (s.length >= 4 && !STOP[s]) out[s] = (out[s] || 0) + 1; });
    return out;
  }
  function termSet(text) { return Object.keys(terms(text)); }

  /** Punkteangabe wie "(10 Punkte)" / "[8 P.]" */
  function points(text) { var m = /[(\[]\s*(\d+(?:[.,]\d+)?)\s*(?:punkte|punkt|p\.?|pkt\.?)\s*[)\]]/i.exec(text); return m ? parseFloat(m[1].replace(',', '.')) : null; }

  var HEAD = /^\s*(?:(?:aufgabe|frage|task|question)\s*(\d+[a-z]?)\b[.:)]?|(\d{1,2})[.)]\s+(?=\S))/i;
  /** Zerlegt Klausurtext in Fragen. Marker: "Aufgabe 3", "Frage 2:", "1." / "2)". Fallback: Absätze. */
  function splitQuestions(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), qs = [], cur = null;
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+/g, ' ').trim(); if (!line) { if (cur) cur.text += '\n'; return; }
      var m = HEAD.exec(line);
      if (m) { if (cur) qs.push(cur); cur = { label: (m[1] ? 'Aufgabe ' + m[1] : m[2] + '.'), text: line.slice(m[0].length).replace(/^[\s:.)-]+/, '') }; }
      else if (cur) cur.text += (cur.text && !/\n$/.test(cur.text) ? ' ' : '') + line;
    });
    if (cur) qs.push(cur);
    if (!qs.length) qs = String(text || '').split(/\n\s*\n/).map(function (p, i) { return { label: 'Abschnitt ' + (i + 1), text: p.replace(/\s+/g, ' ').trim() }; });
    return qs.map(function (q) { var t = q.text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim(); return { label: q.label, text: t.replace(/\s*[(\[]\s*\d+(?:[.,]\d+)?\s*(?:punkte|punkt|p\.?|pkt\.?)\s*[)\]]\s*/gi, ' ').trim(), points: points(t) }; })
      .filter(function (q) { return q.text.length >= 15 && termSet(q.text).length >= 2; });
  }

  function jaccard(a, b) { if (!a.length || !b.length) return 0; var s = {}, inter = 0; a.forEach(function (x) { s[x] = 1; }); b.forEach(function (x) { if (s[x]) inter++; }); return inter / (a.length + b.length - inter); }

  /**
   * Analysiert ein Modul: { exams:[{id,label,text}], questions:[{id,examId,text,topic?,...}] }
   * Liefert Themen-Häufigkeit (in wie vielen Klausuren) und Cluster wiederkehrender Fragen.
   */
  function analyze(mod, opts) {
    opts = opts || {}; var thr = opts.similarity || 0.45;
    var exams = mod.exams || [], nEx = exams.length || 1, qs = mod.questions || [];
    var qTerms = qs.map(function (q) { return termSet(q.text); });
    var termExams = {}, termQs = {};
    qs.forEach(function (q, i) { qTerms[i].forEach(function (t) { (termExams[t] = termExams[t] || {})[q.examId] = 1; termQs[t] = (termQs[t] || 0) + 1; }); });
    var topicsAll = Object.keys(termExams).map(function (t) { return { term: t, exams: Object.keys(termExams[t]).length, questions: termQs[t] }; })
      .sort(function (a, b) { return b.exams - a.exams || b.questions - a.questions || b.term.length - a.term.length || a.term.localeCompare(b.term); });
    var rank = {}; topicsAll.forEach(function (t, i) { rank[t.term] = i; });
    // Anzeigename je Stamm: häufigste Originalschreibweise
    var surf = {};
    qs.forEach(function (q) { (String(q.text).match(/[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß0-9-]{3,}/g) || []).forEach(function (w) {
      var k = stem(fold(w).replace(/^-+|-+$/g, '')); var m = surf[k] || (surf[k] = {}); m[w] = (m[w] || 0) + 1; }); });
    function label(t) { var m = surf[t]; if (!m) return t; return Object.keys(m).sort(function (a, b) { return m[b] - m[a] || (/^[A-ZÄÖÜ]/.test(b) - /^[A-ZÄÖÜ]/.test(a)) || a.length - b.length; })[0]; }
    topicsAll.forEach(function (t) { t.label = label(t.term); });
    // Cluster: Union-Find über ähnliche Fragen aus verschiedenen Klausuren
    var parent = qs.map(function (_, i) { return i; });
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (var i = 0; i < qs.length; i++) for (var j = i + 1; j < qs.length; j++) {
      if (qs[i].examId !== qs[j].examId && jaccard(qTerms[i], qTerms[j]) >= thr) parent[find(j)] = find(i);
    }
    // Zusätzlich: Fragen mit gemeinsamem „markanten" Begriff (in ≥ 2 Klausuren, aber nicht in zu vielen Fragen) gehören zum selben Thema
    var maxQ = Math.max(2, Math.ceil(qs.length * (opts.distinctShare || 0.3)));
    Object.keys(termExams).forEach(function (t) {
      if (Object.keys(termExams[t]).length < 2 || termQs[t] > maxQ) return;
      var first = -1;
      qs.forEach(function (q, k) { if (qTerms[k].indexOf(t) !== -1) { if (first < 0) first = k; else parent[find(k)] = find(first); } });
    });
    var clusters = {};
    qs.forEach(function (q, i) { var r = find(i); (clusters[r] = clusters[r] || []).push(i); });
    var clusterList = Object.keys(clusters).map(function (r) {
      var idx = clusters[r], ex = {}; idx.forEach(function (k) { ex[qs[k].examId] = 1; });
      return { id: qs[idx[0]].id, questionIds: idx.map(function (k) { return qs[k].id; }), exams: Object.keys(ex).length, examIds: Object.keys(ex) };
    }).sort(function (a, b) { return b.exams - a.exams || b.questionIds.length - a.questionIds.length; });
    var clusterOf = {}; clusterList.forEach(function (c) { c.questionIds.forEach(function (id) { clusterOf[id] = c; }); });
    var perQuestion = {};
    qs.forEach(function (q, i) {
      var autoStem = qTerms[i].slice().sort(function (a, b) { return rank[a] - rank[b]; })[0]; var auto = autoStem ? label(autoStem) : '–';
      var c = clusterOf[q.id];
      perQuestion[q.id] = { topic: q.topic || auto, autoTopic: auto, frequency: c.exams, clusterId: c.id, clusterSize: c.questionIds.length };
    });
    // Themen-Häufigkeit nach (ggf. manuellem) Thema
    var byTopic = {};
    qs.forEach(function (q) { var t = perQuestion[q.id].topic; var b = byTopic[t] || (byTopic[t] = { topic: t, exams: {}, questions: 0 }); b.exams[q.examId] = 1; b.questions++; });
    var topics = Object.keys(byTopic).map(function (k) { var b = byTopic[k]; return { topic: k, exams: Object.keys(b.exams).length, questions: b.questions, score: Math.round(Object.keys(b.exams).length / nEx * 100) }; })
      .sort(function (a, b) { return b.exams - a.exams || b.questions - a.questions || a.topic.localeCompare(b.topic); });
    return { examCount: exams.length, topics: topics, terms: topicsAll.slice(0, 30), clusters: clusterList, perQuestion: perQuestion };
  }

  /** Self-Rating im Drill: gewusst / unsicher / nicht → Mastery 0–3 */
  function rate(mastery, rating) {
    mastery = mastery || 0;
    if (rating === 'gewusst') return Math.min(3, mastery + 1);
    if (rating === 'unsicher') return Math.min(mastery, 1) || 1;
    return 0;
  }
  function isWeak(q) { return (q.mastery || 0) < 2; }

  /** Drill-Reihenfolge: (optional nur Schwachstellen), Häufigkeit absteigend, Mastery aufsteigend. Optional nur eine Frage pro Cluster. */
  function drillQueue(mod, an, opts) {
    opts = opts || {}; var seen = {};
    return (mod.questions || []).filter(function (q) { return !opts.weakOnly || isWeak(q); })
      .slice().sort(function (a, b) { var A = an.perQuestion[a.id], B = an.perQuestion[b.id]; return B.frequency - A.frequency || (a.mastery || 0) - (b.mastery || 0) || (a.text < b.text ? -1 : 1); })
      .filter(function (q) { var c = an.perQuestion[q.id].clusterId; if (!opts.onePerCluster) return true; if (seen[c]) return false; seen[c] = 1; return true; })
      .slice(0, opts.limit || 1e9).map(function (q) { return q.id; });
  }

  /** Simulation: Selbstbewertung 0 / 0.5 / 1 je Frage → Prozent */
  function scoreMock(ids, grades) {
    var sum = 0, n = ids.length, graded = 0;
    ids.forEach(function (id) { var g = grades[id]; if (g === 0 || g === 0.5 || g === 1) { sum += g; graded++; } });
    return { percent: n ? Math.round(sum / n * 1000) / 10 : 0, graded: graded, total: n, missed: ids.filter(function (id) { return grades[id] !== 1; }) };
  }

  function formatTime(sec) { sec = Math.max(0, Math.floor(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }

  function parseBackup(text) {
    var d; try { d = JSON.parse(text); } catch (e) { throw new Error('Die Datei ist kein gültiges JSON.'); }
    if (!d || !Array.isArray(d.modules)) throw new Error('Keine KlausurDrill-Sicherung (modules fehlt).');
    d.modules.forEach(function (m, i) {
      if (!m.name) throw new Error('Modul ' + (i + 1) + ': Name fehlt.');
      m.exams = Array.isArray(m.exams) ? m.exams : []; m.questions = Array.isArray(m.questions) ? m.questions : []; m.sessions = Array.isArray(m.sessions) ? m.sessions : [];
      var ex = {}; m.exams.forEach(function (e) { ex[e.id] = 1; });
      m.questions.forEach(function (q, j) { if (!q.id || !q.text || !ex[q.examId]) throw new Error('Modul „' + m.name + '“, Frage ' + (j + 1) + ' ist unvollständig.'); q.mastery = q.mastery || 0; });
    });
    return { modules: d.modules };
  }

  return { terms: terms, termSet: termSet, points: points, splitQuestions: splitQuestions, jaccard: jaccard, analyze: analyze,
    rate: rate, isWeak: isWeak, drillQueue: drillQueue, scoreMock: scoreMock, formatTime: formatTime, parseBackup: parseBackup, fold: fold };
});
