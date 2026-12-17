// Ausführen: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js');
const SAMPLE = require('../sample.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

function buildModule() {
  const mod = { name: SAMPLE.name, exams: [], questions: [] };
  SAMPLE.exams.forEach((e, i) => {
    const ex = { id: 'e' + i, label: e.label, text: e.text }; mod.exams.push(ex);
    L.splitQuestions(e.text).forEach((q, j) => mod.questions.push({ id: `q${i}_${j}`, examId: ex.id, label: q.label, text: q.text, points: q.points, mastery: 0 }));
  });
  return mod;
}

t('splitQuestions erkennt "Aufgabe n" über mehrere Zeilen', () => {
  const qs = L.splitQuestions(SAMPLE.exams[0].text);
  assert.strictEqual(qs.length, 4);
  assert.strictEqual(qs[0].label, 'Aufgabe 1'); assert.strictEqual(qs[0].points, 10);
  assert.ok(qs[0].text.startsWith('Erläutern Sie den Break-even-Point'), 'Punkteangabe aus Text entfernt');
  assert.ok(!/Punkte/.test(L.splitQuestions(SAMPLE.exams[2].text)[0].text));
});
t('splitQuestions erkennt "Frage n:" und Nummern "1." / "2)"', () => {
  assert.strictEqual(L.splitQuestions(SAMPLE.exams[2].text).length, 4);
  const q = L.splitQuestions('1. Erklären Sie das Konzept der Normalisierung von Datenbanken.\n2) Beschreiben Sie den Unterschied zwischen TCP und UDP im Detail.');
  assert.deepStrictEqual(q.map(x => x.label), ['1.', '2.']);
});
t('splitQuestions: Fallback auf Absätze, kurze Fragmente verworfen', () => {
  const q = L.splitQuestions('Erläutern Sie das Prinzip der Gewaltenteilung im Grundgesetz.\n\nSeite 2\n\nBeschreiben Sie die Aufgaben des Bundesrates im Gesetzgebungsverfahren.');
  assert.strictEqual(q.length, 2); assert.strictEqual(q[0].label, 'Abschnitt 1');
});
t('points-Erkennung', () => {
  assert.strictEqual(L.points('Bla (8 Punkte)'), 8); assert.strictEqual(L.points('Bla [4,5 P.]'), 4.5); assert.strictEqual(L.points('ohne'), null);
});
t('terms: Stoppwörter/Operatoren raus, Umlaute gefaltet, leicht gestemmt', () => {
  const s = L.termSet('Erläutern Sie die Instrumente des Marketing-Mix und geben Sie Beispiele.');
  assert.ok(s.includes('instrument')); assert.ok(s.includes('marketing-mix'));
  assert.ok(!s.includes('erlaeutern') && !s.includes('geben') && !s.includes('beispiele') && !s.includes('beispiel'));
});
t('jaccard', () => { assert.strictEqual(L.jaccard(['a', 'b'], ['b', 'c']), 1 / 3); assert.strictEqual(L.jaccard([], ['a']), 0); });
const mod = buildModule();
const an = L.analyze(mod);
t('analyze: Themen nach Anzahl Klausuren', () => {
  assert.strictEqual(an.examCount, 3);
  const be = an.terms.find(x => x.term === 'break-even-point');
  assert.ok(be && be.exams === 3, 'break-even-point in 3/3 Klausuren');
  assert.strictEqual(an.terms[0].exams, 3);
  const top = an.topics[0]; assert.strictEqual(top.exams, 3); assert.strictEqual(top.score, 100); assert.strictEqual(top.topic, 'Break-even-Point');
  assert.ok(an.topics.some(x => x.topic === 'SWOT-Analyse') && an.topics.some(x => x.topic === 'Marketing-Mix'), 'Anzeigename statt Stamm');
});
t('analyze: wiederkehrende Fragen werden geclustert', () => {
  const mm = an.clusters.find(c => c.questionIds.includes('q0_1')); // Marketing-Mix A
  assert.ok(mm.questionIds.includes('q1_0'), 'Marketing-Mix A ≈ B');
  assert.strictEqual(an.perQuestion.q0_1.frequency, 2);
  const swot = an.clusters.find(c => c.questionIds.includes('q1_2'));
  assert.ok(swot.questionIds.includes('q2_1'), 'SWOT B ≈ C');
  assert.strictEqual(an.perQuestion.q0_3.clusterId === an.perQuestion.q0_2.clusterId, false, 'GmbH ≠ Bilanz');
  assert.strictEqual(an.perQuestion.q0_0.clusterId, an.perQuestion.q2_0.clusterId, 'Break-even A ≈ Deckungsbeitrag C');
  assert.strictEqual(an.perQuestion.q0_0.frequency, 3, 'Break-even in 3 von 3 Klausuren');
  assert.ok(an.clusters.length >= 4 && an.clusters.length < mod.questions.length, 'Cluster sinnvoll: ' + an.clusters.length);
});
t('analyze: manuelles Thema überschreibt Auto-Thema', () => {
  const m2 = JSON.parse(JSON.stringify(mod)); m2.questions.forEach(q => { if (/GmbH/.test(q.text)) q.topic = 'Rechtsformen'; });
  const a2 = L.analyze(m2); const rf = a2.topics.find(x => x.topic === 'Rechtsformen');
  assert.ok(rf && rf.exams === 2 && rf.questions === 2);
});
t('rate: Mastery 0–3', () => {
  assert.strictEqual(L.rate(0, 'gewusst'), 1); assert.strictEqual(L.rate(3, 'gewusst'), 3);
  assert.strictEqual(L.rate(3, 'unsicher'), 1); assert.strictEqual(L.rate(0, 'unsicher'), 1);
  assert.strictEqual(L.rate(2, 'nicht'), 0);
});
t('drillQueue: häufigste zuerst, ein Vertreter pro Cluster, Schwachstellen-Filter, Limit', () => {
  const q = L.drillQueue(mod, an, { onePerCluster: true });
  assert.strictEqual(new Set(q.map(id => an.perQuestion[id].clusterId)).size, q.length);
  const freqs = q.map(id => an.perQuestion[id].frequency); assert.deepStrictEqual(freqs, freqs.slice().sort((a, b) => b - a));
  assert.strictEqual(L.drillQueue(mod, an, { limit: 3 }).length, 3);
  const m2 = JSON.parse(JSON.stringify(mod)); m2.questions.forEach(x => x.mastery = 3); m2.questions[0].mastery = 1;
  assert.deepStrictEqual(L.drillQueue(m2, an, { weakOnly: true }), [m2.questions[0].id]);
  assert.strictEqual(L.drillQueue(mod, an).length, mod.questions.length);
});
t('scoreMock', () => {
  const r = L.scoreMock(['a', 'b', 'c', 'd'], { a: 1, b: 0.5, c: 0 });
  assert.strictEqual(r.percent, 37.5); assert.strictEqual(r.graded, 3); assert.deepStrictEqual(r.missed, ['b', 'c', 'd']);
});
t('parseBackup validiert', () => {
  const ok = L.parseBackup(JSON.stringify({ modules: [mod] })); assert.strictEqual(ok.modules[0].questions.length, mod.questions.length);
  assert.throws(() => L.parseBackup('{}'), /modules fehlt/);
  assert.throws(() => L.parseBackup(JSON.stringify({ modules: [{ name: 'X', exams: [], questions: [{ id: 'a', text: 'x', examId: 'nope' }] }] })), /unvollständig/);
  assert.throws(() => L.parseBackup('x'), /kein gültiges JSON/);
});
t('formatTime', () => assert.strictEqual(L.formatTime(1205), '20:05'));
console.log(`\n${n} Tests bestanden.`);
