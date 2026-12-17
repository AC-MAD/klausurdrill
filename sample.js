/* Fiktive, selbst formulierte Beispiel-Altklausuren (kein echtes Prüfungsmaterial). */
(function (root) {
  var SAMPLE = {
    name: 'Beispiel: Grundlagen BWL (fiktiv)',
    exams: [
      { label: 'Fiktive Probeklausur A', text: [
        'Aufgabe 1 (10 Punkte)', 'Erläutern Sie den Break-even-Point und berechnen Sie ihn für Fixkosten von 20.000 €, Stückpreis 40 € und variable Stückkosten 15 €.',
        'Aufgabe 2 (8 Punkte)', 'Nennen Sie die vier Instrumente des Marketing-Mix und geben Sie je ein Beispiel.',
        'Aufgabe 3 (6 Punkte)', 'Grenzen Sie Aktiva und Passiva einer Bilanz voneinander ab.',
        'Aufgabe 4 (6 Punkte)', 'Beschreiben Sie zwei Vorteile einer GmbH gegenüber einer Einzelunternehmung.'].join('\n') },
      { label: 'Fiktive Probeklausur B', text: [
        'Aufgabe 1 (8 Punkte)', 'Nennen und erklären Sie die Instrumente des Marketing-Mix (4P).',
        'Aufgabe 2 (12 Punkte)', 'Ein Unternehmen hat Fixkosten von 50.000 €. Berechnen Sie den Break-even-Point bei einem Deckungsbeitrag von 25 € pro Stück.',
        'Aufgabe 3 (10 Punkte)', 'Führen Sie eine SWOT-Analyse für ein kleines Café durch.'].join('\n') },
      { label: 'Fiktive Probeklausur C', text: [
        'Frage 1: Was versteht man unter dem Deckungsbeitrag und wie hängt er mit dem Break-even-Point zusammen? (8 Punkte)',
        'Frage 2: Erläutern Sie Stärken, Schwächen, Chancen und Risiken im Rahmen einer SWOT-Analyse. (8 Punkte)',
        'Frage 3: Grenzen Sie Eigenkapital und Fremdkapital auf der Passivseite der Bilanz ab. (6 Punkte)',
        'Frage 4: Welche Haftungsregeln gelten für Gesellschafter einer GmbH? (6 Punkte)'].join('\n') }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = SAMPLE; else root.KD_SAMPLE = SAMPLE;
})(typeof self !== 'undefined' ? self : this);
