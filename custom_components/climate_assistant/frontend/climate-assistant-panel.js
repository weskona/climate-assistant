/* Climate Assistant panel – vanilla web component, no build step. */

// English is the default and fallback; German is used when Home Assistant is set to German.
const I18N = {
  de: {
    title: "Climate Assistant", all: "Alle Geräte", comfort: "Komfort", eco: "Eco", away: "Abwesend",
    off: "Aus", heat: "Heizen", cool: "Kühlen", heat_cool: "Heizen/Kühlen", auto: "Auto",
    dry: "Trocknen", fan_only: "Lüfter", current: "Ist", target: "Soll",
    heating: "heizt", cooling: "kühlt", idle: "inaktiv", unavailable: "nicht verfügbar",
    empty: "Keine Geräte ausgewählt. Öffne die Einstellungen (Zahnrad), um Geräte hinzuzufügen.",
    coversTab: "Rollläden", cvTitle: "Rollläden", cvShaded: "Beschattung", cvVent: "Lüften", cvManual: "manuell", cvOpen: "Auf", cvClose: "Zu",
    cvNone: "Keine Rollläden gefunden.", cvOn: "Automatik für diesen Rollladen aktivieren", cvOff: "Dieser Rollladen wird nicht automatisch gesteuert.",
    cvShading: "Beschattung", cvAzimuth: "Ausrichtung des Fensters", cvDirectionBad: "Ungültige Richtung",
    cvLeft: "Azimut links", cvRight: "Azimut rechts", cvElevation: "Elevation mindestens", cvShadePos: "Position beim Beschatten",
    cvVentTitle: "Lüften", cvVentPos: "Lüftungsposition", cvVentHint: "Ist der Rollladen weiter zu als diese Position und das Fenster wird geöffnet, fährt er hierher und danach wieder zurück. Leer = aus.",
    cvContacts: "Fensterkontakte dieses Rollladens", cvContactsHint: "Ohne Auswahl zählen alle Fenster und Türen im Raum des Rollladens.",
    cvNoContacts: "Dieser Rollladen hat keinen eigenen Fensterkontakt", cvNoContactsHint: "Der Rollladen ignoriert die Kontakte im Raum: keine Lüftungsposition, und er fährt auch dann, wenn dort ein Fenster offen ist.",
    cvGeneral: "Beschattung und Handbedienung", cvLux: "Helligkeitssensor (optional)", cvLuxThr: "Mindesthelligkeit (lx)", cvShadeDelay: "Beschatten nach (min)",
    cvOpenDelay: "Wieder öffnen nach (min)", cvManualPause: "Pause nach Handbedienung (min)",
    cvShadeHow: "So funktioniert der Sonnenschutz: Steht die Sonne vor dem Fenster (im Winkelbereich der Ausrichtung und höher als die Mindest-Elevation), ist es draußen warm genug und mit Helligkeitssensor auch hell genug, und das hält die eingestellte Zeit an, fährt der Rollladen auf die Beschattungs-Position. Das gilt einmal pro Tag, Wolken dazwischen beenden es nicht. Ist die Sonne weitergezogen, fährt er nach der eingestellten Zeit zurück. Ohne Ausrichtung am Rollladen wird nicht beschattet, und eine Handbedienung pausiert die Automatik.",
    cvGeneralHint: "Der Sonnenstand kommt von der Integration „Sun“ (sun.sun). Bei offenem Fenster oder offener Tür wird nie beschattet.",
    cvDaily: "Tägliches Öffnen und Schließen", cvDailyOn: "Tageszeiten für diesen Rollladen verwenden", cvDailyHint: "Die Zeiten legst du in Zeitplänen fest (Seite „Zeitpläne“). Ohne Zeitplan fährt der Rollladen nicht nach der Uhr.",
    cvOpenPos: "Position beim Öffnen", cvClosePos: "Position beim Schließen", cvDefault: "Standard",
    workdayEntity: "Werktage", workdayNone: "Keine (Montag bis Freitag)", workdayHint: "Optional: der Werktags-Sensor (Integration „Workday“, an = Werktag). Er bestimmt, welche Zeiten für die Rollläden gelten. Ohne Auswahl zählen Montag bis Freitag.",
    workdayToday: "Heute: Werktag", freeToday: "Heute: freier Tag",
    cvSunset: "Sonnenuntergang", cvSunsetOn: "Bei Sonnenuntergang fahren", cvSunsetPos: "Position bei Sonnenuntergang",
    cvSunsetHint: "Zum Sonnenuntergang fährt der Rollladen auf diese Position, aber nur, wenn er offener steht (nie weiter auf) und solange die Schließzeit noch nicht vorbei ist.",
    cvUnitOpen: "% auf", cvStateOpen: "geöffnet", cvStateClosed: "geschlossen", cvStop: "Stopp", cvNoPlan: "kein Rollladen-Zeitplan", cvNoPlanHint: "Dem Rollladen ist kein Rollladen-Zeitplan zugeordnet (Einstellungen › Zeitpläne, Art Rollladen): Er öffnet und schließt nicht nach der Uhr. Ein Heizungs-Zeitplan gleichen Namens zählt nicht.",
    tiltGroup: "Neigungssensoren", tiltThreshold: "Neigungssensor: offen ab", tiltHint: "Hat das Gerät eines Fenster- oder Türkontakts auch einen Neigungswinkel (Einheit „°“, 0 = zu, z. B. 10 = gekippt), gehört er automatisch zu diesem Kontakt. Ein Wert über dieser Schwelle gilt als gekippt. Ein Neigungssensor ohne ein solches Gerät ist kein Fensterkontakt.",
    windowAlert: "Fenster-Warnung nach (min)", windowAlertHint: "Meldet ein Fenster, das so lange offen ist, dass die Heizung pausiert (zählt ab dem Pausieren). Leer = aus. Erscheint wie die anderen Probleme im Kasten oben und als Benachrichtigung.",
    learnNone: "Noch keine Aufheizphase beobachtet. Das Gerät lernt nur passiv mit: es misst, wie lange der Raum bis zur Zieltemperatur braucht, und ändert nichts.",
    learnFew: "Bisher {c} Aufheizphase(n) beobachtet. Ab drei gibt es einen Vorschlag.",
    learnSuggest: "Gelernt: Aufheizen dauert meist etwa {n} min (aus {c} Beobachtungen). Nur ein Vorschlag, es wird nichts automatisch geändert.", learnApply: "Übernehmen",
    copyFrom: "Einstellungen kopieren von", copyPick: "Gerät wählen…", copyDevHint: "Übernimmt Fensterzeiten, Türzeit, Vorheizen und die Raumkontakt-Option des gewählten Geräts. Sensoren und Zeitpläne bleiben. Gespeichert wird erst mit „Speichern“.",
    copyCoverHint: "Übernimmt Winkel, Elevation, Positionen, Lüften und Sonnenuntergang des gewählten Rollladens. Ausrichtung und Kontakte bleiben. Gespeichert wird erst mit „Speichern“.",
    backupTitle: "Sicherung", backupExport: "Einstellungen exportieren", backupImport: "Einstellungen importieren", importError: "Die Datei ist keine Sicherung von Climate Assistant.",
    backupHint: "Exportiert alle Einstellungen als Datei. Beim Importieren landen sie zunächst nur ungespeichert in den Einstellungen; erst „Speichern“ übernimmt sie.",
    heatGasPulse: "Gas-Impulssensor (Ein/Aus bei jedem Impuls)", heatPulseM3: "Gas je Impuls", heatKwhPerM3: "Energie je m³", heatPulseResult: "Energie je Impuls", heatDhwActive: "Warmwasser aktiv",
    heatPulseHint: "Hat dein Gaszähler einen Impulssensor (Ein/Aus), zählt Climate Assistant die Impulse selbst und führt daraus einen eigenen kWh-Zähler, der nie auf null fällt und Brennerläufe genau erkennt. Gas je Impuls in m³ (meist 0,01) und Energie je m³ (Brennwert × Zustandszahl, steht auf deiner Gasrechnung, etwa 10,3). Hat Vorrang vor dem Gaszähler oben.",
    diagTitle: "Diagnose", diagNow: "Therme tut gerade", diagOther: "sonstiges", diagGas: "Gaszähler", diagPulses: "Impulse", diagChanges: "Änderungen", diagToday: "heute", diagEvery: "etwa alle", diagStep: "Schritt", diagLast: "zuletzt vor", diagKwhToday: "Gas heute nach Art", diagRuns: "Brennerläufe",
    diagChanged: "geändert vor", diagSensor: "Sensor",
    diagHint: "Zeigt, was die Auswertung gerade sieht. Prüfe: Meldet der Zähler heute Änderungen? Passt der Schritt zu deinem Zähler? Springt „Therme tut gerade“ auf Warmwasser, wenn der Speicher geladen wird? Sonst ist der gewählte Zustand oder „Warmwasser aktiv“ der falsche Sensor.",
    heatingTitle: "Heizung", heatingTab: "Wärmeerzeuger", heatNoData: "Noch keine Heizungsdaten. Wähle unter Einstellungen › Wärmeerzeuger die Sensoren aus.",
    heatingSetHint: "Climate Assistant wertet die Heizungsanlage aus und steuert sie nicht von selbst. Alle Felder sind optional; nur mit der Erlaubnis unten kann ein Knopf bei einer Empfehlung einen Wert setzen.",
    heatingSetHint2: "Die folgenden drei Werte werden nur angezeigt (später könnten sie für Empfehlungen dienen).",
    heatIntegration: "Integration der Heizung", heatIntegrationPick: "Integration wählen…",
    heatIntegrationHint: "Wählst du die Integration deiner Therme (zum Beispiel myVAILLANT), werden die passenden Entitäten unten eingetragen. Du kannst jede einzeln ändern; gespeichert wird mit „Speichern“. Den Gaszähler wählst du selbst.",
    heatIntegrationNone: "Keine Integration mit passenden Heizungs-Entitäten gefunden. Wähle die Entitäten unten selbst.",
    heatOutdoor: "Außentemperatur", heatFlow: "Vorlauftemperatur", heatState: "Zustand der Therme (HEATING / DHW)", heatGas: "Gaszähler (kWh, aufsummierend)", heatGasEnergy: "Aus dem Energie-Dashboard", heatGasEnergyNone: "Energie-Dashboard (keine Gasquelle eingerichtet)",
    heatCurve: "Heizkurve", heatCutoff: "Außentemperatur-Abschaltgrenze", heatMinFlow: "Min. Vorlauftemperatur",
    heatReadOnly: "Nur lesen, es wird nichts gesteuert.", heatReadOnlyApply: "Werte ändern sich nur, wenn du bei einer Empfehlung auf „Übernehmen“ klickst.", heatToday: "Gas heute", heatPerHdd: "Gas je Gradtag", heatPerHddSub: "Heizen, letzte 7 Tage",
    heatDhwShare: "Warmwasser-Anteil", last7: "letzte 7 Tage", heatCycles: "Brennerläufe pro Tag", heatIdle: "Brennt bei zu Ventilen", heatIdleSub: "Anteil der Heizzeit, 14 Tage",
    heatHints: "Beobachtungen", heatNoHints: "Keine Auffälligkeiten. Oder noch zu wenig Daten (gesammelt: {n} Tage). Beobachtungen sind keine Anweisungen.",
    heatHintMild: "Bei 4 bis 14 °C draußen ist das offenste Ventil im Schnitt nur zu {vmax} % geöffnet, bei einem Vorlauf von etwa {flow} °C. Die Heizkurve könnte dort niedriger sein.",
    heatHintIdle: "In {share} % der Heizzeit brennt der Kessel, obwohl alle Ventile fast zu sind (unter 20 %). Mögliche Ursache: Kurve oder Abschaltgrenze zu hoch.", floorLabel: "Fußbodenheizung im Raum (mechanisch geregelt)", floorHint: "Nur ausfüllen, wenn im Raum eine Fußbodenheizung hängt, die ein Rücklauftemperaturbegrenzer (RTL) regelt und nicht Climate Assistant. Sie heizt unabhängig vom Thermostat. Die Fläche geht als grobe Schätzung (ca. 40 W/m²) in den Vergleich mit der Heizlast ein; steuern kann die App sie nicht.", loadFloorHeating: "darin ca. {w} W Fußbodenheizung (grobe Schätzung)", elPrice: "Strompreis", elPriceHint: "Für die Kosten einer Elektro-Heizung, die mit einem Leistungssensor gemessen wird (zum Beispiel Elektro-Fußbodenheizung). Fester Preis in € je kWh oder ein Sensor mit dem aktuellen Preis; der Sensor gilt vorrangig.", elSensor: "Elektro-Heizung: Leistungssensor", elNone: "– keiner –", elSensorHint: "Nur für eine Elektro-Heizung in diesem Raum, die Home Assistant nur misst (zum Beispiel ein Shelly mit Leistungsmessung). Die App zeichnet den Verbrauch auf und rechnet die höchste gemessene Leistung zur Heizleistung des Raums. Steuern kann sie die Heizung dadurch nicht.", loadElec: "darin ca. {w} W Elektro-Heizung (höchste gemessene Leistung)", elCardTitle: "Strom für Heizung", elCmpTitle: "Elektro-Heizung im Vergleich", elCmpValve: "Ventil der Thermostate im Raum: mit Elektro-Heizung im Schnitt {a} % offen ({n} Tage, Ø außen {oa} °C), ohne {b} % ({m} Tage, Ø außen {ob} °C).", elCmpLess: "Mit der Elektro-Heizung öffnet das Ventil im Schnitt {d} Punkte weniger: sie ersetzt einen Teil der Heizkörperwärme.", elCmpSame: "Kaum Unterschied am Ventil: die Elektro-Heizung kommt zusätzlich zur Heizkörperwärme dazu und erhöht den Verbrauch.", elCmpWeather: "Die Außentemperatur war in beiden Gruppen unterschiedlich ({a} / {b} °C): der Vergleich ist nur eine grobe Orientierung.", elCmpFew: "Noch zu wenig Tage für den Vergleich: mit Elektro-Heizung {n}, ohne {m} (mindestens je 3, mit zwei Stunden Heizdaten der Thermostate).", elCmpUse: "Strom an Tagen mit Elektro-Heizung: Ø {k} kWh je Tag.", elCmpCost: "Das sind {c} € je Tag.", elCmpPrice: "Eine kWh Wärme kostet aus Strom {e} €, aus Gas etwa {g} € (Wirkungsgrad 90 %): Strom ist {x}-mal so teuer.", elCmpNote: "Ob Elektro-Heizung und Heizkörper zusammen mehr kosten, lässt sich nur grob sagen: das Gas wird nur für das ganze Haus gemessen. Die Ventilöffnung zeigt, wie viel Heizkörperwärme der Raum noch braucht; ein Tag mit und ohne Elektro-Heizung ist nie ganz gleich (Wetter, Nutzung).", elCardSub: "heute {t} kWh · Spitze {w} W", elCost: "{c} € in 7 Tagen", tip_el: "Verbrauch der Elektro-Heizungen, die du in den Räumen (Reiter Heizlast) mit einem Leistungssensor angegeben hast: kWh der letzten 7 Tage. Die Gasanalyse bleibt davon unberührt; die Kosten brauchen einen Strompreis in den Einstellungen.", heatIdleSubFloor: "Anteil der Heizzeit, 14 Tage (Fußbodenheizung: teils gewollt)", heatHintIdleFloor: "In {share} % der Heizzeit brennt der Kessel, obwohl alle Ventile fast zu sind (unter 20 %). Ein Teil davon ist gewollt: Eine mechanisch geregelte Fußbodenheizung nimmt auch bei geschlossenen Thermostaten Wärme ab. Bleibt der Wert hoch, prüfe die Kurve und die Abschaltgrenze.",
    heatHintCycles: "Im Schnitt {perday} Brennerläufe pro Tag, jeder nur etwa {minutes} min: viel Takten.",
    heatHintLimit: "An {days} Tagen lag das Tagesmittel bei 15 °C oder wärmer, trotzdem wurden {kwh} kWh zum Heizen verbraucht (Abschaltgrenze: {cutoff} °C).",
    heatDaily: "Gas pro Tag", heatKpiHeat: "Heizen", heatDhw: "Warmwasser", heatHdd: "Gradtage", heatCollecting: "Noch zu wenig Daten.",
    heatValveChart: "Offenstes Ventil je Außentemperatur", heatFlowChart: "Vorlauf je Außentemperatur", heatXaxis: "Unten: Außentemperatur in 2-Grad-Stufen (z. B. 4…6 °C). Zahl über dem Balken = Mittelwert in dieser Stufe. Blasse Balken = wenig Daten.",
    heatValveHint: "Liegt der Wert bei milder Witterung weit unter 50 %, braucht kein Raum die hohe Vorlauftemperatur.", heatDaysUnit: "Tage",
    heatTabOverview: "Übersicht", heatTabAnalysis: "Räume & Analyse", heatTabRad: "Heizkörper", heatTabImprove: "Verbessern", heatTabData: "Gebäude & Daten", verdictNone: "Noch zu wenig Daten für eine Bewertung.", verdictOk: "Die Heizung läuft unauffällig.", verdictMid: "Noch Luft nach oben: {list}.", verdictBad: "Hier lohnt ein Blick: {list}.", verdictTodo: "{n} offene Aufgabe(n), {r} Empfehlung(en)", verdictGo: "Zu den Empfehlungen", tkTitle: "Das kannst du jetzt tun", tkNone: "Im Moment gibt es nichts zu tun.", tkDone: "Erledigt", tkLater: "Später", tkWrong: "Stimmt nicht", tkHidden: "{n} ausgeblendet", tkBack: "Alle zurückholen", tkRec: "{p}: von {a} auf {b} ändern und 7 bis 14 Tage beobachten.", tkRad: "{name}: Heizkörper zu klein für den Bedarf ({p} % bei {f} °C Vorlauf): größer oder länger wählen, oder den Vorlauf anheben.", tkWin: "{name}: das Fenster ist im Schnitt {m} min offen: kurz und kräftig lüften statt Dauerlüften.", tkNote: "Sortiert nach erwartetem Nutzen. „Später“ blendet einen Punkt 7 Tage aus, „Erledigt“ und „Stimmt nicht“ dauerhaft (zurückholen mit dem Knopf unten). Die Auswahl gilt für alle Geräte.", rdTitle: "Freischaltung der Auswertung", rdProgress: "{a} von {b} Angaben gemacht", rdSizes: "Raumgröße in allen Räumen ({n} fehlen)", rdRad: "Heizkörpertyp und Maße in allen Räumen ({n} fehlen)", rdBuilding: "Gebäudestandard oder gemessene Heizlast", rdPrice: "Preis je kWh (für Kosten)", rdWeather: "Wetter-Entität (für die Vorhersage)", rdNotify: "Benachrichtigungsziel (für Meldungen)", rdSet: "Einstellen", rdDone: "Fertig", btTitle: "Wie gut stimmen die Schätzungen?", btLine: "Die Hochrechnung aus den 4 Wochen davor lag in den letzten {n} Wochen im Mittel {e} % daneben.", btWeek: "ab {d}: vorhergesagt {p} kWh, tatsächlich {a} kWh ({e} %)", btNone: "Noch zu wenig Wochen mit Heizbetrieb für einen Vergleich.", btYear: "Gemessen: {y} Gradtage im Jahr (Annahme in den Einstellungen: {a}).", btYearNone: "Gradtage im Jahr lassen sich messen, sobald 330 Tage Daten da sind (Annahme: {a}).", bkTitle: "Analysedaten", bkBackup: "Daten sichern", bkImport: "Daten einlesen", bkReset: "Raumdaten zurücksetzen", bkConfirm: "Die gemessenen Raumwerte (Aufheizen, Auskühlen, Fenster, Ventil) aller Räume löschen? Der Verbrauch bleibt erhalten.", bkImportConfirm: "Die Analysedaten aus der Datei übernehmen? Die vorhandenen Daten werden ersetzt.", bkDone: "{n} Tage übernommen.", bkFail: "Die Datei konnte nicht gelesen werden.", bkNote: "Sichern speichert die gesammelten Tage und Notizen als Datei, zum Beispiel vor einem Wechsel des Servers. Raumdaten zurücksetzen hilft nach einem Heizkörpertausch, wenn die alten Messwerte nicht mehr passen.", assTitle: "Annahmen der Auswertung", assHdd: "Gradtage pro Jahr", assScop: "Jahresarbeitszahl Wärmepumpe", assCo2: "CO₂-Faktor", assRoom: "Einsparung je Kelvin Raumtemperatur", assHint: "Leer lassen für die Richtwerte (3000 Gradtage, Jahresarbeitszahl 3, CO₂ 0,2 kg/kWh bei Gas und 0,38 bei Strom, 6 % je Kelvin). Die gemessenen Gradtage deines Standorts stehen in der Heizungsauswertung unter „Datenbasis“, sobald ein Jahr Daten da ist.", wiTitle: "Was wäre wenn?", wiFlow: "Vorlauf ändern um", wiTemp: "Raumtemperatur ändern um", wiResult: "Heizenergie: {a} bis {b} kWh im Jahr", wiSave: "spart", wiMore: "mehr", wiNoData: "Noch zu wenig Daten (Gradtage) für eine Schätzung.", wiNoRes: "Ob die Heizkörper das schaffen, lässt sich ohne Heizkörperdaten nicht prüfen.", wiWarn: "Das ist mehr als die Reserve der Heizkörper ({r} K): einzelne Räume würden voraussichtlich zu kalt.", wiOk: "Liegt innerhalb der Reserve der Heizkörper ({r} K).", wiNote: "Aus deinem Verbrauch je Gradtag hochgerechnet auf {h} Gradtage im Jahr. Vorlauf: Gas 0,4 bis 0,7 % je Kelvin, Wärmepumpe 2 bis 3 %; Raumtemperatur: etwa {p} % je Kelvin. Negative Werte bedeuten Einsparung. Eine Größenordnung, keine Prognose.", mkTitle: "Maßnahmen und ihre Wirkung", mkNone: "Trage ein, was du verändert hast (Heizkörper getauscht, Fenster abgedichtet, Kurve angepasst), dann vergleicht die Karte den Verbrauch je Gradtag davor und danach.", mkText: "Was wurde gemacht?", mkPlaceholder: "z. B. Heizkörper im Bad getauscht", mkDay: "Datum", mkAdd: "Merken", mkEffect: "Verbrauch je Gradtag: {b} → {a} kWh ({p} %), 14 Tage davor gegen bis zu 14 Tage danach.", mkWait: "Noch zu wenig Tage danach ({n}) für einen Vergleich.", mkNote: "Wetterbereinigt über die Gradtage; bei milden Wochen (unter 8 Gradtagen) bleibt der Vergleich leer. Andere Änderungen im selben Zeitraum verfälschen ihn.", bldTitle: "Gebäude", bldLimit: "Gemessene Heizgrenze: Das Haus braucht Heizenergie ab etwa {t} °C Außentemperatur.", bldLimitHigh: "Die Abschaltgrenze der Therme ({c} °C) liegt darüber: sie könnte auf etwa {s} °C gesenkt werden.", bldLimitLow: "Die Abschaltgrenze der Therme ({c} °C) liegt darunter: das Haus bräuchte schon früher Wärme.", bldKey: "Kennzahl etwa {v} kWh je m² und Jahr (Klasse {c}) bei {a} m² Raumfläche ({n} von {m} Räumen mit Größe).", bldImprove: "Zuerst verbessern (hohe Heizlast je m² und schnelles Auskühlen): {names}. Meist Fenster, Außenwand oder Dach, genauer lässt es sich nur vor Ort klären.", bldHeatpump: "Planungshilfe Wärmepumpe: bei einer Jahresarbeitszahl von {s} etwa {e} kWh Strom im Jahr; direkt aus eigenem Solarstrom ließen sich ohne Speicher grob {a} bis {b} kWh decken (im Winter wenig).", bldNote: "Alles Richtwerte: Heizenergie aus dem 7-Tage-Wert auf {h} Gradtage hochgerechnet, Fläche aus den eingetragenen Raumgrößen (ohne Flur und Nebenräume, die Kennzahl fällt dadurch etwas zu hoch aus). Die Klassen entsprechen der Skala des Energieausweises, ersetzen ihn aber nicht.", dqTitle: "Datenbasis", dqDays: "Verbrauchstage", dqDaysUnit: "Tage", dqHouse: "Messung der Heizlast", dqColdDays: "kalte Tage", dqRise: "Aufheizrate der Räume", dqCool: "Auskühlzeit der Räume", dqRooms: "Räume", dqMonths: "Monate für den Jahresvergleich", dqMonthsUnit: "Monate", dqEnough: "genug (ab {n})", dqFew: "noch wenig (ab {n} belastbar)", dqNote: "Je weniger Daten, desto vorsichtiger sind die Werte oben zu lesen.", exTitle: "Bericht", exCsv: "Als CSV speichern", exPrint: "Drucken / als PDF", exNote: "Monatswerte, Raumwerte und Empfehlungen, zum Beispiel für den Heizungsbauer oder Energieberater.", dhwProfile: "Warmwasser über den Tag", dhwProfileNote: "Minuten, in denen in der jeweiligen Stunde Warmwasser bereitet wurde (Summe des gewählten Zeitraums).", dhwCircLong: "Die Zirkulationspumpe läuft im Schnitt {h} h am Tag: eine Zeitschaltung nur für die Zeiten mit Bedarf spart Wärmeverluste.", anoTitle: "Auffälligkeiten (letzte 3 Tage)", anoSlower: "{room}: heizt seit 3 Tagen langsamer auf ({now} statt {before} K/h). Mögliche Ursachen: Luft im Heizkörper, Ventil klemmt, Batterie schwach.", anoValve: "{room}: das Ventil ist seit 3 Tagen im Schnitt zu {now} % offen statt {before} %. Mögliche Ursachen: Fenster, geänderter Sollwert, Heizkörper schafft es nicht mehr.", balTitle: "Hydraulischer Abgleich", balLow: "Erst drosseln (Voreinstellung am Ventil verringern): {names}. Das Ventil ist dort kaum geöffnet, der Raum bekommt mehr als er braucht.", balHigh: "Danach mehr Durchfluss geben (Voreinstellung erhöhen, Vorlauf prüfen): {names}. Das Ventil ist dort fast immer weit offen.", balNote: "Abgeleitet aus dem mittleren Ventil jedes Raums (mindestens 20 Heizstunden). Ein echter hydraulischer Abgleich rechnet mit den Rohrnetzdaten; das hier ist ein Anhaltspunkt, in welcher Reihenfolge du die Voreinstellungen anfassen solltest.", cmpTitle: "Raumvergleich", cmpLoad: "Heizlast", cmpCold: "zu kalt", cmpCost: "Kosten/Woche", cmpNote: "Heizlast je m² aus Raumgröße und Bedarf, Kosten als Anteil am Heizverbrauch der letzten 7 Tage nach Heizlast (Preis in den Einstellungen unter Allgemein). Ein Anhaltspunkt, keine Messung je Raum.", lowTitle: "Niedertemperatur: welcher Vorlauf reicht?", lowLine: "Bis {t} °C Vorlauf reichen an den kältesten Tagen {a} von {b} Räumen.", lowNot: "Nicht: {names}", swapTitle: "Heizkörper, die für 55 °C Vorlauf zu klein sind", swapLine: "{name}: für 55 °C bräuchte der Raum etwa {w} W Normleistung (jetzt {have} W), zum Beispiel Typ {type}, {h} mm hoch und {l} mm lang.", swapNone: "{name}: für 55 °C bräuchte der Raum etwa {w} W Normleistung (jetzt {have} W), das ist mit einem normalen Heizkörper nicht zu erreichen.", lowNote: "Gerechnet mit der Heizlast an den kältesten Tagen und typischen Katalogwerten; eine grobe Orientierung zur Frage, ob eine Wärmepumpe mit niedrigem Vorlauf passt, keine Planung.", fcTitle: "Morgen", fcNone: "Keine Vorhersage von der Wetter-Entität erhalten.", fcLine: "Vorhersage morgen: Ø {avg} °C ({lo} bis {hi} °C).", fcKwh: "Erwartete Heizenergie morgen etwa {k} kWh ({g} Gradtage).", fcFlow: "Der anspruchsvollste Raum bräuchte morgen etwa {t} °C Vorlauf.", fcColder: "Morgen etwa {d} K kälter als jetzt: Raumtemperaturen eher nicht absenken.", yearTitle: "Jahresvergleich", yearLine: "{m}: {a} kWh je Gradtag, {o}: {b} ({p} %)", yearNone: "Ein Vergleich erscheint, sobald ein Monat zweimal erfasst ist (mit genug Heiztagen).", behSun: "Mit Beschattung durch die Sonne: Ventil Ø {a} % statt {b} % (nicht wetterbereinigt).", behWinLong: "Fenster im Schnitt {m} min offen: eher Dauerlüften, kurzes Stoßlüften spart Heizung.", behWinShort: "Fenster im Schnitt nur {m} min offen: kurzes Stoßlüften, gut.", weekCost: "Kosten letzte 7 Tage: ca. {c} € ({k} kWh zu {p} €/kWh).", weekCo2: "CO₂ ca. {x} kg (Richtwert).", energyPrice: "Preis je kWh", priceAll: "Alle Sensoren anzeigen", priceEntity: "Oder: Sensor mit dem aktuellen Preis", priceEntityNone: "Keiner (fester Preis)", priceEntityHint: "Ein Sensor hat Vorrang vor dem festen Preis (Angaben in ct/kWh werden umgerechnet); ist er nicht verfügbar, gilt der feste Preis.", energyPriceHint: "Preis der Energie, die die Heizung verbraucht (Gas oder Strom der Wärmepumpe), für die Kosten in der Heizungsauswertung.", weatherTitle: "Wetter-Entität (Vorhersage)", weatherNone: "Keine", weatherHint: "Für die Vorhersage von morgen in der Heizungsauswertung.", radTabReserve: "Vorlauf jetzt {f} °C, für alle ausgewerteten Räume reichen rechnerisch {n} °C: Reserve ca. {r} K. Die Heizkurve lässt sich vorsichtig senken (kleine Schritte, danach ein paar Tage beobachten).", radTabTight: "Vorlauf jetzt {f} °C, der engste Raum ({name}) bräuchte rechnerisch {n} °C: der Vorlauf ist für ihn zu niedrig.", radTabSave: "Grob geschätzt spart jedes Grad weniger Vorlauf {a} bis {b} % Heizenergie, bei {k} K nutzbarer Reserve etwa {x} bis {y} kWh im Jahr (bei {h} Gradtagen). Reine Richtgröße.", radTabDesignNote: "Die Reserve gilt für das heutige Wetter; an den kältesten Tagen werden etwa {d} °C gebraucht, die Kurve darf dort nicht darunter fallen.", radTabCaution: "Vorsicht: einzelne Räume blieben in den letzten 7 Tagen trotz offenem Ventil zu kalt, erst das klären.", behTitle: "Raumverhalten", behIntro: "Gemessen aus dem Betrieb (Zeitraum oben gewählt). Die Werte werden mit der Zeit genauer; ohne genug Daten steht –.", behRoom: "Raum", behValve: "Ventil Ø", behRise: "Aufheizen", behCool: "Auskühlen", behWin: "Fenster offen", behRiseVal: "{r} K/h, 1 K in ca. {m} min", behCoolVal: "τ ca. {t} h", behWinVal: "{h} h, {n}× geöffnet", behValveLow: "Ventil kaum geöffnet: Heizkörper reichlich bemessen oder der Raum bekommt Wärme von nebenan.", behValveHigh: "Ventil fast immer weit offen: Vorlauf zu niedrig oder Heizkörper zu klein.", behCoolFast: "kühlt auffällig schnell aus (Außenwand, Dämmung, Zugluft?)", behCoolSlow: "hält die Wärme gut", behPre: "Vorheizen: für 2 K mehr etwa {m} min vorher starten (Zeitpläne ändere ich dafür nicht).", behNote: "Aufheizen: Temperaturanstieg bei weit offenem Ventil. Auskühlen: nur nachts bei geschlossenem Ventil, τ = Zeit, in der der Unterschied zur Außentemperatur auf etwa 37 % fällt; kleiner heißt schlechter gedämmt. Alles grobe Näherungen ohne Sonne- und Lüftungsbereinigung.", weekTitle: "Wochenbericht", weekNow: "Letzte 7 Tage: {k} kWh Heizenergie bei {g} Gradtagen ({p} kWh je Gradtag).", weekPrev: "Woche davor: {k} kWh bei {g} Gradtagen ({p} kWh je Gradtag).", weekBetter: "Wetterbereinigt {p} % weniger Verbrauch als in der Woche davor.", weekWorse: "Wetterbereinigt {p} % mehr Verbrauch als in der Woche davor.", weekSame: "Wetterbereinigt etwa wie in der Woche davor.", weekRooms: "Zu kalt bei vollem Ventil: {names}.", weekRoomsNone: "Kein Raum blieb auffällig zu kalt.", weekRecs: "{n} offene Empfehlung(en) unter „Empfehlungen“.", weekNoData: "Noch keine zwei volle Wochen mit Heizbetrieb.", radTabTitle: "Heizkörper gegen Wärmebedarf", radTabIntro: "Pro Raum: was die Heizkörper bei dem jetzigen Vorlauf abgeben können, gegen den geschätzten Wärmebedarf. Grundlage sind Typ und Maße der Heizkörper und die Raumgröße aus den Einstellungen unter TRVs.", radTabEmpty: "Noch nichts auszuwerten: Wähle in den Einstellungen unter TRVs bei einem Thermostat den Heizkörpertyp und trage Maße und Raumgröße ein.", radTabSummary: "{a} von {b} Räumen ausgewertet · Heizlast des Hauses an den kältesten Tagen ca. {w} W ({src}) · Vorlauf jetzt {flow} · außen {out}", radTabSrcMeasured: "gemessen", radTabSrcStandard: "pauschal nach Gebäudestandard", radTabHave: "{h} von {n} W", radTabFlowNeed: "Bedarf jetzt: Vorlauf ca. {t} °C", radTabFlowDesign: "kälteste Tage: ca. {t} °C", radTabNever: "reicht auch bei 75/65 °C nicht", radTabLimitDesign: "An den kältesten Tagen bräuchte der Vorlauf etwa {t} °C, damit alle ausgewerteten Räume warm werden. Am anspruchsvollsten ist: {name}.", radTabLimitNow: "Beim heutigen Wetter reichen etwa {t} °C Vorlauf für alle ausgewerteten Räume; am anspruchsvollsten ist: {name}.", radTabTooSmall: "Rechnerisch zu klein, auch bei 75/65 °C: {names}.", radTabLow: "Beim jetzigen Vorlauf unter dem Bedarf: {names}.", radTabBig: "Reichlich ausgelegt (Niedertemperatur gut möglich): {names}.", radTabMissingTitle: "Noch nicht auswertbar", radTabMissingRad: "kein Heizkörpertyp oder keine Maße", radTabMissingSize: "keine Raumgröße", radTabMissingStd: "kein Gebäudestandard und noch keine Verbrauchsdaten", radTabNote: "Eine Schätzung aus Katalogwerten und Raumgrößen, keine Heizlastberechnung. Je mehr Räume Typ, Maße und Größe haben, desto genauer wird die Heizlast aus deinem Verbrauch auf die Räume verteilt.", heatNow: "Jetzt", heatPower: "Leistung (geschätzt)", heatValveMax: "Offenstes Ventil",
    heatingSetHint3: "Warmwasser (optional): Speichertemperatur, Zieltemperatur, Zirkulationspumpe und Sonderfunktion (Boost, Legionellenschutz).",
    heatDhwTemp: "Speichertemperatur", heatDhwTarget: "Speicher-Zieltemperatur", heatDhwCirc: "Zirkulationspumpe", heatDhwSpecial: "Sonderfunktion",
    dhwTitle: "Warmwasser", dhwTemp: "Speicher", dhwTarget: "Zieltemperatur", dhwCirc: "Zirkulation", dhwCharges: "Nachladungen", dhwPerDay: "pro Tag, 7 Tage Ø", dhwSpecial: "Sonderfunktionen", dhwSpecialShort: "Sonderfunktion",
    heatHintCirc: "Die Zirkulationspumpe läuft im Schnitt {hours} h pro Tag.", heatHintCharges: "Der Speicher wird im Schnitt {perday}-mal am Tag nachgeladen.",
    recTitle: "Empfehlungen zum Ausprobieren", recNote: "Das sind Vorschläge. Climate Assistant ändert nichts an deiner Therme: Stelle jeweils nur einen Wert, warte 7 bis 14 Tage und schau dann unter „Änderungen und Wirkung“.",
    recNone: "Im Moment gibt es nichts vorzuschlagen.", recConf_low: "wenig Daten", recConf_medium: "mittlere Datenlage", recConf_high: "gute Datenlage",
    recCollecting: "Noch zu wenig Daten für Empfehlungen: {days} von {need} Heiztagen gesammelt.",
    recCurveDown: "Heizkurve (Steilheit) von {current} auf {suggest} senken. Das offenste Ventil ist bei Heizwetter im Schnitt nur zu {vmax} % offen, und in den letzten 7 Tagen war nur {short} min ein Raum trotz vollem Ventil zu kalt.",
    recCurveUp: "Heizkurve (Steilheit) von {current} auf {suggest} erhöhen. In den letzten 7 Tagen war {short} min lang ein Raum mehr als 1 Grad unter Soll, obwohl sein Ventil fast ganz offen war. Komfort geht vor.",
    recCutoffDown: "Außentemperatur-Abschaltgrenze von {current} auf {suggest} °C senken. An {days} Tagen mit mildem Tagesmittel (ab 15 °C) wurden {kwh} kWh zum Heizen verbraucht.",
    recCyclesTip: "Viel Takten ({perday} Läufe pro Tag zu je etwa {minutes} min): Heizkurve vorsichtig senken (siehe oben) oder, falls vorhanden, die Brennersperrzeit prüfen.",
    recIdleTip: "Der Kessel brennt in {share} % der Heizzeit bei fast geschlossenen Ventilen: Heizkurve und Abschaltgrenze prüfen.",
    recCircTip: "Die Zirkulationspumpe läuft im Schnitt {hours} h pro Tag. Ein Zeitprogramm, das sie nur zu Nutzungszeiten laufen lässt, spart Wärmeverlust.",
    effTitle: "Änderungen und Wirkung", effNone: "zu wenig Heiztage zum Vergleich (danach: {n} Tage).", effWeather: "Das Wetter war unterschiedlich (vorher Ø {a} °C, danach {b} °C): Vergleich mit Vorsicht lesen.",
    applyTitle: "Empfehlungen übernehmen", applyAllow: "Übernehmen per Knopf erlauben",
    applyHint: "Erlaubt den Knopf „Übernehmen“ bei Empfehlungen. Er schreibt nur genau den vorgeschlagenen Wert in die Zahlen-Entität deiner Therme, nur innerhalb der Grenzen unten (leer = Standard), höchstens einmal pro Tag und Wert. Deine Ausgangswerte werden gemerkt und lassen sich wiederherstellen.",
    heatApply: "Übernehmen", applyConfirm: "{name} von {old} auf {new} setzen? Climate Assistant schreibt den Wert in deine Therme. Du kannst jederzeit auf deine Ausgangswerte zurück.",
    applyDone: "Gesetzt: {name} auf {new}. Die Wirkung steht später unter „Änderungen und Wirkung“.", applyFailed: "Nicht möglich",
    applyWait: "Nach einer Änderung erst in {h} h wieder.", applyLimit: "Der Vorschlag liegt außerhalb der erlaubten Grenzen (Einstellungen > Heizung).", applyNotNumber: "Dafür muss die Entität eine Zahlen-Entität (number) sein.",
    applyBase: "Deine Ausgangswerte", heatReset: "Zurück auf meine Werte", resetConfirm: "Alle übernommenen Werte auf deine Ausgangswerte zurücksetzen?", resetDone: "Zurückgesetzt auf deine Ausgangswerte.",
    roomsTitle: "Räume: kommt die Wärme an?", roomsRadSmall: "Heizkörper zu klein: gibt bei {f} °C Vorlauf nur {p} % des geschätzten Bedarfs ab ({h} von {n} W).", roomsRadFlow: "Er würde bei etwa {t} °C Vorlauf reichen.", roomsRadNever: "Er reicht rechnerisch auch bei 75/65 °C nicht.", roomsRadOk: "Heizkörper reicht rechnerisch ({p} % des Bedarfs bei {f} °C Vorlauf): eher Luft, Ventil oder Abgleich prüfen.", roomsRadNone: "Heizkörper und Raumgröße eintragen, dann prüft das Panel, ob er reicht.", roomsRadSum: "Heizkörperwerte: {a} der zu kalten Räume haben einen rechnerisch zu kleinen Heizkörper, bei {b} reicht er rechnerisch.", roomsFull: "Ventil voll offen", roomsShort: "zu kalt bei vollem Ventil", roomsOutside: "außen", roomsFlow: "Vorlauf",
    roomsDiag_none: "Kein Raum war auffällig lange bei vollem Ventil zu kalt (letzte 7 Tage).",
    roomsDiag_house: "Fast alle Räume ({n} von {of}) blieben bei vollem Ventil zu kalt: Das Problem liegt eher im Haus als an einzelnen Heizkörpern, die Heizkurve könnte zu niedrig sein.",
    roomsDiag_single: "Nur {n} von {of} Räumen blieben bei vollem Ventil zu kalt ({names}, zusammen {hours} h in 7 Tagen): Das spricht für einen örtlichen Grund (Luft im Heizkörper, klemmendes Ventil, fehlender hydraulischer Abgleich, zu kleiner Heizkörper), nicht für eine zu niedrige Kurve.",
    roomsNote: "Der Balken zeigt, wie lange das Ventil voll offen war, der rote Teil davon, wie lange der Raum dabei mehr als 1 Grad unter Soll lag.",
    recRoomsTip: "Nur {rooms} blieben bei vollem Ventil zu kalt ({hours} h in 7 Tagen). Prüfe dort den Heizkörper (Luft ablassen, Ventil, hydraulischer Abgleich, Größe). Die Heizkurve für das ganze Haus würde ich dafür nicht erhöhen.",
    pickLikely: "Wahrscheinlich", pickOthers: "Weitere passende", pickAll: "Alle", pickShowAll: "Alle anzeigen…",
    pickHouse: "Aus dem ganzen Haus…", heatIntegrationChosen: "Die Listen unten zeigen zuerst nur Entitäten dieser Integration ({n}). Eigene Sensoren (zum Beispiel den Gaszähler) findest du über „Aus dem ganzen Haus…“ am Ende jeder Liste.",
    tipWhat: "Erklärung anzeigen",
    tip_gas: "Zählerzuwachs seit Mitternacht: Heizen, Warmwasser und Sonstiges zusammen. Bei einem Impulssensor zählt jeder Impuls mit der eingestellten Energie. Fällt ein kWh-Zähler auf null zurück, zählt der neue Stand als Verbrauch seit dem Reset.",
    tip_hdd: "Gradtage zeigen, wie kalt es draußen war und wie viel geheizt werden musste. Für jeden Tag: 20 °C minus mittlere Außentemperatur, aber nur wenn das Tagesmittel unter 15 °C liegt, sonst 0 (Beispiele: 5 °C = 15 Gradtage, 0 °C = 20, 16 °C = 0). Gas je Gradtag = Heiz-Gas der letzten 7 Tage geteilt durch deren Gradtage, erst ab 5 Gradtagen. Damit sind Verbräuche bei verschiedenem Wetter vergleichbar; Warmwasser ist nicht enthalten, Sonne und Wind auch nicht.",
    tip_dhw: "Gas in den Zeiten, in denen die Therme Warmwasser macht (Zustand „DHW“, „Warmwasser aktiv“ oder Brennen bei Heizkreis-Bereitschaft), geteilt durch das gesamte Gas der letzten 7 Tage.",
    tip_cycles: "Brennerläufe pro Tag, Schnitt der letzten 7 Tage. Ein Lauf sind Gas-Impulse, die weniger als 10 Minuten auseinander liegen. Nach 10 Minuten ohne Impuls ist der Lauf zu Ende. Viele kurze Läufe bedeuten Takten.",
    tip_idle: "Anteil der Heizzeit der letzten 14 Tage, in der der Kessel brannte, während das offenste Ventil aller beheizten Räume unter 20 % stand. Ein hoher Wert deutet auf eine zu hohe Heizkurve oder Abschaltgrenze hin. Erst ab zwei Stunden Heizzeit angezeigt.",
    devHistory: "Verlauf 24 h", devRoom: "Raum", devWish: "Soll", devValve: "Ventil",
    prTitle: "Das braucht Aufmerksamkeit", modeAway: "Abwesend",
    loadWatt: "Heizlast aus Heizlastbericht", loadWattHint: "Hast du die Raum-Heizlast von einem Fachbetrieb oder aus einem Programm? Trage sie hier ein: sie ersetzt die Rechnung aus den Bauteilen unten.", loadResManual: "Heizlast (eingetragen): {w} W ({m} W/m²)", loadAnManual: "eingetragen", loadIncl: "In der Heizlast-Berechnung berücksichtigen", loadNoTrv: "(kein Thermostat)", loadTab: "Heizlast", loadTabTitle: "Heizlast je Raum", loadTabHint: "Ein Kasten je Bereich (Area) aus Home Assistant; Thermostate ohne Bereich zählen als eigener Raum. Mit dem Schalter bestimmst du, welche Räume in die Berechnung einfließen: Räume mit Thermostat sind vorgewählt, Bereiche ohne Thermostat (Garage, Einfahrt …) sind aus, bis du sie einschaltest. Trage Größe und Bauteile ein oder die Heizlast aus einem Bericht. Das Ergebnis steht im Kasten und im Tab „Räume & Analyse“ der Heizungskarte. Alles ist optional.", loadTabNone: "Noch keine Heizkörper-Thermostate eingerichtet.", loadTitle: "Heizlast aus Bauteilen (optional)", loadHint: "Rechnet die Heizlast dieses Raums bei −12 °C außen und 20 °C innen aus Wänden, Fenstern, Decke, Boden und Lüftung (Luftwechsel 0,5 pro Stunde). Richtwerte, keine Normrechnung.", loadWallLen: "Außenwand (Länge)", loadWindow: "Fenster/Außentüren", loadWall: "Wandaufbau", loadWallU: "Eigener U-Wert der Wand", loadGlazing: "Verglasung", loadCeiling: "Decke grenzt an", loadFloor: "Boden grenzt an", loadPick: "– wählen –", lwBrick24: "Vollziegel 24 cm, ungedämmt", lwBrick36: "Ziegel 36,5 cm, ungedämmt", lwAerated36: "Porenbeton 36,5 cm", lwBrickIns: "Ziegel mit 12 cm Dämmung", lwModern: "Neubau / gut gedämmt", lgSingle: "Einfachglas", lgDoubleOld: "Zweifach, alt", lgDoubleLow: "Zweifach Wärmeschutz", lgTriple: "Dreifach", lcHeated: "beheizten Raum", lcAttic: "kalten Dachboden", lcRoofIns: "gedämmtes Dach", lcFlat: "Flachdach/außen", lfHeated: "beheizten Raum", lfCellar: "unbeheizten Keller", lfGround: "Erdreich", lfOutside: "außen (Erker)", loadRes: "Heizlast bei −12 °C: {w} W ({m} W/m²)", loadParts: "Wand {a} · Fenster {b} · Decke {c} · Boden {d} · Lüftung {e} W", loadVsRad: "Heizkörper bei 55 °C Vorlauf: {w} W = {p} % der Heizlast", loadMissing: "Es fehlt noch: {list}", loadProv: "(vorläufig: die Heizlast ist noch unvollständig und damit zu niedrig)", loadMissArea: "Raumgröße", loadMissLen: "Länge der Außenwand", loadMissWall: "Wandaufbau oder U-Wert", loadMissGlazing: "Verglasung", loadMissCeiling: "Decke", loadMissFloor: "Boden", loadAnTitle: "Berechnete Heizlast je Raum", loadAnPartialRoom: "unvollständig", loadAnLoad: "Heizlast", loadAnRad: "Heizkörper bei 55 °C", loadAnCover: "Deckung", loadAnSum: "Summe der berechneten Räume: {a} W, gemessene Hauslast: {b} W (Abweichung {p} %). Die Messung liegt meist 10 bis 30 % unter der Rechnung (Sicherheitszuschläge, Sonne, innere Wärme).", loadAnPartial: "{n} von {m} Räumen sind vollständig erfasst; die Summe lässt sich erst vergleichen, wenn alle Räume eingetragen sind.", loadAnNote: "Deckung = Leistung des Heizkörpers bei 55 °C Vorlauf ÷ berechnete Heizlast. Unter 100 % braucht der Raum mehr Vorlauf; stark abweichende Räume noch einmal auf Eingabefehler prüfen.", obsAnTitle: "Ungeheizte Räume (Pufferwirkung)", obsAnRoom: "Raum", obsAnHouse: "Haus", obsAnOut: "außen", obsAnShare: "Temperaturanteil an {n} Tagen mit klarem Unterschied: so viel vom Abstand Haus–außen erreicht der Raum.", obsAnNone: "Noch zu wenig Tage mit klarem Unterschied zwischen Haus und außen (mindestens 5 K).", obsAnCold: "Der Raum ist fast so kalt wie draußen: er puffert kaum, die Nachbarräume verlieren viel Wärme an ihn.", obsAnMid: "Der Raum liegt dazwischen: er puffert merklich. Wärme aus den Nachbarräumen geht dort hinein; die Wände zu ihm zu dämmen lohnt sich eher als die nach draußen.", obsAnWarm: "Der Raum bleibt fast so warm wie das Haus: er nimmt viel Wärme aus den Nachbarräumen auf, ohne selbst geheizt zu werden. Wenn er nicht genutzt wird, die Türen geschlossen halten.", obsAnNote: "Anteil = (Raum − außen) ÷ (Haus-Ø − außen), über die Tage gemittelt; ein Richtwert, keine kWh. Das Haus-Ø sind die gesteuerten Räume.", pickSearch: "Suchen oder Entity-ID einfügen …", pickMore: "… {n} weitere: weiter tippen, um einzugrenzen", pickNone: "Kein Treffer", obsTitle: "Beobachtete Räume", obsAdd: "Temperatursensor hinzufügen …", obsHint: "Für Räume ohne gesteuerten Heizkörper (z. B. ein Waschkeller mit dauerhaft geschlossenem Ventil): der Sensor wird angezeigt, beobachtet und in der Heizungsauswertung als Puffer eingeordnet. Unter 10 °C erscheint ein Kältehinweis (Schimmel-/Frostgefahr).", obsSection: "Beobachtet (ohne Heizkörper-Steuerung)", obsCold: "Unter 10 °C: Schimmel- oder Frostgefahr in einem ungeheizten Raum", obsColdShort: "kalt", presenceTitle: "Anwesenheit", presenceAdd: "Person oder Gerät hinzufügen…", awayDelay: "Abwesend nach (min)",
    presenceHint: "Ist keine dieser Personen oder keines dieser Geräte zu Hause, halten alle Thermostate nach der eingestellten Zeit die Temperatur des Profils „Abwesend“ (nie höher als ihr Soll), und die Zeitpläne pausieren. Kommt jemand heim, gilt sofort wieder der Plan. Urlaubs- und Sommermodus haben Vorrang. Leer = aus.",
    notifyTitle: "Benachrichtigung bei Problemen", notifyNone: "Keine", notifyPersistent: "Benachrichtigung in Home Assistant",
    notifyHint: "Wird gemeldet, wenn ein Thermostat nicht erreichbar ist oder keine Befehle annimmt, die Batterie schwach ist oder ein Heizkörper trotz offenem Ventil kalt bleibt. Die Probleme stehen auch im Panel, im Protokoll und im Sensor „Braucht Aufmerksamkeit“.",
    overview: "Übersicht", ovData: [["Allgemein", "Gilt für das ganze Haus. Hier stellst du die Standardwerte ein.", [["Profile", "Komfort 21 °C · Eco 18 °C · Abwesend 16 °C"], ["Heizplan-Temperaturen", "Soll 21 °C · Absenkung 17 °C · Fenster offen (leer = Gerät aus)"], ["Heizkörper nie ausschalten", "an (außer im Sommermodus)"], ["Sommermodus-, Urlaubsmodus-Entität", "optional, sonst Schalter im Panel"], ["Workday-Sensor", "leer = Montag bis Freitag"], ["Anwesenheit: Personen, Abwesend nach", "leer = aus · 10 min"], ["Benachrichtigung bei Problemen", "keine"], ["Fenster: Räume automatisch, ignorierte Kontakte, Neigungsschwelle", "an · keine · 0"], ["Tür: Toleranzzeit", "leer = wie Fenster"], ["Fenster-Warnung nach", "leer = aus"], ["Heizung (Sensoren der Therme)", "Einstellungen › Wärmeerzeuger, nur lesen"], ["Rollläden: Helligkeit (Sensor, Schwelle)", "20000 lx"], ["Rollläden: Außentemperatur (Sensor, Minimum)", "18 °C"], ["Rollläden: Beschattung nach / Öffnen nach / Pause nach Handbewegung", "5 / 15 / 60 Minuten"]]], ["Zeitpläne", "Heizung oder Rollladen, beliebig viele.", [["Allgemein", "Name, an/aus, Geräte, Zeitfenster mit Wochentagen"], ["Heizung", "Soll, Absenkung, Fenster-Temperatur dieses Plans"], ["Rollladen", "Werktag oder freier Tag, Positionen Öffnen und Schließen"]]], ["TRVs", "Überschreibt die allgemeinen Werte für ein Gerät.", [["Soll, Absenkung, Fenster offen", "sonst die Heizplan-Werte"], ["Externer Temperatursensor", "das TRV regelt mit Versatz auf diesen Wert"], ["Fensterkontakte und Kontakte des Raums", "Raum an"], ["Verzögerung Pausieren / Fortsetzen", "30 s / 60 s"], ["Toleranzzeit für Türen", "sonst die allgemeine, sonst wie Fenster"], ["Ventil-Sensor", "Ventilstellung in Prozent"], ["Vorheizen", "Minuten vor Beginn eines Zeitfensters (mit gelerntem Vorschlag)"], ["Einstellungen kopieren von", "anderes Thermostat"], ["Zeitpläne", "welche Pläne das Gerät steuern"]]], ["Klimaanlage", "Ein Gerät, das kühlen kann (oder von Hand als Klimaanlage eingestellt ist).", [["Gerätetyp", "automatisch erkannt oder von Hand"], ["Nur zum Kühlen nutzen", "Wintermodus: aus · Sommermodus: in Ruhe lassen"], ["Zeitplan", "Modus, Zieltemperatur und Ausschalten außerhalb der Zeitfenster"], ["Fensterkontakte, externer Temperatursensor", "wie beim TRV"], ["Abwesend-Modus", "senkt sie nur ab, solange sie heizt"]]], ["Rollläden", "Überschreibt die allgemeinen Rollladen-Werte für ein Gerät.", [["Ausrichtung", "Grad, 0 = Nord, 180 = Süd (leer = keine Beschattung)"], ["Sonnenwinkel links / rechts", "80° je Seite"], ["Mindest-Elevation der Sonne", "10°"], ["Beschattungs-Position", "30 %"], ["Lüftungs-Position bei offenem Fenster", "leer = keine"], ["Kontakte des Fensters", "leer = alle Kontakte des Raums, oder „kein eigener Fensterkontakt“"], ["Tageszeiten befolgen", "an"], ["Bei Sonnenuntergang fahren, mit eigener Position", "aus"]]], ["Fenster", "Fenster haben keine eigenen Einstellungen, sie wirken über ihre Kontakte.", [["Allgemein", "Räume automatisch, ignorierte Kontakte, Neigungsschwelle"], ["Pro Thermostat", "Fensterkontakte, Raum-Kontakte, Verzögerungen"], ["Pro Rollladen", "Kontakte des Fensters"]]]],
    windowsTab: "Fenster", winNone: "Keine Fenster- oder Türkontakte gefunden.", winAffects: "wirkt auf", winHeating: "Heizung", winShutters: "Rollläden",
    winNoEffect: "kein Gerät betroffen", winClosed: "zu", winOpen: "offen", winTilted: "gekippt", winContacts: "Kontakte",
    winContactsHint: "Fenster- und Türkontakte (nach Geräteklasse) mit dem Neigungswinkel ihres Geräts. Pro Gerät und Rollladen wählst du in deren Einstellungen zusätzliche Kontakte aus.",
    kindHeating: "Heizung", kindCover: "Rollläden", newCoverSchedule: "Neuer Rollladen-Zeitplan", newHeatingSchedule: "Neuer Heizungs-Zeitplan",
    scheduleCovers: "Rollläden", noCoverToAdd: "Wähle zuerst im Reiter „Rollläden“ die Rollläden aus, die automatisch gesteuert werden sollen.",
    dayWork: "Werktage", dayFree: "Freie Tage", openAt: "Öffnen um", closeAt: "Schließen um", coverPositions: "Positionen",
    coverScheduleHint: "Der Rollladen ist zwischen „Öffnen“ und „Schließen“ offen. Werktage und freie Tage richten sich nach dem Werktags-Sensor (Einstellungen › Allgemein), sonst gelten Montag bis Freitag. Leere Positionen: öffnen auf 100 %, schließen auf 0 %. Ende vor Start = über Mitternacht.",
    winUse: "Automatisch für den Raum verwenden", winIgnored: "ignoriert", winFilter: "Kontakte filtern…",
    winContactsHint2: "Kontakte ohne Bereich werden nicht gefunden und hier nicht angezeigt (weise ihnen in Home Assistant einen Bereich zu). Mit dem Häkchen entscheidest du, ob ein Kontakt automatisch für alle Geräte und Rollläden seines Raums gilt (z. B. Haustür oder Garagentor abwählen). Von Hand zugewiesene Kontakte bleiben davon unberührt.",
    saved: "Gespeichert",
    cvOutdoor: "Außentemperatur (optional)", cvOutdoorMin: "Beschatten ab Außentemperatur",
    cvOutdoorHint: "Ein Temperatursensor oder eine Wetter-Entität. Beschattet wird nur, wenn es draußen mindestens so warm ist (leer = 18 °C), damit im Winter die Sonnenwärme nicht weggeschattet wird. Das ist die einzige Temperatur, nach der beschattet wird (die Raumtemperatur spielt keine Rolle mehr). Ohne Messwert wird die Außentemperatur ignoriert.",
    dayWorkShort: "Werktag", dayFreeShort: "Freier Tag", workdayMonFri: "Montag bis Freitag",
    diagTop: "Draufsicht", diagSide: "Seitenansicht", diagWindow: "Fenster", diagAz: "Azimut", diagLeft: "links", diagRight: "rechts", diagEl: "Elevation",
    diagNone: "Gib die Ausrichtung ein, dann siehst du hier, aus welchem Bereich die Sonne den Rollladen beschattet.",
    cvAngleHint: "Azimut = Kompassrichtung der Sonne, Elevation = ihre Höhe über dem Horizont. Links (L) und rechts (R) gelten vom Fenster nach draußen gesehen; 0 = auf dieser Seite nie. Tipp: Handy-Kompass flach an die Scheibe halten (Oberkante nach draußen) und den Wert eintragen, z. B. „225° SW“.",
    historyTitle: "Haustemperatur", historyMin: "min", historyMax: "max",
    noHeatPlan: "Kein Heizplan", buildingTitle: "Gebäude", buildingNone: "Nicht angegeben", buildingOld: "Altbau, wenig gedämmt (ca. 110 W/m²)", buildingStandard: "Standard, durchschnittlich gedämmt (ca. 75 W/m²)", buildingNew: "Neubau / gut gedämmt (ca. 45 W/m²)", buildingHint: "Daraus schätzt Climate Assistant den Wärmebedarf eines Raums aus seiner Größe (Auslegung bei etwa −12 °C außen). Es ist eine grobe Orientierung, keine Heizlastberechnung.", roomTaken: "Raumgröße und -höhe vom Thermostat „{name}“ im selben Raum übernommen (mit „Speichern“ sichern).", roomArea: "Raumgröße", roomHeight: "Raumhöhe", roomNeed: "Wärmebedarf des Raums an den kältesten Tagen ca. {w} W", roomSrcMeasured: "Aus deinem gemessenen Verbrauch ({n} kalte Tage) auf die Räume nach Größe verteilt.", roomSrcStandard: "Pauschal aus dem Gebäudestandard geschätzt.", roomSrcDhw: "Der Verbrauch enthält das Warmwasser (kein Status der Therme), der Wert ist deshalb etwas zu hoch.", roomSrcSizes: "Für den gemessenen Wert fehlt die Größe bei {b} Räumen ({a} haben sie): trag sie überall ein.", roomNeedNow: "bei jetzt {t} °C außen ca. {w} W", roomHave: "Heizkörper im Raum geben bei jetzigem Vorlauf ca. {w} W ab: {p} % des geschätzten Bedarfs", roomFlowNow: "Für den Bedarf von jetzt bräuchte der Raum etwa {t} °C Vorlauf.", roomFlowDesign: "An den kältesten Tagen etwa {t} °C.", roomFlowNever: "Reicht mit diesen Heizkörpern rechnerisch nicht, auch nicht bei 75/65 °C.", roomPartial: "Nicht alle Heizkörper im Raum haben Typ und Maße: die Summe ist zu klein.", roomNoStandard: "Trage die Raumgröße ein und wähle unter Allgemein den Gebäudestandard (oder warte, bis genug Verbrauchsdaten da sind), dann schätzt das Panel den Wärmebedarf.", roomNeedMissing: "Trage die Raumgröße ein, dann schätzt das Panel den Wärmebedarf des Raums.", extPushShelly: "Automatisch: Shelly Gen1 (Adresse aus der Shelly-Integration, kein rest_command nötig)", extPush: "Externe Temperatur an das Thermostat senden (optional)", extPushNumbers: "Number-Entitäten für die externe Temperatur", extPushServices: "Dienste (rest_command, Skript)", extPushOther: "Alle Number-Entitäten", extPushHint: "Climate Assistant gibt dem Thermostat die Temperatur des externen Sensors selbst (etwa alle 5 Minuten): entweder in eine Number-Entität oder durch einen Dienst, der mit „temperature“ aufgerufen wird (zum Beispiel ein rest_command). Bei einem Shelly Gen1 geht es auch ohne YAML: „Automatisch“ nimmt die Adresse aus der Shelly-Integration. Dann regelt das Thermostat mit der echten Raumtemperatur, und der Sollwert wird nicht mehr verschoben. Kommt der Wert 30 Minuten lang nicht an, wird der Sollwert wieder verschoben. Eine vorhandene Automation, die dasselbe tut, bitte abgeschaltet lassen.", radTitle: "Heizkörper", radPick: "Bauform wählen (Zahl der Platten und Lamellen, wie auf dem Typenschild oder beim Blick von oben auf den Heizkörper).", radTypeName: "Typ {t}", radTowel: "Handtuch", radDesctowel: "Handtuchheizkörper (Bad): Höhe und Breite eintragen; die Leistung ist nur grob geschätzt, besser die Normleistung aus dem Datenblatt eintragen", radDesc10: "Typ 10: eine Platte, ohne Lamellen (Konvektorblech)", radDesc11: "Typ 11: eine Platte mit einem Konvektorblech", radDesc20: "Typ 20: zwei Platten, ohne Konvektorblech", radDesc21: "Typ 21: zwei Platten mit einem Konvektorblech", radDesc22: "Typ 22: zwei Platten mit zwei Konvektorblechen", radDesc30: "Typ 30: drei Platten, ohne Konvektorblech", radDesc33: "Typ 33: drei Platten mit drei Konvektorblechen", radHeight: "Bauhöhe", radLength: "Länge", radWatt: "Normleistung (optional)", radNorm: "ca. {w} W bei 75/65 °C", radEstimated: "geschätzt", radNow: "ca. {w} W bei jetzigem Vorlauf ({t} °C)", radHint: "Die Zeichnungen sind schematisch (Blick von oben, die Wand ist oben). Die Leistung ist eine Näherung aus typischen Katalogwerten (Hersteller weichen etwa 10 bis 15 % ab). Trägst du die Normleistung aus dem Datenblatt ein, ersetzt sie die Schätzung. Der jetzige Vorlauf kommt aus den Heizungs-Einstellungen; bei niedrigem Vorlauf gibt ein Heizkörper deutlich weniger ab als seine Normleistung.", heatPerHddSubAll: "inkl. Warmwasser, letzte 7 Tage", scaleToday: "Heizenergie bis jetzt gegenüber dem, was dasselbe Wetter an deinen früheren Tagen gebraucht hat (anteilig auf die bisherige Tageszeit): bis 20 % weniger grün, ab 40 % mehr rot. Erscheint ab 12 Uhr und mit genug eigenen Tagen.", scaleHddGuide: "Noch zu wenig eigene Tage für einen Vergleich: grober Richtwert (Gastherme: bis 1,5 kWh je Gradtag grün, ab 6 rot; Wärmepumpe: 0,5 bis 2). Sobald genug eigene Tage da sind, wird der Verbrauch mit ihnen verglichen.", scaleDhw: "Anteil des Warmwassers am Verbrauch: bis 25 % grün, ab 50 % rot (grober Richtwert, im Sommer naturgemäß höher).", configError: "Die Einstellungen konnten nicht geladen werden.", retryBtn: "Erneut versuchen", drying: "trocknet", fan: "Lüfter", defrosting: "taut ab", preheating: "heizt vor", "tip_dhw@heatpump": "Strom in den Zeiten, in denen die Wärmepumpe Warmwasser bereitet, geteilt durch den gesamten Strom der letzten 7 Tage.", "tip_dhw@other": "Energie in den Zeiten, in denen der Erzeuger Warmwasser bereitet, geteilt durch die gesamte Energie der letzten 7 Tage.", scaleTitle: "Bewertung: grün gut, rot schlecht.", scaleHdd: "Verbrauch je Gradtag gegenüber den Tagen davor: bis 15 % weniger ist grün, ab 25 % mehr rot.", scaleCycles: "Läufe pro Tag und ihre Länge: bis 4 Läufe und ab 20 min je Lauf ist grün, ab 20 Läufen oder unter 4 min rot.", scaleIdle: "Anteil bei fast geschlossenen Ventilen: bis 5 % grün, ab 35 % rot.", "heatTypeTitle": "Art des Wärmeerzeugers", "heatTypeGas": "Gastherme / Gasbrennwertkessel", "heatTypeHeatpump": "Wärmepumpe (Luft, Erdreich, Wasser)", "heatTypeOther": "Anderer (Fernwärme, Öl, Pellets …)", "heatTypeHint": "Davon hängt ab, was gezählt und wie es beschriftet wird: Bei der Gastherme zählt der Gaszähler, bei der Wärmepumpe der Stromzähler (Strom der Wärmepumpe), und es heißt Verdichterstarts statt Brennerläufe. Die Auswertung selbst (Vorlauf, Ventile, Räume) ist für alle gleich.", "heatKwhPulse": "Energie je Impuls", "heatToday@heatpump": "Strom heute", "heatPerHdd@heatpump": "Strom je Gradtag", "heatCycles@heatpump": "Verdichterstarts pro Tag", "heatIdle@heatpump": "Läuft bei zu Ventilen", "heatDaily@heatpump": "Strom pro Tag", "heatGas@heatpump": "Stromzähler (kWh, aufsummierend)", "heatGasPulse@heatpump": "Strom-Impulssensor (Ein/Aus bei jedem Impuls)", "heatSetTabGas@heatpump": "Stromzähler", "diagGas@heatpump": "Stromzähler", "diagKwhToday@heatpump": "Strom heute nach Art", "diagRuns@heatpump": "Verdichterläufe", "diagNow@heatpump": "Wärmepumpe tut gerade", "heatState@heatpump": "Zustand der Wärmepumpe (HEATING / DHW)", "heatPulseHint@heatpump": "Hat dein Stromzähler einen Impulssensor (Ein/Aus), zählt Climate Assistant die Impulse selbst und führt daraus einen eigenen kWh-Zähler, der nie auf null fällt, und erkennt die Läufe der Wärmepumpe. Trage die Energie je Impuls ein (bei 1000 Impulsen je kWh: 0,001). Er hat Vorrang vor einem kWh-Zähler.", "tip_gas@heatpump": "Stromzuwachs seit Mitternacht: Heizen, Warmwasser und Sonstiges zusammen (der Strom der Wärmepumpe). Bei einem Impulssensor zählt jeder Impuls mit der eingestellten Energie. Fällt ein kWh-Zähler auf null zurück, zählt der neue Stand als Verbrauch seit dem Reset.", "tip_hdd@heatpump": "Gradtage zeigen, wie kalt es draußen war und wie viel geheizt werden musste (20 °C minus mittlere Außentemperatur, nur unter 15 °C). Strom je Gradtag = Strom fürs Heizen der letzten 7 Tage geteilt durch deren Gradtage, erst ab 5 Gradtagen. So sind Verbräuche bei verschiedenem Wetter vergleichbar; Warmwasser ist nicht enthalten.", "tip_cycles@heatpump": "Verdichterstarts pro Tag, Schnitt der letzten 7 Tage. Ein Lauf sind Impulse, die weniger als 10 Minuten auseinander liegen. Eine Wärmepumpe soll lange laufen: viele kurze Läufe (Takten) belasten den Verdichter und senken die Effizienz.", "tip_idle@heatpump": "Anteil der Heizzeit der letzten 14 Tage, in der die Wärmepumpe lief, während das offenste Ventil aller beheizten Räume unter 20 % stand. Ein hoher Wert deutet auf eine zu hohe Heizkurve oder Abschaltgrenze hin; bei der Wärmepumpe kostet jedes Grad mehr Vorlauf spürbar Strom.", "recCyclesTip@heatpump": "Viel Takten ({perday} Läufe pro Tag zu je etwa {minutes} min): Heizkurve vorsichtig senken (siehe oben), Pufferspeicher und Hysterese prüfen. Eine Wärmepumpe soll lange und gleichmäßig laufen.", "recIdleTip@heatpump": "Die Wärmepumpe läuft in {share} % der Heizzeit bei fast geschlossenen Ventilen: Heizkurve und Abschaltgrenze prüfen. Eine niedrigere Vorlauftemperatur spart bei der Wärmepumpe besonders viel.", "heatHintIdle@heatpump": "In {share} % der Heizzeit läuft die Wärmepumpe, obwohl alle Ventile fast zu sind (unter 20 %). Mögliche Ursache: Kurve oder Abschaltgrenze zu hoch.", "heatHintCycles@heatpump": "Im Schnitt {perday} Verdichterläufe pro Tag, jeder nur etwa {minutes} min: viel Takten.", "heatIntegrationHint@heatpump": "Wählst du die Integration deiner Wärmepumpe, werden die passenden Entitäten unten eingetragen. Du kannst jede einzeln ändern; gespeichert wird mit „Speichern“. Den Stromzähler wählst du selbst.", "heatIntegrationChosen@heatpump": "Die Listen unten zeigen zuerst nur Entitäten dieser Integration ({n}). Eigene Sensoren (zum Beispiel den Stromzähler) findest du über „Aus dem ganzen Haus…“ am Ende jeder Liste.", "heatToday@other": "Energie heute", "heatPerHdd@other": "Energie je Gradtag", "heatCycles@other": "Läufe pro Tag", "heatIdle@other": "Läuft bei zu Ventilen", "heatDaily@other": "Energie pro Tag", "heatGas@other": "Energiezähler (kWh, aufsummierend)", "heatGasPulse@other": "Impulssensor des Zählers (Ein/Aus bei jedem Impuls)", "heatSetTabGas@other": "Energiezähler", "diagGas@other": "Energiezähler", "diagKwhToday@other": "Energie heute nach Art", "diagRuns@other": "Läufe", "diagNow@other": "Erzeuger tut gerade", "heatState@other": "Zustand des Erzeugers (HEATING / DHW)", "heatPulseHint@other": "Hat dein Zähler einen Impulssensor (Ein/Aus), zählt Climate Assistant die Impulse selbst und führt daraus einen eigenen kWh-Zähler, der nie auf null fällt. Trage die Energie je Impuls ein. Er hat Vorrang vor einem kWh-Zähler.", "tip_gas@other": "Energiezuwachs seit Mitternacht: Heizen, Warmwasser und Sonstiges zusammen. Bei einem Impulssensor zählt jeder Impuls mit der eingestellten Energie.", "tip_cycles@other": "Läufe pro Tag, Schnitt der letzten 7 Tage. Ein Lauf sind Impulse, die weniger als 10 Minuten auseinander liegen. Viele kurze Läufe bedeuten Takten.", "tip_hdd@other": "Gradtage zeigen, wie kalt es draußen war und wie viel geheizt werden musste (20 °C minus mittlere Außentemperatur, nur unter 15 °C). Energie je Gradtag = Heizenergie der letzten 7 Tage geteilt durch deren Gradtage, erst ab 5 Gradtagen.", "tip_idle@other": "Anteil der Heizzeit der letzten 14 Tage, in der der Erzeuger lief, während das offenste Ventil aller beheizten Räume unter 20 % stand. Ein hoher Wert deutet auf eine zu hohe Heizkurve oder Abschaltgrenze hin.", "recCyclesTip@other": "Viel Takten ({perday} Läufe pro Tag zu je etwa {minutes} min): Heizkurve vorsichtig senken (siehe oben).", "recIdleTip@other": "Der Erzeuger läuft in {share} % der Heizzeit bei fast geschlossenen Ventilen: Heizkurve und Abschaltgrenze prüfen.", "heatHintIdle@other": "In {share} % der Heizzeit läuft der Erzeuger, obwohl alle Ventile fast zu sind (unter 20 %). Mögliche Ursache: Kurve oder Abschaltgrenze zu hoch.", "heatHintCycles@other": "Im Schnitt {perday} Läufe pro Tag, jeder nur etwa {minutes} min: viel Takten.", acHoldBadge: "wartet", acHoldTitle: "Die Klimaanlage läuft in diesen Räumen: der Heizkörper wartet auf seiner Absenktemperatur", acRunTitle: "Betrieb heute", acDevTitle: "Klimaanlage: Heizkörper, Schutz, Grenzen, Filter", acLinked: "Heizkörper in denselben Räumen", acLinkedAdd: "TRV hinzufügen…", acHoldWhen: "Heizkörper absenken, solange die Klimaanlage",
    acHoldBoth: "kühlt oder heizt", acHoldCool: "kühlt", acHoldHeat: "heizt", acHoldNever: "nie (Heizkörper nicht anfassen)",
    acLinkedHint: "Läuft die Klimaanlage in den Räumen dieser Heizkörper, werden sie auf ihre Absenktemperatur gestellt, damit nicht beide gegeneinander arbeiten. Dein Wunsch bleibt erhalten und gilt wieder, sobald die Klimaanlage aus ist.",
    acMinOn: "Mindestlaufzeit", acMinOff: "Mindestpause", acProtectHint: "Kompressorschutz: Ein Wechsel (Heizen, Kühlen, Aus) kommt erst, wenn die Anlage so lange gelaufen ist oder so lange aus war. Leer = 5 Minuten, 0 = ohne Schutz. Das Ausschalten wegen eines offenen Fensters ist davon ausgenommen.",
    acTempMin: "Ziel nie unter", acTempMax: "Ziel nie über", acFilterHours: "Filter reinigen nach (Betriebsstunden)", acRunInfo: "Betrieb heute: {today} h · seit der letzten Filterreinigung: {filter} h", acFilterReset: "Filter gereinigt", acFilterConfirm: "Die Betriebsstunden für den Filter auf null setzen?",
    awayCool: "Kühlen abwesend (Ziel)", acTargetLow: "Untere Zieltemperatur (Heizen)", acTargetHigh: "Obere Zieltemperatur (Kühlen)", acRangeHint: "Die Modi Heizen/Kühlen und Auto kennen zwei Sollwerte: Das Gerät heizt unterhalb des unteren und kühlt oberhalb des oberen. Leer = bleibt, wie es ist.",
    acPreset: "Preset", acConditions: "Bedingungen", acOutMin: "Nur ab Außentemperatur", acOutMax: "Nur bis Außentemperatur", acOutHint: "Die Variante gilt nur, solange die Außentemperatur (Sensor der Heizung oder der Rollläden) in diesen Grenzen liegt, zum Beispiel Kühlen erst ab 24 °C und Heizen nur bis 10 °C. So wechselt die Klimaanlage nach dem Wetter. Passt keine Variante, geht sie aus (wenn eingestellt).",
    acPvSensor: "Solar-Sensor", acPvMin: "Ab Leistung", acPvDelta: "dann kühler / wärmer um", acPvHint: "Nur eine Vorliebe, nie eine Bedingung: Ist so viel Solarstrom da, geht die Klimaanlage um diese Gradzahl weiter (kühlt mehr, heizt mehr). Fehlt der Überschuss, weil zum Beispiel das E-Auto ihn nimmt, gilt das normale Ziel: es wird trotzdem kühl. Nimm als Sensor die Solarerzeugung, nicht den Netzbezug.",
    acHumSensor: "Luftfeuchte-Sensor", acHumTarget: "Trocknen bis (Luftfeuchte)", acHumHint: "Im Modus Trocknen läuft die Anlage, bis die Luftfeuchte erreicht ist, geht dann aus und startet wieder, wenn sie 3 Prozentpunkte darüber liegt.", acRooms: "Räume und Raumtemperatur", acRoomAdd: "Raumtemperatursensor hinzufügen", acRoomPick: "Sensor wählen…", acRoomMode: "Geregelt wird nach", acRoomAvg: "Mittelwert der Räume", acRoomMax: "wärmstem Raum", acRoomMin: "kältestem Raum",
    acRoomsHint: "Ohne Sensor regelt das Gerät nach seinem eigenen Fühler. Mit einem oder mehreren Sensoren (ein Innengerät kann mehrere Räume versorgen) wird die Zieltemperatur an den Räumen gemessen: das Gerät wird so nachgeführt, dass der gewählte Wert (Mittelwert, wärmster oder kältester Raum) das Ziel erreicht („wärmster Raum“ kühlt, bis auch der wärmste Raum das Ziel hat, „kältester Raum“ heizt entsprechend). Ein Sensor ohne Messwert wird übersprungen.",
    acFanSwing: "Gebläse und Luftführung", acFan: "Gebläsestärke", acSwing: "Lamellen (Swing)", acSwingH: "Lamellen waagerecht (Swing horizontal)", variantTitle: "Variante {n}", variantSeason: "Gilt im", seasonAlways: "Immer (Sommer- und Wintermodus)", seasonWinter: "Wintermodus", seasonSummer: "Sommermodus", addVariant: "Variante hinzufügen", rmVariantConfirm: "Variante {n} wirklich entfernen?", acModeSome: "nicht alle gewählten Geräte", acModeNone: "kein gewähltes Gerät kann das", planOutside: "Zugewiesener Plan, gerade außerhalb seiner Zeitfenster (Absenkung)", trvTab: "TRVs", acTab: "Klimaanlage", noAcs: "Noch keine Klimaanlage. Ein Gerät, das kühlen kann, erscheint hier, sobald du es unter „TRVs“ oder hier hinzufügst; ein anderes stellst du im Gerätetyp auf Klimaanlage.",
    kindAc: "Klimaanlage", acScheduleHint: "Innerhalb eines Zeitfensters läuft die Klimaanlage im gewählten Modus, außerhalb geht sie aus (oder bleibt unverändert). Ende vor Start = über Mitternacht. „Werktage“ und „Freie Tage“ folgen dem Werktag-Sensor aus den Einstellungen.", newAcSchedule: "Neuer Klimaanlagen-Zeitplan", acSettings: "Klimaanlage im Zeitfenster", coolingOnly: "Nur zum Kühlen nutzen", coolingOnlyHint: "Im Wintermodus schaltet Climate Assistant die Klimaanlage aus und hält sie aus (auch wenn sie jemand einschaltet); im Sommermodus lässt es sie in Ruhe, du steuerst sie selbst oder mit eigenen Automationen. Zeitpläne und Abwesend-Modus fassen sie dann nicht an.", typeAll: "Alle Typen", typeRadiators: "Heizkörper", typeAcs: "Klimaanlagen", typeRadiator: "Heizkörper", typeAc: "Klimaanlage",
    devType: "Gerätetyp", devTypeAuto: "Automatisch erkannt", devTypeHint: "Ein Gerät, das kühlen kann, gilt als Klimaanlage, sonst als Heizkörper-Thermostat. Eine Wärmepumpe, die nur „Heizen“ anbietet, stellst du hier auf Klimaanlage. Klimaanlagen dürfen ausgeschaltet bleiben, auch wenn „Heizkörper nie ausschalten“ an ist; heizen sie gerade, setzt sie der Abwesend-Modus wie einen Heizkörper herunter.",
    acTitle: "Klimaanlagen in diesem Zeitplan", acMode: "Modus im Zeitfenster", acModeSame: "wie Heizkörper (nur die Temperatur)", acTarget: "Zieltemperatur im Zeitfenster", acTargetSame: "unverändert", acOff: "Außerhalb der Zeitfenster ausschalten",
    acHint: "Eine Variante legt fest, was die Klimaanlage in ihren Zeitfenstern tut: Modus (kühlen, heizen …), Zieltemperatur (leer = bleibt, wie sie ist) und ob sie außerhalb der Zeitfenster ausgeht. Jede Variante gilt immer, nur im Sommermodus oder nur im Wintermodus (Sommermodus aus), mit eigenen Zeitfenstern. Beispiel: Variante 1 im Wintermodus: Heizen, 22 °C, werktags 6–8 Uhr. Variante 2 im Sommermodus: Kühlen, 24 °C, 12–18 Uhr. Eine Klimaanlage mit einer Variante für den Sommer wird vom Sommermodus nicht ausgeschaltet, sie kühlt dann nach dieser Variante.", heatSetTabHeating: "Heizung", heatSetTabGas: "Gaszähler", winOpenNow: "jetzt offen", outsideTitle: "Außentemperatur", preset: "Voreinstellung", avgNote: "Ø Ist", active: "heizen aktiv",
    settings: "Einstellungen", save: "Speichern", cancel: "Abbrechen", devices: "Geräte", profiles: "Profile",
    schedules: "Zeitpläne", saveError: "Speichern fehlgeschlagen", filter: "Filtern…", selAll: "Alle", selNone: "Keine",
    noAnswer: "keine Antwort", noAnswerTitle: "Das Gerät hat den letzten Befehl nicht angenommen (Funk?). Es wird weiter versucht, bis es antwortet.",
    cntWindowOne: "Fenster offen", cntWindowMany: "Fenster offen", cntCoverOne: "Rollladen offen", cntCoverMany: "Rollläden offen",
    cntWindowsOpen: "Offene Fenster", cntWindowsNone: "Alle Fenster sind zu", cntCoversOpen: "Offene Rollläden",
    holdTitle: "Fenster offen: das Gerät hält diese Temperatur, danach wieder {temp}",
    windowOpen: "Fenster offen", windowPaused: "pausiert", extSensor: "Sensor",
    deviceSettings: "Geräteeinstellungen", windowContacts: "Fensterkontakte", addContact: "Kontakt hinzufügen…",
    airTitle: "Raumluft", airSummary: "{n} Räume: {g} gut · {m} Achtung · {b} kritisch", airGood: "gut", airMid: "Achtung", airBad: "kritisch", airCollect: "sammelt Daten", airNone: "Noch keine Räume mit Feuchte-, CO₂- oder VOC-Sensor. Der Sensor wird in den Geräte-Einstellungen gewählt, oder er wird automatisch aus dem Bereich des Thermostats gefunden.", airDays: "{n} Tage", airDay1: "24 Stunden", airHum: "Feuchte", airCo2: "CO₂", airVoc: "VOC", airTemp: "Temperatur", airDew: "Taupunkt {d} °C", airLast24: "Letzte 24 Stunden", airFlagMould: "Schimmelgefahr: die Feuchte lag oft bei 70 % oder mehr. Stoßlüften, Möbel von kalten Außenwänden abrücken, bei Bedarf gezielt heizen.", airFlagHumid: "Eher feucht. Regelmäßig stoßlüften, besonders nach Duschen und Kochen.", airFlagDry: "Sehr trocken (unter 35 %). Das reizt die Atemwege: weniger lüften oder befeuchten.", airFlagCo2Bad: "Die Luft war oft verbraucht (über 1400 ppm). Häufiger oder länger lüften.", airFlagCo2Mid: "Die Luft war zeitweise verbraucht (über 1000 ppm). Gelegentlich querlüften.", airStatHum: "Feuchte Ø {a} % ({lo} bis {hi} %), {h} % der Zeit über 70 %, {l} % unter 35 %", airStatCo2: "CO₂ Ø {a} ppm, höchstens {m} ppm, {mid} % der Zeit über 1000 ppm, {bad} % über 1400 ppm", airVent: "Lüften: {n}× gelüftet (Ø {m} Min.), Feuchte danach im Mittel {d} Prozentpunkte niedriger", airVentNone: "Lüften: keine Wirkung messbar", airStatBase: "Auswertung der letzten {h} Stunden", airNoRoomData: "Für diesen Raum gibt es noch zu wenig Messwerte (mindestens eine Stunde).",
    tempSensor: "Externer Temperatursensor", humSensor: "Feuchtesensor (optional, sonst automatisch aus dem Bereich)", co2Sensor: "CO₂-Sensor (optional, sonst automatisch aus dem Bereich)", co2Title: "CO₂ {v} ppm: {l}", co2Good: "gute Luft", co2Mid: "verbraucht, bald lüften", co2Bad: "schlechte Luft, bitte lüften", vocTitle: "Flüchtige organische Stoffe (VOC): {v} {u}", ventCo2Title: "Lüften: die Luft ist verbraucht (CO₂).", humDetected: "Erkannt", humTitle: "Luftfeuchte {h} %, Taupunkt {d} °C", humHigh: "Feuchte hoch (Schimmelrisiko bei längerer Dauer)", ventHint: "Lüften", ventHintTitle: "Lüften würde den Raum trocknen: die Luft draußen enthält deutlich weniger Wasser.", none: "Keiner", openDelay: "Verzögerung Fenster auf (s)",
    closeDelay: "Verzögerung Fenster zu (s)", selectDevices: "Gesteuerte Geräte",
    devicesHint: "Fensterkontakt öffnen → Gerät wird ausgeschaltet; Fenster zu → vorheriger Zustand. Der Externe Sensor ersetzt das Thermometer des Thermostats.",
    profileTemps: "Profil-Temperaturen", newSchedule: "Neuer Zeitplan", name: "Name", enabled: "Aktiv",
    addEntry: "Zeitpunkt hinzufügen", remove: "Entfernen", scheduleDevices: "Geräte", temperature: "Temperatur",
    profile: "Profil", kindOff: "Aus", scheduleHint: "Innerhalb eines Zeitfensters gilt die Zieltemperatur, außerhalb die Absenktemperatur. Manuelle Änderungen bleiben bis zum nächsten Wechsel bestehen. Ende vor Start = über Mitternacht. „Werktage“ und „Freie Tage“ folgen dem Werktag-Sensor aus den Einstellungen.",
    planTemps: "Temperaturen des Zeitplans", targetTemp: "Zieltemperatur (Zeitplan aktiv)",
    setbackTemp: "Absenktemperatur (Zeitplan inaktiv)", windowTemp: "Temperatur bei offenem Fenster",
    windowTempHint: "Leer = Gerät ausschalten", preheat: "Vorheizen (Minuten vor Beginn)",
    quickProfiles: "Schnellprofile",
    vacation: "Urlaub", vacationOn: "Urlaubsmodus aktiv", planActive: "Plan aktiv", planInactive: "Plan inaktiv",
    from: "von", to: "bis", addWindow: "Zeitfenster hinzufügen",
    valve: "Ventil", valveSensor: "Ventilposition (optional, sonst automatisch aus Attributen)",
    log: "Protokoll", back: "Zurück", allDevices: "Alle Geräte", globalLog: "Allgemein", allCategories: "Alle Kategorien",
    searchLog: "Suchen…", noEntries: "Keine Einträge.", entriesCount: "Einträge",
    cat: { cover: "Rollladen", window: "Fenster", valve: "Ventil", plan: "Zeitplan", user: "Änderungen", command: "Befehle", system: "System", error: "Fehler" },
    logt: {
      hum_boost_on: "Hohe Feuchte ({humidity} %): Soll um {delta} °C angehoben", hum_boost_off: "Feuchte wieder normal: Soll zurück auf den Plan",
      start: "Home Assistant gestartet, prüfe {count} Gerät(e)", battery_low: "Batterie schwach ({value})",
      heat_kept: "Aus ignoriert außerhalb des Sommermodus: Thermostat wieder auf Heizen gestellt", summer_on: "Sommermodus an ({source}): Steuerung pausiert, Thermostate aus", summer_off: "Sommermodus aus ({source}): Steuerung läuft wieder", migrated: "Zustand und Protokoll der bisherigen Heat-Assistant-Installation übernommen", check: "Startprüfung: Fenster {window}, pausiert: {paused}",
      config: "Einstellungen geändert, Plan neu angewendet", device_unavailable: "Gerät nicht mehr erreichbar",
      device_back: "Gerät wieder erreichbar, Zustand wird abgeglichen", window_open: "Fensterkontakt {sensor} geöffnet",
      window_closed: "Fensterkontakt {sensor} geschlossen", pause_scheduled: "Pausiert in {delay} s, wenn das Fenster offen bleibt",
      resume_scheduled: "Läuft in {delay} s weiter, wenn das Fenster zu bleibt", paused: "Pausiert wegen offenem Fenster ({action})",
      resumed: "Fortgesetzt, Fenster wieder zu", plan_active: "Zeitplan aktiv, Ziel {value}", plan_inactive: "Zeitplan inaktiv, Absenkung {value}",
      vacation_on: "Urlaubsmodus an, Absenkung {value}", vacation_off: "Urlaubsmodus aus", target_set: "Soll auf {value} gesetzt",
      mode_set: "Betriebsart {value} gesetzt", adopted: "Änderung am Gerät übernommen: {what}", send: "Gesendet: {service} {value}", send_shift: "Gesendet: {service} {value} (Soll {wish}, verschoben wegen externem Sensor)",
      valve: "Ventilposition {value} %",
      retry: "Das Gerät hat den letzten Befehl nicht angenommen, neuer Versuch in {delay} s (Versuch {attempt})",
      retry_slow: "Das Gerät ist immer noch nicht erreichbar (seit {hours} h): neuer Versuch alle 5 Minuten, bis es antwortet",
      cover_shade: "Beschattung: Rollladen fährt auf {position} % (war {previous} %)", cover_unshade: "Beschattung beendet: Rollladen fährt zurück auf {position} %",
      cover_vent: "Fenster offen: Rollladen fährt auf Lüftungsposition {position} % (war {previous} %)", cover_vent_end: "Fenster zu: Rollladen fährt zurück auf {position} %",
      cover_daily_open: "Tageszeit ({daytype}, {at}): Rollladen öffnet auf {position} %", cover_daily_close: "Tageszeit ({daytype}, {at}): Rollladen schließt auf {position} %",
      cover_daily_vent: "Tageszeit ({daytype}, {at}): Fenster offen, Rollladen schließt nur bis zur Lüftungsposition {position} %",
      heating_apply: "Heizung: {param} von {old} auf {new} gesetzt (Empfehlung übernommen)", heating_reset: "Heizung: {param} wieder auf {new} gesetzt (deine eigenen Werte)",
      cover_sunset: "Sonnenuntergang: Rollladen fährt auf {position} %", cover_position: "Rollladen steht jetzt auf {position} % (vorher {previous} %)",
      cover_postponed: "Schließen verschoben: ein Fenster oder eine Tür des Rollladens ist offen",
      cover_manual: "Von Hand auf {position} % gestellt: Automatik pausiert für {minutes} min",
      offset: "Externer Sensor {ext} gegenüber Thermostat {trv}: Sollwert {value}", error: "Befehl {service} fehlgeschlagen: {error}",
    },
    general: "Allgemein", lblTarget: "Ziel", lblSetback: "Absenkung", lblWindow: "Fenster offen", lblPreheat: "Vorheizen (min)",
    lblOpen: "Fenster auf (s)", lblClose: "Fenster zu (s)", lblDoorOpen: "Tür auf (s)", lblDoorDefault: "wie allgemein",
    doorDelay: "Tür: Toleranzzeit (s)", doorDelayHint: "So lange muss eine Tür offen sein, bevor das Thermostat reagiert (z. B. 60). Gilt nur, wenn nur Türen offen sind; ein offenes Fenster nutzt die Fensterzeit. Leer = wie beim Fenster. Je Thermostat überschreibbar.", temperatures: "Temperaturen", windowsSection: "Fenster",
    sensorsSection: "Sensoren", notControlled: "Dieses Gerät wird nicht gesteuert.", addDevice: "Zur Steuerung hinzufügen",
    unsaved: "Ungespeicherte Änderungen", discard: "Änderungen verwerfen?", rmPlanConfirm: "Den Zeitplan „{name}“ wirklich entfernen? (Gelöscht ist er erst, wenn du auf „Speichern“ klickst.)", noDevices: "Keine Klimageräte gefunden.",
    planWindows: "Zeitfenster", planTempsHint: "Die Zieltemperatur gilt in den Zeitfenstern, die Absenkung außerhalb. „Fenster offen“ leer = Gerät ausschalten.",
    allShort: "Alle", bulkAll: "Alle Geräte…", bulkFiltered: "Gefilterte Geräte", bulkProfiles: "Profil", bulkModes: "Betriebsart",
    filterBtn: "Filter", more: "Mehr",
    summer: "Sommer", modeLabel: "Modus", modeWinter: "Wintermodus", modeVacation: "Urlaubsmodus", modeSummer: "Sommermodus",
    summerEntity: "Sommermodus", summerNone: "Keine (im Panel schalten)", manual: "manuell", summerBadge: "Sommermodus",
    summerHint: "Optional: eine vorhandene Entität (an = Sommermodus, aus = Steuerung läuft wieder). Ohne Auswahl schaltest du den Sommermodus mit dem Knopf im Panel.",
    vacationEntity: "Urlaubsmodus", vacationHint: "Optional: eine vorhandene Entität (an = Urlaubsmodus, aus = normaler Betrieb). Ohne Auswahl schaltest du den Urlaubsmodus mit dem Knopf im Panel.",
    summerFollows: "Folgt", summerReadOnly: "wird von der Entität gesteuert und lässt sich hier nicht schalten",
    deviceData: "Gerätedaten", battery: "Batterie", batteryLow: "Batterie schwach", detected: "Erkannt", stateOn: "an", stateOff: "aus", ok: "OK",
    devicePlan: "Zeitplan", noPlan: "Kein Zeitplan zugewiesen – das Gerät wird nicht automatisch umgeschaltet.",
    planMulti: "Bei mehreren Plänen gilt das Gerät als aktiv, sobald einer davon aktiv ist.",
    createPlanFirst: "Es gibt noch keinen Zeitplan.", planOff: "deaktiviert",
    noArea: "Ohne Bereich", contactOpen: "offen", contactClosed: "zu",
    areaWindows: "Fensterkontakte aus dem Bereich automatisch verwenden",
    humBoost: "Bei hoher Feuchte Soll um 1 °C anheben", humBoostHint: "Ab 70 % relativer Luftfeuchte (Schimmelrisiko) wird der Heizkörper-Sollwert um 1 °C erhöht, unter 65 % wieder zurückgenommen. Nur mit Feuchtesensor, nicht bei Fenster offen, Abwesenheit, Urlaub oder Sommermodus. Standardmäßig aus.", humBoostBadge: "Soll +1 °C wegen hoher Feuchte",
    keepHeating: "Heizkörper-Thermostate nie ausgeschaltet lassen (außer im Sommermodus)", keepHeatingHint: "Wird ein Thermostat außerhalb des Sommermodus ausgeschaltet (Dienst, Panel oder am Gerät), stellt Climate Assistant es wieder auf Heizen und schreibt einen Protokolleintrag. Klimaanlagen sind ausgenommen. Das Pausieren bei offenem Fenster ohne eingestellte Fenster-Temperatur schaltet weiterhin aus.",
    useAreaWindows: "Kontakte des Bereichs verwenden", fromArea: "Kontakte aus dem Bereich", windowsLabel: "Fenster/Türen",
    areaHint: "Öffnet ein Fenster oder eine Tür im Bereich, gehen alle Thermostate dieses Bereichs aus; sie gehen erst wieder an, wenn alle zu sind.",
    deviceOne: "Gerät", deviceMany: "Geräte",
    allFloors: "Alle Etagen", noFloor: "Ohne Etage", allAreas: "Alle Räume", statusAll: "Alle Status",
    stHeating: "Heizt", stWindow: "Fenster offen", stPaused: "Pausiert", stPlanActive: "Plan aktiv",
    stPlanInactive: "Plan inaktiv", stUnavailable: "Nicht verfügbar", searchDevices: "Geräte suchen…",
    resetFilter: "Filter zurücksetzen", filtered: "Gefiltert", noMatch: "Keine Geräte entsprechen dem Filter.",
    floorSelect: "Alle Geräte dieser Etage",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], noSchedules: "Noch keine Zeitpläne.",
  },
  en: {
    title: "Climate Assistant", all: "All devices", comfort: "Comfort", eco: "Eco", away: "Away",
    off: "Off", heat: "Heat", cool: "Cool", heat_cool: "Heat/Cool", auto: "Auto",
    dry: "Dry", fan_only: "Fan", current: "Current", target: "Target",
    heating: "heating", cooling: "cooling", idle: "idle", unavailable: "unavailable",
    empty: "No devices selected. Open the settings (gear) to add devices.",
    coversTab: "Shutters", cvTitle: "Shutters", cvShaded: "Shading", cvVent: "Ventilation", cvManual: "manual", cvOpen: "Open", cvClose: "Close",
    cvNone: "No shutters found.", cvOn: "Enable the automation for this shutter", cvOff: "This shutter is not controlled automatically.",
    cvShading: "Shading", cvAzimuth: "Direction the window faces", cvDirectionBad: "Invalid direction",
    cvLeft: "Azimuth left", cvRight: "Azimuth right", cvElevation: "Elevation at least", cvShadePos: "Position while shading",
    cvVentTitle: "Ventilation", cvVentPos: "Ventilation position", cvVentHint: "If the shutter is more closed than this position and the window is opened, it moves here and goes back afterwards. Empty = off.",
    cvContacts: "Window contacts of this shutter", cvContactsHint: "Without a selection all windows and doors in the shutter's room count.",
    cvNoContacts: "This shutter has no window contact of its own", cvNoContactsHint: "The shutter ignores the contacts in the room: no ventilation position, and it also moves when a window there is open.",
    cvGeneral: "Shading and manual use", cvLux: "Brightness sensor (optional)", cvLuxThr: "Minimum brightness (lx)", cvShadeDelay: "Shade after (min)",
    cvOpenDelay: "Open again after (min)", cvManualPause: "Pause after manual use (min)",
    cvShadeHow: "How sun protection works: when the sun is in front of the window (within the angle range of its orientation and above the minimum elevation), it is warm enough outside and, with a brightness sensor, bright enough, and this lasts for the set time, the shutter moves to its shading position. This happens once a day, clouds in between do not end it. When the sun has moved on, it moves back after the set time. A shutter without an orientation is not shaded, and a manual move pauses the automation.",
    cvGeneralHint: "The sun position comes from the Sun integration (sun.sun). A shutter is never shaded while a window or door is open.",
    cvDaily: "Daily opening and closing", cvDailyOn: "Use the daily times for this shutter", cvDailyHint: "Set the times in schedules (Schedules page). Without a schedule the shutter is not moved by the clock.",
    cvOpenPos: "Position when opening", cvClosePos: "Position when closing", cvDefault: "default",
    workdayEntity: "Workdays", workdayNone: "None (Monday to Friday)", workdayHint: "Optional: the workday sensor (Workday integration, on = workday). It decides which times apply to the shutters. Without one Monday to Friday count.",
    workdayToday: "Today: workday", freeToday: "Today: free day",
    cvSunset: "Sunset", cvSunsetOn: "Move at sunset", cvSunsetPos: "Position at sunset",
    cvSunsetHint: "At sunset the shutter moves to this position, but only if it is more open (never further open) and while the closing time has not passed.",
    cvUnitOpen: "% open", cvStateOpen: "open", cvStateClosed: "closed", cvStop: "Stop", cvNoPlan: "no shutter schedule", cvNoPlanHint: "The shutter is in no shutter schedule (Settings › Schedules, kind shutter): it does not open or close by the clock. A heating schedule of the same name does not count.",
    tiltGroup: "Tilt sensors", tiltThreshold: "Tilt sensor: open from", tiltHint: "If the device of a window or door contact also reports a tilt angle (unit “°”, 0 = closed, e.g. 10 = tilted), it belongs to that contact automatically. A value above this threshold counts as tilted. A tilt sensor without such a device is not a window contact.",
    windowAlert: "Window alert after (min)", windowAlertHint: "Reports a window that has been open so long that the heating pauses (counted from the pause). Empty = off. Shown like the other problems in the box above and as a notification.",
    learnNone: "No heat-up observed yet. The device only learns passively: it measures how long the room takes to reach the target temperature and changes nothing.",
    learnFew: "{c} heat-up(s) observed so far. A suggestion appears after three.",
    learnSuggest: "Learned: heating up usually takes about {n} min (from {c} observations). Only a suggestion, nothing is changed automatically.", learnApply: "Apply",
    copyFrom: "Copy settings from", copyPick: "Choose a device…", copyDevHint: "Takes over window times, door time, preheating and the room contacts option of the chosen device. Sensors and schedules stay. Nothing is stored until you press Save.",
    copyCoverHint: "Takes over angles, elevation, positions, ventilation and sunset of the chosen shutter. Orientation and contacts stay. Nothing is stored until you press Save.",
    backupTitle: "Backup", backupExport: "Export settings", backupImport: "Import settings", importError: "The file is not a Climate Assistant backup.",
    backupHint: "Exports all settings as a file. Importing only puts them into the settings unsaved; they are applied when you press Save.",
    heatGasPulse: "Gas pulse sensor (on/off on every pulse)", heatPulseM3: "Gas per pulse", heatKwhPerM3: "Energy per m³", heatPulseResult: "Energy per pulse", heatDhwActive: "Hot water active",
    heatPulseHint: "If your gas meter has a pulse sensor (on/off), Climate Assistant counts the pulses itself and keeps its own kWh meter from them: it never falls back to zero and recognises burner runs exactly. Gas per pulse in m³ (usually 0.01) and energy per m³ (calorific value × conversion factor, printed on your gas bill, about 10.3). Takes precedence over the gas meter above.",
    diagTitle: "Diagnostics", diagNow: "Boiler is doing", diagOther: "other", diagGas: "Gas meter", diagPulses: "pulses", diagChanges: "changes", diagToday: "today", diagEvery: "about every", diagStep: "step", diagLast: "last", diagKwhToday: "Gas today by kind", diagRuns: "burner runs",
    diagChanged: "changed", diagSensor: "Sensor",
    diagHint: "Shows what the analysis sees right now. Check: does the meter report changes today? Does the step match your meter? Does \"Boiler is doing\" switch to hot water while the storage is charged? If not, the chosen state or \"Hot water active\" is the wrong sensor.",
    heatingTitle: "Heating", heatingTab: "Heat generator", heatNoData: "No heating data yet. Pick the sensors under Settings › Heat generator.",
    heatingSetHint: "Climate Assistant analyses the heating system and does not control it by itself. All fields are optional; only with the permission below can a button on a recommendation set a value.",
    heatingSetHint2: "The next three values are only shown (they could feed recommendations later).",
    heatIntegration: "Heating integration", heatIntegrationPick: "Choose an integration…",
    heatIntegrationHint: "If you choose the integration of your boiler (for example myVAILLANT), the matching entities are filled in below. You can change each one; nothing is stored until you press Save. You pick the gas meter yourself.",
    heatIntegrationNone: "No integration with matching heating entities found. Pick the entities below yourself.",
    heatOutdoor: "Outdoor temperature", heatFlow: "Flow temperature", heatState: "Boiler state (HEATING / DHW)", heatGas: "Gas meter (kWh, increasing)", heatGasEnergy: "From the Energy dashboard", heatGasEnergyNone: "Energy dashboard (no gas source set up)",
    heatCurve: "Heating curve", heatCutoff: "Outdoor cut-off temperature", heatMinFlow: "Min. flow temperature",
    heatReadOnly: "Read only, nothing is controlled.", heatReadOnlyApply: "Values change only when you press \"Apply\" on a recommendation.", heatToday: "Gas today", heatPerHdd: "Gas per degree day", heatPerHddSub: "heating, last 7 days",
    heatDhwShare: "Hot water share", last7: "last 7 days", heatCycles: "Burner runs per day", heatIdle: "Burning with shut valves", heatIdleSub: "share of heating time, 14 days",
    heatHints: "Observations", heatNoHints: "Nothing unusual, or not enough data yet (collected: {n} days). Observations are not instructions.",
    heatHintMild: "At 4 to 14 °C outside the most open valve is only {vmax} % open on average, with a flow of about {flow} °C. The heating curve could be lower there.",
    heatHintIdle: "For {share} % of the heating time the boiler burns although all valves are nearly shut (below 20 %). Possible cause: curve or cut-off too high.", floorLabel: "Underfloor heating in the room (mechanically regulated)", floorHint: "Only fill in if the room has an underfloor loop that a return temperature limiter (RTL) regulates and not Climate Assistant. It heats independently of the thermostat. The area enters the comparison with the heat load as a rough estimate (about 40 W/m²); the app cannot control it.", loadFloorHeating: "including about {w} W underfloor heating (rough estimate)", elPrice: "Electricity price", elPriceHint: "For the cost of an electric heating that is measured with a power sensor (for example an electric underfloor heating). A fixed price in € per kWh or a sensor with the current price; the sensor wins.", elSensor: "Electric heating: power sensor", elNone: "– none –", elSensorHint: "Only for an electric heating in this room that Home Assistant just measures (for example a Shelly with power metering). The app records the consumption and adds the highest power seen to the heating output of the room. It cannot control the heating.", loadElec: "including about {w} W electric heating (highest power measured)", elCardTitle: "Electricity for heating", elCmpTitle: "Electric heating compared", elCmpValve: "Valves of the thermostats in the room: on days with the electric heating {a} % open on average ({n} days, outdoor {oa} °C), without {b} % ({m} days, outdoor {ob} °C).", elCmpLess: "With the electric heating the valve opens {d} points less on average: it replaces part of the radiator heat.", elCmpSame: "Hardly any difference at the valve: the electric heating comes on top of the radiator heat and raises the consumption.", elCmpWeather: "The outdoor temperature differed between the two groups ({a} / {b} °C): the comparison is only a rough guide.", elCmpFew: "Too few days for the comparison yet: with electric heating {n}, without {m} (at least 3 each, with two hours of thermostat data).", elCmpUse: "Electricity on days with the electric heating: {k} kWh a day on average.", elCmpCost: "That is {c} € a day.", elCmpPrice: "One kWh of heat costs {e} € from electricity and about {g} € from gas (efficiency 90 %): electricity is {x} times as expensive.", elCmpNote: "Whether the electric heating and the radiators together cost more can only be said roughly: gas is measured for the whole house only. The valve opening shows how much radiator heat the room still needs; a day with and one without the electric heating are never quite alike (weather, use).", elCardSub: "today {t} kWh · peak {w} W", elCost: "{c} € in 7 days", tip_el: "Consumption of the electric heaters you gave a power sensor in the rooms (heat load tab): kWh of the last 7 days. The gas analysis is not affected; the cost needs an electricity price in the settings.", heatIdleSubFloor: "share of heating time, 14 days (underfloor heating: partly intended)", heatHintIdleFloor: "For {share} % of the heating time the boiler burns although all valves are nearly shut (below 20 %). Part of this is intended: a mechanically regulated underfloor loop draws heat even when the thermostats are closed. If the value stays high, check the curve and the cut-off.",
    heatHintCycles: "On average {perday} burner runs a day, each only about {minutes} min: a lot of cycling.",
    heatHintLimit: "On {days} days the daily mean was 15 °C or warmer, yet {kwh} kWh were used for heating (cut-off: {cutoff} °C).",
    heatDaily: "Gas per day", heatKpiHeat: "Heating", heatDhw: "Hot water", heatHdd: "Degree days", heatCollecting: "Not enough data yet.",
    heatValveChart: "Most open valve by outdoor temperature", heatFlowChart: "Flow by outdoor temperature", heatXaxis: "Bottom: outdoor temperature in 2 degree steps (e.g. 4…6 °C). Number above a bar = mean in that step. Pale bars = little data.",
    heatValveHint: "If the value stays far below 50 % in mild weather, no room needs the high flow temperature.", heatDaysUnit: "days",
    heatTabOverview: "Overview", heatTabAnalysis: "Rooms & analysis", heatTabRad: "Radiators", heatTabImprove: "Improve", heatTabData: "Building & data", verdictNone: "Not enough data for a rating yet.", verdictOk: "The heating runs without problems.", verdictMid: "Room for improvement: {list}.", verdictBad: "Worth a look: {list}.", verdictTodo: "{n} open task(s), {r} recommendation(s)", verdictGo: "To the recommendations", tkTitle: "What you can do now", tkNone: "Nothing to do at the moment.", tkDone: "Done", tkLater: "Later", tkWrong: "Not correct", tkHidden: "{n} hidden", tkBack: "Bring all back", tkRec: "{p}: change from {a} to {b} and watch for 7 to 14 days.", tkRad: "{name}: radiator too small for the demand ({p} % at {f} °C flow): choose a larger or longer one, or raise the flow.", tkWin: "{name}: the window is open {m} min on average: short, strong airing instead of permanent airing.", tkNote: "Sorted by expected benefit. \"Later\" hides an item for 7 days, \"Done\" and \"Not correct\" for good (bring back with the button below). The choice applies to all devices.", rdTitle: "Unlocking the analysis", rdProgress: "{a} of {b} entries made", rdSizes: "Room size in all rooms ({n} missing)", rdRad: "Radiator type and size in all rooms ({n} missing)", rdBuilding: "Building standard or measured heat load", rdPrice: "Price per kWh (for costs)", rdWeather: "Weather entity (for the forecast)", rdNotify: "Notification target (for messages)", rdSet: "Set", rdDone: "Done", btTitle: "How good are the estimates?", btLine: "The extrapolation from the 4 weeks before was off by {e} % on average in the last {n} weeks.", btWeek: "from {d}: predicted {p} kWh, actual {a} kWh ({e} %)", btNone: "Not enough weeks of heating yet for a comparison.", btYear: "Measured: {y} degree days a year (assumption in the settings: {a}).", btYearNone: "Degree days a year can be measured once there are 330 days of data (assumption: {a}).", bkTitle: "Analysis data", bkBackup: "Back up data", bkImport: "Import data", bkReset: "Reset room data", bkConfirm: "Delete the measured room values (heating up, cooling, window, valve) of all rooms? The consumption stays.", bkImportConfirm: "Take over the analysis data from the file? The existing data is replaced.", bkDone: "{n} days imported.", bkFail: "The file could not be read.", bkNote: "Backing up saves the collected days and notes as a file, for example before replacing the server. Resetting the room data helps after a radiator was replaced and the old readings no longer fit.", assTitle: "Assumptions of the analysis", assHdd: "Degree days per year", assScop: "Heat pump seasonal performance factor", assCo2: "CO₂ factor", assRoom: "Saving per Kelvin of room temperature", assHint: "Leave empty for the guide values (3000 degree days, seasonal performance factor 3, CO₂ 0.2 kg/kWh for gas and 0.38 for electricity, 6 % per Kelvin). The measured degree days of your location are in the heating analysis under \"Data basis\" once there is a year of data.", wiTitle: "What if?", wiFlow: "Change the flow by", wiTemp: "Change the room temperature by", wiResult: "Heating energy: {a} to {b} kWh a year", wiSave: "saves", wiMore: "more", wiNoData: "Not enough data (degree days) for an estimate yet.", wiNoRes: "Whether the radiators can manage this cannot be checked without radiator data.", wiWarn: "That is more than the reserve of the radiators ({r} K): single rooms would probably get too cold.", wiOk: "Within the reserve of the radiators ({r} K).", wiNote: "Extrapolated from your consumption per degree day to {h} degree days a year. Flow: gas 0.4 to 0.7 % per Kelvin, heat pump 2 to 3 %; room temperature: about {p} % per Kelvin. Negative values mean savings. An order of magnitude, not a forecast.", mkTitle: "Measures and their effect", mkNone: "Note what you changed (radiator replaced, window sealed, curve adjusted) and the card compares the consumption per degree day before and after.", mkText: "What was done?", mkPlaceholder: "e.g. bathroom radiator replaced", mkDay: "Date", mkAdd: "Remember", mkEffect: "Consumption per degree day: {b} → {a} kWh ({p} %), 14 days before against up to 14 days after.", mkWait: "Not enough days after yet ({n}) for a comparison.", mkNote: "Corrected for weather by degree days; in mild weeks (under 8 degree days) the comparison stays empty. Other changes in the same period distort it.", bldTitle: "Building", bldLimit: "Measured heating limit: the house needs heating energy from about {t} °C outdoor temperature.", bldLimitHigh: "The cut-off of the boiler ({c} °C) is above it: it could be lowered to about {s} °C.", bldLimitLow: "The cut-off of the boiler ({c} °C) is below it: the house would need heat earlier.", bldKey: "Key figure about {v} kWh per m² and year (class {c}) for {a} m² of room area ({n} of {m} rooms with a size).", bldImprove: "Improve first (high heat load per m² and fast cooling): {names}. Usually windows, outer wall or roof; it can only be settled on site.", bldHeatpump: "Heat pump planning aid: at a seasonal performance factor of {s} about {e} kWh of electricity a year; without storage roughly {a} to {b} kWh could be covered directly from your own solar power (little in winter).", bldNote: "All guide values: heating energy extrapolated from the 7-day value to {h} degree days, area from the entered room sizes (without hallways and side rooms, so the figure is a little too high). The classes follow the scale of the energy certificate but do not replace it.", dqTitle: "Data basis", dqDays: "Days of consumption", dqDaysUnit: "days", dqHouse: "Heat load measurement", dqColdDays: "cold days", dqRise: "Heating-up rate of the rooms", dqCool: "Cooling time of the rooms", dqRooms: "rooms", dqMonths: "Months for the year comparison", dqMonthsUnit: "months", dqEnough: "enough (from {n})", dqFew: "still little (reliable from {n})", dqNote: "The less data, the more carefully the values above are to be read.", exTitle: "Report", exCsv: "Save as CSV", exPrint: "Print / as PDF", exNote: "Monthly values, room values and recommendations, for example for the heating engineer or energy consultant.", dhwProfile: "Hot water over the day", dhwProfileNote: "Minutes in which hot water was made in each hour (sum of the chosen range).", dhwCircLong: "The circulation pump runs {h} h a day on average: a timer only for the times of demand saves heat losses.", anoTitle: "Anomalies (last 3 days)", anoSlower: "{room}: has been heating up slower for 3 days ({now} instead of {before} K/h). Possible causes: air in the radiator, a sticking valve, a weak battery.", anoValve: "{room}: the valve has been open {now} % on average for 3 days instead of {before} %. Possible causes: a window, a changed target, a radiator that no longer keeps up.", balTitle: "Hydraulic balancing", balLow: "Throttle first (lower the preset at the valve): {names}. The valve is hardly open there, the room gets more than it needs.", balHigh: "Then give more flow (raise the preset, check the flow temperature): {names}. The valve is almost always wide open there.", balNote: "Derived from the mean valve opening of each room (at least 20 heating hours). A real hydraulic balancing calculates with the pipe network; this is a guide to the order in which to touch the presets.", cmpTitle: "Room comparison", cmpLoad: "Heat load", cmpCold: "too cold", cmpCost: "Cost/week", cmpNote: "Heat load per m² from room size and demand, cost as a share of the heating consumption of the last 7 days by heat load (price in the settings under General). A guide, not a measurement per room.", lowTitle: "Low temperature: which flow is enough?", lowLine: "Up to {t} °C flow is enough for {a} of {b} rooms on the coldest days.", lowNot: "Not: {names}", swapTitle: "Radiators that are too small for a 55 °C flow", swapLine: "{name}: for 55 °C the room would need about {w} W rated output (now {have} W), for example type {type}, {h} mm high and {l} mm long.", swapNone: "{name}: for 55 °C the room would need about {w} W rated output (now {have} W), which an ordinary radiator cannot reach.", lowNote: "Calculated with the heat load on the coldest days and typical catalogue values; a rough orientation on whether a heat pump with a low flow temperature fits, not a plan.", fcTitle: "Tomorrow", fcNone: "No forecast received from the weather entity.", fcLine: "Forecast for tomorrow: mean {avg} °C ({lo} to {hi} °C).", fcKwh: "Expected heating energy tomorrow about {k} kWh ({g} degree days).", fcFlow: "The most demanding room would need a flow of about {t} °C tomorrow.", fcColder: "About {d} K colder than now tomorrow: better do not lower the room temperatures.", yearTitle: "Year comparison", yearLine: "{m}: {a} kWh per degree day, {o}: {b} ({p} %)", yearNone: "A comparison appears once a month has been recorded twice (with enough heating days).", behSun: "With a shutter down for the sun: valve avg {a} % instead of {b} % (not corrected for the weather).", behWinLong: "Window open {m} min on average: rather permanent airing, short bursts of ventilation save heating.", behWinShort: "Window open only {m} min on average: short bursts of ventilation, good.", weekCost: "Cost last 7 days: about {c} € ({k} kWh at {p} €/kWh).", weekCo2: "CO₂ about {x} kg (a guide).", energyPrice: "Price per kWh", priceAll: "Show all sensors", priceEntity: "Or: sensor with the current price", priceEntityNone: "None (fixed price)", priceEntityHint: "A sensor takes precedence over the fixed price (values in ct/kWh are converted); if it is unavailable the fixed price applies.", energyPriceHint: "Price of the energy the heating uses (gas or the heat pump's electricity), for the costs in the heating analysis.", weatherTitle: "Weather entity (forecast)", weatherNone: "None", weatherHint: "For the forecast for tomorrow in the heating analysis.", radTabReserve: "Flow now {f} °C, by calculation {n} °C is enough for all evaluated rooms: a reserve of about {r} K. The heating curve can be lowered carefully (small steps, then watch a few days).", radTabTight: "Flow now {f} °C, the tightest room ({name}) would need {n} °C by calculation: the flow is too low for it.", radTabSave: "As a rough estimate every degree less flow saves {a} to {b} % of heating energy, with {k} K of usable reserve about {x} to {y} kWh a year (at {h} degree days). A guide only.", radTabDesignNote: "The reserve is for today's weather; on the coldest days about {d} °C are needed, the curve must not fall below that there.", radTabCaution: "Careful: single rooms stayed too cold with an open valve in the last 7 days, clear that up first.", behTitle: "Room behaviour", behIntro: "Measured from operation (the range chosen above). The values get more precise over time; without enough data it shows –.", behRoom: "Room", behValve: "Valve avg", behRise: "Heating up", behCool: "Cooling", behWin: "Window open", behRiseVal: "{r} K/h, 1 K in about {m} min", behCoolVal: "τ about {t} h", behWinVal: "{h} h, opened {n}×", behValveLow: "Valve hardly open: radiator generously sized or the room gets heat from next door.", behValveHigh: "Valve almost always wide open: flow too low or radiator too small.", behCoolFast: "cools down strikingly fast (outer wall, insulation, draught?)", behCoolSlow: "keeps its heat well", behPre: "Preheating: for 2 K more start about {m} min earlier (I do not change schedules for this).", behNote: "Heating up: temperature rise with a wide open valve. Cooling: only at night with a closed valve, τ = time for the difference to the outdoor temperature to fall to about 37 %; smaller means worse insulated. All rough approximations without correction for sun and ventilation.", weekTitle: "Weekly report", weekNow: "Last 7 days: {k} kWh heating energy at {g} degree days ({p} kWh per degree day).", weekPrev: "Week before: {k} kWh at {g} degree days ({p} kWh per degree day).", weekBetter: "Corrected for weather {p} % less consumption than the week before.", weekWorse: "Corrected for weather {p} % more consumption than the week before.", weekSame: "Corrected for weather about the same as the week before.", weekRooms: "Too cold with a wide open valve: {names}.", weekRoomsNone: "No room stayed noticeably too cold.", weekRecs: "{n} open recommendation(s) under \"Recommendations\".", weekNoData: "Not yet two full weeks of heating.", radTabTitle: "Radiators against heat demand", radTabIntro: "Per room: what the radiators can give at the current flow against the estimated heat demand. Based on the type and size of the radiators and the room size from the settings under TRVs.", radTabEmpty: "Nothing to evaluate yet: in the settings under TRVs choose the radiator type for a thermostat and enter its size and the room size.", radTabSummary: "{a} of {b} rooms evaluated · house heat load on the coldest days about {w} W ({src}) · flow now {flow} · outside {out}", radTabSrcMeasured: "measured", radTabSrcStandard: "flat estimate from the building standard", radTabHave: "{h} of {n} W", radTabFlowNeed: "Demand now: flow about {t} °C", radTabFlowDesign: "coldest days: about {t} °C", radTabNever: "not enough even at 75/65 °C", radTabLimitDesign: "On the coldest days the flow would need about {t} °C for all evaluated rooms to get warm. The most demanding one is: {name}.", radTabLimitNow: "In today's weather a flow of about {t} °C is enough for all evaluated rooms; the most demanding one is: {name}.", radTabTooSmall: "Too small by calculation, even at 75/65 °C: {names}.", radTabLow: "Below the demand at the current flow: {names}.", radTabBig: "Generously sized (low temperature is well possible): {names}.", radTabMissingTitle: "Cannot be evaluated yet", radTabMissingRad: "no radiator type or size", radTabMissingSize: "no room size", radTabMissingStd: "no building standard and no consumption data yet", radTabNote: "An estimate from catalogue values and room sizes, not a heat load calculation. The more rooms have type, size and room size, the more precisely the heat load from your consumption is shared among the rooms.", heatNow: "Now", heatPower: "Power (estimated)", heatValveMax: "Most open valve",
    heatingSetHint3: "Hot water (optional): storage temperature, target temperature, circulation pump and special function (boost, legionella protection).",
    heatDhwTemp: "Storage temperature", heatDhwTarget: "Storage target temperature", heatDhwCirc: "Circulation pump", heatDhwSpecial: "Special function",
    dhwTitle: "Hot water", dhwTemp: "Storage", dhwTarget: "Target temperature", dhwCirc: "Circulation", dhwCharges: "Recharges", dhwPerDay: "per day, 7 day mean", dhwSpecial: "Special functions", dhwSpecialShort: "Special function",
    heatHintCirc: "The circulation pump runs {hours} h a day on average.", heatHintCharges: "The storage is recharged {perday} times a day on average.",
    recTitle: "Recommendations to try", recNote: "These are suggestions. Climate Assistant does not change anything on your boiler: change only one value, wait 7 to 14 days and then look at \"Changes and effect\".",
    recNone: "Nothing to suggest at the moment.", recConf_low: "little data", recConf_medium: "fair amount of data", recConf_high: "good data",
    recCollecting: "Not enough data for recommendations yet: {days} of {need} heating days collected.",
    recCurveDown: "Lower the heating curve (steepness) from {current} to {suggest}. The most open valve is only {vmax} % open on average in heating weather, and in the last 7 days a room was too cold with a wide open valve for only {short} min.",
    recCurveUp: "Raise the heating curve (steepness) from {current} to {suggest}. In the last 7 days a room was more than 1 degree below its target for {short} min although its valve was almost fully open. Comfort comes first.",
    recCutoffDown: "Lower the outdoor cut-off temperature from {current} to {suggest} °C. On {days} days with a mild daily mean (15 °C or more) {kwh} kWh were used for heating.",
    recCyclesTip: "A lot of cycling ({perday} runs a day of about {minutes} min each): lower the heating curve carefully (see above) or, if there is one, check the burner lock time.",
    recIdleTip: "The boiler burns for {share} % of the heating time with nearly shut valves: check the heating curve and the cut-off.",
    recCircTip: "The circulation pump runs {hours} h a day on average. A time program that lets it run only at times of use saves heat loss.",
    effTitle: "Changes and effect", effNone: "too few heating days to compare (since: {n} days).", effWeather: "The weather differed (before mean {a} °C, after {b} °C): read the comparison with care.",
    applyTitle: "Apply recommendations", applyAllow: "Allow applying by button",
    applyHint: "Allows the \"Apply\" button on recommendations. It writes exactly the suggested value to the number entity of your boiler, only within the limits below (empty = default), at most once a day per value. Your own values are remembered and can be restored.",
    heatApply: "Apply", applyConfirm: "Set {name} from {old} to {new}? Climate Assistant writes the value to your boiler. You can go back to your own values at any time.",
    applyDone: "Set: {name} to {new}. The effect appears later under \"Changes and effect\".", applyFailed: "Not possible",
    applyWait: "Only again in {h} h after a change.", applyLimit: "The suggestion is outside the allowed limits (Settings > Heating).", applyNotNumber: "The entity has to be a number entity for this.",
    applyBase: "Your own values", heatReset: "Back to my values", resetConfirm: "Put all applied values back to your own values?", resetDone: "Put back to your own values.",
    roomsTitle: "Rooms: does the heat arrive?", roomsRadSmall: "Radiator too small: at a flow of {f} °C it gives only {p} % of the estimated demand ({h} of {n} W).", roomsRadFlow: "It would be enough at a flow of about {t} °C.", roomsRadNever: "By calculation it is not enough even at 75/65 °C.", roomsRadOk: "The radiator is enough by calculation ({p} % of the demand at a flow of {f} °C): check air, valve or balancing instead.", roomsRadNone: "Enter the radiator and the room size and the panel checks whether it is enough.", roomsRadSum: "Radiator values: {a} of the too cold rooms have a radiator that is too small by calculation, in {b} it is enough by calculation.", roomsFull: "valve fully open", roomsShort: "too cold with a wide open valve", roomsOutside: "outside", roomsFlow: "flow",
    roomsDiag_none: "No room was too cold with a wide open valve for a notable time (last 7 days).",
    roomsDiag_house: "Almost all rooms ({n} of {of}) stayed too cold with a wide open valve: the problem is more likely in the house than in single radiators, the heating curve may be too low.",
    roomsDiag_single: "Only {n} of {of} rooms stayed too cold with a wide open valve ({names}, {hours} h together in 7 days): this points to a local reason (air in the radiator, a sticking valve, missing hydraulic balancing, a radiator that is too small), not to a curve that is too low.",
    roomsNote: "The bar shows how long the valve was fully open, the red part how long the room was more than 1 degree below its target meanwhile.",
    recRoomsTip: "Only {rooms} stayed too cold with a wide open valve ({hours} h in 7 days). Check the radiator there (air, valve, hydraulic balancing, size). I would not raise the heating curve of the whole house for this.",
    pickLikely: "Likely", pickOthers: "Other suitable ones", pickAll: "All", pickShowAll: "Show all…",
    pickHouse: "From the whole house…", heatIntegrationChosen: "The lists below show only entities of this integration first ({n}). Your own sensors (for example the gas meter) are under \"From the whole house...\" at the end of each list.",
    tipWhat: "Show explanation",
    tip_gas: "Increase of the meter since midnight: heating, hot water and other together. With a pulse sensor every pulse counts with the energy you set. If a kWh meter falls back to zero, the new reading counts as consumption since the reset.",
    tip_hdd: "Degree days show how cold it was outside and how much heating was needed. For each day: 20 °C minus the mean outdoor temperature, but only if the daily mean is below 15 °C, otherwise 0 (examples: 5 °C = 15 degree days, 0 °C = 20, 16 °C = 0). Gas per degree day = heating gas of the last 7 days divided by their degree days, only from 5 degree days. This makes consumption comparable in different weather; hot water is not included, nor are sun and wind.",
    tip_dhw: "Gas while the boiler makes hot water (state \"DHW\", \"hot water active\" or burning while the heating circuit is in standby) divided by all gas of the last 7 days.",
    tip_cycles: "Burner runs per day, mean of the last 7 days. A run is gas pulses less than 10 minutes apart. After 10 minutes without a pulse the run is over. Many short runs mean cycling.",
    tip_idle: "Share of the heating time of the last 14 days in which the boiler burned while the most open valve of all heated rooms was below 20 %. A high value points to a heating curve or cut-off that is too high. Shown only from two hours of heating time.",
    devHistory: "Last 24 h", devRoom: "Room", devWish: "Target", devValve: "Valve",
    prTitle: "Needs attention", modeAway: "Away",
    loadWatt: "Heat load from a report", loadWattHint: "Do you have the room heat load from a heating contractor or a program? Enter it here: it replaces the calculation from the building parts below.", loadResManual: "Heat load (entered): {w} W ({m} W/m²)", loadAnManual: "entered", loadIncl: "Include in the heat load calculation", loadNoTrv: "(no thermostat)", loadTab: "Heat load", loadTabTitle: "Heat load per room", loadTabHint: "One card per area of Home Assistant; a thermostat without an area counts as a room of its own. The switch decides which rooms enter the calculation: rooms with a thermostat are on by default, areas without one (garage, driveway ...) stay off until you switch them on. Enter the size and the building parts, or the heat load from a report. The result shows in the card and in the \"Rooms & analysis\" tab of the heating card. Everything is optional.", loadTabNone: "No radiator thermostats set up yet.", loadTitle: "Heat load from building parts (optional)", loadHint: "Calculates this room's heat load at −12 °C outside and 20 °C inside from walls, windows, ceiling, floor and ventilation (0.5 air changes per hour). Guide values, not a standard calculation.", loadWallLen: "Outside wall (length)", loadWindow: "Windows / outside doors", loadWall: "Wall construction", loadWallU: "Own wall U value", loadGlazing: "Glazing", loadCeiling: "Ceiling borders", loadFloor: "Floor borders", loadPick: "– choose –", lwBrick24: "Solid brick 24 cm, uninsulated", lwBrick36: "Brick 36.5 cm, uninsulated", lwAerated36: "Aerated concrete 36.5 cm", lwBrickIns: "Brick with 12 cm insulation", lwModern: "New build / well insulated", lgSingle: "Single glazing", lgDoubleOld: "Double, old", lgDoubleLow: "Double, low-e", lgTriple: "Triple", lcHeated: "a heated room", lcAttic: "a cold attic", lcRoofIns: "an insulated roof", lcFlat: "a flat roof / outside", lfHeated: "a heated room", lfCellar: "an unheated cellar", lfGround: "the ground", lfOutside: "outside (bay)", loadRes: "Heat load at −12 °C: {w} W ({m} W/m²)", loadParts: "Wall {a} · windows {b} · ceiling {c} · floor {d} · ventilation {e} W", loadVsRad: "Radiator at 55 °C flow: {w} W = {p} % of the heat load", loadMissing: "Still missing: {list}", loadProv: "(provisional: the heat load is still incomplete and therefore too low)", loadMissArea: "room size", loadMissLen: "outside wall length", loadMissWall: "wall construction or U value", loadMissGlazing: "glazing", loadMissCeiling: "ceiling", loadMissFloor: "floor", loadAnTitle: "Calculated heat load per room", loadAnPartialRoom: "incomplete", loadAnLoad: "Heat load", loadAnRad: "Radiator at 55 °C", loadAnCover: "Coverage", loadAnSum: "Sum of the calculated rooms: {a} W, measured house load: {b} W (deviation {p} %). The measurement is usually 10 to 30 % below the calculation (safety margins, sun, internal heat).", loadAnPartial: "{n} of {m} rooms are complete; the sum can only be compared once all rooms are entered.", loadAnNote: "Coverage = radiator output at 55 °C flow ÷ calculated heat load. Below 100 % the room needs a higher flow temperature; check rooms that deviate strongly for input mistakes.", obsAnTitle: "Unheated rooms (buffer effect)", obsAnRoom: "Room", obsAnHouse: "House", obsAnOut: "outdoor", obsAnShare: "temperature share over {n} days with a clear difference: how much of the house-to-outdoor gap the room reaches.", obsAnNone: "Not enough days yet with a clear difference between house and outdoor (at least 5 K).", obsAnCold: "The room is almost as cold as outside: it hardly buffers, the neighbouring rooms lose a lot of heat to it.", obsAnMid: "The room is in between: it buffers noticeably. Heat from the neighbouring rooms flows into it; insulating the walls towards it pays off more than the ones to the outside.", obsAnWarm: "The room stays almost as warm as the house: it takes a lot of heat from its neighbours without being heated itself. If it is not used, keep its doors shut.", obsAnNote: "Share = (room − outdoor) ÷ (house avg − outdoor), averaged over the days; a guide, not kWh. The house average is the controlled rooms.", pickSearch: "Search or paste an entity id …", pickMore: "… {n} more: keep typing to narrow down", pickNone: "No match", obsTitle: "Observed rooms", obsAdd: "Add a temperature sensor …", obsHint: "For rooms without a controlled radiator (e.g. a laundry cellar whose valve stays shut): the sensor is shown, watched and rated as a buffer in the heating analysis. Below 10 °C a cold notice appears (mould / frost risk).", obsSection: "Observed (no radiator control)", obsCold: "Below 10 °C: mould or frost risk in an unheated room", obsColdShort: "cold", presenceTitle: "Presence", presenceAdd: "Add a person or device…", awayDelay: "Away after (min)",
    presenceHint: "If none of these persons or devices is home, all thermostats hold the temperature of the \"Away\" profile after the set time (never higher than their target) and the schedules pause. When somebody comes home the plan applies again at once. Vacation and summer mode take precedence. Empty = off.",
    notifyTitle: "Notification for problems", notifyNone: "None", notifyPersistent: "Home Assistant notification",
    notifyHint: "Sent when a thermostat is not reachable or accepts no commands, the battery is low, or a radiator stays cold although its valve is open. The problems are also shown in the panel, in the log and in the sensor \"Needs attention\".",
    overview: "Overview", ovData: [["General", "Applies to the whole house. This is where you set the defaults.", [["Profiles", "Comfort 21 °C · Eco 18 °C · Away 16 °C"], ["Heating plan temperatures", "Target 21 °C · Setback 17 °C · Window open (empty = device off)"], ["Never leave radiators switched off", "on (except in summer mode)"], ["Summer mode / vacation mode entity", "optional, otherwise the switch in the panel"], ["Workday sensor", "empty = Monday to Friday"], ["Presence: persons, away after", "empty = off · 10 min"], ["Notification for problems", "none"], ["Windows: rooms automatically, ignored contacts, tilt threshold", "on · none · 0"], ["Door: tolerance time", "empty = like windows"], ["Window alert after", "empty = off"], ["Heating (boiler sensors)", "Settings › Heat generator, read only"], ["Shutters: brightness (sensor, threshold)", "20000 lx"], ["Shutters: outdoor temperature (sensor, minimum)", "18 °C"], ["Shutters: shading after / reopening after / pause after a manual move", "5 / 15 / 60 minutes"]]], ["Schedules", "Heating or shutter, as many as you like.", [["General", "name, on/off, devices, time windows with weekdays"], ["Heating", "target, setback, window temperature of this plan"], ["Shutter", "workday or free day, positions open and close"]]], ["TRVs", "Overrides the general values for one device.", [["Target, setback, window open", "otherwise the heating plan values"], ["External temperature sensor", "the TRV regulates on this value with an offset"], ["Window contacts and the room's contacts", "room on"], ["Delay pause / resume", "30 s / 60 s"], ["Tolerance time for doors", "otherwise the general one, otherwise like windows"], ["Valve sensor", "valve position in percent"], ["Preheating", "minutes before a time window starts (with a learned suggestion)"], ["Copy settings from", "another thermostat"], ["Schedules", "which plans control the device"]]], ["Air conditioning", "A device that can cool (or is set to air conditioner by hand).", [["Device type", "recognised automatically or set by hand"], ["Use for cooling only", "winter mode: off · summer mode: left alone"], ["Schedule", "mode, target temperature and switching off outside the time windows"], ["Window contacts, external temperature sensor", "like a TRV"], ["Away mode", "lowers it only while it is heating"]]], ["Shutters", "Overrides the general shutter values for one device.", [["Orientation", "degrees, 0 = north, 180 = south (empty = no shading)"], ["Sun angle left / right", "80° per side"], ["Minimum sun elevation", "10°"], ["Shading position", "30 %"], ["Ventilation position while a window is open", "empty = none"], ["Contacts of the window", "empty = all contacts of the room, or “no window contact of its own”"], ["Follow the daily times", "on"], ["Move at sunset, with its own position", "off"]]], ["Windows", "Windows have no settings of their own, they act through their contacts.", [["General", "rooms automatically, ignored contacts, tilt threshold"], ["Per thermostat", "window contacts, room contacts, delays"], ["Per shutter", "contacts of the window"]]]],
    windowsTab: "Windows", winNone: "No window or door contacts found.", winAffects: "affects", winHeating: "Heating", winShutters: "Shutters",
    winNoEffect: "no device affected", winClosed: "closed", winOpen: "open", winTilted: "tilted", winContacts: "Contacts",
    winContactsHint: "Window and door contacts (by device class) with the tilt angle of their device. In the settings of a device or shutter you can choose additional contacts.",
    kindHeating: "Heating", kindCover: "Shutters", newCoverSchedule: "New shutter schedule", newHeatingSchedule: "New heating schedule",
    scheduleCovers: "Shutters", noCoverToAdd: "First choose the shutters to control automatically in the \"Shutters\" tab.",
    dayWork: "Workdays", dayFree: "Free days", openAt: "Open at", closeAt: "Close at", coverPositions: "Positions",
    coverScheduleHint: "The shutter is open between \"Open\" and \"Close\". Workdays and free days follow the Workday sensor (Settings › General), otherwise Monday to Friday count. Empty positions: open to 100 %, close to 0 %. An end before the start continues past midnight.",
    winUse: "Use automatically for the room", winIgnored: "ignored", winFilter: "Filter contacts…",
    winContactsHint2: "Contacts without an area are not found and not shown here (assign them an area in Home Assistant). The checkbox decides whether a contact counts automatically for all devices and shutters in its room (e.g. untick the front door or the garage door). Contacts assigned by hand are not affected.",
    saved: "Saved",
    cvOutdoor: "Outdoor temperature (optional)", cvOutdoorMin: "Shade from outdoor temperature",
    cvOutdoorHint: "A temperature sensor or a weather entity. A shutter is only shaded if it is at least this warm outside (empty = 18 °C), so the winter sun is not shaded away. This is the only temperature that regulates the shading (the room temperature no longer matters). Without a reading the outdoor temperature is ignored.",
    dayWorkShort: "Workday", dayFreeShort: "Free day", workdayMonFri: "Monday to Friday",
    diagTop: "Top view", diagSide: "Side view", diagWindow: "Window", diagAz: "Azimuth", diagLeft: "left", diagRight: "right", diagEl: "Elevation",
    diagNone: "Enter the direction to see here from which range the sun shades the shutter.",
    cvAngleHint: "Azimuth = compass direction of the sun, elevation = its height above the horizon. Left (L) and right (R) are seen looking out of the window; 0 = never on that side. Tip: hold your phone compass flat against the glass (top edge pointing outside) and enter the value, e.g. \"225° SW\".",
    historyTitle: "House temperature", historyMin: "min", historyMax: "max",
    noHeatPlan: "No heating plan", buildingTitle: "Building", buildingNone: "Not specified", buildingOld: "Old building, little insulation (about 110 W/m²)", buildingStandard: "Standard, average insulation (about 75 W/m²)", buildingNew: "New / well insulated (about 45 W/m²)", buildingHint: "From this Climate Assistant estimates the heat a room needs from its size (design at about −12 °C outside). A rough guide, not a heat load calculation.", roomTaken: "Room size and height taken over from the thermostat \"{name}\" in the same room (save with \"Save\").", roomArea: "Room size", roomHeight: "Room height", roomNeed: "Heat the room needs on the coldest days about {w} W", roomSrcMeasured: "From your measured consumption ({n} cold days), shared among the rooms by size.", roomSrcStandard: "A flat estimate from the building standard.", roomSrcDhw: "The consumption includes hot water (no state of the boiler), so the value is a little too high.", roomSrcSizes: "For the measured value the size is missing in {b} rooms ({a} have it): enter it everywhere.", roomNeedNow: "at {t} °C outside now about {w} W", roomHave: "The radiators in the room give about {w} W at the current flow: {p} % of the estimated demand", roomFlowNow: "For today's demand the room would need a flow of about {t} °C.", roomFlowDesign: "On the coldest days about {t} °C.", roomFlowNever: "Not enough with these radiators, not even at 75/65 °C.", roomPartial: "Not all radiators in the room have a type and size: the sum is too small.", roomNoStandard: "Enter the room size and choose the building standard under General (or wait until there is enough consumption data), then the panel estimates the heat demand.", roomNeedMissing: "Enter the room size and the panel estimates the room's heat demand.", extPushShelly: "Automatic: Shelly Gen1 (address from the Shelly integration, no rest_command needed)", extPush: "Send the external temperature to the thermostat (optional)", extPushNumbers: "Number entities for the external temperature", extPushServices: "Services (rest_command, script)", extPushOther: "All number entities", extPushHint: "Climate Assistant gives the thermostat the temperature of the external sensor itself (about every 5 minutes): either into a number entity or through a service that is called with \"temperature\" (a rest_command, for example). With a Shelly Gen1 it also works without YAML: \"Automatic\" takes the address from the Shelly integration. The thermostat then regulates by the real room temperature and the setpoint is no longer shifted. If the value does not arrive for 30 minutes the setpoint is shifted again. Leave an existing automation that does the same switched off.", radTitle: "Radiator", radPick: "Choose the design (number of plates and fins, as on the rating plate or looking at the radiator from above).", radTypeName: "Type {t}", radTowel: "Towel rail", radDesctowel: "Towel rail (bathroom): enter height and width; the output is only a rough estimate, better enter the rated output from the data sheet", radDesc10: "Type 10: one plate, no fins", radDesc11: "Type 11: one plate with one convector fin", radDesc20: "Type 20: two plates, no fins", radDesc21: "Type 21: two plates with one convector fin", radDesc22: "Type 22: two plates with two convector fins", radDesc30: "Type 30: three plates, no fins", radDesc33: "Type 33: three plates with three convector fins", radHeight: "Height", radLength: "Length", radWatt: "Rated output (optional)", radNorm: "about {w} W at 75/65 °C", radEstimated: "estimated", radNow: "about {w} W at the current flow ({t} °C)", radHint: "The drawings are schematic (seen from above, the wall is at the top). The output is an estimate from typical catalogue values (makers differ by about 10 to 15 %). If you enter the rated output from the data sheet it replaces the estimate. The current flow comes from the heating settings; at a low flow a radiator gives much less than its rated output.", heatPerHddSubAll: "incl. hot water, last 7 days", scaleToday: "Heating energy so far against what the same weather needed on your earlier days (scaled to the part of the day that has passed): up to 20 % less green, from 40 % more red. Shown from noon on and with enough days of your own.", scaleHddGuide: "Not enough days of your own for a comparison yet: a rough guide (gas boiler: up to 1.5 kWh per degree day green, from 6 red; heat pump: 0.5 to 2). Once there are enough days of your own, consumption is compared with them.", scaleDhw: "Share of hot water in consumption: up to 25 % green, from 50 % red (a rough guide, naturally higher in summer).", configError: "The settings could not be loaded.", retryBtn: "Try again", drying: "drying", fan: "fan", defrosting: "defrosting", preheating: "preheating", "tip_dhw@heatpump": "Electricity while the heat pump makes hot water divided by all electricity of the last 7 days.", "tip_dhw@other": "Energy while the generator makes hot water divided by all energy of the last 7 days.", scaleTitle: "Rating: green good, red bad.", scaleHdd: "Consumption per degree day against the days before: up to 15 % less is green, from 25 % more red.", scaleCycles: "Runs per day and their length: up to 4 runs and from 20 min per run is green, from 20 runs or under 4 min red.", scaleIdle: "Share with almost closed valves: up to 5 % green, from 35 % red.", "heatTypeTitle": "Type of heat generator", "heatTypeGas": "Gas boiler", "heatTypeHeatpump": "Heat pump (air, ground, water)", "heatTypeOther": "Other (district heating, oil, pellets …)", "heatTypeHint": "This decides what is counted and how it is labelled: with a gas boiler the gas meter counts, with a heat pump the electricity meter (the heat pump's power), and it says compressor starts instead of burner runs. The analysis itself (flow, valves, rooms) is the same for all.", "heatKwhPulse": "Energy per pulse", "heatToday@heatpump": "Electricity today", "heatPerHdd@heatpump": "Electricity per degree day", "heatCycles@heatpump": "Compressor starts per day", "heatIdle@heatpump": "Runs with shut valves", "heatDaily@heatpump": "Electricity per day", "heatGas@heatpump": "Electricity meter (kWh, cumulative)", "heatGasPulse@heatpump": "Electricity pulse sensor (on/off on every pulse)", "heatSetTabGas@heatpump": "Electricity meter", "diagGas@heatpump": "Electricity meter", "diagKwhToday@heatpump": "Electricity today by kind", "diagRuns@heatpump": "compressor runs", "diagNow@heatpump": "Heat pump is doing", "heatState@heatpump": "State of the heat pump (HEATING / DHW)", "heatPulseHint@heatpump": "If your electricity meter has a pulse sensor (on/off), Climate Assistant counts the pulses itself and keeps its own kWh meter that never falls back to zero, and recognises the runs of the heat pump. Enter the energy per pulse (with 1000 pulses per kWh: 0.001). It takes precedence over a kWh meter.", "tip_gas@heatpump": "Increase since midnight: heating, hot water and the rest together (the power of the heat pump). With a pulse sensor every pulse counts with the set energy. If a kWh meter falls back to zero, the new reading counts as consumption since the reset.", "tip_hdd@heatpump": "Degree days show how cold it was and how much heating was needed (20 °C minus the mean outdoor temperature, only below 15 °C). Electricity per degree day = electricity for heating over the last 7 days divided by their degree days, from 5 degree days on. Hot water is not included.", "tip_cycles@heatpump": "Compressor starts per day, mean of the last 7 days. A run is pulses less than 10 minutes apart. A heat pump should run long: many short runs (cycling) strain the compressor and cut efficiency.", "tip_idle@heatpump": "Share of the heating time of the last 14 days in which the heat pump ran while the most open valve of all heated rooms was below 20 %. A high value points to a heating curve or cut-off that is too high; with a heat pump every degree of flow temperature costs noticeable power.", "recCyclesTip@heatpump": "Much cycling ({perday} runs a day of about {minutes} min each): lower the heating curve carefully (see above), check the buffer tank and hysteresis. A heat pump should run long and steadily.", "recIdleTip@heatpump": "The heat pump runs in {share} % of the heating time with almost closed valves: check the heating curve and the cut-off. A lower flow temperature saves especially much with a heat pump.", "heatHintIdle@heatpump": "In {share} % of the heating time the heat pump runs although all valves are almost closed (below 20 %). A possible cause: curve or cut-off too high.", "heatHintCycles@heatpump": "On average {perday} compressor runs a day, each only about {minutes} min: much cycling.", "heatIntegrationHint@heatpump": "If you choose the integration of your heat pump, the matching entities are filled in below. You can change each one; saving is with \"Save\". You choose the electricity meter yourself.", "heatIntegrationChosen@heatpump": "The lists below first show only entities of this integration ({n}). Your own sensors (for example the electricity meter) are under \"From the whole house…\" at the end of each list.", "heatToday@other": "Energy today", "heatPerHdd@other": "Energy per degree day", "heatCycles@other": "Runs per day", "heatIdle@other": "Runs with shut valves", "heatDaily@other": "Energy per day", "heatGas@other": "Energy meter (kWh, cumulative)", "heatGasPulse@other": "Pulse sensor of the meter (on/off on every pulse)", "heatSetTabGas@other": "Energy meter", "diagGas@other": "Energy meter", "diagKwhToday@other": "Energy today by kind", "diagRuns@other": "runs", "diagNow@other": "Generator is doing", "heatState@other": "State of the generator (HEATING / DHW)", "heatPulseHint@other": "If your meter has a pulse sensor (on/off), Climate Assistant counts the pulses itself and keeps its own kWh meter that never falls back to zero. Enter the energy per pulse. It takes precedence over a kWh meter.", "tip_gas@other": "Increase since midnight: heating, hot water and the rest together. With a pulse sensor every pulse counts with the set energy.", "tip_cycles@other": "Runs per day, mean of the last 7 days. A run is pulses less than 10 minutes apart. Many short runs mean cycling.", "tip_hdd@other": "Degree days show how cold it was and how much heating was needed (20 °C minus the mean outdoor temperature, only below 15 °C). Energy per degree day = heating energy over the last 7 days divided by their degree days, from 5 degree days on.", "tip_idle@other": "Share of the heating time of the last 14 days in which the generator ran while the most open valve of all heated rooms was below 20 %. A high value points to a heating curve or cut-off that is too high.", "recCyclesTip@other": "Much cycling ({perday} runs a day of about {minutes} min each): lower the heating curve carefully (see above).", "recIdleTip@other": "The generator runs in {share} % of the heating time with almost closed valves: check the heating curve and the cut-off.", "heatHintIdle@other": "In {share} % of the heating time the generator runs although all valves are almost closed (below 20 %). A possible cause: curve or cut-off too high.", "heatHintCycles@other": "On average {perday} runs a day, each only about {minutes} min: much cycling.", acHoldBadge: "waits", acHoldTitle: "The air conditioner runs in these rooms: the radiator waits at its setback temperature", acRunTitle: "Operation today", acDevTitle: "Air conditioner: radiators, protection, limits, filter", acLinked: "Radiators in the same rooms", acLinkedAdd: "Add a TRV…", acHoldWhen: "Lower the radiators while the air conditioner",
    acHoldBoth: "cools or heats", acHoldCool: "cools", acHoldHeat: "heats", acHoldNever: "never (do not touch the radiators)",
    acLinkedHint: "While the air conditioner runs in the rooms of these radiators they are set to their setback temperature so the two do not work against each other. Your wish is kept and applies again when the air conditioner is off.",
    acMinOn: "Shortest run", acMinOff: "Shortest pause", acProtectHint: "Compressor protection: a change (heat, cool, off) comes only after the unit has run, or been off, this long. Empty = 5 minutes, 0 = no protection. Switching off because of an open window is exempt.",
    acTempMin: "Target never below", acTempMax: "Target never above", acFilterHours: "Clean the filter after (operating hours)", acRunInfo: "Operation today: {today} h · since the filter was last cleaned: {filter} h", acFilterReset: "Filter cleaned", acFilterConfirm: "Reset the operating hours of the filter to zero?",
    awayCool: "Cooling while away (target)", acTargetLow: "Lower target (heating)", acTargetHigh: "Upper target (cooling)", acRangeHint: "The modes heat/cool and auto have two setpoints: the device heats below the lower one and cools above the upper one. Empty = stays as it is.",
    acPreset: "Preset", acConditions: "Conditions", acOutMin: "Only from outdoor temperature", acOutMax: "Only up to outdoor temperature", acOutHint: "The variant applies only while the outdoor temperature (sensor of the heating or the shutters) is inside these limits, for example cooling from 24 °C and heating up to 10 °C. This lets the air conditioner change with the weather. If no variant fits it goes off (if so set).",
    acPvSensor: "Solar sensor", acPvMin: "From power", acPvDelta: "then cooler / warmer by", acPvHint: "Only a preference, never a condition: with this much solar power the air conditioner goes that many degrees further (cools more, heats more). Without a surplus, for example because the electric car takes it, the normal target holds: it is cool anyway. Use the solar production as the sensor, not the grid import.",
    acHumSensor: "Humidity sensor", acHumTarget: "Dry down to (humidity)", acHumHint: "In dry mode the unit runs until the humidity is reached, then goes off and starts again when it is 3 points above.", acRooms: "Rooms and room temperature", acRoomAdd: "Add a room temperature sensor", acRoomPick: "Choose a sensor…", acRoomMode: "Regulate by", acRoomAvg: "mean of the rooms", acRoomMax: "warmest room", acRoomMin: "coolest room",
    acRoomsHint: "Without a sensor the device regulates by its own sensor. With one or more sensors (an indoor unit can serve several rooms) the target is measured in the rooms: the device is guided so that the chosen value (mean, warmest or coolest room) reaches the target (\"warmest room\" cools until the warmest room has the target, too, \"coolest room\" heats accordingly). A sensor without a reading is skipped.",
    acFanSwing: "Fan and air direction", acFan: "Fan speed", acSwing: "Louvres (swing)", acSwingH: "Louvres horizontal (swing horizontal)", variantTitle: "Variant {n}", variantSeason: "Applies in", seasonAlways: "Always (summer and winter mode)", seasonWinter: "Winter mode", seasonSummer: "Summer mode", addVariant: "Add variant", rmVariantConfirm: "Really remove variant {n}?", acModeSome: "not all chosen devices", acModeNone: "no chosen device can do this", planOutside: "Assigned plan, outside its time windows right now (setback)", trvTab: "TRVs", acTab: "Air conditioning", noAcs: "No air conditioner yet. A device that can cool shows up here once you add it under \"TRVs\" or here; set another one to the device type air conditioner.",
    kindAc: "Air conditioner", acScheduleHint: "Inside a time window the air conditioner runs in the chosen mode, outside it is switched off (or left as it is). An end before the start continues past midnight. \"Workdays\" and \"Free days\" follow the Workday sensor from the settings.", newAcSchedule: "New air conditioner schedule", acSettings: "Air conditioner inside the time windows", coolingOnly: "Use for cooling only", coolingOnlyHint: "In winter mode Climate Assistant switches the air conditioner off and keeps it off (even if somebody switches it on); in summer mode it leaves it alone, you run it yourself or with your own automations. Schedules and away mode do not touch it then.", typeAll: "All types", typeRadiators: "Radiators", typeAcs: "Air conditioners", typeRadiator: "Radiator", typeAc: "Air conditioner",
    devType: "Device type", devTypeAuto: "Recognised automatically", devTypeHint: "A device that can cool counts as an air conditioner, otherwise as a radiator thermostat. Set a heat pump that only offers \"Heat\" to air conditioner here. Air conditioners may stay off even when \"Never switch radiators off\" is on; while they heat, away mode lowers them like a radiator.",
    acTitle: "Air conditioners in this schedule", acMode: "Mode inside the time windows", acModeSame: "like a radiator (temperature only)", acTarget: "Target inside the time windows", acTargetSame: "unchanged", acOff: "Switch off outside the time windows",
    acHint: "A variant sets what the air conditioner does inside its time windows: mode (cool, heat ...), target temperature (empty = stays as it is) and whether it goes off outside the time windows. Each variant applies always, only in summer mode or only in winter mode (summer mode off), with its own time windows. Example: variant 1 in winter mode: heat, 22 °C, weekdays 6–8. Variant 2 in summer mode: cool, 24 °C, 12–18. An air conditioner with a variant for summer is not switched off by summer mode, it cools by that variant.", heatSetTabHeating: "Heating", heatSetTabGas: "Gas meter", winOpenNow: "open now", outsideTitle: "Outdoor temperature", preset: "Preset", avgNote: "Avg current", active: "heating active",
    settings: "Settings", save: "Save", cancel: "Cancel", devices: "Devices", profiles: "Profiles",
    schedules: "Schedules", saveError: "Saving failed", filter: "Filter…", selAll: "All", selNone: "None",
    noAnswer: "no answer", noAnswerTitle: "The device did not take the last command (radio?). It keeps trying until the device answers.",
    cntWindowOne: "window open", cntWindowMany: "windows open", cntCoverOne: "shutter open", cntCoverMany: "shutters open",
    cntWindowsOpen: "Open windows", cntWindowsNone: "All windows are closed", cntCoversOpen: "Open shutters",
    holdTitle: "Window open: the device holds this temperature, afterwards it returns to {temp}",
    windowOpen: "Window open", windowPaused: "paused", extSensor: "Sensor",
    deviceSettings: "Device settings", windowContacts: "Window contacts", addContact: "Add contact…",
    airTitle: "Room air", airSummary: "{n} rooms: {g} good · {m} attention · {b} critical", airGood: "good", airMid: "attention", airBad: "critical", airCollect: "collecting data", airNone: "No rooms with a humidity, CO2 or VOC sensor yet. Choose the sensor in the device settings, or it is found automatically in the thermostat's area.", airDays: "{n} days", airDay1: "24 hours", airHum: "Humidity", airCo2: "CO2", airVoc: "VOC", airTemp: "Temperature", airDew: "Dew point {d} °C", airLast24: "Last 24 hours", airFlagMould: "Risk of mould: the humidity was often 70 % or more. Air out in bursts, move furniture away from cold outside walls, heat in a targeted way if needed.", airFlagHumid: "Rather humid. Air out in bursts regularly, especially after showering and cooking.", airFlagDry: "Very dry (below 35 %). This irritates the airways: air out less or humidify.", airFlagCo2Bad: "The air was often stale (above 1400 ppm). Air out more often or longer.", airFlagCo2Mid: "The air was stale at times (above 1000 ppm). Cross-ventilate now and then.", airStatHum: "Humidity avg {a} % ({lo} to {hi} %), {h} % of the time above 70 %, {l} % below 35 %", airStatCo2: "CO2 avg {a} ppm, max {m} ppm, {mid} % of the time above 1000 ppm, {bad} % above 1400 ppm", airVent: "Airing: {n}× aired (avg {m} min), humidity afterwards {d} points lower on average", airVentNone: "Airing: no effect measurable", airStatBase: "Evaluation of the last {h} hours", airNoRoomData: "Not enough readings for this room yet (at least an hour).",
    tempSensor: "External temperature sensor", humSensor: "Humidity sensor (optional, otherwise taken from the area)", co2Sensor: "CO2 sensor (optional, otherwise taken from the area)", co2Title: "CO2 {v} ppm: {l}", co2Good: "good air", co2Mid: "stuffy, air out soon", co2Bad: "bad air, please air out", vocTitle: "Volatile organic compounds (VOC): {v} {u}", ventCo2Title: "Air out: the air is stale (CO2).", humDetected: "Detected", humTitle: "Humidity {h} %, dew point {d} °C", humHigh: "High humidity (risk of mould if it lasts)", ventHint: "Air out", ventHintTitle: "Airing out would dry the room: the air outside holds clearly less water.", none: "None", openDelay: "Delay window open (s)",
    closeDelay: "Delay window closed (s)", selectDevices: "Controlled devices",
    devicesHint: "Window contact opens → device is switched off; window closes → previous state is restored. The external sensor replaces the thermostat's own thermometer.",
    profileTemps: "Profile temperatures", newSchedule: "New schedule", name: "Name", enabled: "Enabled",
    addEntry: "Add time slot", remove: "Remove", scheduleDevices: "Devices", temperature: "Temperature",
    profile: "Profile", kindOff: "Off", scheduleHint: "Inside a time window the target temperature applies, outside it the setback temperature. Manual changes are kept until the next change. An end before the start continues past midnight. \"Workdays\" and \"Free days\" follow the Workday sensor from the settings.",
    planTemps: "Schedule temperatures", targetTemp: "Target temperature (plan active)",
    setbackTemp: "Setback temperature (plan inactive)", windowTemp: "Temperature when a window is open",
    windowTempHint: "Empty = switch the device off", preheat: "Preheat (minutes before start)",
    quickProfiles: "Quick profiles",
    vacation: "Vacation", vacationOn: "Vacation mode on", planActive: "Plan active", planInactive: "Plan inactive",
    from: "from", to: "to", addWindow: "Add time window",
    valve: "Valve", valveSensor: "Valve position (optional, otherwise detected from attributes)",
    log: "Log", back: "Back", allDevices: "All devices", globalLog: "General", allCategories: "All categories",
    searchLog: "Search…", noEntries: "No entries.", entriesCount: "entries",
    cat: { cover: "Shutter", window: "Window", valve: "Valve", plan: "Plan", user: "Changes", command: "Commands", system: "System", error: "Errors" },
    logt: {},
    general: "General", lblTarget: "Target", lblSetback: "Setback", lblWindow: "Window open", lblPreheat: "Preheat (min)",
    lblOpen: "Open delay (s)", lblClose: "Close delay (s)", lblDoorOpen: "Door open (s)", lblDoorDefault: "as general",
    doorDelay: "Door: tolerance time (s)", doorDelayHint: "How long a door has to be open before the thermostat reacts (e.g. 60). Applies only when just doors are open; an open window uses the window time. Empty = like a window. Can be overridden per thermostat.", temperatures: "Temperatures", windowsSection: "Windows",
    sensorsSection: "Sensors", notControlled: "This device is not controlled.", addDevice: "Add to control",
    unsaved: "Unsaved changes", discard: "Discard changes?", rmPlanConfirm: "Really remove the schedule \"{name}\"? (It is only gone once you press \"Save\".)", noDevices: "No climate devices found.",
    planWindows: "Time windows", planTempsHint: "The target applies inside the time windows, the setback outside. Window open empty = switch the device off.",
    allShort: "All", bulkAll: "All devices…", bulkFiltered: "Filtered devices", bulkProfiles: "Profile", bulkModes: "Mode",
    filterBtn: "Filter", more: "More",
    summer: "Summer", modeLabel: "Mode", modeWinter: "Winter mode", modeVacation: "Vacation mode", modeSummer: "Summer mode",
    summerEntity: "Summer mode", summerNone: "None (switch in the panel)", manual: "manual", summerBadge: "Summer mode",
    summerHint: "Optional: an existing entity (on = summer mode, off = control resumes). Without one you switch summer mode with the button in the panel.",
    vacationEntity: "Vacation mode", vacationHint: "Optional: an existing entity (on = vacation mode, off = normal operation). Without one you switch vacation mode with the button in the panel.",
    summerFollows: "Follows", summerReadOnly: "is controlled by the entity and cannot be switched here",
    deviceData: "Device data", battery: "Battery", batteryLow: "Battery low", detected: "Detected", stateOn: "on", stateOff: "off", ok: "OK",
    devicePlan: "Schedule", noPlan: "No schedule assigned – the device is not switched automatically.",
    planMulti: "With several plans the device counts as active as soon as one of them is active.",
    createPlanFirst: "There is no schedule yet.", planOff: "disabled",
    noArea: "No area", contactOpen: "open", contactClosed: "closed",
    areaWindows: "Use the window contacts of a device's area automatically",
    humBoost: "Raise the setpoint by 1 °C at high humidity", humBoostHint: "From 70 % relative humidity (mould risk) the radiator setpoint is raised by 1 °C and taken back below 65 %. Needs a humidity sensor; not applied with an open window, away, vacation or summer mode. Off by default.", humBoostBadge: "Setpoint +1 °C because of high humidity",
    keepHeating: "Never leave radiator thermostats switched off (except in summer mode)", keepHeatingHint: "If a thermostat is switched off outside summer mode (service, panel or on the device), Climate Assistant sets it back to heat and writes a log entry. Air conditioners are excluded. Pausing for an open window without a window temperature still switches off.",
    useAreaWindows: "Use the area's contacts", fromArea: "Contacts from the area", windowsLabel: "Windows/doors",
    areaHint: "When a window or door in the area opens, all thermostats in that area switch off; they switch back on only when all are closed.",
    deviceOne: "device", deviceMany: "devices",
    allFloors: "All floors", noFloor: "No floor", allAreas: "All areas", statusAll: "Any status",
    stHeating: "Heating", stWindow: "Window open", stPaused: "Paused", stPlanActive: "Plan active",
    stPlanInactive: "Plan inactive", stUnavailable: "Unavailable", searchDevices: "Search devices…",
    resetFilter: "Reset filter", filtered: "Filtered", noMatch: "No devices match the filter.",
    floorSelect: "All devices on this floor",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], noSchedules: "No schedules yet.",
  },
};

// @font-face rules are ignored inside a shadow root, so they are added once to the page head.
(function loadFonts() {
  if (document.getElementById("climate-assistant-fonts")) return;
  const url = (f) => new URL(`fonts/${f}`, import.meta.url).href;
  const st = document.createElement("style");
  st.id = "climate-assistant-fonts";
  st.textContent = `
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-ext-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
  document.head.appendChild(st);
})();

// The Climate Assistant icon without its tile (from docs/icon.svg), shown in the panel header.
const LOGO = `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="42 42 172 160" width="31" height="29" aria-hidden="true"> <defs> <linearGradient id="ca-bg" x1="0" y1="0" x2="0" y2="1"> <stop offset="0" stop-color="#1c212c"/><stop offset="1" stop-color="#0c0e13"/> </linearGradient> <linearGradient id="ca-arc" x1="46" y1="0" x2="210" y2="0" gradientUnits="userSpaceOnUse"> <stop offset="0" stop-color="#38bdf8"/><stop offset=".5" stop-color="#34d399"/><stop offset="1" stop-color="#fb923c"/> </linearGradient> <linearGradient id="ca-dot" x1="0" y1="0" x2="1" y2="1"> <stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#fb923c"/> </linearGradient> <radialGradient id="ca-glow" cx="128" cy="134" r="110" gradientUnits="userSpaceOnUse"> <stop offset="0" stop-color="#fb923c" stop-opacity=".16"/><stop offset="1" stop-color="#fb923c" stop-opacity="0"/> </radialGradient> <filter id="ca-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter> </defs> <path d="M 72.6 189.4 A 78 78 0 1 1 183.4 189.4" fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-width="14" stroke-linecap="round"/> <path d="M 72.6 189.4 A 78 78 0 1 1 202.8 107.8" fill="none" stroke="url(#ca-arc)" stroke-width="14" stroke-linecap="round"/> <circle cx="202.8" cy="107.8" r="13" fill="#fb923c" opacity=".45" filter="url(#ca-soft)"/> <circle cx="202.8" cy="107.8" r="9" fill="#ffffff"/> <path d="M 90 138 L 128 105 L 166 138" fill="none" stroke="#f3f5f9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/> <path d="M 99 131 V 168 a 6 6 0 0 0 6 6 H 151 a 6 6 0 0 0 6 -6 V 131" fill="none" stroke="#f3f5f9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/> <circle cx="128" cy="150" r="9" fill="url(#ca-dot)"/> </svg>`;

const CSS = `
        :host { --bg:#0b0d12; --panel:#14171e; --text:#f3f5f9; --muted:#8b91a1; --dim:#5d6373;
                --line:rgba(255,255,255,.065); --tile:rgba(255,255,255,.032); --tileb:rgba(255,255,255,.07);
                --heat:#fb923c; --cool:#38bdf8; --green:#34d399; --red:#f87171;
                display:block; min-height:100vh; color-scheme:dark; background:var(--bg); color:var(--text);
                font-family:'Outfit','Plus Jakarta Sans','Segoe UI',system-ui,sans-serif; }
        * { box-sizing:border-box; }
        header { display:flex; align-items:center; gap:12px; padding:14px 22px; position:sticky; top:0; z-index:2;
                 background:rgba(11,13,18,.85); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); }
        header h1 { font-size:15px; font-weight:600; letter-spacing:.14em; text-transform:uppercase;
                    color:var(--muted); margin:0; flex:1; display:flex; align-items:center; gap:10px; }
        header h1 .logo { width:31px; height:29px; flex:none; }
        header button { background:var(--tile); border:1px solid var(--tileb); color:var(--text); cursor:pointer;
                        border-radius:12px; width:38px; height:38px; font-size:18px; }
        header button[hidden] { display:none; }
        header button:hover { border-color:rgba(255,255,255,.18); }
        header button.on { border-color:rgba(251,146,60,.5); color:var(--heat); }
        .bartitle { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin-left:4px; }
        main { padding:22px; }
        .bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:22px; }
        .bar .label { font-size:13px; font-weight:600; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); margin-right:6px; }
        .outside { display:inline-flex; align-items:center; gap:5px; font-weight:600; font-variant-numeric:tabular-nums; white-space:nowrap; }
        .summary { margin-left:auto; color:var(--muted); font-size:14px; display:flex; align-items:center; gap:12px; }
        .obsrow { display:flex; flex-wrap:wrap; gap:8px; }
        .obs { display:flex; align-items:baseline; gap:10px; padding:8px 12px; border:1px solid var(--line); border-radius:12px; background:rgba(255,255,255,.02); }
        .obs span { font-weight:700; font-variant-numeric:tabular-nums; }
        .obs.cold { border-color:rgba(56,189,248,.5); }
        .obs small { color:#38bdf8; }
        .spark { display:block; width:132px; height:34px; overflow:visible; }
        .spark .area { fill:url(#sparkfill); }
        .spark .line { fill:none; stroke:var(--heat); stroke-width:1.8; stroke-linejoin:round; stroke-linecap:round; }
        .spark .now { fill:var(--heat); }
        .spark .lbl { fill:var(--muted); font-size:9px; }
        @media (max-width:640px) { .spark { width:92px; } }
        .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr)); gap:14px; align-items:start; }
        .card { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line);
                border-radius:20px; padding:12px 14px; position:relative; overflow:hidden; }
        .card.heating { border-color:rgba(251,146,60,.35); box-shadow:0 0 40px -20px var(--heat) inset; }
        .card.cooling { border-color:rgba(56,189,248,.35); box-shadow:0 0 40px -20px var(--cool) inset; }
        .card.unavailable { opacity:.45; }
        .card h2 { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase;
                   color:var(--muted); margin:0 0 6px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .top { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; }
        .cur { font-size:42px; font-weight:600; line-height:1; letter-spacing:-.02em; }
        .currow { display:flex; align-items:stretch; gap:6px; }
        .side { display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start; padding:3px 0 2px; }
        .curl { font-size:10.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); line-height:1; }
        .unit { font-size:15px; font-weight:400; line-height:1; color:var(--muted); }
        .badge { padding:2px 8px; border-radius:9px; font-size:11.5px; white-space:nowrap; font-weight:600; background:var(--tile); border:1px solid var(--tileb); color:var(--muted); }
        .badge.heating { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.35); }
        .badge.cooling { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .setpoint { display:flex; align-items:center; gap:6px; margin:0; padding:5px 6px; border-radius:14px; flex:none;
                    background:var(--tile); border:1px solid var(--tileb); }
        .setpoint .mid { min-width:66px; text-align:center; }
        .setpoint .lbl { font-size:10px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
        .setpoint .val { font-size:21px; font-weight:600; line-height:1.15; }
        .round { width:34px; height:34px; border-radius:11px; border:1px solid var(--tileb); background:var(--tile);
                 color:var(--text); font:inherit; font-size:19px; line-height:1; cursor:pointer; transition:border-color .2s; }
        .round:hover:not(:disabled) { border-color:var(--heat); }
        .modes { display:flex; flex-wrap:wrap; gap:5px; }
        .main { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 8px; }
        .row3 { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px 8px; }
        button.chip { display:inline-flex; align-items:center; gap:6px; font:inherit; font-size:12.5px; font-weight:600;
                padding:4px 10px; border-radius:10px; background:var(--tile); border:1px solid var(--tileb);
                color:inherit; cursor:pointer; white-space:nowrap; transition:border-color .2s; }
        button.chip:hover:not(:disabled) { border-color:rgba(255,255,255,.2); }
        button.chip.on { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.45); }
        button.chip.cool.on { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.45); }
        button.chip.save { color:var(--green); background:rgba(52,211,153,.12); border-color:rgba(52,211,153,.4); }
        button:disabled { opacity:.4; cursor:default; }
        select, input[type=number], input[type=text] { font:inherit; font-size:14px; color:var(--text); background:var(--tile);
                border:1px solid var(--tileb); border-radius:12px; padding:8px 12px; }
        select { margin-top:10px; width:100%; }
        .pkwrap { position:relative; }
        input.pk { margin-top:10px; width:100%; box-sizing:border-box; }
        .pklist { position:absolute; left:0; right:0; top:100%; z-index:30; max-height:240px; overflow:auto; margin-top:4px; background:#161920; border:1px solid var(--tileb); border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,.5); padding:4px; }
        .pklist[hidden] { display:none; }
        .pki, .pkmore { padding:7px 10px; border-radius:8px; font-size:13px; line-height:1.3; overflow-wrap:anywhere; }
        .pki { cursor:pointer; }
        .pki.on, .pki:hover { background:#2a2f3a; }
        .pkmore { color:var(--dim); font-size:12px; }
        .card input.pk { margin-top:8px; padding:5px 10px; font-size:13px; border-radius:10px; }
        .card select { margin-top:8px; padding:5px 10px; font-size:13px; border-radius:10px; }
        /* the drop-down list of every select follows the dark design (it was light with white group headings) */
        select { color-scheme:dark; }
        select option, select optgroup { background:#161920; color:var(--text); }
        select optgroup { color:var(--dim); font-style:normal; font-weight:600; }
        select option:checked { background:#2a2f3a; color:var(--text); }
        .empty { text-align:center; color:var(--muted); margin-top:48px; grid-column:1/-1; }
        @media (max-width:700px) { main { padding:12px; } .grid { grid-template-columns:1fr; } }

        .chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
        .tag { display:inline-flex; align-items:center; gap:6px; padding:4px 6px 4px 12px; border-radius:12px; font-size:13px;
               background:rgba(52,211,153,.1); border:1px solid rgba(52,211,153,.3); }
        .tag button { background:none; border:0; color:inherit; cursor:pointer; font-size:16px; padding:0 4px; }
        .entry { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 0; border-top:1px solid var(--line); }
        .entry .days { display:flex; gap:4px; }
        .entry .days button { width:34px; padding:6px 0; justify-content:center; }
        .entry input[type=time] { width:120px; color-scheme:dark; }
        .entry .x { flex:none; }
        .badge.warn { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .info { font-size:12px; color:var(--muted); margin-top:8px; display:flex; gap:12px; flex-wrap:wrap; }
        .floorwrap { grid-column:1/-1; min-width:0; }
        .floor { margin-bottom:20px; }
        .floorhd { display:flex; align-items:baseline; flex-wrap:wrap; gap:12px; font-size:15px; font-weight:600; letter-spacing:.14em;
                   text-transform:uppercase; color:var(--muted); margin:6px 0 14px; }
        .floorhd small { font-size:13px; letter-spacing:0; text-transform:none; color:var(--dim); font-weight:400; }
        .areas { display:flex; flex-wrap:wrap; align-items:flex-start; gap:4px 34px; }
        .cards { display:flex; flex-wrap:wrap; align-items:flex-start; gap:12px; }
        .card { width:316px; max-width:100%; }
        @media (max-width:700px) { .areas { display:block; } .card, .ccard { width:100%; } .cards { gap:10px; } }
        /* fingers instead of a mouse (tablet, phone): bigger touch targets */
        @media (pointer:coarse) { .chip { min-height:36px; } .ccard .rbtn { width:42px; height:42px; } .snb { min-height:42px; } .round { min-width:40px; min-height:40px; } }
        @media (max-width:640px) { .cntpill { padding:8px 9px; } .cntpill .seg { gap:4px; } .cntpill.win .seg + .seg { margin-left:2px; padding-left:8px; } }
        @media (max-width:430px) { header button { width:34px; height:34px; font-size:16px; border-radius:11px; } header { gap:6px; } header h1 { min-width:0; flex:1 1 0; gap:0; } header h1 .logo, header h1 span { display:none; } .daypill { display:none !important; } /* the shutter section says it too ("Heute: Werktag") */ .modepill, .daypill { padding:7px; } }
        /* very narrow phones */
        @media (max-width:360px) { header { gap:4px; padding:10px 6px; } header h1 { margin:0 -4px; } .cntpill { padding:8px 7px; } .cntpill.win .seg + .seg { padding-left:6px; } main { padding:8px; } header button { width:32px; height:32px; } .modepill { padding:6px; } .cntpill .seg { gap:3px; } .cntpill svg { width:14px; height:14px; } }
        .filters { margin-bottom:20px; }
        .frow { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:8px; }
        .frow select { margin:0; width:auto; min-width:150px; }
        .frow input { flex:1; min-width:160px; margin:0; }
        .frow [hidden] { display:none; }
        .chip small { opacity:.65; margin-left:2px; }
        .airwrap { grid-column:1/-1; }
        .airtop { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 16px; margin-bottom:14px; }
        .airsum { font-size:14px; color:var(--muted); } .airdays { display:flex; gap:6px; }
        .airgrid { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:14px; align-items:start; }
        .aircard { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:20px; padding:14px 16px; display:flex; flex-direction:column; gap:10px; }
        .aircard.bad { border-color:rgba(248,113,113,.45); } .aircard.mid { border-color:rgba(247,183,51,.4); } .aircard.good { border-color:rgba(52,211,153,.3); }
        .airhd { display:flex; justify-content:space-between; align-items:center; gap:8px; } .airhd h3 { margin:0; font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); }
        .airv { font-size:11.5px; font-weight:600; padding:1px 10px; border-radius:999px; border:1px solid var(--tileb); color:var(--muted); }
        .airv.good { color:var(--green); border-color:rgba(52,211,153,.4); background:rgba(52,211,153,.1); } .airv.mid { color:var(--gold, #f7b733); border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.12); } .airv.bad { color:var(--red); border-color:rgba(248,113,113,.4); background:rgba(248,113,113,.1); }
        .airtiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(86px,1fr)); gap:8px; }
        .at { background:var(--tile); border:1px solid var(--tileb); border-radius:12px; padding:8px 10px; display:flex; flex-direction:column; gap:2px; }
        .at span { font-size:10.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); } .at b { font-size:18px; font-weight:600; white-space:nowrap; } .at b.bad { color:var(--red); } .at b.mid { color:var(--gold, #f7b733); } .at small { font-size:11px; color:var(--dim); }
        .airl { font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); margin-bottom:-4px; }
        .airchart { width:100%; height:56px; } .airchart .ap { fill:none; stroke:var(--cool); stroke-width:1.8; stroke-linejoin:round; } .airchart .al { stroke-width:1; stroke-dasharray:4 4; opacity:.7; } .airchart .al.bad { stroke:var(--red); } .airchart .al.mid { stroke:var(--gold, #f7b733); }
        .airflag { font-size:12.5px; border-radius:10px; padding:6px 10px; border:1px solid var(--tileb); } .airflag.bad { color:var(--red); background:rgba(248,113,113,.08); border-color:rgba(248,113,113,.3); } .airflag.mid { color:var(--gold, #f7b733); background:rgba(247,183,51,.08); border-color:rgba(247,183,51,.3); }
        .airstats { font-size:12px; color:var(--muted); display:flex; flex-direction:column; gap:3px; } .airstats .dim { color:var(--dim); }
        .mini.hum { color:var(--cool); } .mini.hum.high { color:var(--red); } .mini.vent { color:var(--green); } .mini.co2.good { color:var(--green); } .mini.co2.mid { color:var(--gold, #f7b733); } .mini.co2.bad { color:var(--red); }
        .card .area { font-size:11.5px; color:var(--dim); margin:-3px 0 6px; }
        .lgroup[hidden] { display:none; }
        /* ---- settings: navigation on the left, lists and details side by side ---- */
        .setwrap { grid-column:1/-1; }
        .set { display:grid; grid-template-columns:170px minmax(0,1fr); gap:18px; align-items:start; }
        .snav { position:sticky; top:76px; display:flex; flex-direction:column; gap:4px; }
        .snb { display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; text-align:left; font:inherit; font-size:14px;
               font-weight:600; color:var(--muted); background:none; border:1px solid transparent; border-radius:12px; padding:9px 12px; cursor:pointer; }
        .chip.ico { display:inline-flex; align-items:center; justify-content:center; padding:8px 10px; }
        .ovsec { margin-bottom:14px; padding:14px 16px; border:1px solid var(--line); border-radius:16px; background:#12151b; }
        .ovsec h3 { margin:0 0 4px; font-size:15px; font-weight:600; }
        .ovsec .sub { margin:0 0 8px; }
        .ovrow { display:flex; justify-content:space-between; gap:16px; padding:8px 0; border-top:1px solid var(--line); font-size:13px; }
        .ovrow span { color:var(--muted); }
        .ovrow b { font-weight:500; text-align:right; }
        @media (max-width:640px) { .ovrow { flex-direction:column; gap:2px; } .ovrow b { text-align:left; } }
        .snb small { font-size:12px; font-weight:500; color:var(--dim); }
        .snb:hover { background:var(--tile); color:var(--text); }
        .snb.on { background:var(--tile); border-color:var(--tileb); color:var(--text); }
        .sbody { min-width:0; }
        .sbody .scard + .scard { margin-top:14px; }
        .vcard { border-left:3px solid var(--tileb); } .vhead { display:flex; align-items:center; justify-content:space-between; gap:10px; } .vhead h4 { margin:0; } .vsub { margin:12px 0 6px; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); font-weight:600; }
        .hfields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr)); gap:0 18px; } .hfields .in { margin-top:12px !important; }
        .wins > .scard { grid-column:1/-1; }
        .sgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px 18px; align-items:start; }
        .stile { position:relative; padding:12px 14px; border:1px solid var(--line); border-radius:14px; background:rgba(255,255,255,.02); }
        .stile .in { margin:0; } .stile .inw { max-width:220px; }
        .stoggle .swrow { display:flex; align-items:center; gap:10px; font-weight:600; font-size:14px; cursor:pointer; } .stoggle .sub { margin-top:8px; }
        .chd { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 16px; margin-bottom:6px; }
        .chd h3 { margin:0; position:relative; } .chd .cnt { color:var(--dim); font-size:12px; font-weight:500; margin:0 6px; text-transform:none; letter-spacing:0; white-space:nowrap; }
        .chd .msearch { flex:1 1 320px; max-width:560px; margin:0; display:flex; gap:8px; }
        .chd .tipbtn::after { left:auto; right:auto; width:min(420px,80vw); }
        .wins .wlist { display:grid; grid-template-columns:repeat(auto-fill,minmax(380px,1fr)); column-gap:28px; }
        .wins .wlist .listhd { grid-column:1/-1; }
        .wins .wrow:first-child { border-top:1px solid var(--line); }
        .wins .wlist .listhd + .wrow { border-top:1px solid var(--line); }
        .scard .sec select, .scard .sec .inw { max-width:520px; } /* the page is full width, single fields are not */
        .scard, .mlist, .mdetail { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:18px; padding:14px 16px; }
        .scard h3, .sec h4 { margin:0 0 8px; font-size:11.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); }
        .cards2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; }
        .inrow, .in2 { display:grid; gap:10px; align-items:end; } /* inputs line up even if one label wraps */
        .inrow { grid-template-columns:repeat(3,minmax(0,1fr)); }
        .in2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .in > span, .set .lbl { display:block; font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--dim); margin-bottom:4px; }
        .inw { display:flex; align-items:center; gap:6px; }
        .inw input { width:100%; min-width:0; padding:6px 10px; font-size:14px; }
        .inw i { font-style:normal; color:var(--dim); font-size:13px; }
        .set .sub { color:var(--muted); font-size:12.5px; margin-top:8px; }
        .set select { margin:0; width:100%; padding:6px 10px; font-size:13px; }
        .set label.row { display:flex; align-items:center; gap:8px; padding:3px 0; font-size:13.5px; }
        .set input[type=checkbox] { accent-color:var(--heat); width:16px; height:16px; flex:none; }
        .md { display:grid; grid-template-columns:290px minmax(0,1fr); gap:14px; align-items:start; }
        .mlist { padding:10px; position:sticky; top:76px; }
        .msearch { display:flex; gap:6px; margin-bottom:8px; }
        .msearch input { flex:1; min-width:0; padding:6px 10px; font-size:13px; }
        .list { overflow:auto; max-height:min(560px, calc(100vh - 230px)); min-height:120px; }
        .mrow { display:flex; align-items:center; gap:4px; padding:1px 4px; border-radius:10px; }
        .mrow[hidden], .lgroup[hidden] { display:none; }
        .mrow.sel, .mname.plan.sel { background:rgba(251,146,60,.1); }
        .mrow.off .mname { opacity:.5; }
        .mrow .ck { display:flex; padding:4px; cursor:pointer; }
        .mname { flex:1; min-width:0; display:flex; flex-direction:column; align-items:flex-start; background:none; border:0; border-radius:10px; color:inherit;
                 font:inherit; text-align:left; cursor:pointer; padding:6px 6px; }
        .mname.plan { width:100%; margin-bottom:2px; }
        .mname > span { font-size:14px; font-weight:600; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .mname small { font-size:11.5px; color:var(--dim); max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--dim); margin-right:7px; }
        .dot.on { background:var(--green); }
        .dhead { display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap; }
        .dhead h3 { margin:0; flex:1; min-width:0; font-size:16px; font-weight:600; }
        .dhead h3 small { display:block; margin-top:2px; font-size:12px; font-weight:400; color:var(--dim); }
        .dhead .pname { flex:1; min-width:140px; font-size:15px; font-weight:600; }
        .dgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:12px; }
        .sec { border:1px solid var(--tileb); border-radius:14px; padding:10px 12px; background:var(--tile); margin-bottom:0; }
        .mdetail > .sec { margin-top:12px; }
        .entry { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; padding:8px 0; border-top:1px solid var(--line); }
        .entry:first-of-type { border-top:0; }
        .entry .days { display:flex; gap:4px; }
        .entry .days button { width:30px; padding:5px 0; justify-content:center; }
        .entry .tms { display:flex; flex-wrap:wrap; align-items:center; gap:8px; max-width:100%; }
        .fgrp { display:flex; align-items:flex-start; gap:10px; padding:8px 0; border-top:1px solid var(--line); }
        .fgrp:first-of-type { border-top:0; padding-top:2px; }
        .fgrp .chips { margin:0; flex:1; min-width:0; }
        .fchip { flex:none; min-width:112px; display:inline-flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-radius:9px; cursor:pointer;
                 font:inherit; font-size:11.5px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); background:transparent; border:1px dashed var(--tileb); }
        .fchip small { font-size:11px; letter-spacing:0; font-weight:500; }
        .fchip:hover { color:var(--text); border-color:rgba(255,255,255,.25); }
        .fchip.part { color:var(--gold, #f7b733); border-color:rgba(247,183,51,.5); }
        .fchip.all { color:var(--heat); border-style:solid; border-color:rgba(251,146,60,.55); background:rgba(251,146,60,.1); }
        @media (max-width:640px) { .fgrp { flex-direction:column; gap:6px; } .fchip { align-self:flex-start; }  .entry input[type=time] { width:108px !important; padding:5px 4px !important; font-size:12px !important; } .entry .tms, .entry .tm { gap:5px; } }
        .entry .days { flex-wrap:wrap; }
        .entry .days button.wide { width:auto; padding:5px 10px; }
        .entry .tm { display:inline-flex; align-items:center; gap:5px; font-size:12px; color:var(--dim); }
        .entry input[type=time] { width:124px; color-scheme:dark; padding:5px 8px; font-size:13px; }
        .entry .x { margin-left:auto; }
        .sbar { position:sticky; bottom:0; z-index:2; margin:16px -4px 0; display:flex; align-items:center; justify-content:flex-end; gap:10px;
                padding:10px 14px calc(10px + env(safe-area-inset-bottom, 0px)); background:rgba(11,13,18,.92); backdrop-filter:blur(10px); border-top:1px solid var(--line); }
        .sbar .dirty { margin-right:auto; color:var(--gold, #f7b733); font-size:13px; font-weight:600; }
        .sbar .err { color:var(--red); font-size:13px; }
        .sbar [hidden] { display:none; }
        @media (max-width:820px) {
          .set { grid-template-columns:1fr; gap:10px; }
          .snav { position:static; flex-direction:row; overflow:auto; }
          .snb { width:auto; white-space:nowrap; }
          .md { grid-template-columns:minmax(0,1fr); }
          .md > * { min-width:0; }
          .mlist { position:static; }
          .list { max-height:300px; }
          .inrow { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        .listhd { font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); padding:12px 0 2px; }
        .chead { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; margin-bottom:4px; }
        .chead h2 { margin:0; min-width:0; flex:1 1 auto; }
        .badges { display:flex; align-items:center; gap:10px; flex:none; margin-top:-2px; }
        .mini { display:inline-flex; align-items:center; gap:5px; font-size:14px; font-weight:600; color:var(--muted); font-variant-numeric:tabular-nums; white-space:nowrap; }
        .mini svg { flex:none; }
        .mini.vt.on { color:var(--heat); }
        .chip.idleplan { border-style:dashed; opacity:.8; }
        .mini.typ { color:var(--dim); font-weight:500; font-size:12px; } .mini.typ.ac { color:var(--cool, #38bdf8); }
        .mini.bat { color:var(--green); }
        .mini.bat.low { color:var(--red); }
        .hhero { display:flex; flex-wrap:wrap; align-items:stretch; gap:10px; margin-bottom:14px; padding:12px; border:1px solid var(--line); border-radius:18px; background:linear-gradient(135deg,#1a1d26,#13161d); }
        .hstate { display:flex; align-items:center; gap:12px; padding:6px 16px 6px 12px; border-radius:14px; background:var(--tile); min-width:170px; }
        .hstate i { width:12px; height:12px; border-radius:50%; background:var(--dim); flex:none; }
        .hstate.heat i { background:#fb923c; box-shadow:0 0 0 4px rgba(251,146,60,.2); } .hstate.dhw i { background:#38bdf8; box-shadow:0 0 0 4px rgba(56,189,248,.2); }
        .hstate span, .htile span { display:block; font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); } .hstate b { font-size:17px; font-weight:600; }
        .htiles { display:flex; flex-wrap:wrap; gap:8px; flex:1 1 360px; } .htile { flex:1 1 110px; padding:6px 12px; border-radius:12px; background:var(--tile); }
        .htile b { display:block; font-size:19px; font-weight:600; margin-top:2px; font-variant-numeric:tabular-nums; } .htile small { font-size:12px; color:var(--dim); font-weight:500; }
        .hchips { flex:1 1 100%; display:flex; flex-wrap:wrap; gap:6px; } .hchip { font-size:12px; color:var(--muted); padding:3px 10px; border:1px solid var(--line); border-radius:999px; } .hchip b { color:var(--text); font-weight:600; margin-left:3px; }
        .hbar { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:6px; }
        .htabs { display:inline-flex; flex-wrap:wrap; gap:4px; padding:4px; border-radius:14px; background:var(--tile); }
        .htab { border:0; background:none; color:var(--muted); font:inherit; font-size:13.5px; font-weight:500; padding:7px 16px; border-radius:10px; cursor:pointer; } .htab:hover { color:var(--text); }
        .htab.on { background:var(--heat, #fb923c); color:#1a1209; font-weight:600; }
        .hhero { padding:8px 10px; gap:8px; margin-bottom:10px; border-radius:14px; } .hhero .hstate { padding:4px 12px 4px 10px; min-width:150px; } .hhero .htiles { gap:6px; flex:1 1 300px; } .hhero .htile { flex:1 1 84px; padding:4px 10px; } .hhero .htile b { font-size:16px; } .hhero .hchips { gap:5px; } .hhero .hchip { font-size:11.5px; padding:2px 8px; }
        .htabs { max-width:100%; overflow-x:auto; flex-wrap:nowrap; scrollbar-width:none; } .htab { white-space:nowrap; padding:7px 13px; }
        .hverdict { display:flex; align-items:center; gap:12px; padding:12px 14px; margin-bottom:12px; border-radius:16px; border:1px solid var(--line); background:linear-gradient(180deg,#161920,#12151b); } .hverdict > div { flex:1; min-width:0; } .hverdict b { display:block; font-size:15px; font-weight:600; } .hverdict span { font-size:12.5px; color:var(--muted); }
        .hverdict i { width:12px; height:12px; border-radius:50%; flex:none; background:var(--dim); } .hverdict.ok i { background:#34d399; box-shadow:0 0 0 4px rgba(52,211,153,.2); } .hverdict.mid i { background:#fbbf24; box-shadow:0 0 0 4px rgba(251,191,36,.2); } .hverdict.bad i { background:#ef4444; box-shadow:0 0 0 4px rgba(239,68,68,.2); }
        @media (max-width:640px) { .hverdict { flex-wrap:wrap; } }
        .hrange { display:flex; gap:6px; } .hnote { margin:0 0 14px; font-size:12.5px; color:var(--muted); }
        .hmain { display:grid; grid-template-columns:minmax(0,3fr) minmax(0,2fr); gap:12px; align-items:start; } @media (max-width:860px) { .hmain { grid-template-columns:1fr; } }
        .hrecs { border-color:rgba(251,146,60,.35); }
        .heatwrap { grid-column:1/-1; min-width:0; max-width:100%; } .heatwrap > *, .hbar > * { min-width:0; } .hbar { max-width:100%; }
        .hrow { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
        .hcards { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-bottom:14px; }
        .hcard { position:relative; }
        .tipbtn::after, .hlegtip::after { content:attr(data-text); position:absolute; z-index:20; left:0; right:0; top:calc(100% + 8px); padding:10px 12px; border-radius:12px; background:#1d212b; border:1px solid var(--tileb); box-shadow:0 10px 30px rgba(0,0,0,.5); color:var(--text); font:inherit; font-size:12px; font-weight:400; line-height:1.5; letter-spacing:0; text-transform:none; text-align:left; white-space:normal; display:none; pointer-events:none; min-width:220px; max-width:min(320px,calc(100vw - 48px)); }
        .tipbtn:hover::after, .tipbtn:focus-visible::after, .tipbtn.open::after, .hlegtip:hover::after, .hlegtip:focus-visible::after { display:block; }
        .hlegtip { cursor:help; outline:0; } .hleg { position:relative; } .hlegtip::before { display:none !important; }
        .hcard, .hsec { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:16px; padding:12px 14px; }
        .hcard .hl { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
        .hcard .hv { font-size:24px; font-weight:600; margin-top:4px; } .hcard .hv small { font-size:12px; font-weight:500; color:var(--dim); }
        .hscale { position:relative; height:5px; border-radius:3px; margin-top:8px; background:linear-gradient(90deg,#34d399,#facc15 50%,#ef4444); opacity:.85; }
        .hscale i { position:absolute; top:50%; width:11px; height:11px; margin:-5.5px 0 0 -5.5px; border-radius:50%; border:2px solid #0e1116; box-sizing:border-box; }
        .tipbtn { background:none; border:0; padding:0 2px; margin-left:2px; color:var(--dim); font:inherit; font-size:13px; cursor:pointer; line-height:1; } .tipbtn:hover { color:var(--text); }
        .hcard .hs { font-size:11.5px; color:var(--dim); margin-top:2px; }
        .hsec { margin-bottom:12px; } .hsec h3 { margin:0 0 8px; font-size:12px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); }
        .hgrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr)); gap:12px; align-items:start; }
        .hsvg { width:100%; height:auto; display:block; }
        .hb1 { fill:#fb923c; } .hb2 { fill:#38bdf8; } .hb3 { fill:#f7b733; opacity:.9; } .hb3.thin { opacity:.35; }
        .hl1 { fill:none; stroke:#e5e7eb; stroke-width:1.2; opacity:.8; } .hg { stroke:var(--tileb); stroke-dasharray:3 3; stroke-width:1; }
        .radgrid { display:grid; grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); gap:8px; margin-top:6px; }
        .radbtn { display:flex; flex-direction:column; align-items:center; gap:2px; background:var(--tile); border:1px solid var(--tileb); color:var(--muted); border-radius:10px; padding:8px 10px 6px; cursor:pointer; font:inherit; font-size:12px; }
        .radbtn:hover { color:var(--text); } .radbtn.on { border-color:#fb923c; color:#fb923c; background:rgba(251,146,60,.08); }
        .radres { color:var(--text); font-weight:600; } .radres.ok { color:#4ade80; } .radres.mid { color:#facc15; } .radres.bad { color:#f87171; } .radres.prov { color:var(--muted); } .radres.prov small { font-weight:400; }
        .ht { fill:var(--dim); font-size:9px; } .hv { fill:var(--text); font-size:9px; font-weight:600; }
        .rtable { display:flex; flex-direction:column; } .rtr { display:grid; grid-template-columns:minmax(120px,1.1fr) minmax(80px,1fr) 110px minmax(160px,2fr); gap:10px; align-items:center; padding:7px 0; border-top:1px solid var(--line); font-size:13px; }
        .rtr:first-child { border-top:0; } .rtr .rn { font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .rtr small { color:var(--dim); font-size:11.5px; }
        .rtr .rb { position:relative; height:8px; background:var(--tile); border-radius:5px; overflow:hidden; } .rtr .rb i { position:absolute; left:0; top:0; bottom:0; background:rgba(251,146,60,.45); }
        .behrow { grid-template-columns:minmax(110px,1fr) repeat(4,minmax(0,1.3fr)); } @media (max-width:640px) { .behrow { grid-template-columns:1fr 1fr; } .behrow .rn { grid-column:1 / -1; } } .grph { display:block; width:100%; text-align:left; background:none; border:0; color:var(--muted); font:600 12px inherit; letter-spacing:.1em; text-transform:uppercase; padding:8px 0; cursor:pointer; } .grph:hover { color:var(--text); } .grp { background:none; border:0; padding:0; } .grpb { margin-top:4px; } .rtr .rb i.s { background:#ef4444; } .rtr .rb i.ok { background:#34d399; } .rtr .rb i.mid { background:#fbbf24; } .rtr .rb i.bad { background:#ef4444; } .radrow .rb { position:relative; } .radrow .rb::after { content:""; position:absolute; left:66.7%; top:0; bottom:0; width:1px; background:var(--text, #e5e7eb); opacity:.6; } .rtr.bad .rn { color:var(--red, #f87171); } .rtr.bad b { color:var(--red, #f87171); font-weight:600; }
        @media (max-width:640px) { .rtr { grid-template-columns:1fr 1fr; } .rtr .rb { grid-column:1 / -1; order:2; } }
        .rside { display:flex; flex-direction:column; align-items:flex-end; gap:6px; } .rrec { display:grid; grid-template-columns:auto 1fr auto; gap:6px 14px; align-items:center; padding:10px 0; border-top:1px solid var(--line); }
        .rrec:first-of-type { border-top:0; padding-top:0; } .rrec.muted .rtxt { color:var(--muted); }
        .rrec .rval { font-size:15px; white-space:nowrap; } .rrec .rval span { color:var(--dim); } .rrec .rval b { font-size:19px; font-weight:600; color:var(--heat); }
        .rrec .rtxt { font-size:13px; line-height:1.45; } .rrec.noval .rtxt { grid-column:1 / 3; }
        .rconf { font-size:11px; padding:2px 8px; border-radius:9px; border:1px solid var(--tileb); color:var(--dim); white-space:nowrap; }
        .rconf.medium { color:var(--gold, #f7b733); border-color:rgba(247,183,51,.4); } .rconf.high { color:var(--green, #34d399); border-color:rgba(52,211,153,.4); }
        @media (max-width:640px) { .rrec { grid-template-columns:1fr; } }
        .hhint.bad, .rtr small.radbad { color:#f87171; } .hhint { padding:8px 0; border-top:1px solid var(--line); font-size:13px; color:var(--text); } .hhint:first-of-type { border-top:0; padding-top:0; }
        .hsec .sub { color:var(--muted); font-size:12.5px; margin-top:8px; }
        .hleg { display:flex; flex-wrap:wrap; gap:14px; font-size:11.5px; color:var(--dim); margin-top:2px; }
        .hleg span::before { content:""; display:inline-block; width:12px; height:0; border-top:2px solid var(--c); margin-right:5px; vertical-align:middle; }
        .dchart { margin:10px 0 4px; }
        .dchart svg { width:100%; height:auto; display:block; }
        .dchart .dg { stroke:var(--line); stroke-width:1; }
        .dchart .dr { fill:none; stroke:#fb923c; stroke-width:1.8; stroke-linejoin:round; }
        .dchart .dw { fill:none; stroke:var(--dim); stroke-width:1.3; stroke-dasharray:3 2; }
        .dchart .dv { fill:none; stroke:var(--cool); stroke-width:1.4; opacity:.85; }
        .dleg { display:flex; gap:14px; font-size:11.5px; color:var(--dim); margin-top:2px; }
        .dleg span::before { content:""; display:inline-block; width:12px; height:0; border-top:2px solid; margin-right:5px; vertical-align:middle; }
        .dleg .r::before { color:#fb923c; } .dleg .w::before { color:var(--dim); border-top-style:dashed; } .dleg .v::before { color:var(--cool); }
        .alerts { margin:0 0 16px; padding:12px 16px; border:1px solid rgba(247,183,51,.4); background:rgba(247,183,51,.08); border-radius:16px; }
        .alerts .ahead { display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--gold, #f7b733); }
        .alerts .ahead small { font-size:12px; letter-spacing:0; font-weight:500; opacity:.8; }
        .alerts .arow { display:flex; flex-wrap:wrap; gap:4px 12px; padding:6px 0 0; font-size:13px; }
        .alerts .arow { color:var(--text); }
        .modepill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600;
                    letter-spacing:0; text-transform:none; white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .modepill svg { flex:none; }
        .cntpill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600; letter-spacing:0; text-transform:none;
                   white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .cntpill svg { flex:none; }
        .cntpill .seg { display:inline-flex; align-items:center; gap:6px; }
        .cntpill.win .seg + .seg { margin-left:6px; padding-left:12px; border-left:1px solid rgba(255,255,255,.14); }
        .cntpill.win.some .seg.t { color:var(--gold, #f7b733); }
        .cntpill.win.onlyt { border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.1); color:var(--gold, #f7b733); }
        .cntpill.win.some { color:var(--cool); border-color:rgba(56,189,248,.4); background:rgba(56,189,248,.1); }
        .cntpill[hidden] { display:none; }
        .daypill { display:inline-flex; align-items:center; gap:7px; padding:6px 13px; border-radius:999px; font-size:13px; font-weight:600; letter-spacing:0; text-transform:none;
                   white-space:nowrap; border:1px solid var(--tileb); background:var(--tile); color:var(--muted); }
        .daypill svg { flex:none; }
        .daypill.free { color:var(--green); border-color:rgba(52,211,153,.35); background:rgba(52,211,153,.09); }
        .daypill[hidden] { display:none; }
        .modepill.winter { color:#7dd3fc; border-color:rgba(125,211,252,.4); background:rgba(125,211,252,.1); }
        .modepill.summer { color:var(--gold, #f7b733); border-color:rgba(247,183,51,.4); background:rgba(247,183,51,.1); }
        .modepill.vacation { color:#a78bfa; border-color:rgba(167,139,250,.4); background:rgba(167,139,250,.1); }
        header h1 { min-width:0; white-space:nowrap; }
        header h1 span { overflow:hidden; text-overflow:ellipsis; }
        @media (max-width:640px) { .modepill span, .daypill span, .cntpill .lbl { display:none; } .modepill, .daypill { padding:8px; } .cntpill { padding:8px 10px; gap:5px; } header { gap:8px; padding:12px 12px; } header h1 { font-size:13px; letter-spacing:.08em; gap:8px; min-width:34px; } header h1 .logo { flex:none; } }
        .badge.summer { color:var(--gold, #f7b733); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.4); }
        .card.summer .setpoint, .card.summer .modes, .card.summer select { opacity:.4; pointer-events:none; }
        .bar.summerdim .bulkwrap { opacity:.4; pointer-events:none; }
        .bulkwrap { position:relative; display:inline-block; }
        .bulkbtn { display:inline-flex; align-items:center; justify-content:space-between; gap:12px; min-width:150px; padding:6px 10px; font-size:13px; border-radius:11px; }
        .bulkbtn svg { flex:none; opacity:.7; transition:transform .15s; }
        .bulkbtn.on svg { transform:rotate(180deg); }
        .bulkmenu { position:absolute; top:calc(100% + 6px); left:0; z-index:30; min-width:230px; padding:6px; background:#161920; border:1px solid var(--tileb);
          border-radius:14px; box-shadow:0 20px 44px -14px rgba(0,0,0,.8); }
        .bulkhd { padding:9px 10px 4px; font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
        .bulkhd:first-child { padding-top:5px; }
        .bi { display:flex; align-items:center; justify-content:space-between; gap:16px; width:100%; padding:8px 10px; border:0; border-radius:9px; background:none;
          color:var(--text); font:inherit; font-size:14px; text-align:left; cursor:pointer; }
        .bi:hover, .bi:focus-visible { background:var(--tile); outline:none; }
        .bi b { font-weight:500; color:var(--muted); }
        button.chip.summer.on { color:var(--gold, #f7b733); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.45); }
        .lowbat { color:var(--red); font-weight:600; }
        .exp { background:none; border:0; color:var(--muted); cursor:pointer; font-size:13px; line-height:1; padding:2px 0 2px 2px; }
        .exp:hover, .exp.on { color:var(--text); }
        .more { margin-top:8px; border-top:1px solid var(--line); padding-top:2px; }
        .bar { margin-bottom:10px; }
        .contact svg { vertical-align:-2px; margin-right:4px; }
        .dd { margin-top:6px; }
        .ddtitle { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); margin-bottom:2px; }
        .ddrows { margin-top:6px; max-height:260px; overflow:auto; }
        .ddrow { display:flex; justify-content:space-between; gap:12px; width:100%; background:none; border:0; border-top:1px solid var(--line);
                 padding:6px 0; color:inherit; font:inherit; font-size:13px; text-align:left; cursor:pointer; }
        .ddrow:first-child { border-top:0; } .ddrow:hover .k { color:var(--text); }
        .ddrow .k { color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ddrow .v { font-variant-numeric:tabular-nums; white-space:nowrap; }
        .ddrow.low .v { color:var(--red); font-weight:600; }
        .area-block { margin-bottom:14px; max-width:100%; }
        .areahd { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; font-size:15px; font-weight:600; margin:2px 0 12px; }
        .contact { font-size:12px; font-weight:500; padding:3px 10px; border-radius:10px; border:1px solid var(--tileb);
                   background:var(--tile); color:var(--muted); white-space:nowrap; }
        .contact.tilted { color:var(--gold, #f7b733); border-color:rgba(247,183,51,.45); background:rgba(247,183,51,.12); }
        .contact.open { color:var(--cool); border-color:rgba(56,189,248,.45); background:rgba(56,189,248,.12); }
        .contact.closed { color:var(--green); }
        .logrow.valve .c { color:var(--heat); }
        .logwrap { grid-column:1/-1; }
        .logfilters { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; align-items:center; }
        .logfilters select, .logfilters input { margin:0; width:auto; min-width:160px; }
        .logfilters input { flex:1; min-width:180px; }
        .logrows { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:24px; padding:6px 16px; }
        .logrow { display:grid; grid-template-columns:150px 170px 90px 1fr; gap:12px; padding:9px 0; border-top:1px solid var(--line); font-size:14px; align-items:baseline; }
        .logrow:first-child { border-top:0; }
        .logrow .t { color:var(--dim); font-variant-numeric:tabular-nums; }
        .logrow .d { color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .logrow .c { font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
        .logrow.window .c { color:var(--cool); } .logrow.plan .c { color:var(--green); } .logrow.user .c { color:var(--heat); }
        .logrow.error .c, .logrow.error .m { color:var(--red); }
        .logrow.cover .c { color:var(--gold, #f7b733); }
        .inw input.bad { border-color:var(--red); }
        .inw i { white-space:nowrap; }
        .sbar .saved { margin-right:auto; color:var(--green); font-weight:600; font-size:13px; }
        .wrow { display:flex; align-items:center; gap:12px; padding:9px 4px; border-top:1px solid var(--line); }
        .wrow:first-child { border-top:0; }
        .wrow.ign { opacity:.55; }
        .wrow .ck { flex:none; }
        .wrow[hidden] { display:none; }
        .wdot { flex:none; width:10px; height:10px; border-radius:50%; background:var(--green); }
        .wdot.open { background:var(--cool); box-shadow:0 0 0 3px rgba(56,189,248,.2); }
        .wdot.unknown { background:var(--dim); }
        .wrow .wn { flex:1; min-width:0; }
        .wrow .wn b { display:block; font-weight:600; font-size:14px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .wrow .wn small { display:block; color:var(--dim); font-size:12px; margin-top:1px; }
        .wrow .ws { flex:none; font-size:13px; color:var(--muted); }
        .wrow .ws.open { color:var(--cool); }
        .azdiag { margin:6px 0 4px; }
        .azdiag svg { display:block; width:100%; max-width:380px; height:auto; }
        .azdiag .rose { fill:none; stroke:var(--tileb); stroke-width:1.2; }
        .azdiag .sun { fill:rgba(247,183,51,.18); stroke:#f7b733; stroke-width:1; stroke-opacity:.7; }
        .azdiag .dir { stroke:var(--heat); stroke-width:1.6; fill:none; }
        .azdiag .win { stroke:var(--heat); stroke-width:4.5; fill:none; stroke-linecap:round; }
        .azdiag .house { fill:var(--tile); stroke:var(--tileb); stroke-width:1.2; }
        .azdiag text { fill:var(--muted); font-size:10px; font-family:inherit; }
        .azdiag text.edge { fill:#f7b733; font-size:9.5px; font-weight:600; }
        .azdiag text.cap { fill:var(--dim); font-size:9.5px; letter-spacing:.1em; text-transform:uppercase; }
        .azdiag .cap2 { margin-top:2px; font-size:12px; color:var(--muted); }
        .ccard { width:316px; max-width:100%; display:grid; grid-template-columns:58px minmax(0,1fr); column-gap:14px; row-gap:10px; align-items:center;
                 background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:20px; padding:14px; transition:border-color .2s, box-shadow .2s; }
        @media (max-width:700px) { .ccard { width:100%; } }
        /* big screens: bigger cards (there is room), everything in them grows with the width */
        @media (min-width:1280px) { .card, .ccard { width:360px; } .cur { font-size:48px; } .setpoint .val { font-size:24px; } .setpoint .mid { min-width:76px; } .round { width:38px; height:38px; }
          .card h2 { font-size:14px; } .card .chip { font-size:14px; } .card .mini { font-size:15px; } .ccard h2 { font-size:14px; } .cards { gap:14px; } }
        @media (min-width:1600px) { .card, .ccard { width:420px; } .cur { font-size:58px; } .setpoint .val { font-size:28px; } .setpoint .mid { min-width:88px; } .round { width:44px; height:44px; border-radius:13px; }
          .card h2 { font-size:15.5px; } .card .chip { font-size:15px; } .card .mini { font-size:16px; } .ccard h2 { font-size:15.5px; } .cards { gap:16px; } .ccard { grid-template-columns:70px minmax(0,1fr); } }
        @media (min-width:2200px) { .card, .ccard { width:500px; } .cur { font-size:70px; } .setpoint .val { font-size:34px; } .setpoint .mid { min-width:104px; } .round { width:52px; height:52px; border-radius:15px; }
          .card h2 { font-size:18px; } .card .chip { font-size:17px; } .card .mini { font-size:18px; } .ccard h2 { font-size:18px; } .cards { gap:20px; } .ccard { grid-template-columns:84px minmax(0,1fr); } }
        .ccard.m-shaded { border-color:rgba(247,183,51,.35); box-shadow:0 0 24px -10px rgba(247,183,51,.45); }
        .ccard.m-vent { border-color:rgba(56,189,248,.35); box-shadow:0 0 24px -10px rgba(56,189,248,.4); }
        .ccard .cgfx { grid-row:1; color:var(--dim); line-height:0; }
        .ccard.m-shaded .cgfx { color:#f7b733; } .ccard.m-vent .cgfx { color:var(--cool); }
        .ccard .gf { fill:#10131a; stroke:var(--tileb); stroke-width:1.5; }
        .ccard .gp { fill:rgba(56,189,248,.07); }
        .ccard .gs { fill:currentColor; opacity:.28; }
        .ccard .gl { stroke:#10131a; stroke-width:1.2; opacity:.7; }
        .ccard .gr { fill:currentColor; opacity:.9; }
        .ccard .gq { fill:var(--dim); font-size:16px; font-weight:600; }
        .ccard .cmain { min-width:0; }
        .ccard .chead { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .ccard h2 { font-size:13px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; margin:0; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ccard .area { font-size:11.5px; color:var(--dim); margin:2px 0 0; }
        .ccard .cposrow { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; margin-top:6px; }
        .ccard .cposrow .badge { margin-bottom:4px; }
        .ccard .cpos { font-size:26px; font-weight:600; line-height:1.15; }
        .ccard .cpos small { font-size:12px; font-weight:500; color:var(--dim); margin-left:5px; }
        .ccard .cfoot { grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:10px; border-top:1px solid var(--line); }
        .ccard .noplan { color:var(--gold, #f7b733); cursor:help; }
        .ccard .ctimes { font-size:12px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ccard .cbtns { display:flex; gap:8px; flex:none; }
        .ccard .rbtn { width:36px; height:36px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; padding:0; cursor:pointer;
                       background:var(--tile); border:1px solid var(--tileb); color:var(--text); transition:border-color .15s, background .15s, transform .1s; }
        .ccard .rbtn:hover { border-color:rgba(255,255,255,.22); background:#1d212a; }
        .ccard .rbtn:active { transform:scale(.94); }
        .ccard .badge.shaded, .ccard .badge.vent { color:var(--gold, #f7b733); background:rgba(247,183,51,.12); border-color:rgba(247,183,51,.4); }
        @media (max-width:700px) { .logrow { grid-template-columns:1fr; gap:2px; } }
`;
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));

class ClimateAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._managed = {};
    this._view = "main"; // "main" | "settings"
    this._tab = "devices";
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>${CSS}</style>
      <header>
        <button class="menu" title="Menu" aria-label="Menu">☰</button>
        <h1>${LOGO}<span></span></h1>
        <span class="cntpill win" hidden></span>
        <span class="cntpill cov" hidden></span>
        <span class="daypill" hidden></span>
        <span class="modepill winter"></span>
        <button class="logbtn"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 5h2v2H3V5zm4 0h14v2H7V5zM3 11h2v2H3v-2zm4 0h14v2H7v-2zM3 17h2v2H3v-2zm4 0h14v2H7v-2z"/></svg></button>
        <button class="gear" hidden><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10.19 4.72 L10.45 2.22 L13.55 2.22 L13.81 4.72 A7.5 7.5 0 0 1 15.86 5.57 L15.86 5.57 L17.82 3.99 L20.01 6.18 L18.43 8.14 A7.5 7.5 0 0 1 19.28 10.19 L19.28 10.19 L21.78 10.45 L21.78 13.55 L19.28 13.81 A7.5 7.5 0 0 1 18.43 15.86 L18.43 15.86 L20.01 17.82 L17.82 20.01 L15.86 18.43 A7.5 7.5 0 0 1 13.81 19.28 L13.81 19.28 L13.55 21.78 L10.45 21.78 L10.19 19.28 A7.5 7.5 0 0 1 8.14 18.43 L8.14 18.43 L6.18 20.01 L3.99 17.82 L5.57 15.86 A7.5 7.5 0 0 1 4.72 13.81 L4.72 13.81 L2.22 13.55 L2.22 10.45 L4.72 10.19 A7.5 7.5 0 0 1 5.57 8.14 L5.57 8.14 L3.99 6.18 L6.18 3.99 L8.14 5.57 A7.5 7.5 0 0 1 10.19 4.72 Z"/><circle cx="12" cy="12" r="3.3"/></svg></button>
      </header>
      <main><div class="alerts" hidden></div><div class="bar"></div><div class="filters"></div><div class="grid"></div></main>`;
    this._root.querySelector(".menu").addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    this._root.querySelector(".gear").addEventListener("click", () => (this._view === "settings" ? this._goMain() : this._openSettings()));
    this._root.querySelector(".logbtn").addEventListener("click", () => {
      if (this._view === "log") this._goMain();
      else if (this._view === "settings") { if (this._goMain()) this._openLog(); }
      else this._openLog();
    });
    this._root.querySelector("h1").addEventListener("click", () => { if (this._view !== "main") this._goMain(); });
    this._onKey = (e) => {
      if (e.key !== "Escape") return;
      if (this._bulkOpen) { this._bulkOpen = false; this._render(); return; }
      if (this._view !== "main") this._goMain();
    };
    this._root.addEventListener("click", (e) => this._onClick(e));
    this._root.addEventListener("change", (e) => this._onChange(e));
    this._root.addEventListener("input", (e) => this._onInput(e));
    this._pkN = 0;
    new MutationObserver(() => this._enhancePickers()).observe(this._root, { childList: true, subtree: true }); // long entity lists become a search field
  }

  /** A drop-down with many entities is hard to use: it gets a search field (type to filter, or paste an entity id) with its own short result list.
   *  The select stays in the page, hidden, and receives the choice, so the existing handlers keep working. */
  _enhancePickers() {
    for (const sel of this._root.querySelectorAll("select:not([data-pk])")) {
      const opts = [...sel.options];
      const isEntity = (o) => /^[a-z_]+\.[a-z0-9_]+$/.test(o.value);
      if (opts.length < 8 || opts.filter(isEntity).length < opts.length * 0.6) { sel.dataset.pk = "0"; continue; }
      sel.dataset.pk = "1";
      const items = opts.filter((o) => o.value).map((o) => ({ value: o.value, text: o.textContent.trim(), low: o.textContent.trim().toLowerCase() }));
      const map = new Map(items.map((i) => [i.text, i.value]));
      const blank = opts.find((o) => !o.value);
      const wrap = document.createElement("div");
      wrap.className = "pkwrap";
      const input = document.createElement("input");
      input.type = "text"; input.className = "pk"; input.autocomplete = "off"; input.spellcheck = false;
      input.setAttribute("role", "combobox");
      input.style.cssText = sel.style.cssText;
      input.placeholder = (blank ? blank.textContent.trim() : "") || this.t("pickSearch");
      const list = document.createElement("div");
      list.className = "pklist"; list.hidden = true; list.setAttribute("role", "listbox");
      const text = () => { const cur = sel.selectedOptions[0]; return cur && cur.value ? cur.textContent.trim() : ""; };
      input.value = text();
      let active = -1, shown = [];
      const close = () => { list.hidden = true; active = -1; };
      const mark = () => [...list.children].forEach((c, i) => c.classList.toggle("on", i === active));
      const commit = (v) => {
        v = v.trim();
        let val = v === "" ? "" : map.has(v) ? map.get(v) : opts.some((o) => o.value === v) ? v : null;
        if (val === null && /^[a-z_]+\.[a-z0-9_]+$/.test(v) && this._hass && this._hass.states[v]) { sel.add(new Option(v, v)); val = v; } // a pasted entity id that the list does not offer
        if (val === null || (val === "" && !blank) || val === sel.value) { input.value = text(); return; }
        sel.value = val;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const refresh = () => {
        const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const hit = terms.length ? items.filter((i) => terms.every((t) => i.low.includes(t))) : items;
        if (terms.length) hit.sort((x, y) => (y.low.startsWith(terms[0]) ? 1 : 0) - (x.low.startsWith(terms[0]) ? 1 : 0)); // names that start with the first word first
        shown = hit.slice(0, 40);
        list.innerHTML = shown.length ? shown.map((i, n) => `<div class="pki" role="option" data-n="${n}">${esc(i.text)}</div>`).join("") + (hit.length > shown.length ? `<div class="pkmore">${esc(this.t("pickMore").replace("{n}", hit.length - shown.length))}</div>` : "") : `<div class="pkmore">${esc(this.t("pickNone"))}</div>`;
        active = shown.length && terms.length ? 0 : -1;
        mark();
        list.hidden = false;
      };
      const choose = (n) => { const it = shown[n]; if (!it) return; input.value = it.text; close(); commit(it.text); };
      input.addEventListener("focus", () => { input.select(); refresh(); });
      input.addEventListener("input", (e) => { e.stopPropagation(); refresh(); }); // typing is no setting: only the choice goes to the select
      input.addEventListener("change", (e) => e.stopPropagation());
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (list.hidden) refresh();
          if (shown.length) { active = (active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length; mark(); const el = list.children[active]; if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" }); }
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (!list.hidden && active >= 0) choose(active); else { close(); commit(input.value); }
        } else if (e.key === "Escape") {
          if (!list.hidden) { e.stopPropagation(); input.value = text(); close(); }
        }
      });
      input.addEventListener("blur", () => { close(); commit(input.value); });
      list.addEventListener("mousedown", (e) => { // before the blur: the click must not close the list first
        e.preventDefault();
        const it = e.target.closest(".pki");
        if (it) choose(Number(it.dataset.n));
      });
      wrap.append(input, list);
      sel.style.display = "none";
      sel.after(wrap);
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._lang = (hass.language || "en").startsWith("de") ? "de" : "en";
    if (first) { this._init(); this._render(); return; }
    // Home Assistant hands over a new hass object on every state change of the whole house: render at most every
    // few hundred milliseconds, or the buttons are swapped under the mouse and clicks are lost.
    if (this._renderTimer) return;
    this._renderTimer = setTimeout(() => { this._renderTimer = null; this._render(); }, 350);
  }

  /** Replace the content only if it changed: an unchanged button must stay the same element (a click needs the same target twice). */
  _setHtml(el, html) {
    if (el._html === html) return;
    el._html = html;
    el.innerHTML = html;
  }
  set narrow(v) { this._narrow = v; }
  set panel(v) {}
  set route(v) {}
  connectedCallback() {
    this._gone = false;
    document.addEventListener("keydown", this._onKey);
    if (this._detached && this._hass) { // HA keeps the panel element and puts it back: start the subscriptions and timers again
      this._detached = false;
      this._init().then(() => { if (this._view === "heating" && !this._gone) this._startHeatLive(); });
    }
  }

  disconnectedCallback() {
    this._gone = true; // a start that is still waiting for the backend must not set up anything afterwards
    this._detached = true;
    for (const k of ["_renderTimer", "_savedTimer"]) if (this[k]) { clearTimeout(this[k]); this[k] = null; }
    document.removeEventListener("keydown", this._onKey);
    for (const k of ["_unsub", "_unsubLog"]) if (this[k]) { this[k](); this[k] = null; }
    clearInterval(this._historyTimer);
    this._historyTimer = null;
    clearInterval(this._heatTimer);
    this._heatTimer = null;
  }

  /** The house temperature of the last 24 hours (recorded by the backend), refreshed every few minutes. */
  async _loadHistory() {
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_history", hours: 24 });
      this._history = res.history || [];
      this._devHistory = res.devices || {};
    } catch (e) {
      this._history = [];
      this._devHistory = {};
    }
    if (this._view === "main") this._render();
  }

  /** Small line chart of the house temperature; hover shows min, max and the span. */
  /** Colour of a temperature: blue cold, green comfortable, red hot (anchors in °C: cold, comfortable from, comfortable to, hot). */
  _tempColor(value, anchors) {
    const f = this._hass.config.unit_system.temperature === "°F";
    const v = f ? (value - 32) * 5 / 9 : value;
    const [cold, lo, hi, hot] = anchors;
    const pts = [[cold, [56, 189, 248]], [lo, [52, 211, 153]], [hi, [52, 211, 153]], [hot, [239, 68, 68]]];
    if (v <= pts[0][0]) return `rgb(${pts[0][1]})`;
    for (let i = 1; i < pts.length; i++) {
      if (v <= pts[i][0]) {
        const [a, ca] = pts[i - 1], [b, cb] = pts[i], k = b === a ? 1 : (v - a) / (b - a);
        return `rgb(${ca.map((c, n) => Math.round(c + (cb[n] - c) * k)).join(",")})`;
      }
    }
    return `rgb(${pts[3][1]})`;
  }

  _spark(col = 1, cls = "") {
    let rows = (this._history || []).filter((r) => typeof r[col] === "number");
    if (cls && rows.length > 2) { // the outdoor sensor is noisy and stepped: average it into 30-minute buckets so the line is as calm as the room line
      const buckets = new Map();
      for (const r of rows) { const k = Math.floor(r[0] / 1800); const b = buckets.get(k) || [0, 0, 0]; b[0] += r[0]; b[1] += r[col]; b[2]++; buckets.set(k, b); }
      const out = [...buckets.values()].map((b) => { const row = []; row[0] = b[0] / b[2]; row[col] = b[1] / b[2]; return row; });
      if (out.length > 1) rows = [...out.slice(0, -1), rows[rows.length - 1]];
    }
    if (rows.length < 2) return "";
    const W = 132, H = 34, pad = 3;
    const end = rows[rows.length - 1][0], start = end - 24 * 3600;
    const temps = rows.map((r) => r[col]);
    let lo = Math.min(...temps), hi = Math.max(...temps);
    const minSpan = cls ? 4 : 1.5; // outdoors: a calm day stays a calm line
    if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * pad) + pad).toFixed(1);
    const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
    let d = "", prev = null, first = null;
    const segs = []; // continuous pieces: a gap in the data breaks the line and the filled area under it
    for (const r of rows) {
      const t = r[0], v = r[col];
      if (t < start) continue;
      if (prev === null || t - prev > 20 * 60) segs.push([]);
      segs[segs.length - 1].push([x(t), y(v)]);
      d += prev === null || t - prev > 20 * 60 ? `M${x(t)} ${y(v)}` : `L${x(t)} ${y(v)}`;
      if (first === null) first = t;
      prev = t;
    }
    const area = segs.filter((sg) => sg.length > 1).map((sg) => `M${sg[0][0]} ${H - pad} ${sg.map((q) => `L${q[0]} ${q[1]}`).join(" ")} L${sg[sg.length - 1][0]} ${H - pad} Z`).join(" ");
    const last = rows[rows.length - 1];
    const anchors = cls ? [4, 15, 24, 30] : [16, 19.5, 23, 26]; // outdoor and indoor have different "comfortable"
    const stops = Array.from({ length: 10 }, (_, i) => { const v = lo + ((hi - lo) * i) / 9; return `<stop offset="${(i / 9).toFixed(2)}" stop-color="${this._tempColor(v, anchors)}"/>`; }).join("");
    const gid = `sg${col}`;
    const unit = this._hass.config.unit_system.temperature;
    const min = Math.min(...temps).toFixed(1), max = Math.max(...temps).toFixed(1);
    const hours = Math.max(1, Math.round((end - first) / 3600));
    const title = `${this.t(cls ? "outsideTitle" : "historyTitle")} (${hours} h): ${this.t("historyMin")} ${min}${unit} · ${this.t("historyMax")} ${max}${unit}`;
    return `<svg class="spark ${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>
      <defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="${H - pad}" x2="0" y2="${pad}">${stops}</linearGradient></defs>
      <path class="area" style="fill:url(#${gid}); fill-opacity:.16" d="${area}"/>
      <path class="line" style="stroke:url(#${gid})" d="${d}"/><circle class="now" style="fill:${this._tempColor(last[col], anchors)}" cx="${x(last[0])}" cy="${y(last[col])}" r="2.4"/></svg>`;
  }

  /** The outdoor temperature (outdoor sensor of the heating, else the one of the shutter settings) for the header. */
  _outdoorChip() {
    const ids = [(this._config.heating || {}).outdoor, (this._config.cover_settings || {}).outdoor_sensor].filter(Boolean);
    for (const id of ids) {
      const st = this._hass.states[id];
      if (!st || ["unknown", "unavailable"].includes(st.state)) continue;
      const v = parseFloat(id.startsWith("weather.") ? st.attributes.temperature : st.state);
      if (Number.isNaN(v)) continue;
      return `<span class="outside" title="${esc(this.t("outsideTitle"))}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg> ${v.toFixed(1)}${this._hass.config.unit_system.temperature}</span>${this._spark(3, "out")}`;
    }
    return "";
  }

  /** Room temperature, wish and valve of one thermostat over the last 24 hours (in the expanded card). */
  _deviceChart(id) {
    const rows = ((this._devHistory || {})[id] || []).filter((r) => r[1] != null || r[2] != null);
    if (rows.length < 3) return "";
    const W = 300, H = 92, padX = 4, padT = 6, base = H - 4, valveH = 22;
    const end = rows[rows.length - 1][0], start = Math.min(rows[0][0], end - 6 * 3600);
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * padX) + padX).toFixed(1);
    const temps = rows.flatMap((r) => [r[1], r[2]]).filter((v) => v != null);
    let lo = Math.min(...temps), hi = Math.max(...temps);
    if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = mid - 1; hi = mid + 1; }
    lo -= 0.3; hi += 0.3;
    const yT = (v) => (base - valveH - 4 - ((v - lo) / (hi - lo)) * (base - valveH - 4 - padT)).toFixed(1);
    const path = (col, stepped) => {
      let d = "", prev = null, py = null;
      for (const r of rows) {
        const v = r[col];
        if (v == null) { prev = null; continue; }
        if (prev === null || r[0] - prev > 20 * 60) d += `M${x(r[0])} ${yT(v)}`;
        else d += stepped ? `H${x(r[0])}V${yT(v)}` : `L${x(r[0])} ${yT(v)}`;
        prev = r[0];
      }
      return d;
    };
    let valve = "";
    const withValve = rows.filter((r) => r[3] != null);
    if (withValve.length > 2) {
      const yV = (v) => (base - (Math.max(0, Math.min(100, v)) / 100) * valveH).toFixed(1);
      let d = "", prev = null;
      for (const r of withValve) { d += prev === null || r[0] - prev > 20 * 60 ? `M${x(r[0])} ${yV(r[3])}` : `L${x(r[0])} ${yV(r[3])}`; prev = r[0]; }
      valve = `<path class="dv" d="${d}"/>`;
    }
    const unit = this._hass.config.unit_system.temperature;
    const last = rows[rows.length - 1];
    const label = `${this.t("devHistory")}: ${this.t("devRoom")} ${last[1] != null ? last[1].toFixed(1) + unit : "–"}, ${this.t("devWish")} ${last[2] != null ? last[2].toFixed(1) + unit : "–"}`;
    return `<div class="dchart"><div class="ddtitle">${this.t("devHistory")}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>
        <line class="dg" x1="${padX}" x2="${W - padX}" y1="${base - valveH - 2}" y2="${base - valveH - 2}"/>
        ${valve}<path class="dw" d="${path(2, true)}"/><path class="dr" d="${path(1, false)}"/></svg>
      <div class="dleg"><span class="r">${this.t("devRoom")}</span><span class="w">${this.t("devWish")}</span>${withValve.length > 2 ? `<span class="v">${this.t("devValve")}</span>` : ""}</div></div>`;
  }

  /** The current operating mode in the header: normal operation, vacation mode or summer mode. */
  /** Number of open windows (also tilted ones) and of open shutters, to the left of the day and the mode. */
  _updateCounts() {
    const win = this._root.querySelector(".cntpill.win"), cov = this._root.querySelector(".cntpill.cov");
    const wOpen = this._winOpen || [], wTilt = this._winTilted || [], cOpen = this._covOpen || [], cClosed = this._covClosed || [];
    const names = (ids) => ids.map((id) => this._name(id)).join(", ");
    const sig = `${wOpen}|${wTilt}|${cOpen}|${cClosed}|${this._winTotal}|${this._lang}`;
    if (this._cntSig === sig) return;
    this._cntSig = sig;
    const n = wOpen.length + wTilt.length;
    win.hidden = !this._winTotal;
    if (this._winTotal) {
      win.className = `cntpill win ${n ? "some" : ""} ${wTilt.length && !wOpen.length ? "onlyt" : ""}`;
      const ico = (inner) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2"/>${inner}</svg>`;
      const seg = (cls, inner, count, label) => `<span class="seg ${cls}">${ico(inner)}<b>${count}</b><span class="lbl">${label}</span></span>`;
      win.innerHTML = n
        ? (wOpen.length ? seg("o", '<path d="M20 3.5L4 12l16 8.5"/>', wOpen.length, this.t("winOpen")) : "") + (wTilt.length ? seg("t", '<path d="M4 3.5l8 17 8-17"/>', wTilt.length, this.t("winTilted")) : "")
        : seg("", '<path d="M12 3.5v17M4 12h16"/>', 0, this.t("cntWindowMany"));
      win.title = n ? [wOpen.length ? `${this.t("winOpen")}: ${names(wOpen)}` : "", wTilt.length ? `${this.t("winTilted")}: ${names(wTilt)}` : ""].filter(Boolean).join("\n") : this.t("cntWindowsNone");
    }
    const total = cOpen.length + cClosed.length;
    cov.hidden = !total;
    if (total) {
      cov.className = "cntpill cov";
      cov.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M4 8.5h16M4 13.5h16"/></svg><b>${cOpen.length}</b><span class="lbl">${this.t(cOpen.length === 1 ? "cntCoverOne" : "cntCoverMany")}</span>`;
      cov.title = `${this.t("cntCoversOpen")} (${cOpen.length}/${total})${cOpen.length ? ": " + names(cOpen) : ""}`;
    }
  }

  /** Today is a workday or a free day (Workday sensor, else Monday to Friday): shown next to the mode. */
  _updateDay() {
    const el = this._root.querySelector(".daypill");
    if (this._workday === undefined || this._workday === null) { el.hidden = true; return; }
    const sig = `${this._workday}|${this._workdayEntity}|${this._lang}`;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    const free = !this._workday;
    const icon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>${free ? '<circle cx="12" cy="15.2" r="1.5" fill="currentColor"/>' : '<path d="m9.3 15.2 2 2 3.6-3.8"/>'}</svg>`;
    const label = this.t(free ? "dayFreeShort" : "dayWorkShort");
    const source = this._workdayEntity ? ` · ${this._name(this._workdayEntity)}` : ` · ${this.t("workdayMonFri")}`;
    el.hidden = false;
    el.className = `daypill ${free ? "free" : ""}`;
    el.innerHTML = `${icon}<span>${esc(label)}</span>`;
    el.title = `${this.t(free ? "freeToday" : "workdayToday")}${source}`;
  }

  /** Things that need attention (a device offline, a low battery, a cold radiator ...), above the device list. */
  _updateAlerts() {
    const el = this._root.querySelector(".alerts");
    const list = this._problems || [];
    el.hidden = this._view !== "main" || !list.length;
    if (el.hidden) return;
    const sig = JSON.stringify(list.map((p) => [p.entity_id, p.kind, p.text])) + this._lang;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = `<div class="ahead"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/></svg>${esc(this.t("prTitle"))}<small>${list.length}</small></div>
      ${list.map((p) => `<div class="arow">${esc(p.text || `${this._name(p.entity_id)}: ${p.kind}`)}</div>`).join("")}`;
  }

  _updateMode() {
    this._updateCounts();
    this._updateDay();
    const el = this._root.querySelector(".modepill");
    // Summer and winter exclude each other; vacation mode can be on top of either.
    const kind = this._summer ? "summer" : "winter";
    const label = this.t(kind === "summer" ? "modeSummer" : "modeWinter");
    const also = (this._vacation ? ` + ${this.t("modeVacation")}` : "") + (this._away && !this._vacation ? ` + ${this.t("modeAway")}` : "");
    const source = kind === "summer" && this._summerEntity ? ` · ${this.t("summerFollows")}: ${this._name(this._summerEntity)}` : "";
    const sig = `${kind}|${this._vacation}|${this._away}|${also}|${source}|${this._lang}`;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    const icon = {
      winter: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.6 4.6 12 6.8l2.4-2.2M9.6 19.4 12 17.2l2.4 2.2M4.2 10.4l3.2-.4-.8-3.1M19.8 13.6l-3.2.4.8 3.1M4.2 13.6l3.2.4-.8 3.1M19.8 10.4l-3.2-.4.8-3.1"/></svg>',
      summer: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9"/></svg>',
    }[kind];
    el.className = `modepill ${kind === "summer" ? "summer" : this._vacation || this._away ? "vacation" : "winter"}`;
    el.innerHTML = `${icon}<span>${esc(label + also)}</span>`;
    el.title = `${this.t("modeLabel")}: ${label}${also}${source}`;
  }

  /** Highlight the header button of the current view; the title leads back from settings and log. */
  _markHeader() {
    const R = this._root;
    R.querySelector(".gear").classList.toggle("on", this._view === "settings");
    R.querySelector(".logbtn").classList.toggle("on", this._view === "log");
    R.querySelector("h1").style.cursor = this._view === "main" ? "default" : "pointer";
    if (this._view !== "main") { R.querySelector(".bar")._html = null; R.querySelector(".grid")._html = null; } // another view writes there
    this._updateAlerts();
  }

  /** Back to the overview; asks first if there are unsaved changes in the settings. Returns false if the user stays. */
  _goMain() {
    if (this._view === "settings" && this._isDirty() && !window.confirm(this.t("discard"))) return false;
    this._view = "main";
    this._render();
    return true;
  }

  /** "gas", "heatpump" or "other": the kind of heat generator (the draft while the settings are open): the heating texts follow it. */
  _generator() {
    const c = this._view === "settings" && this._draft ? this._draft : this._config;
    return (c && c.heating_type) || "gas";
  }

  t(k) {
    const g = this._generator();
    const own = I18N[this._lang] || {};
    if (g !== "gas" && own[`${k}@${g}`] !== undefined) return own[`${k}@${g}`];
    if (own[k] !== undefined) return own[k]; // a translation of the language comes before another language's variant
    if (g !== "gas" && I18N.en[`${k}@${g}`] !== undefined) return I18N.en[`${k}@${g}`];
    return I18N.en[k] ?? k;
  }

  async _init() {
    const token = this._initToken = (this._initToken || 0) + 1; // a second start (panel put back) replaces this one
    await this._loadConfig();
    if (this._gone || token !== this._initToken) return;
    clearInterval(this._historyTimer);
    this._loadHistory();
    this._historyTimer = setInterval(() => this._loadHistory(), 5 * 60 * 1000);
    try {
      this._unsub = await this._hass.connection.subscribeMessage((snap) => {
        this._managed = Object.fromEntries(snap.devices.map((s) => [s.entity_id, s]));
        this._vacation = !!snap.vacation;
        this._away = !!snap.away;
        this._problems = snap.problems || [];
        this._summer = !!snap.summer;
        this._summerEntity = snap.summer_entity || "";
        this._summerControllable = snap.summer_controllable !== false;
        this._covers = snap.covers || [];
        this._workday = snap.workday;
        this._winTotal = snap.windows_total || 0;
        this._winOpen = snap.windows_open || [];
        this._winTilted = snap.windows_tilted || [];
        this._covOpen = snap.covers_open || [];
        this._covClosed = snap.covers_closed || [];
        this._workdayEntity = snap.workday_entity || "";
        this._vacationEntity = snap.vacation_entity || "";
        this._vacationControllable = snap.vacation_controllable !== false;
        this._render();
      }, { type: "climate_assistant/subscribe_state" });
      if ((this._gone || token !== this._initToken) && this._unsub) { this._unsub(); this._unsub = null; }
    } catch (e) { /* panel still works from plain states */ }
    try {
      this._unsubLog = await this._hass.connection.subscribeMessage((msg) => {
        this._log = msg.history ? msg.entries : [...(this._log || []), ...msg.entries].slice(-500);
        if (this._view === "log") this._renderLogRows();
      }, { type: "climate_assistant/subscribe_log" });
      if ((this._gone || token !== this._initToken) && this._unsubLog) { this._unsubLog(); this._unsubLog = null; }
    } catch (e) { /* log view stays empty */ }
  }

  async _loadConfig() {
    try {
      this._config = await this._hass.callWS({ type: "climate_assistant/get_config" });
      this._configError = false;
    } catch (e) { // never show an empty configuration (saving it would wipe the real one): say so and offer a retry
      this._config = null;
      this._configError = true;
      const gear = this._root.querySelector(".gear");
      if (gear) gear.hidden = true;
      const grid = this._root.querySelector(".grid");
      if (grid) this._setHtml(grid, `<div class="empty">${esc(this.t("configError"))}<br><button class="chip" data-act="reload-config">${esc(this.t("retryBtn"))}</button></div>`);
      return;
    }
    this._render();
  }

  _name(id) {
    const s = this._hass.states[id];
    return String((s && s.attributes.friendly_name) || id);
  }

  /** Name for the card title: without the word "TRV" (it only repeats what every card already is). */
  _title(id) {
    const name = this._name(id);
    const title = name.replace(/\btrv\b/gi, "").replace(/\s{2,}/g, " ").replace(/^[\s\-–:·,]+|[\s\-–:·,]+$/g, "");
    return title || name;
  }

  _entities() {
    if (!this._config) return [];
    return this._config.entities.map((id) => this._hass.states[id]).filter(Boolean)
      .sort((a, b) => this._name(a.entity_id).localeCompare(this._name(b.entity_id)));
  }

  // ------------------------------------------------------------------ main view
  _render() {
    if (!this._hass || !this._config) return;
    const R = this._root;
    R.querySelector(".gear").hidden = !(this._hass.user && this._hass.user.is_admin);
    R.querySelector(".gear").title = this.t("settings");
    R.querySelector(".logbtn").title = this.t("log");
    this._markHeader();
    R.querySelector("h1 span").textContent = this.t("title");
    this._updateMode();
    this._updateAlerts();
    if (this._view !== "main") return; // settings and log re-render themselves on demand
    // Don't clobber an open <select> while the user is interacting with it.
    if (R.activeElement && R.activeElement.tagName === "SELECT") return;
    const all = this._entities();
    const f = this._filter || (this._filter = this._loadFilter());
    this._renderFilters(all);
    const active = this._filterActive();
    const list = all.filter((s) => this._matches(s, f));
    this._visibleIds = active ? list.map((s) => s.entity_id) : null; // bulk actions follow the filter
    const profiles = this._config.profiles || {};
    const unit = this._hass.config.unit_system.temperature;
    const avgOf = (items) => {
      const cur = items.map((s) => (this._managed[s.entity_id] || {}).current ?? s.attributes.current_temperature)
        .filter((v) => typeof v === "number");
      return cur.length ? (cur.reduce((a, b) => a + b, 0) / cur.length).toFixed(1) : "–";
    };
    const heatingOf = (items) => items.filter((s) => s.attributes.hvac_action === "heating").length;
    R.querySelector(".bar").classList.toggle("summerdim", !!this._summer);
    this._setHtml(R.querySelector(".bar"), list.length ? `
      <div class="bulkwrap">
        <button class="chip bulkbtn ${this._bulkOpen ? "on" : ""}" data-bulk-toggle="1" aria-haspopup="menu" aria-expanded="${this._bulkOpen ? "true" : "false"}" title="${this.t("bulkAll")}">
          <span>${active ? `${this.t("bulkFiltered")} (${list.length})…` : this.t("bulkAll")}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        ${this._bulkOpen ? `<div class="bulkmenu" role="menu">
          <div class="bulkhd">${this.t("bulkProfiles")}</div>
          ${["comfort", "eco", "away"].map((p) => `<button class="bi" role="menuitem" data-bulk-pick="profile:${p}"><span>${this.t(p)}</span><b>${profiles[p] ?? "?"}${unit}</b></button>`).join("")}
          <div class="bulkhd">${this.t("bulkModes")}</div>
          ${list.some((s) => !this._mustStayOn(s)) ? `<button class="bi" role="menuitem" data-bulk-pick="mode:off"><span>${this.t("off")}</span></button>` : ""}
          <button class="bi" role="menuitem" data-bulk-pick="mode:heat"><span>${this.t("heat")}</span></button>
        </div>` : ""}
      </div>
      ${Object.values(this._config.heating || {}).some(Boolean) && this._hass.user && this._hass.user.is_admin ? `<button class="chip" data-act="heating"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>${this.t("heatingTitle")}</button>` : ""}
      ${Object.values(this._managed || {}).some((x) => x && (x.humidity != null || x.co2 != null || x.voc != null)) ? `<button class="chip" data-act="air">💧 ${this.t("airTitle")}</button>` : ""}
      <span class="summary">${this._outdoorChip()}${this._spark()}<span>Ø ${avgOf(list)}${unit} · ${heatingOf(list)} ${this.t("active")}</span></span>` : "");
    const grid = R.querySelector(".grid");
    if (!list.length) {
      const shutters = this._coversSection();
      this._setHtml(grid, `${shutters && all.length ? "" : `<div class="empty">${this.t(all.length ? "noMatch" : "empty")}</div>`}${shutters}${this._observedSection()}`); // a search that only finds shutters needs no "no devices" message
      return;
    }
    const groups = this._floorGroups(list.map((s) => s.entity_id));
    const showHd = groups.some((g) => g.key !== "__none");
    this._setHtml(grid, `<div class="floorwrap">${groups.map((g) => {
      const items = g.ids.map((id) => this._hass.states[id]);
      return `<section class="floor">${showHd ? `<h3 class="floorhd"><span>${esc(g.name)}</span><small>${items.length}</small></h3>` : ""}
        ${(() => {
          const areaGroups = this._areaGroups(g.ids);
          const showAreas = areaGroups.some((x) => x.id !== "__none");
          return `<div class="areas">${areaGroups.map((x) => `<div class="area-block">${showAreas ? `<h4 class="areahd"><span>${esc(x.name)}</span>${this._windowChip(x.ids)}</h4>` : ""}
            <div class="cards">${x.ids.map((id) => this._card(this._hass.states[id], unit, !showAreas)).join("")}</div></div>`).join("")}</div>`;
        })()}</section>`;
    }).join("")}</div>${this._coversSection()}${this._observedSection()}`);
  }

  /** Rooms without a controlled radiator (e.g. the laundry cellar): a temperature sensor is all there is, so they are only shown and watched. */
  _observedSection() {
    const ids = ((this._config || {}).observed_sensors || []).filter((x) => this._hass.states[x]);
    if (!ids.length) return "";
    const unit = this._hass.config.unit_system.temperature;
    const items = ids.map((id) => {
      const st = this._hass.states[id], v = parseFloat(st.state);
      if (Number.isNaN(v)) return `<div class="obs"><b>${esc(this._name(id))}</b><span>–</span></div>`;
      const c = unit === "°F" ? (v - 32) * 5 / 9 : v;
      const cold = c < 10; // below 10 °C: mould and frost risk in a room nobody heats
      return `<div class="obs${cold ? " cold" : ""}" ${cold ? `title="${esc(this.t("obsCold"))}"` : ""}><b>${esc(this._name(id))}</b><span style="color:${this._tempColor(v, [16, 19.5, 23, 26])}">${v.toFixed(1)}${esc(unit)}</span>${cold ? `<small>${this.t("obsColdShort")}</small>` : ""}</div>`;
    }).join("");
    return `<div class="floorwrap"><section class="floor"><h3 class="floorhd"><span>${this.t("obsSection")}</span><small>${ids.length}</small></h3><div class="obsrow">${items}</div></section></div>`;
  }

  /** Name of a shutter on its card: no "Rollo" in front (the card says it is a shutter) and no doubled name ("Rollo Esszimmer Rollo Esszimmer"). */
  _coverTitle(id) {
    let name = this._name(id).trim();
    const half = name.length % 2 === 1 ? name.slice(0, (name.length - 1) / 2) : "";
    if (half && name === `${half} ${half}`) name = half; // exactly twice the same text
    const short = name.replace(/^(rollos?|roll{1,2}[aä]den|jalousien?|shutters?)\s+/i, "").trim();
    return short || name;
  }

  /** A small window whose shutter slats come down from the top: the more closed, the more slats. */
  _shutterGraphic(pos) {
    const known = typeof pos === "number";
    const h = known ? Math.round((100 - Math.max(0, Math.min(100, pos))) / 100 * 50) : 0; // height of the closed part (window pane: 50 px)
    let slats = "";
    for (let y = 12; y < 6 + h - 2; y += 6) slats += `<path d="M6 ${y}H50" class="gl"/>`;
    return `<svg viewBox="0 0 56 64" width="56" height="64" aria-hidden="true">
      <rect x="1" y="1" width="54" height="62" rx="9" class="gf"/>
      <rect x="6" y="6" width="44" height="50" rx="4" class="gp"/>
      ${known && h > 0 ? `<rect x="6" y="6" width="44" height="${h}" rx="3" class="gs"/>${slats}<rect x="6" y="${6 + h - 3}" width="44" height="3" rx="1.5" class="gr"/>` : ""}
      ${known ? "" : `<text x="28" y="37" text-anchor="middle" class="gq">?</text>`}
    </svg>`;
  }

  /** The automatically controlled shutters: position, what the automation is doing and open/close buttons. */
  _coversSection() {
    const f = this._filter || (this._filter = this._loadFilter());
    const covers = (this._covers || []).filter((c) => this._hass.states[c.entity_id] && this._coverMatches(c.entity_id, f)); // the search and floor filters apply to the shutters, too
    if (!covers.length) return "";
    const order = this._floorGroups(covers.map((c) => c.entity_id)).flatMap((g) => g.ids);
    const byId = Object.fromEntries(covers.map((c) => [c.entity_id, c]));
    const badge = { shaded: "cvShaded", vent: "cvVent", manual: "cvManual" };
    return `<div class="floorwrap"><section class="floor"><h3 class="floorhd"><span>${this.t("cvTitle")}</span><small>${covers.length}</small>
      ${this._workday === undefined ? "" : `<small>${this.t(this._workday ? "workdayToday" : "freeToday")}</small>`}</h3>
      <div class="cards">${order.map((id) => {
        const c = byId[id], pos = c.position, l = this._loc(id);
        const hasPos = typeof pos === "number";
        const closed = hasPos && Math.round(pos) === 0;
        const times = [c.open_at ? "↑ " + esc(c.open_at) : "", c.sunset_position != null ? "☾ " + Math.round(c.sunset_position) + " %" : "", c.close_at ? "↓ " + esc(c.close_at) : ""].filter(Boolean);
        const noPlan = c.daily !== false && !c.open_at && !c.close_at; // no schedule and no default times: it never opens or closes by the clock
        const stop = ((this._hass.states[id].attributes || {}).supported_features ?? 8) & 8;
        const ico = (d, w = 2.4) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
        const btn = (act, label, inner) => `<button class="rbtn" data-cover="${act}" data-id="${esc(id)}" title="${this.t(label)}" aria-label="${this.t(label)}">${inner}</button>`;
        return `<div class="ccard ${c.mode ? "m-" + c.mode : ""}" data-id="${esc(id)}">
          <div class="cgfx">${this._shutterGraphic(pos)}</div>
          <div class="cmain">
            <div class="chead"><h2 title="${esc(this._name(id))}">${esc(this._coverTitle(id))}</h2></div>
            ${l.areaName && !this._coverTitle(id).toLowerCase().includes(l.areaName.toLowerCase()) ? `<div class="area">${esc(l.areaName)}</div>` : ""}
            <div class="cposrow"><div class="cpos">${hasPos ? Math.round(pos) + " %" : "–"}<small> ${this.t(closed ? "cvStateClosed" : "cvStateOpen")}</small></div>${c.mode && badge[c.mode] ? `<span class="badge ${esc(c.mode)}">${this.t(badge[c.mode])}</span>` : ""}</div>
          </div>
          <div class="cfoot"><span class="ctimes">${times.join(" · ")}${noPlan ? `<span class="noplan" title="${esc(this.t("cvNoPlanHint"))}">${times.length ? " · " : ""}${this.t("cvNoPlan")}</span>` : ""}</span>
            <span class="cbtns">${btn("open_cover", "cvOpen", ico("M6 15l6-6 6 6"))}${stop ? btn("stop_cover", "cvStop", `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>`) : ""}${btn("close_cover", "cvClose", ico("M6 9l6 6 6-6"))}</span></div></div>`;
      }).join("")}</div></section></div>`;
  }

  // ---------------------------------------------------------- floors and filter
  /** Area and floor of an entity from Home Assistant's registries (entity area, else device area). */
  _loc(id) {
    const h = this._hass;
    const ent = (h.entities || {})[id];
    let areaId = ent && ent.area_id;
    if (!areaId && ent && ent.device_id) areaId = ((h.devices || {})[ent.device_id] || {}).area_id;
    const area = areaId ? (h.areas || {})[areaId] : null;
    const floor = area && area.floor_id ? (h.floors || {})[area.floor_id] : null;
    return {
      areaId: areaId || "", areaName: (area && area.name) || "",
      floorId: floor ? (floor.floor_id || area.floor_id) : "", floorName: (floor && floor.name) || "",
      level: floor && typeof floor.level === "number" ? floor.level : null,
    };
  }

  /** Group entity ids by floor (by level, then name; "no floor" last), rooms sorted inside a floor. */
  _floorGroups(ids) {
    const groups = new Map();
    for (const id of ids) {
      const l = this._loc(id);
      const key = l.floorId || "__none";
      if (!groups.has(key)) groups.set(key, { key, name: l.floorName || this.t("noFloor"), level: l.level, ids: [] });
      groups.get(key).ids.push(id);
    }
    const out = [...groups.values()];
    out.sort((a, b) => ((a.key === "__none") - (b.key === "__none")) || ((a.level ?? 1e9) - (b.level ?? 1e9)) || a.name.localeCompare(b.name));
    for (const g of out) {
      g.ids.sort((a, b) => this._loc(a).areaName.localeCompare(this._loc(b).areaName) || this._name(a).localeCompare(this._name(b)));
    }
    return out;
  }

  /** Group entity ids by area (by name; "no area" last). */
  _areaGroups(ids) {
    const groups = new Map();
    for (const id of ids) {
      const l = this._loc(id);
      const key = l.areaId || "__none";
      if (!groups.has(key)) groups.set(key, { id: key, name: l.areaName || this.t("noArea"), ids: [] });
      groups.get(key).ids.push(id);
    }
    return [...groups.values()].sort((a, b) => ((a.id === "__none") - (b.id === "__none")) || a.name.localeCompare(b.name));
  }

  /** One chip per room: window icon plus "n open" or "closed"; the tooltip lists every contact. */
  _windowChip(ids) {
    const sensors = [...new Set(ids.flatMap((id) => (this._managed[id] || {}).window_sensors || []))];
    if (!sensors.length) return "";
    const states = sensors.map((sid) => (this._hass.states[sid] || {}).state);
    const tilted = sensors.filter((sid) => (this._winTilted || []).includes(sid)).length;
    const open = sensors.filter((sid, i) => states[i] === "on" && !(this._winTilted || []).includes(sid)).length;
    const title = sensors.map((sid, i) => `${this._name(sid)}: ${(this._winTilted || []).includes(sid) ? this.t("winTilted") : states[i] === "on" ? this.t("contactOpen") : states[i] === "off" ? this.t("contactClosed") : this.t("unavailable")}`).join("\n");
    const icon = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/></svg>`;
    const text = [open ? `${open} ${this.t("contactOpen")}` : "", tilted ? `${tilted} ${this.t("winTilted")}` : ""].filter(Boolean).join(" · ") || this.t("contactClosed");
    return `<span class="contact ${open ? "open" : tilted ? "tilted" : "closed"}" title="${esc(title)}">${icon}${text}</span>`;
  }

  _loadFilter() {
    const base = { floors: [], area: "", status: "", type: "", text: "" };
    try { return { ...base, ...JSON.parse(localStorage.getItem("climate_assistant_filter") || "{}"), text: "" }; } catch (e) { return base; }
  }

  _saveFilter() {
    try { localStorage.setItem("climate_assistant_filter", JSON.stringify({ floors: this._filter.floors, area: this._filter.area, status: this._filter.status })); } catch (e) { /* ignore */ }
  }

  _filterActive() {
    const f = this._filter || {};
    return !!((f.floors && f.floors.length) || f.area || f.status || f.type || (f.text || "").trim());
  }

  _coverMatches(id, f) {
    const l = this._loc(id);
    if (f.floors.length && !f.floors.includes(l.floorId || "__none")) return false;
    if (f.area && l.areaId !== f.area) return false;
    if (f.status || f.type) return false; // the statuses (heating, window open ...) and the device types are about thermostats
    const q = (f.text || "").trim().toLowerCase();
    return !q || `${this._name(id)} ${this._coverTitle(id)} ${l.areaName} ${l.floorName} ${id}`.toLowerCase().includes(q);
  }

  _matches(s, f) {
    const id = s.entity_id;
    const m = this._managed[id] || {};
    const l = this._loc(id);
    if (f.floors.length && !f.floors.includes(l.floorId || "__none")) return false;
    if (f.area && l.areaId !== f.area) return false;
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const statuses = {
      heating: s.attributes.hvac_action === "heating", window: m.window_open === true, paused: !!m.paused,
      plan_active: m.plan_active === true, plan_inactive: m.plan_active === false, unavailable,
    };
    if (f.status && !statuses[f.status]) return false;
    if (f.type && (m.device_type || "radiator") !== f.type) return false;
    const q = (f.text || "").trim().toLowerCase();
    if (q && !`${this._name(id)} ${l.areaName} ${l.floorName} ${id}`.toLowerCase().includes(q)) return false;
    return true;
  }

  _renderFilters(all) {
    const R = this._root;
    const box = R.querySelector(".filters");
    if (!all.length) { box.innerHTML = ""; this._filterSig = ""; return; }
    const f = this._filter;
    const groups = this._floorGroups(all.map((s) => s.entity_id));
    const hasFloors = groups.some((g) => g.key !== "__none");
    f.floors = f.floors.filter((k) => groups.some((g) => g.key === k)); // forget floors that no longer exist
    const areaMap = new Map();
    for (const s of all) {
      const l = this._loc(s.entity_id);
      if (!l.areaId || (f.floors.length && !f.floors.includes(l.floorId || "__none"))) continue;
      areaMap.set(l.areaId, l.areaName);
    }
    if (f.area && !areaMap.has(f.area)) f.area = "";
    const areas = [...areaMap].sort((a, b) => a[1].localeCompare(b[1]));
    const extra = !!(this._filterOpen || f.area || f.status || f.type);
    const sig = JSON.stringify([groups.map((g) => [g.key, g.name, g.ids.length]), areas, f.floors, f.area, f.status, f.type, this._lang, extra]);
    if (sig === this._filterSig) return;
    if (box.contains(R.activeElement)) return; // keep focus while typing
    this._filterSig = sig;
    const statuses = [["heating", "stHeating"], ["window", "stWindow"], ["paused", "stPaused"], ["plan_active", "stPlanActive"],
      ["plan_inactive", "stPlanInactive"], ["unavailable", "stUnavailable"]];
    box.innerHTML = `
      <div class="frow">
        ${hasFloors ? `<button class="chip ${f.floors.length ? "" : "on"}" data-ffloor="">${this.t("allShort")}</button>
          ${groups.map((g) => `<button class="chip ${f.floors.includes(g.key) ? "on" : ""}" data-ffloor="${esc(g.key)}">${esc(g.name)}</button>`).join("")}` : ""}
        <input type="text" data-ftext placeholder="${this.t("searchDevices")}" value="${esc(f.text)}">
        <button class="chip ${extra ? "on" : ""}" data-ftoggle><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M3 5h18l-7 8.2V19l-4-2v-3.8z"/></svg> ${this.t("filterBtn")}</button>
        <button class="chip" data-freset title="${this.t("resetFilter")}" ${this._filterActive() ? "" : "hidden"}>↺</button>
      </div>
      ${extra ? `<div class="frow">
        ${areas.length ? `<select data-fsel="area"><option value="">${this.t("allAreas")}</option>
          ${areas.map(([id, name]) => `<option value="${esc(id)}" ${f.area === id ? "selected" : ""}>${esc(name)}</option>`).join("")}</select>` : ""}
        <select data-fsel="type"><option value="">${this.t("typeAll")}</option>
          <option value="radiator" ${f.type === "radiator" ? "selected" : ""}>${this.t("typeRadiators")}</option><option value="ac" ${f.type === "ac" ? "selected" : ""}>${this.t("typeAcs")}</option></select>
        <select data-fsel="status"><option value="">${this.t("statusAll")}</option>
          ${statuses.map(([k, l]) => `<option value="${k}" ${f.status === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select>
      </div>` : ""}`;
  }

  _card(s, unit, showArea = true) {
    const a = s.attributes;
    const m = this._managed[s.entity_id] || {};
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const step = unit === "°F" ? 1 : 0.5; // the buttons always move in half degrees (a device with 0.1 steps would need many clicks)
    const target = m.target ?? a.temperature;
    const mode = m.mode ?? s.state;
    // while a window is open the device holds the window temperature (or is off); the wish comes back afterwards
    const holding = !!m.paused && !this._summer && mode !== "off";
    const modes = a.hvac_modes || [];
    const action = a.hvac_action;
    const presets = a.preset_modes || [];
    const id = s.entity_id;
    const current = m.current ?? a.current_temperature;
    const num = (v) => (typeof v === "number" ? v.toFixed(1) : "–");
    const fmt = (v) => (typeof v === "number" ? `${v.toFixed(1)}${unit}` : "–");
    // icon + percentage in the card's top right corner
    const valveIcon = `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M6 3h2v18H6zm5 0h2v18h-2zm5 0h2v18h-2z"/><path d="M2 8h3v8H2zm17 0h3v8h-3z"/></svg>`;
    const batteryIcon = (pct) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2.5" y="7" width="17" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="20.5" y="10" width="1.6" height="4" rx=".6" fill="currentColor"/><rect x="4.2" y="8.7" width="${Math.max(0, Math.min(100, pct)) * 0.136}" height="6.6" rx="1" fill="currentColor"/></svg>`;
    const isAc = m.device_type === "ac";
    const typeIcon = isAc
      ? `<span class="mini typ ac" title="${esc(this.t("typeAc"))}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M4.9 7l14.2 10M19.1 7 4.9 17"/></svg>${this.t("typeAc")}</span>`
      : `<span class="mini typ" title="${esc(this.t("typeRadiator"))}"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 4h2v16H6zm5 0h2v16h-2zm5 0h2v16h-2z"/></svg></span>`;
    const badges = [
      m.device_type ? typeIcon : "",
      m.ac_hold ? `<span class="mini typ" title="${esc(this.t("acHoldTitle"))}">❄ ${this.t("acHoldBadge")}</span>` : "",
      m.device_type === "ac" && m.run_today ? `<span class="mini typ" title="${esc(this.t("acRunTitle"))}">⏱ ${(m.run_today / 60).toFixed(1)} h</span>` : "",
      m.unreachable ? `<span class="mini lowbat" title="${esc(this.t("noAnswerTitle"))}">⚠ ${this.t("noAnswer")}</span>` : "",
      m.humidity != null ? `<span class="mini hum ${m.humidity >= 70 ? "high" : ""}" title="${esc(this.t("humTitle").replace("{h}", Math.round(m.humidity)).replace("{d}", m.dew_point ?? "–"))}${m.humidity >= 70 ? " · " + esc(this.t("humHigh")) : ""}">💧 ${Math.round(m.humidity)} %${m.hum_boost ? ` <b title="${esc(this.t("humBoostBadge"))}">+1</b>` : ""}</span>` : "",
      m.co2 != null ? `<span class="mini co2 ${esc(m.co2_level || "")}" title="${esc(this.t("co2Title").replace("{v}", m.co2).replace("{l}", this.t({ good: "co2Good", mid: "co2Mid", bad: "co2Bad" }[m.co2_level] || "co2Good")))}">CO₂ ${m.co2}</span>` : "",
      m.voc != null ? `<span class="mini voc" title="${esc(this.t("vocTitle").replace("{v}", m.voc).replace("{u}", m.voc_unit || ""))}">VOC ${m.voc}</span>` : "",
      m.vent_hint ? `<span class="mini vent" title="${esc(this.t(m.vent_reason === "co2" ? "ventCo2Title" : "ventHintTitle"))}">🌬 ${this.t("ventHint")}</span>` : "",
      m.valve != null ? `<span class="mini vt ${m.valve > 0 ? "on" : ""}" title="${this.t("valve")}: ${Math.round(m.valve)} %">${valveIcon}${Math.round(m.valve)} %</span>` : "",
      m.battery != null ? `<span class="mini bat ${m.battery_low ? "low" : ""}" title="${this.t("battery")}: ${Math.round(m.battery)} %">${batteryIcon(m.battery)}${Math.round(m.battery)} %</span>`
        : m.battery_low != null ? `<span class="mini bat ${m.battery_low ? "low" : ""}" title="${this.t("battery")}">${batteryIcon(m.battery_low ? 12 : 100)}${this.t(m.battery_low ? "batteryLow" : "ok")}</span>` : "",
    ].join("");
    this._expanded = this._expanded || this._loadExpanded();
    const expanded = this._expanded.has(id);
    const cardCls = (this._summer ? "summer " : "") + (unavailable ? "unavailable" : m.paused ? "" : action === "heating" ? "heating" : action === "cooling" ? "cooling" : "");
    const badge = unavailable ? `<span class="badge">${this.t("unavailable")}</span>`
      : this._summer ? `<span class="badge summer">☀ ${this.t("summerBadge")}</span>`
      // the room header already shows an open window, so the card only says that the device is paused
      : m.paused ? `<span class="badge warn">${this.t(m.window_open && showArea ? "windowOpen" : "windowPaused")}</span>`
      : action && action !== "off" ? `<span class="badge ${esc(action)}">${esc(this.t(action))}</span>` : "";
    return `
      <div class="card ${cardCls}" data-id="${id}" data-step="${step}">
        <div class="chead"><h2 title="${esc(this._name(id))}">${esc(this._title(id))}</h2>
          <div class="badges">${badges}<button class="exp ${expanded ? "on" : ""}" data-expand="${esc(id)}" aria-expanded="${expanded ? "true" : "false"}" aria-label="${this.t("more")}" title="${this.t("more")}">${expanded ? "▴" : "▾"}</button></div></div>
        ${showArea && this._loc(id).areaName ? `<div class="area">${esc(this._loc(id).areaName)}</div>` : ""}
        <div class="main">
          <div class="currow"><span class="cur">${num(current)}</span>
            <span class="side"><span class="curl">${this.t("current")}</span><span class="unit">${unit}</span></span></div>
          <div class="setpoint ${holding ? "holding" : ""}" ${holding ? `title="${esc(this.t("holdTitle").replace("{temp}", fmt(target)))}"` : ""}>
            <button class="round" aria-label="−" data-step-dir="-1" ${unavailable || target == null || holding ? "disabled" : ""}>−</button>
            <div class="mid"><div class="lbl">${this.t("target")}</div>
              <div class="val">${holding ? (typeof m.window_target === "number" ? fmt(m.window_target) : this.t("off")) : fmt(this._pendingTarget(id, target))}</div></div>
            <button class="round" aria-label="+" data-step-dir="1" ${unavailable || target == null || holding ? "disabled" : ""}>+</button>
          </div>
        </div>
        <div class="row3">
          <div class="modes">
            ${modes.filter((x) => !(x === "off" && this._mustStayOn(s))).map((x) => {
              // the button of the running mode names the plan: the active one, else the assigned one (dashed: outside its time windows)
              const planOn = mode === x && (x === "heat" || isAc), act = m.active_plans || [], own = m.schedules || [];
              const label = !planOn ? this.t(x) : act.length ? esc(act.join(" + ")) : own.length ? esc(own.join(" + ")) : this.t("noHeatPlan");
              const idle = planOn && !act.length && own.length;
              const tip = !planOn ? "" : `title="${esc(idle ? this.t("planOutside") : act.length ? this.t(x) : this.t("noHeatPlan"))}"`;
              return `<button class="chip ${x === "cool" ? "cool" : ""} ${mode === x ? "on" : ""} ${idle ? "idleplan" : ""}" data-mode="${x}" ${unavailable ? "disabled" : ""} ${tip}>${label}</button>`;
            }).join("")}
          </div>
          ${badge}
        </div>
        ${expanded ? `<div class="more">
          ${presets.length ? `<select data-preset ${unavailable ? "disabled" : ""}>
            ${presets.map((p) => `<option value="${esc(p)}" ${a.preset_mode === p ? "selected" : ""}>${this.t("preset")}: ${esc(p)}</option>`).join("")}
          </select>` : ""}
          ${(m.ext_temp != null || m.plan_active != null || this._vacation) ? `<div class="info">
            ${m.ext_temp != null ? `<span>${this.t("extSensor")}: ${fmt(m.ext_temp)}</span>` : ""}
            ${this._vacation ? `<span>${this.t("vacationOn")}</span>` : m.plan_active != null ? `<span>${this.t(m.plan_active ? "planActive" : "planInactive")}${(m.schedules || []).length ? " · " + esc(m.schedules.join(", ")) : ""}</span>` : ""}
          </div>` : ""}
          ${this._deviceChart(id)}
          ${this._deviceDetails(id, m)}
        </div>` : ""}
      </div>`;
  }

  /** List of the other entities of the thermostat's device (battery, valve, signal, settings...). */
  _deviceDetails(id, m) {
    const states = (m.device_entities || []).map((e) => this._hass.states[e]).filter(Boolean);
    if (!states.length) return "";
    const base = this._name(id).toLowerCase();
    const order = { sensor: 1, binary_sensor: 2, number: 3, select: 4, switch: 5 };
    const rank = (st) => (st.attributes.device_class === "battery" ? -2 : st.entity_id === m.valve_source ? -1 : 0);
    const label = (st) => {
      const n = (st.attributes.friendly_name || st.entity_id);
      return n.toLowerCase().startsWith(base) && n.length > base.length ? n.slice(base.length).trim().replace(/^./, (c) => c.toUpperCase()) : n;
    };
    const value = (st) => {
      const v = st.state;
      if (v === "unavailable" || v === "unknown") return this.t("unavailable");
      if (st.entity_id.startsWith("binary_sensor.") && st.attributes.device_class === "battery") return this.t(v === "on" ? "batteryLow" : "ok");
      if (v === "on" || v === "off") return this.t(v === "on" ? "stateOn" : "stateOff");
      const num = Number(v);
      const text = v !== "" && !Number.isNaN(num) ? String(Math.round(num * 10) / 10) : v;
      return st.attributes.unit_of_measurement ? `${text} ${st.attributes.unit_of_measurement}` : text;
    };
    states.sort((a, b) => rank(a) - rank(b) || (order[a.entity_id.split(".")[0]] || 9) - (order[b.entity_id.split(".")[0]] || 9)
      || label(a).localeCompare(label(b)));
    return `<div class="dd"><div class="ddtitle">${this.t("deviceData")} · ${states.length}</div>
      <div class="ddrows">${states.map((st) => `<button class="ddrow ${st.attributes.device_class === "battery" && m.battery_low ? "low" : ""}" data-more="${esc(st.entity_id)}" title="${esc(st.entity_id)}">
        <span class="k">${esc(label(st))}</span><span class="v">${esc(value(st))}</span></button>`).join("")}</div></div>`;
  }

  // --------------------------------------------------------------------- log
  _openLog() {
    this._view = "log";
    this._logFilter = this._logFilter || { device: "", category: "", text: "" };
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    const ids = [...(this._config.entities || []), ...Object.keys(this._config.covers || {})].sort((a, b) => this._name(a).localeCompare(this._name(b)));
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("log")}</span>`;
    this._markHeader();
    R.querySelector(".grid").innerHTML = `<div class="logwrap">
      <div class="logfilters">
        <select data-logfilter="device"><option value="">${this.t("allDevices")}</option>
          <option value="__global" ${this._logFilter.device === "__global" ? "selected" : ""}>${this.t("globalLog")}</option>
          ${this._floorGroups(ids).map((g, _i, all) => {
            const opts = g.ids.map((id) => `<option value="${esc(id)}" ${this._logFilter.device === id ? "selected" : ""}>${esc(this._name(id))}</option>`).join("");
            return all.length > 1 || g.key !== "__none" ? `<optgroup label="${esc(g.name)}">${opts}</optgroup>` : opts;
          }).join("")}</select>
        <select data-logfilter="category"><option value="">${this.t("allCategories")}</option>
          ${Object.entries(this.t("cat")).map(([k, v]) => `<option value="${k}" ${this._logFilter.category === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        <input type="text" data-logfilter="text" placeholder="${this.t("searchLog")}" value="${esc(this._logFilter.text)}">
        <span class="sub" style="margin:0"><span class="logcount"></span></span>
      </div><div class="logrows"></div></div>`;
    this._renderLogRows();
  }

  _logText(e) {
    const tpl = (this.t("logt") || {})[e.kind];
    if (!tpl) return e.msg;
    const d = e.data || {};
    return tpl.replace(/\{(\w+)\}/g, (_, k) => {
      let v = d[k];
      if (v === undefined || v === null) return "–";
      if (k === "sensor") return this._name(v);
      if (k === "source") return v === "manual" ? this.t("manual") : this._name(v);
      if (typeof v === "number" && !Number.isInteger(v)) return v.toFixed(1);
      if (k === "window") return { open: this._lang === "de" ? "offen" : "open", closed: this._lang === "de" ? "geschlossen" : "closed", unknown: this._lang === "de" ? "unbekannt" : "unknown" }[v] || v;
      if (typeof v === "boolean") return v ? (this._lang === "de" ? "ja" : "yes") : (this._lang === "de" ? "nein" : "no");
      if (["mode_set"].includes(e.kind) && k === "value") return this.t(v);
      return String(v);
    });
  }

  _renderLogRows() {
    const R = this._root;
    const box = R.querySelector(".logrows");
    if (!box) return;
    const f = this._logFilter;
    const q = f.text.trim().toLowerCase();
    const rows = (this._log || []).filter((e) => {
      if (f.device === "__global" ? e.entity_id : f.device && e.entity_id !== f.device) return false;
      if (f.category && e.category !== f.category) return false;
      if (q && !(`${this._logText(e)} ${e.msg} ${e.entity_id ? this._name(e.entity_id) : ""}`).toLowerCase().includes(q)) return false;
      return true;
    }).reverse();
    const today = new Date().toDateString();
    const fmt = (iso) => {
      const d = new Date(iso);
      const time = d.toLocaleTimeString(this._hass.language, { hour12: false });
      return d.toDateString() === today ? time : `${d.toLocaleDateString(this._hass.language, { day: "2-digit", month: "2-digit" })} ${time}`;
    };
    R.querySelector(".logcount").textContent = `${rows.length} ${this.t("entriesCount")}`;
    box.innerHTML = rows.length ? rows.map((e) => `<div class="logrow ${esc(e.category)}">
      <span class="t">${fmt(e.ts)}</span>
      <span class="d" title="${esc(e.entity_id || "")}">${e.entity_id ? esc(this._name(e.entity_id)) : this.t("globalLog")}</span>
      <span class="c">${esc((this.t("cat") || {})[e.category] || e.category)}</span>
      <span class="m">${esc(this._logText(e))}</span></div>`).join("") : `<div class="sub" style="padding:14px 0">${this.t("noEntries")}</div>`;
  }

  // ---------------------------------------------------------------- settings
  /** The editable copy of the saved configuration (also used again after saving, so ids and defaults are in sync). */
  _buildDraft() {
    this._draft = clone(this._config);
    this._normalizeDraft();
    this._orig = JSON.stringify(this._draft);
  }

  /** Bring a draft (also an imported backup) into the shape the editors rely on. */
  _normalizeDraft() {
    const d = this._draft;
    const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
    d.entities = (Array.isArray(d.entities) ? d.entities : []).filter((x) => typeof x === "string");
    d.presence_entities = (Array.isArray(d.presence_entities) ? d.presence_entities : []).filter((x) => typeof x === "string");
    d.observed_sensors = (Array.isArray(d.observed_sensors) ? d.observed_sensors : []).filter((x) => typeof x === "string");
    d.room_loads = obj(d.room_loads);
    for (const [id, dv] of Object.entries(obj(d.devices))) { // values an earlier version kept on the thermostat move to its room
      const old = ClimateAssistantPanel.LOAD_KEYS.filter((k) => dv && dv[k] !== undefined && dv[k] !== "");
      if (!old.length) continue;
      const key = this._loc(id).areaId || id, tgt = (d.room_loads[key] = obj(d.room_loads[key]));
      for (const k of old) { if (tgt[k] === undefined || tgt[k] === "") tgt[k] = dv[k]; dv[k] = ""; }
    }
    d.profiles = obj(d.profiles);
    if (!d.devices || typeof d.devices !== "object" || Array.isArray(d.devices)) d.devices = {};
    for (const [k, v] of Object.entries(d.devices)) d.devices[k] = obj(v);
    if (!Array.isArray(d.schedules)) d.schedules = [];
    d.schedules = d.schedules.filter((sc) => sc && typeof sc === "object").map((sc) => ({ ...sc, entities: Array.isArray(sc.entities) ? sc.entities : [], entries: (Array.isArray(sc.entries) ? sc.entries : []).filter((e) => e && typeof e === "object") }));
    for (const sc of d.schedules) { // an air conditioner plan of the first version (one mode, one set of windows) is one variant
      if (sc.kind === "ac" && !Array.isArray(sc.variants)) {
        sc.variants = [{ season: "", ac_mode: sc.ac_mode || "cool", ac_target: sc.ac_target ?? "", ac_off: sc.ac_off !== false, entries: sc.entries }];
        sc.entries = [];
        delete sc.ac_mode; delete sc.ac_target; delete sc.ac_off;
      }
      if (sc.kind === "ac") sc.variants = sc.variants.filter((v) => v && typeof v === "object").map((v) => ({ ...v, entries: Array.isArray(v.entries) ? v.entries : [], sensors: Array.isArray(v.sensors) ? v.sensors : [] }));
    }
    if (!d.covers || typeof d.covers !== "object" || Array.isArray(d.covers)) d.covers = {};
    for (const [k, v] of Object.entries(d.covers)) d.covers[k] = obj(v);
    if (!Array.isArray(d.ignored_contacts)) d.ignored_contacts = [];
    this._draft.devices = this._draft.devices || {};
    this._draft.plan = { target: 21, setback: 17, ...(this._draft.plan || {}) };
    // entries from the older slot-based format (single "time") become time windows
    this._draft.schedules = (this._draft.schedules || []).map((sc) => ({
      ...sc, entries: (sc.entries || []).map((e) => ({ days: e.days || [], ...(e.daytype ? { daytype: e.daytype } : {}), start: e.start ?? e.time ?? "06:00", end: e.end ?? "22:00" })),
    }));
    // temperatures belong to the heating plan now: plans without them take over the former global values
    const gp = this._draft.plan;
    for (const sc of this._draft.schedules) {
      if (sc.target === undefined) sc.target = gp.target;
      if (sc.setback === undefined) sc.setback = gp.setback;
      if (sc.window === undefined && gp.window !== undefined) sc.window = gp.window;
    }
    this._draft.ignored_contacts = this._draft.ignored_contacts || [];
    this._windowFilter = "";
    this._bulkOpen = false;
    this._draft.covers = this._draft.covers || {};
    for (const c of Object.values(this._draft.covers)) {
      if (c.azimuth_range !== undefined) { // one value for both sides became left and right
        if (c.azimuth_left === undefined) c.azimuth_left = c.azimuth_range;
        if (c.azimuth_right === undefined) c.azimuth_right = c.azimuth_range;
        delete c.azimuth_range;
      }
    }
    this._draft.cover_settings = this._draft.cover_settings || {};
    const cset = this._draft.cover_settings;
    if (cset.outdoor_sensor && (cset.outdoor_min === undefined || cset.outdoor_min === "" || cset.outdoor_min === null)) cset.outdoor_min = this._recommendedOutdoorMin(); // the recommended minimum (by latitude) is shown as the value
    this._draft.heating = { ...(this._draft.heating || {}) };
    this._draft.heating_apply = { ...(this._draft.heating_apply || {}) };
    this._draft.heating_integration = this._draft.heating_integration || "";
    // the sunset action is a setting of each shutter (tick + position): take over what its schedule or the general settings said
    for (const [id, c] of Object.entries(this._draft.covers)) {
      if (c.sunset_follow !== undefined) continue;
      if (c.sunset_position !== undefined && c.sunset_position !== "" && c.sunset_position !== null) { c.sunset_follow = true; continue; }
      const sc = this._draft.schedules.find((s) => s.kind === "cover" && s.enabled !== false && (s.entities || []).includes(id) && s.sunset_position !== undefined && s.sunset_position !== "" && s.sunset_position !== null);
      const old = sc ? sc.sunset_position : this._draft.cover_settings.sunset_position;
      if (old !== undefined && old !== "" && old !== null) { c.sunset_follow = true; c.sunset_position = old; } else c.sunset_follow = false;
    }
  }

  /** The measured heat load of the house (from the heating analysis), asked once when the settings open. */
  async _loadHouse() {
    const hasElectric = Object.values(this._config.room_loads || {}).some((c) => c && c.power_sensor);
    if (!Object.values(this._config.heating || {}).some(Boolean) && !hasElectric) { this._house = null; this._elec = {}; return; }
    try {
      const r = await this._hass.callWS({ type: "climate_assistant/get_heating", days: 28 });
      this._elec = Object.fromEntries(((r && r.electric) || []).map((e) => [e.key, e.peak_w]));
      const k = (r && r.kpis) || {};
      this._house = k.house_design_w ? { design: k.house_design_w, perK: k.house_w_per_k, days: k.house_days, incl: !!k.house_incl_dhw } : null;
    } catch (e) { this._house = null; }
    if (this._view === "settings" && ["devices", "load"].includes(this._tab)) this._renderSettings();
  }

  _openSettings() {
    this._loadHouse();
    this._view = "settings";
    this._buildDraft();
    this._selCover = null;
    if (!["general", "devices", "ac", "windows", "schedules", "covers", "overview", "heating", "load", "backup"].includes(this._tab)) this._tab = "devices";
    this._selDev = null;
    this._selPlan = 0;
    this._savedNote = false;
    this._error = "";
    this._renderSettings();
  }

  _isDirty() { return JSON.stringify(this._draft) !== this._orig; }

  _updateDirty() {
    const el = this._root.querySelector(".dirty");
    if (el) el.hidden = !this._isDirty();
    const note = this._root.querySelector(".saved");
    if (note && this._isDirty()) note.hidden = true;
  }

  /** The object that holds the time windows a token points to: "3" = schedule 3, "3~1" = variant 1 of schedule 3. */
  _entryOwner(token) {
    const [si, vi] = String(token).split("~");
    const sc = this._draft.schedules[Number(si)];
    return vi === undefined ? sc : sc.variants[Number(vi)];
  }

  _entryKindOf(token) { return this._draft.schedules[Number(String(token).split("~")[0])].kind; }

  /** "radiator" or "ac": the choice in the draft, else what the backend recognised, else the modes the device offers. */
  _typeOf(id, src = null) {
    const chosen = (((src || this._draft).devices || {})[id] || {}).device_type;
    if (chosen === "radiator" || chosen === "ac") return chosen;
    const known = (this._managed[id] || {}).device_type;
    if (known) return known;
    const modes = ((this._hass.states[id] || {}).attributes || {}).hvac_modes || [];
    return modes.includes("cool") || modes.includes("heat_cool") ? "ac" : "radiator";
  }

  _climateIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("climate."));
    for (const id of this._draft.entities) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  _renderSettings() {
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("settings")}</span>`;
    this._markHeader();
    const d = this._draft;
    const nav = [["overview", "overview", ""], ["general", "general", ""], ["schedules", "schedules", d.schedules.length], ["devices", "trvTab", d.entities.filter((x) => this._typeOf(x) === "radiator").length], ["ac", "acTab", d.entities.filter((x) => this._typeOf(x) === "ac").length], ["covers", "coversTab", Object.keys(d.covers || {}).length], ["windows", "windowsTab", this._windowContacts().length], ["heating", "heatingTab", ""], ["load", "loadTab", this._loadRooms().filter((r) => this._roomIncluded(r)).length], ["backup", "backupTitle", ""]];
    const body = { general: () => this._setGeneral(), devices: () => this._setDevices("radiator"), ac: () => this._setDevices("ac"), schedules: () => this._setPlans(), covers: () => this._setCovers(), windows: () => this._setWindows(), overview: () => this._setOverview(), heating: () => this._setHeating(), load: () => this._setLoad(), backup: () => this._setBackup() }[this._tab]();
    const scroll = window.scrollY;
    const listTop = (R.querySelector(".list") || {}).scrollTop || 0;
    R.querySelector(".grid").innerHTML = `<div class="setwrap">
      <div class="set">
        <nav class="snav">${nav.map(([k, l, n]) => `<button class="snb ${this._tab === k ? "on" : ""}" data-tab="${k}"><span>${this.t(l)}</span>${n === "" ? "" : `<small>${n}</small>`}</button>`).join("")}</nav>
        <section class="sbody">${body}</section>
      </div>
      <div class="sbar">
        <span class="dirty" ${this._isDirty() ? "" : "hidden"}>● ${this.t("unsaved")}</span>
        <span class="saved" ${this._savedNote && !this._isDirty() ? "" : "hidden"}>✓ ${this.t("saved")}</span>
        <span class="err" ${this._error ? "" : "hidden"}>${esc(this._error)}</span>
        <button class="chip" data-act="cancel">${this.t("cancel")}</button>
        <button class="chip save" data-act="save">${this.t("save")}</button>
      </div></div>`;
    const list = R.querySelector(".list");
    if (list) list.scrollTop = listTop;
    window.scrollTo(0, scroll);
  }

  /** Number input with a small label above and the unit next to it. */
  // -------- panel radiators: type drawings and an estimate of the output
  static RAD_TYPES = ["10", "11", "20", "21", "22", "30", "33", "towel"];
  static RAD_TOWEL_W_PER_M2 = 800; // a towel rail: about 800 W per square metre of its front at 75/65/20 °C (very rough: the design varies a lot, the data sheet is better)
  static RAD_W_PER_M = { "10": 560, "11": 1010, "20": 1000, "21": 1420, "22": 1800, "30": 1400, "33": 2600 }; // typical catalogue values, 75/65/20 °C, height 600 mm, per metre (an estimate: makers differ by about 10-15 %)
  static RAD_HEIGHT = [[300, 0.55], [400, 0.72], [500, 0.87], [600, 1], [900, 1.35]];

  /** Schematic section through a panel radiator, seen from above: wall at the top, the room at the bottom; plates are bars, fins zigzags. */
  _radSvg(type) {
    if (type === "towel") { // a towel rail seen from the front: two side tubes with rungs
      let rungs = "";
      for (let y = 10; y <= 48; y += 7) rungs += `<line x1="26" x2="66" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
      return `<svg viewBox="0 0 92 59" width="92" height="59" aria-hidden="true"><line x1="26" x2="26" y1="5" y2="54" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="66" x2="66" y1="5" y2="54" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>${rungs}</svg>`;
    }
    // seen from above as in the maker's section drawings: the wall at the top, the room at the bottom; a panel is a bar, a convector fin is the square wave behind it
    const plates = Number(type[0]), fins = Number(type[1]);
    let body = `<line x1="6" x2="86" y1="4" y2="4" stroke="currentColor" stroke-width="1.1" opacity=".4" stroke-dasharray="2 2"/>`;
    const top = 8, base = 52, step = plates === 3 ? 13 : 16; // y of the front panel; distance of the panels
    const lowest = base - (plates - 1) * step - (fins ? 9 : 0);
    body += `<rect x="6" y="${Math.min(lowest, base - 8)}" width="2.4" height="${base + 4 - Math.min(lowest, base - 8)}" rx="1" fill="currentColor" opacity=".7"/><rect x="83.6" y="${Math.min(lowest, base - 8)}" width="2.4" height="${base + 4 - Math.min(lowest, base - 8)}" rx="1" fill="currentColor" opacity=".7"/>`; // the end caps
    for (let i = 0; i < plates; i++) {
      const y = base - i * step; // the front panel (towards the room) first
      body += `<rect x="10" y="${y}" width="72" height="3.4" rx="1.4" fill="currentColor"/>`;
      if (i < fins) {
        let pts = `12,${y}`;
        for (let x = 12, up = true; x < 78; x += 5, up = !up) pts += ` ${x},${up ? y - 8 : y} ${x + 5},${up ? y - 8 : y}`;
        body += `<polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" opacity=".85"/>`;
      }
    }
    return `<svg viewBox="0 0 92 59" width="92" height="59" aria-hidden="true">${body}</svg>`;
  }

  /** Estimated output of a radiator in watts: at 75/65/20 °C and at the given flow temperature (EN 442: output ~ (mean excess temperature)^1.3). */
  _radPower(cfg, flow) {
    const base = ClimateAssistantPanel.RAD_W_PER_M[cfg.radiator_type];
    const length = Number(cfg.radiator_length), height = Number(cfg.radiator_height), own = Number(cfg.radiator_watt);
    let norm = own > 0 ? own : null;
    if (norm == null && cfg.radiator_type === "towel" && length > 0 && height > 0) norm = ClimateAssistantPanel.RAD_TOWEL_W_PER_M2 * (length / 1000) * (height / 1000);
    if (norm == null && base && length > 0) {
      const t = ClimateAssistantPanel.RAD_HEIGHT;
      let f = 1;
      if (height > 0) {
        f = height <= t[0][0] ? t[0][1] * height / t[0][0] : height >= t[t.length - 1][0] ? t[t.length - 1][1] * height / t[t.length - 1][0] : (() => { const k = t.findIndex((r) => r[0] >= height); const [h0, f0] = t[k - 1], [h1, f1] = t[k]; return f0 + (f1 - f0) * (height - h0) / (h1 - h0); })();
      }
      norm = base * length / 1000 * f;
    }
    if (norm == null) return null;
    const excess = Number(flow) - 5 - 20; // return about 10 K below the flow, room 20 °C
    const now = Number.isFinite(excess) && flow != null ? (excess > 0 ? norm * Math.pow(excess / 49.83, 1.3) : 0) : null;
    return { norm: Math.round(norm / 10) * 10, now: now == null ? null : Math.round(now / 10) * 10, estimated: !(own > 0) };
  }

  static BUILDING_W_PER_M2 = { old: 110, standard: 75, new: 45 }; // design heat load per m2 at about -12 °C outside (rough guide values)

  /** Heat demand of the room of a radiator against the radiators in it (all radiators of the same area), at the current and the coldest outdoor temperature. */
  static FLOOR_W_PER_M2 = 40; // a rough guide for a loop behind a return temperature limiter (low water temperature), not a measurement

  /** Estimated output (W) of the mechanically regulated underfloor heating loops given for these devices. */
  _floorWatt(cfgs) { return Math.round(cfgs.reduce((a, c) => a + (Number(c.floor_heating_m2) > 0 ? Number(c.floor_heating_m2) : 0), 0) * ClimateAssistantPanel.FLOOR_W_PER_M2); }

  _roomCheck(id, flow, outdoor, src = null, houseIn = undefined) {
    const d = src || this._draft;
    const w = ClimateAssistantPanel.BUILDING_W_PER_M2[d.building_standard];
    const house = (houseIn !== undefined ? houseIn : this._house) || null;
    const area = this._loc(id).areaId;
    const group = d.entities.filter((x) => this._typeOf(x, d) !== "ac" && (x === id || (area && this._loc(x).areaId === area)));
    const dev = (x) => (d.devices || {})[x] || {};
    const owner = group.find((x) => Number(dev(x).room_area) > 0);
    if ((!w && !house) || !owner) return null;
    const volume = (x) => Number(dev(x).room_area) * ((Number(dev(x).room_height) || 2.5) / 2.5); // m2, scaled to the usual height
    // all heated rooms (one per area, a radiator without an area is a room of its own) and the volume of those with a size
    const rooms = new Map();
    for (const x of d.entities.filter((e) => this._typeOf(e, d) !== "ac")) {
      const a = this._loc(x).areaId || x;
      if (!rooms.has(a) || (volume(x) > 0 && !(volume(rooms.get(a)) > 0))) rooms.set(a, x);
    }
    const sized = [...rooms.values()].filter((x) => volume(x) > 0);
    const total = sized.reduce((a, x) => a + volume(x), 0);
    const measured = !!house && sized.length === rooms.size && total > 0; // the whole house is distributed by size only if every room has one
    const design = measured ? house.design * volume(owner) / total : w ? w * volume(owner) : null; // W at the design outdoor temperature
    if (design == null) return null;
    const powers = group.map((x) => this._radPower(dev(x), flow)).filter(Boolean);
    const norm = powers.reduce((a, r) => a + r.norm, 0);
    if (!norm) return null;
    const have = flow != null ? powers.reduce((a, r) => a + (r.now || 0), 0) + this._floorWatt(group.map(dev)) : null;
    const need = (outTemp) => design * Math.max(0, (20 - outTemp)) / 32; // linear between 20 °C (no demand) and -12 °C (design)
    const flowFor = (watt) => { const ratio = watt / norm; return ratio > 1 ? null : Math.round(49.83 * Math.pow(ratio, 1 / 1.3) + 25); };
    const now = outdoor != null ? need(outdoor) : null;
    return { design: Math.round(design / 10) * 10, now: now == null ? null : Math.round(now / 10) * 10, have: have == null ? null : Math.round(have / 10) * 10,
      share: now && have != null ? Math.round(have / now * 100) : null, flowNow: now == null ? null : flowFor(now), flowDesign: flowFor(design), partial: powers.length < group.length, rooms: group.length, measured, houseDays: house ? house.days : 0, houseIncl: !!(house && house.incl), houseKnown: !!house, sizedRooms: sized.length, allRooms: rooms.size };
  }

  /** Where the external temperature can be handed to the thermostat itself: a number entity (named like "external temperature") or a service such as a rest_command. */
  _extPushSelect(id, cfg, bind) {
    const h = this._hass;
    const nums = Object.keys(h.states).filter((x) => x.startsWith("number.")).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const likely = nums.filter((x) => /extern|external|ext_t/i.test(`${x} ${this._name(x)}`));
    const services = ["rest_command", "script"].flatMap((dom) => Object.keys((h.services || {})[dom] || {}).map((k) => `${dom}.${k}`)).sort();
    const opt = (x, label) => `<option value="${esc(x)}" ${cfg.ext_push === x ? "selected" : ""}>${esc(label)}</option>`;
    const isShelly = ((h.entities || {})[id] || {}).platform === "shelly";
    const known = [...nums, ...services, "shelly.auto"];
    return `<span class="lbl" style="margin-top:8px">${this.t("extPush")}</span>
        <select data-bind="${bind("ext_push")}"><option value="">${this.t("none")}</option>
          ${cfg.ext_push && !known.includes(cfg.ext_push) ? opt(cfg.ext_push, cfg.ext_push) : ""}
          ${isShelly || cfg.ext_push === "shelly.auto" ? opt("shelly.auto", this.t("extPushShelly")) : ""}
          ${likely.length ? `<optgroup label="${esc(this.t("extPushNumbers"))}">${likely.map((x) => opt(x, `${this._name(x)} (${x})`)).join("")}</optgroup>` : ""}
          ${services.length ? `<optgroup label="${esc(this.t("extPushServices"))}">${services.map((x) => opt(x, x)).join("")}</optgroup>` : ""}
          <optgroup label="${esc(this.t("extPushOther"))}">${nums.filter((x) => !likely.includes(x)).map((x) => opt(x, `${this._name(x)} (${x})`)).join("")}</optgroup></select>
        <div class="sub">${this.t("extPushHint")}</div>`;
  }

  /** The other radiators in the same room (same area): the room size is the same for all of them. */
  _roomSiblings(id) {
    const area = this._loc(id).areaId;
    if (!area) return [];
    return this._draft.entities.filter((x) => x !== id && this._typeOf(x) !== "ac" && this._loc(x).areaId === area);
  }

  // optional room heat load (rough guide values): U in W/(m²·K), ceiling / floor as [U, share of the temperature difference]
  static LOAD_WALLS = { brick24: 2.1, brick36: 1.6, aerated36: 0.36, brick_ins: 0.3, modern: 0.2 };
  static LOAD_GLAZING = { single: 5.0, double_old: 2.8, double_low: 1.3, triple: 0.8 };
  static LOAD_CEILING = { heated: [0, 0], attic: [0.8, 0.8], roof_ins: [0.25, 1], flat: [0.3, 1] };
  static LOAD_FLOOR = { heated: [0, 0], cellar: [1.0, 0.5], ground: [0.5, 0.6], outside: [0.5, 1] };

  /** Heat load of a room at -12 °C outside / 20 °C inside from its walls, windows, ceiling, floor and ventilation. Missing inputs are listed, the rest is still added up. */
  _loadCalc(c) {
    const C = ClimateAssistantPanel, area = Number(c.room_area), h = Number(c.room_height) || 2.5, dT = 32;
    const manual = Number(c.load_watt); // a figure from a heat load report replaces the calculation
    if (manual > 0) return { total: manual, wm2: area > 0 ? manual / area : null, manual: true, missing: [], complete: true };
    if (!(area > 0)) return { missing: ["loadMissArea"], complete: false };
    const missing = [];
    const len = Number(c.load_wall_len) > 0 ? Number(c.load_wall_len) : 0, win = Number(c.load_window_m2) > 0 ? Number(c.load_window_m2) : 0;
    const uWall = Number(c.load_wall_u) > 0 ? Number(c.load_wall_u) : C.LOAD_WALLS[c.load_wall];
    if (!len) missing.push("loadMissLen");
    if (len && !uWall) missing.push("loadMissWall");
    if (win && !C.LOAD_GLAZING[c.load_glazing]) missing.push("loadMissGlazing");
    if (!c.load_ceiling) missing.push("loadMissCeiling");
    if (!c.load_floor) missing.push("loadMissFloor");
    const wallA = Math.max(0, len * h - win);
    const [uc, fc] = C.LOAD_CEILING[c.load_ceiling] || [0, 0], [uf, ff] = C.LOAD_FLOOR[c.load_floor] || [0, 0];
    const parts = {
      wall: (uWall || 0) * wallA * dT, window: (C.LOAD_GLAZING[c.load_glazing] || 0) * win * dT,
      ceiling: uc * fc * area * dT, floor: uf * ff * area * dT, vent: 0.34 * 0.5 * area * h * dT, // air change 0.5 per hour
    };
    const total = Object.values(parts).reduce((a, b) => a + b, 0);
    return { parts, total, wm2: total / area, missing, complete: !missing.length };
  }

  static LOAD_KEYS = ["load_watt", "load_wall_len", "load_window_m2", "load_wall", "load_wall_u", "load_glazing", "load_ceiling", "load_floor"];

  /** The rooms for the heat load: every Home Assistant area (with or without a thermostat) and every thermostat that has no area. */
  _loadRooms(src = this._draft) {
    const groups = new Map();
    for (const x of (src.entities || []).filter((e) => this._typeOf(e, src) !== "ac")) {
      const a = this._loc(x).areaId || x;
      if (!groups.has(a)) groups.set(a, []);
      groups.get(a).push(x);
    }
    for (const a of Object.keys(this._hass.areas || {})) if (!groups.has(a)) groups.set(a, []);
    return [...groups.entries()].map(([key, ids]) => ({ key, ids, name: ids.length && key === ids[0] ? this._name(ids[0]) : (((this._hass.areas || {})[key] || {}).name || (ids[0] ? this._name(ids[0]) : key)) }))
      .sort((x, y) => x.name.localeCompare(y.name));
  }

  /** The stored inputs of a room; values an earlier version kept on the thermostat are the fallback. */
  _roomLoadCfg(r, src = this._draft) {
    const loads = (src.room_loads || {})[r.key] || {};
    const dev = (x) => (src.devices || {})[x] || {};
    const legacy = r.ids.map(dev).find((d) => ClimateAssistantPanel.LOAD_KEYS.some((k) => d[k] !== undefined && d[k] !== "")) || {};
    const size = r.ids.map(dev).find((d) => Number(d.room_area) > 0) || {};
    const pick = (k, alt) => (loads[k] !== undefined && loads[k] !== "" ? loads[k] : alt);
    // size and height of a room with a thermostat are the ones of the radiator settings (one value, edited in either place); a room without one keeps its own
    const out = r.ids.length ? { room_area: size.room_area, room_height: size.room_height } : { room_area: pick("room_area", undefined), room_height: pick("room_height", undefined) };
    for (const k of ClimateAssistantPanel.LOAD_KEYS) out[k] = pick(k, legacy[k]);
    out.power_sensor = loads.power_sensor || ""; // a measured electric heating (not part of the heat load inputs)
    return out;
  }

  /** A room with a thermostat counts unless it is switched off; an area without one only when it is switched on (garage, driveway ...). */
  _roomIncluded(r, src = this._draft) {
    const v = ((src.room_loads || {})[r.key] || {}).include;
    return v !== undefined && v !== "" ? !!v : r.ids.length > 0;
  }

  /** The result for one room, or null when it is left out or nothing about its building parts is entered. */
  _roomLoad(r, src = this._draft) {
    if (!this._roomIncluded(r, src)) return null;
    const c = this._roomLoadCfg(r, src);
    const has = ClimateAssistantPanel.LOAD_KEYS.some((k) => c[k] !== undefined && c[k] !== "" && c[k] !== null);
    return has ? this._loadCalc(c) : null;
  }

  /** An electric heating of the room that is only measured (for example a Shelly with a power sensor). */
  _powerSensorField(bind, selected) {
    const st = this._hass.states;
    const ids = Object.keys(st).filter((x) => x.startsWith("sensor.") && (x === selected || (st[x].attributes || {}).device_class === "power" || /^k?w$/i.test(String((st[x].attributes || {}).unit_of_measurement || "").trim()))).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    return `<span class="lbl" style="margin-top:8px">${this.t("elSensor")}</span>
        <select data-bind="${bind}"><option value="">${this.t("elNone")}</option>${ids.map((x) => `<option value="${esc(x)}" ${selected === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)} = ${esc(st[x].state)} ${esc((st[x].attributes || {}).unit_of_measurement || "")})</option>`).join("")}</select>
        <div class="sub">${this.t("elSensorHint")}</div>`;
  }

  _loadSection(base, cfg, plain = false, ids = []) {
    const C = ClimateAssistantPanel, bind = (k) => `${esc(base)}/${k}`;
    const sel = (key, table, label, names, blank) => `<span class="lbl" style="margin-top:8px">${this.t(label)}</span>
      <select data-bind="${bind(key)}" data-rerender="1"><option value="">${this.t(blank || "loadPick")}</option>${Object.keys(table).map((k) => `<option value="${k}" ${cfg[key] === k ? "selected" : ""}>${esc(this.t(names[k]))}${Array.isArray(table[k]) ? "" : ` (U ${table[k]})`}</option>`).join("")}</select>`;
    const calc = this._loadCalc(cfg);
    const W = (v) => Math.round(v / 10) * 10;
    const parts = calc.manual ? this.t("loadResManual").replace("{w}", W(calc.total)).replace("{m}", calc.wm2 != null ? Math.round(calc.wm2) : "–") : calc.parts ? `${this.t("loadRes").replace("{w}", W(calc.total)).replace("{m}", Math.round(calc.wm2))}
      <small>${this.t("loadParts").replace("{a}", W(calc.parts.wall)).replace("{b}", W(calc.parts.window)).replace("{c}", W(calc.parts.ceiling)).replace("{d}", W(calc.parts.floor)).replace("{e}", W(calc.parts.vent))}</small>` : "";
    const radParts = ids.map((x) => this._radPower(((this._draft.devices || {})[x]) || {}, 55)).filter(Boolean);
    const elecW = Math.round((((this._elec || {})[base.split("/")[1]]) || 0) / 10) * 10; // measured electric heating of the room (its highest power seen)
    const floorW = this._floorWatt(ids.map((x) => ((this._draft.devices || {})[x]) || {})) + elecW;
    const rad = radParts.length || floorW ? { now: radParts.reduce((a, r) => a + (r.now || 0), 0) + floorW } : null; // all radiators of the room, plus an underfloor loop
    const prov = !!(calc.missing && calc.missing.length); // parts are still missing: the heat load is too low, so the comparison is only provisional (grey instead of a green all-clear)
    const vs = calc.total != null && rad && rad.now ? `<div class="sub radres ${prov ? "prov" : rad.now >= calc.total ? "ok" : rad.now >= calc.total * 0.8 ? "mid" : "bad"}">${this.t("loadVsRad").replace("{w}", W(rad.now)).replace("{p}", Math.round(rad.now / calc.total * 100))}${prov ? ` <small>${this.t("loadProv")}</small>` : ""}${floorW - elecW ? `<br><small>${this.t("loadFloorHeating").replace("{w}", floorW - elecW)}</small>` : ""}${elecW ? `<br><small>${this.t("loadElec").replace("{w}", elecW)}</small>` : ""}</div>` : "";
    return `<${plain ? 'div class="sec"' : `details class="sec" ${calc.total != null || cfg.load_wall_len || cfg.load_window_m2 ? "open" : ""}`}>${plain ? "" : `<summary><h4 style="display:inline">${this.t("loadTitle")}</h4></summary>`}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWatt"), bind("load_watt"), cfg.load_watt, { type: "int", min: 20, max: 30000, step: 10, unit: "W", placeholder: "–" })}</div>
        <div class="sub">${this.t("loadWattHint")}</div>
        ${base.startsWith("room_loads/") ? this._powerSensorField(bind("power_sensor"), cfg.power_sensor) : ""}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWallLen"), bind("load_wall_len"), cfg.load_wall_len, { type: "float", min: 0, max: 80, step: 0.1, unit: "m", placeholder: "–" })}
          ${this._numIn(this.t("loadWindow"), bind("load_window_m2"), cfg.load_window_m2, { type: "float", min: 0, max: 80, step: 0.1, unit: "m²", placeholder: "–" })}</div>
        ${sel("load_wall", C.LOAD_WALLS, "loadWall", { brick24: "lwBrick24", brick36: "lwBrick36", aerated36: "lwAerated36", brick_ins: "lwBrickIns", modern: "lwModern" })}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWallU"), bind("load_wall_u"), cfg.load_wall_u, { type: "float", min: 0.1, max: 4, step: 0.05, unit: "W/m²K", placeholder: "–" })}</div>
        ${sel("load_glazing", C.LOAD_GLAZING, "loadGlazing", { single: "lgSingle", double_old: "lgDoubleOld", double_low: "lgDoubleLow", triple: "lgTriple" })}
        ${sel("load_ceiling", C.LOAD_CEILING, "loadCeiling", { heated: "lcHeated", attic: "lcAttic", roof_ins: "lcRoofIns", flat: "lcFlat" })}
        ${sel("load_floor", C.LOAD_FLOOR, "loadFloor", { heated: "lfHeated", cellar: "lfCellar", ground: "lfGround", outside: "lfOutside" })}
        ${parts ? `<div class="sub radres">${parts}</div>` : ""}${vs}
        ${calc.missing && calc.missing.length ? `<div class="sub">${this.t("loadMissing").replace("{list}", calc.missing.map((k) => this.t(k)).join(", "))}</div>` : ""}</${plain ? "div" : "details"}>`;
  }

  _radSection(id, cfg) {
    // a second thermostat in the same room: take over the room size and height of the other one (as long as this one has none)
    let taken = null;
    for (const key of ["room_area", "room_height"]) {
      if (cfg[key] !== undefined && cfg[key] !== "") continue;
      const from = this._roomSiblings(id).find((x) => Number(((this._draft.devices || {})[x] || {})[key]) > 0);
      if (!from) continue;
      this._draft.devices = this._draft.devices || {};
      cfg = this._draft.devices[id] = { ...(this._draft.devices[id] || cfg), [key]: this._draft.devices[from][key] };
      taken = from;
    }
    const flowId = ((this._draft.heating || {}).flow) || "";
    const flowState = flowId && this._hass.states[flowId];
    const flow = flowState && Number.isFinite(parseFloat(flowState.state)) ? parseFloat(flowState.state) : null;
    const power = this._radPower(cfg, flow);
    const outId = ((this._draft.heating || {}).outdoor) || "";
    const outState = outId && this._hass.states[outId];
    const outdoor = outState && Number.isFinite(parseFloat(outState.state)) ? parseFloat(outState.state) : null;
    const room = this._roomCheck(id, flow, outdoor);
    const roomHtml = room ? `<div class="sub radres">${this.t("roomNeed").replace("{w}", room.design)}${room.now != null ? ` · ${this.t("roomNeedNow").replace("{w}", room.now).replace("{t}", Math.round(outdoor))}` : ""}</div>
        ${room.have != null && room.now ? `<div class="sub radres ${room.share >= 100 ? "ok" : room.share >= 70 ? "mid" : "bad"}">${this.t("roomHave").replace("{w}", room.have).replace("{p}", room.share)}</div>` : ""}
        <div class="sub">${room.flowNow != null ? this.t("roomFlowNow").replace("{t}", room.flowNow) : ""} ${room.flowDesign != null ? this.t("roomFlowDesign").replace("{t}", room.flowDesign) : room.flowNow != null || room.now == null ? this.t("roomFlowNever") : ""}${room.flowNow == null && room.flowDesign == null && room.now != null ? this.t("roomFlowNever") : ""}</div>
        ${room.partial ? `<div class="sub">${this.t("roomPartial")}</div>` : ""}
        <div class="sub">${this.t(room.measured ? "roomSrcMeasured" : "roomSrcStandard").replace("{n}", room.houseDays)}${room.measured && room.houseIncl ? " " + this.t("roomSrcDhw") : ""}${room.houseKnown && !room.measured ? " " + this.t("roomSrcSizes").replace("{a}", room.sizedRooms).replace("{b}", room.allRooms) : ""}</div>` : `<div class="sub">${this.t(this._draft.building_standard || this._house ? "roomNeedMissing" : "roomNoStandard")}</div>`;
    const types = ClimateAssistantPanel.RAD_TYPES.map((k) => `<button class="radbtn ${cfg.radiator_type === k ? "on" : ""}" data-rad-dev="${esc(id)}" data-rad-type="${k}" title="${esc(this.t("radDesc" + k))}">${this._radSvg(k)}<span>${esc(k === "towel" ? this.t("radTowel") : this.t("radTypeName").replace("{t}", k))}</span></button>`).join("");
    const bind = (k) => `devices/${esc(id)}/${k}`;
    const result = power ? `<div class="sub radres">${this.t("radNorm").replace("{w}", power.norm)}${power.estimated ? ` (${this.t("radEstimated")})` : ""}${power.now != null ? ` · ${this.t("radNow").replace("{w}", power.now).replace("{t}", Math.round(flow))}` : ""}</div>` : "";
    return `<div class="sec"><h4>${this.t("radTitle")}</h4>
        <div class="radgrid">${types}</div>
        ${cfg.radiator_type ? `<div class="sub">${this.t("radDesc" + cfg.radiator_type)}</div>` : `<div class="sub">${this.t("radPick")}</div>`}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("radHeight"), bind("radiator_height"), cfg.radiator_height, { type: "int", min: 150, max: 2500, step: 50, unit: "mm", placeholder: "600" })}
          ${this._numIn(this.t("radLength"), bind("radiator_length"), cfg.radiator_length, { type: "int", min: 200, max: 5000, step: 100, unit: "mm", placeholder: "1000" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("radWatt"), bind("radiator_watt"), cfg.radiator_watt, { type: "int", min: 20, max: 20000, step: 10, unit: "W", placeholder: "–" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("roomArea"), bind("room_area"), cfg.room_area, { type: "float", min: 2, max: 300, step: 0.5, unit: "m²", placeholder: "–" })}
          ${this._numIn(this.t("roomHeight"), bind("room_height"), cfg.room_height, { type: "float", min: 2, max: 6, step: 0.1, unit: "m", placeholder: "2.5" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("floorLabel"), bind("floor_heating_m2"), cfg.floor_heating_m2, { type: "float", min: 1, max: 200, step: 0.5, unit: "m²", placeholder: "–" })}</div>
        <div class="sub">${this.t("floorHint")}</div>
        ${taken ? `<div class="sub">${this.t("roomTaken").replace("{name}", esc(this._name(taken)))}</div>` : ""}
        ${result}${roomHtml}<div class="sub">${this.t("radHint")}</div></div>`;
  }

  // Candidates for the price sensor: money or per-kWh units, price-like names; power / energy / voltage sensors are left out unless "show all" is ticked
  _priceEntities(selected) {
    const states = this._hass.states;
    const unitOf = (x) => String((states[x].attributes || {}).unit_of_measurement || "").trim();
    const money = /(€|eur|ct|cent|\$|chf|£)/i;
    const nameLike = /(price|preis|tarif|tariff|kosten|cost|strompreis|gaspreis)/i;
    const notPrice = /^(w|kw|mw|wh|kwh|mwh|a|v|hz|var|va|°c|°f|%|lx|db|dbm|m³|m3|l|km|kg|s|min|h|d)$/i;
    return Object.keys(states).filter((x) => {
      if (!/^(sensor|input_number|number)\./.test(x)) return false;
      if (x === selected || this._priceAll) return true;
      const u = unitOf(x), a = states[x].attributes || {};
      if (a.device_class === "monetary" || money.test(u)) return true;
      if (notPrice.test(u)) return false;
      return nameLike.test(x) || nameLike.test(String(a.friendly_name || ""));
    }).sort((x, y) => this._name(x).localeCompare(this._name(y)));
  }

  /** The drop-down for a price sensor (the list is narrowed to price-like entities unless "show all" is ticked). */
  _priceSelect(bind, selected) {
    const st = this._hass.states;
    return `<select data-bind="${bind}"><option value="">${this.t("priceEntityNone")}</option>
          ${this._priceEntities(selected).map((x) => `<option value="${esc(x)}" ${selected === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)}${Number.isFinite(parseFloat(String(st[x].state).replace(",", "."))) ? ` = ${esc(st[x].state)}${esc((st[x].attributes || {}).unit_of_measurement ? " " + st[x].attributes.unit_of_measurement : "")}` : ""})</option>`).join("")}</select>`;
  }

  _numIn(label, bind, value, { type = "float", min = 5, max = 35, step = 0.5, placeholder = "", unit = null } = {}) {
    const u = unit === null ? this._hass.config.unit_system.temperature : unit;
    return `<label class="in"><span>${label}</span><div class="inw"><input type="number" min="${min}" max="${max}" step="${step}" data-type="${type}"
      data-bind="${bind}" value="${esc(value ?? "")}" placeholder="${esc(placeholder)}">${u ? `<i>${esc(u)}</i>` : ""}</div></label>`;
  }

  // -------- general
  _setBackup() {
    return `<div class="scard"><h3>${this.t("backupTitle")}</h3>
        <div class="chips"><button class="chip" data-act="export">${this.t("backupExport")}</button><button class="chip" data-act="import">${this.t("backupImport")}</button></div>
        <input type="file" accept="application/json,.json" data-import-file="1" hidden>
        <div class="sub">${this.t("backupHint")}</div></div>`;
  }

  _setGeneral() {
    const d = this._draft;
    const p = d.profiles || {};
    const plan = d.plan || {};
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const modeOptions = (current) => ["input_boolean", "switch", "binary_sensor", "schedule"].map((dom) => {
      const opts = Object.keys(this._hass.states).filter((id) => id.startsWith(dom + ".")).sort(sortName);
      return opts.length ? `<optgroup label="${dom}">${opts.map((id) => `<option value="${esc(id)}" ${current === id ? "selected" : ""}>${esc(this._name(id))} (${esc(id)})</option>`).join("")}</optgroup>` : "";
    }).join("");
    const summer = modeOptions(d.summer_entity), vacation = modeOptions(d.vacation_entity);
    const binaries = Object.keys(this._hass.states).filter((id) => id.startsWith("binary_sensor.")).sort(sortName);
    const workdayFirst = (id) => /workday|werktag|feiertag|holiday/i.test(id) ? 0 : 1;
    const workday = binaries.sort((a, b) => workdayFirst(a) - workdayFirst(b) || sortName(a, b))
      .map((id) => `<option value="${esc(id)}" ${d.workday_entity === id ? "selected" : ""}>${esc(this._name(id))} (${esc(id)})</option>`).join("");
    return `<div class="cards2">
      <div class="scard"><h3>${this.t("quickProfiles")}</h3>
        <div class="inrow">${["comfort", "eco", "away"].map((k) => this._numIn(this.t(k), `profiles/${k}`, p[k])).join("")}</div></div>
      <div class="scard"><h3>${this.t("summerEntity")}</h3>
        <select data-bind="summer_entity"><option value="">${this.t("summerNone")}</option>${summer}</select>
        <div class="sub">${this.t("summerHint")}</div>
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="keep_heating" ${d.keep_heating !== false ? "checked" : ""}> ${this.t("keepHeating")}</label>
        <div class="sub">${this.t("keepHeatingHint")}</div>
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="humidity_boost" ${d.humidity_boost ? "checked" : ""}> ${this.t("humBoost")}</label>
        <div class="sub">${this.t("humBoostHint")}</div></div>
      <div class="scard"><h3>${this.t("vacationEntity")}</h3>
        <select data-bind="vacation_entity"><option value="">${this.t("summerNone")}</option>${vacation}</select>
        <div class="sub">${this.t("vacationHint")}</div></div>
      <div class="scard"><h3>${this.t("obsTitle")}</h3>
        <div class="chips">${(d.observed_sensors || []).map((x) => `<span class="tag">${esc(this._name(x))}<button data-arr="observed_sensors" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-observed="1"><option value="">${this.t("obsAdd")}</option>
          ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && ["temperature"].includes((this._hass.states[x].attributes || {}).device_class) && !(d.observed_sensors || []).includes(x)).sort((a, b) => this._name(a).localeCompare(this._name(b))).map((x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <div class="sub">${this.t("obsHint")}</div></div>
      <div class="scard"><h3>${this.t("presenceTitle")}</h3>
        <div class="chips">${(d.presence_entities || []).map((x) => `<span class="tag">${esc(this._name(x))}<button data-arr="presence_entities" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-presence="1"><option value="">${this.t("presenceAdd")}</option>
          ${Object.keys(this._hass.states).filter((x) => (x.startsWith("person.") || x.startsWith("device_tracker.")) && !(d.presence_entities || []).includes(x)).sort((a, b) => this._name(a).localeCompare(this._name(b))).map((x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("awayDelay"), "away_delay", d.away_delay, { type: "int", min: 0, max: 240, step: 5, unit: "", placeholder: "10" })}
          ${this._numIn(this.t("awayCool"), "away_cool", d.away_cool, { min: 15, max: 35, step: 0.5, placeholder: "28" })}</div>
        <div class="sub">${this.t("presenceHint")}</div></div>
      <div class="scard"><h3>${this.t("buildingTitle")}</h3>
        <select data-bind="building_standard"><option value="">${this.t("buildingNone")}</option>
          ${[["old", "buildingOld"], ["standard", "buildingStandard"], ["new", "buildingNew"]].map(([k, l]) => `<option value="${k}" ${d.building_standard === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select>
        <div class="sub">${this.t("buildingHint")}</div></div>
      <div class="scard"><h3>${this.t("energyPrice")}</h3>
        <div class="in2">${this._numIn(this.t("energyPrice"), "energy_price", d.energy_price, { type: "float", min: 0.001, max: 5, step: 0.005, unit: "€", placeholder: "0.12" })}</div>
        <span class="lbl" style="margin-top:8px">${this.t("priceEntity")}</span>
        ${this._priceSelect("energy_price_entity", d.energy_price_entity)}
        <label class="row" style="margin-top:6px"><input type="checkbox" data-price-all="1" ${this._priceAll ? "checked" : ""}> ${this.t("priceAll")}</label>
        <div class="sub">${this.t("energyPriceHint")} ${this.t("priceEntityHint")}</div>
        <span class="lbl" style="margin-top:10px">${this.t("elPrice")}</span>
        <div class="in2">${this._numIn(this.t("elPrice"), "electricity_price", d.electricity_price, { type: "float", min: 0.001, max: 5, step: 0.005, unit: "€", placeholder: "0.30" })}</div>
        ${this._priceSelect("electricity_price_entity", d.electricity_price_entity)}
        <div class="sub">${this.t("elPriceHint")}</div>
        <span class="lbl" style="margin-top:10px">${this.t("weatherTitle")}</span>
        <select data-bind="weather_entity"><option value="">${this.t("weatherNone")}</option>
          ${Object.keys(this._hass.states).filter((x) => x.startsWith("weather.")).sort().map((x) => `<option value="${esc(x)}" ${d.weather_entity === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select>
        <div class="sub">${this.t("weatherHint")}</div></div>
      <div class="scard"><h3>${this.t("assTitle")}</h3>
        <div class="in2">${this._numIn(this.t("assHdd"), "assumptions/annual_hdd", (d.assumptions || {}).annual_hdd, { type: "int", min: 500, max: 6000, step: 50, unit: "Kd", placeholder: "3000" })}
          ${this._numIn(this.t("assScop"), "assumptions/scop", (d.assumptions || {}).scop, { type: "float", min: 1.5, max: 8, step: 0.1, unit: "", placeholder: "3" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("assCo2"), "assumptions/co2", (d.assumptions || {}).co2, { type: "float", min: 0, max: 1, step: 0.01, unit: "kg/kWh", placeholder: "0.2" })}
          ${this._numIn(this.t("assRoom"), "assumptions/room_temp_pct", (d.assumptions || {}).room_temp_pct, { type: "float", min: 1, max: 15, step: 0.5, unit: "%", placeholder: "6" })}</div>
        <div class="sub">${this.t("assHint")}</div></div>
      <div class="scard"><h3>${this.t("notifyTitle")}</h3>
        <select data-bind="notify_service"><option value="">${this.t("notifyNone")}</option>
          <option value="persistent_notification" ${d.notify_service === "persistent_notification" ? "selected" : ""}>${this.t("notifyPersistent")}</option>
          ${Object.keys(((this._hass.services || {}).notify) || {}).filter((x) => x !== "send_message" && x !== "persistent_notification").sort().map((x) => `<option value="notify.${esc(x)}" ${d.notify_service === `notify.${x}` ? "selected" : ""}>notify.${esc(x)}</option>`).join("")}</select>
        <div class="sub">${this.t("notifyHint")}</div></div>
      <div class="scard"><h3>${this.t("workdayEntity")}</h3>
        <select data-bind="workday_entity"><option value="">${this.t("workdayNone")}</option>${workday}</select>
        <div class="sub">${this.t("workdayHint")}</div></div>
      <div class="scard" style="grid-column:1/-1"><h3>${this.t("coversTab")}</h3>${this._coverGeneral()}</div>
    </div>`;
  }

  // -------- devices: list on the left, settings of the selected device on the right
  _setDevices(kind = "radiator") {
    const d = this._draft;
    const ids = this._climateIds().filter((id) => this._typeOf(id) === kind);
    if (!ids.length) return `<div class="scard"><div class="sub">${this.t(kind === "ac" ? "noAcs" : "noDevices")}</div></div>`;
    if (!this._selDev || !ids.includes(this._selDev)) this._selDev = d.entities.find((id) => ids.includes(id)) || ids[0];
    const groups = this._floorGroups(ids);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = groups.map((g) => `<div class="lgroup">${showFloors ? `<div class="listhd">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const l = this._loc(id);
      const on = d.entities.includes(id);
      return `<div class="mrow ${id === this._selDev ? "sel" : ""} ${on ? "" : "off"}" data-name="${esc(`${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase())}">
        <label class="ck" title="${this.t("selectDevices")}"><input type="checkbox" data-arr="entities" data-val="${esc(id)}" ${on ? "checked" : ""}></label>
        <button class="mname" data-sel-dev="${esc(id)}"><span>${esc(this._name(id))}</span><small>${esc(l.areaName || id)}</small></button></div>`;
    }).join("")}</div>`).join("");
    return `<div class="md">
      <div class="mlist">
        <div class="msearch"><input type="text" class="flt" placeholder="${this.t("filter")}">
          <button class="chip" data-selall="1">${this.t("selAll")}</button><button class="chip" data-selall="0">${this.t("selNone")}</button></div>
        <div class="list">${list}</div></div>
      <div class="mdetail">${this._deviceDetail(this._selDev)}</div></div>`;
  }

  _deviceDetail(id) {
    const d = this._draft;
    const on = d.entities.includes(id);
    const l = this._loc(id);
    const head = `<div class="dhead"><h3>${esc(this._name(id))}<small>${l.areaName ? esc(l.areaName) + " · " : ""}${esc(id)}</small></h3>
      ${on ? "" : `<button class="chip save" data-add-dev="${esc(id)}">+ ${this.t("addDevice")}</button>`}</div>`;
    if (!on) return `${head}<div class="sub">${this.t("notControlled")}</div>`;
    const cfg = d.devices[id] || {};
    const m = this._managed[id] || {};
    const sensors = cfg.window_sensors || [];
    const binary = Object.keys(this._hass.states).filter((x) => x.startsWith("binary_sensor.") && !sensors.includes(x));
    const isContact = (x) => ["window", "door", "opening", "garage_door"].includes(this._hass.states[x].attributes.device_class);
    const temps = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature");
    const hums = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "humidity");
    const co2s = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "carbon_dioxide");
    const valves = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") || x.startsWith("number."));
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const opt = (x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`;
    const myKind = this._typeOf(id) === "ac" ? "ac" : "heating";
    const plans = (d.schedules || []).map((sc, idx) => ({ ...sc, _i: idx })).filter((sc) => (sc.kind || "heating") === myKind);
    const hasPlan = plans.some((sc) => (sc.entities || []).includes(id));
    const unit = this._hass.config.unit_system.temperature;
    const deg = (v) => (v === undefined || v === null || v === "" ? "–" : `${v}${unit}`);
    const planLines = plans.filter((sc) => (sc.entities || []).includes(id)).map((sc) => sc.kind === "ac" ? `<div class="sub" style="margin:4px 0 0"><b>${esc(sc.name || "–")}</b>: ${(sc.variants || []).map((v) => `${this.t(v.season === "summer" ? "seasonSummer" : v.season === "winter" ? "seasonWinter" : "seasonAlways").split(" (")[0]} ${this.t(v.ac_mode || "cool")}${v.ac_target !== "" && v.ac_target != null ? ` ${v.ac_target}°` : ""}`).join(" · ")}</div>` : `<div class="sub" style="margin:4px 0 0"><b>${esc(sc.name || "–")}</b>:
      ${this.t("lblTarget")} ${deg(sc.target)} · ${this.t("lblSetback")} ${deg(sc.setback)} · ${this.t("lblWindow")} ${sc.window === undefined || sc.window === null || sc.window === "" ? this.t("stateOff") : deg(sc.window)}</div>`).join("");
    const areaContacts = m.area_contacts || [];
    const bind = (k) => `devices/${esc(id)}/${k}`;
    return `${head}<div class="dgrid">
      <div class="sec" style="grid-column:1/-1"><label class="in"><span>${this.t("copyFrom")}</span><select data-copy-dev="${esc(id)}"><option value="">${this.t("copyPick")}</option>
        ${d.entities.filter((x) => x !== id && this._hass.states[x]).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
        <div class="sub">${this.t("copyDevHint")}</div></div>
      <div class="sec"><h4>${this.t("devType")}</h4>
        <select data-bind="${bind("device_type")}" data-rerender="1"><option value="" ${cfg.device_type ? "" : "selected"}>${this.t("devTypeAuto")} (${this.t(m.device_type === "ac" ? "typeAc" : "typeRadiator")})</option>
          <option value="radiator" ${cfg.device_type === "radiator" ? "selected" : ""}>${this.t("typeRadiator")}</option><option value="ac" ${cfg.device_type === "ac" ? "selected" : ""}>${this.t("typeAc")}</option></select>
        <div class="sub">${this.t("devTypeHint")}</div>
        ${this._typeOf(id) === "ac" ? `<label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("cooling_only")}" ${cfg.cooling_only ? "checked" : ""}> ${this.t("coolingOnly")}</label>
          <div class="sub">${this.t("coolingOnlyHint")}</div>` : ""}</div>
      ${(cfg.device_type || m.device_type) === "ac" ? `<div class="sec"><h4>${this.t("acDevTitle")}</h4>
        <span class="lbl">${this.t("acLinked")}</span>
        <div class="chips">${(cfg.linked_trvs || []).map((x, k) => `<span class="tag">${esc(this._name(x))}<button data-rm-linked="${esc(id)}.${k}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-linked="${esc(id)}"><option value="">${this.t("acLinkedAdd")}</option>
          ${d.entities.filter((x) => x !== id && this._typeOf(x) === "radiator" && !(cfg.linked_trvs || []).includes(x)).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select>
        <label class="in" style="margin-top:8px"><span>${this.t("acHoldWhen")}</span><select data-bind="${bind("trv_hold")}">
          ${[["", "acHoldBoth"], ["cool", "acHoldCool"], ["heat", "acHoldHeat"], ["never", "acHoldNever"]].map(([k, l]) => `<option value="${k}" ${(cfg.trv_hold || "") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
        <div class="sub">${this.t("acLinkedHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acMinOn"), bind("min_on_minutes"), cfg.min_on_minutes, { type: "int", min: 0, max: 120, step: 1, unit: "min", placeholder: "5" })}
          ${this._numIn(this.t("acMinOff"), bind("min_off_minutes"), cfg.min_off_minutes, { type: "int", min: 0, max: 120, step: 1, unit: "min", placeholder: "5" })}</div>
        <div class="sub">${this.t("acProtectHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acTempMin"), bind("ac_min_temp"), cfg.ac_min_temp, { min: 5, max: 35, step: 0.5, placeholder: "–" })}
          ${this._numIn(this.t("acTempMax"), bind("ac_max_temp"), cfg.ac_max_temp, { min: 5, max: 35, step: 0.5, placeholder: "–" })}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acFilterHours"), bind("filter_hours"), cfg.filter_hours, { type: "int", min: 0, max: 100000, step: 50, unit: "h", placeholder: this.t("stateOff") })}</div>
        <div class="sub">${this.t("acRunInfo").replace("{today}", m.run_today != null ? (m.run_today / 60).toFixed(1) : "–").replace("{filter}", m.filter_hours != null ? m.filter_hours : "–")}
          <button class="chip" data-reset-filter="${esc(id)}" style="margin-left:6px">${this.t("acFilterReset")}</button></div></div>` : ""}
      ${this._typeOf(id) !== "ac" ? this._radSection(id, cfg) : ""}
      <div class="sec"><h4>${this.t("devicePlan")}</h4>
        ${plans.length ? `<div class="chips">${plans.map((sc) => `<button class="chip ${(sc.entities || []).includes(id) ? "on" : ""}" data-dev-sched="${sc._i}" data-dev="${esc(id)}">${esc(sc.name || "–")}${sc.enabled === false ? ` <small>(${this.t("planOff")})</small>` : ""}</button>`).join("")}</div>
          <div class="sub">${this.t(hasPlan ? "planMulti" : "noPlan")}</div>`
        : `<div class="sub">${this.t("createPlanFirst")} <button class="chip" data-tab="schedules">${this.t("schedules")}</button></div>`}
        ${planLines}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblPreheat"), bind("preheat_minutes"), cfg.preheat_minutes, { type: "int", min: 0, max: 480, step: 5, placeholder: "0", unit: "" })}</div>
        ${(() => {
          const l = (m.learn || {});
          if (!l.count) return `<div class="sub">${this.t("learnNone")}</div>`;
          return l.suggest
            ? `<div class="sub">${this.t("learnSuggest").replace("{n}", l.suggest).replace("{c}", l.count)} <button class="chip" data-apply-preheat="${esc(id)}" data-val="${l.suggest}">${this.t("learnApply")}</button></div>`
            : `<div class="sub">${this.t("learnFew").replace("{c}", l.count)}</div>`;
        })()}</div>
      <div class="sec"><h4>${this.t("windowContacts")}</h4>
        ${areaContacts.length ? `<label class="row"><input type="checkbox" data-type="bool" data-bind="${bind("use_area_windows")}" ${cfg.use_area_windows !== false ? "checked" : ""}> ${this.t("useAreaWindows")}</label>
          <div class="sub" style="margin:0 0 6px">${areaContacts.map((c) => esc(this._name(c))).join(", ")}</div>` : ""}
        <div class="chips">${sensors.map((s) => `<span class="tag">${esc(this._name(s))}<button data-rm-contact="${esc(id)}" data-val="${esc(s)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-contact="${esc(id)}"><option value="">${this.t("addContact")}</option>
          ${binary.filter(isContact).sort(sortName).map(opt).join("")}
          ${this._tiltSensors(sensors).length ? `<optgroup label="${this.t("tiltGroup")}">${this._tiltSensors(sensors).sort(sortName).map(opt).join("")}</optgroup>` : ""}
          <optgroup label="…">${binary.filter((x) => !isContact(x)).sort(sortName).map(opt).join("")}</optgroup></select>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblOpen"), bind("window_open_delay"), cfg.window_open_delay ?? 30, { type: "int", min: 0, max: 3600, step: 5, unit: "" })}
          ${this._numIn(this.t("lblClose"), bind("window_close_delay"), cfg.window_close_delay ?? 60, { type: "int", min: 0, max: 3600, step: 5, unit: "" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblDoorOpen"), bind("door_open_delay"), cfg.door_open_delay, { type: "int", min: 0, max: 3600, step: 5, unit: "", placeholder: this.t("lblDoorDefault") })}</div></div>
      <div class="sec"><h4>${this.t("sensorsSection")}</h4>
        <span class="lbl">${this.t("tempSensor")}</span>
        <select data-bind="${bind("temp_sensor")}"><option value="">${this.t("none")}</option>
          ${temps.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.temp_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <span class="lbl" style="margin-top:8px">${this.t("humSensor")}</span>
        <select data-bind="${bind("humidity_sensor")}"><option value="">${this.t("none")}</option>
          ${hums.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.humidity_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.humidity_sensor && m.humidity != null ? `<div class="sub">${this.t("humDetected")}: ${m.humidity.toFixed(0)} %</div>` : ""}
        <span class="lbl" style="margin-top:8px">${this.t("co2Sensor")}</span>
        <select data-bind="${bind("co2_sensor")}"><option value="">${this.t("none")}</option>
          ${co2s.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.co2_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.co2_sensor && m.co2 != null ? `<div class="sub">${this.t("humDetected")}: ${m.co2} ppm</div>` : ""}
        <span class="lbl" style="margin-top:8px">${this.t("valveSensor")}</span>
        <select data-bind="${bind("valve_sensor")}"><option value="">${this.t("none")}</option>
          ${valves.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.valve_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.valve_sensor && m.valve_source ? `<div class="sub">${this.t("detected")}: ${esc(this._name(m.valve_source))}</div>` : ""}
        ${this._typeOf(id) !== "ac" ? this._extPushSelect(id, cfg, bind) : ""}</div>
    </div>`;
  }

  // -------- shutters: list on the left, settings of the selected shutter on the right
  _coverIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("cover."));
    for (const id of Object.keys(this._draft.covers || {})) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  _setCovers() {
    const d = this._draft;
    const ids = this._coverIds();
    if (!ids.length) return `<div class="scard"><div class="sub">${this.t("cvNone")}</div></div>`;
    if (!this._selCover || !ids.includes(this._selCover)) this._selCover = Object.keys(d.covers).find((id) => ids.includes(id)) || ids[0];
    const groups = this._floorGroups(ids);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = groups.map((g) => `<div class="lgroup">${showFloors ? `<div class="listhd">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const l = this._loc(id);
      const on = id in d.covers;
      return `<div class="mrow ${id === this._selCover ? "sel" : ""} ${on ? "" : "off"}" data-name="${esc(`${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase())}">
        <label class="ck"><input type="checkbox" data-cover-toggle="${esc(id)}" ${on ? "checked" : ""}></label>
        <button class="mname" data-sel-cover="${esc(id)}"><span>${esc(this._name(id))}</span><small>${esc(l.areaName || id)}</small></button></div>`;
    }).join("")}</div>`).join("");
    return `<div class="md">
      <div class="mlist"><div class="msearch"><input type="text" class="flt" placeholder="${this.t("filter")}"></div><div class="list">${list}</div></div>
      <div class="mdetail">${this._coverDetail(this._selCover)}</div></div>`;
  }

  _coverDetail(id) {
    const d = this._draft;
    const on = id in d.covers;
    const l = this._loc(id);
    const head = `<div class="dhead"><h3>${esc(this._name(id))}<small>${l.areaName ? esc(l.areaName) + " · " : ""}${esc(id)}</small></h3>
      ${on ? "" : `<button class="chip save" data-cover-toggle="${esc(id)}" data-on="1">+ ${this.t("cvOn")}</button>`}</div>`;
    if (!on) return `${head}<div class="sub">${this.t("cvOff")}</div>`;
    const cfg = d.covers[id] || {};
    const bind = (k) => `covers/${esc(id)}/${k}`;
    const contacts = cfg.contacts || [];
    const binary = Object.keys(this._hass.states).filter((x) => x.startsWith("binary_sensor.") && !contacts.includes(x));
    const isContact = (x) => ["window", "door", "opening", "garage_door"].includes(this._hass.states[x].attributes.device_class);
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const opt = (x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`;
    const n = (label, key, o) => this._numIn(label, bind(key), cfg[key], o);
    return `${head}<div class="dgrid">
      <div class="sec" style="grid-column:1/-1"><label class="in"><span>${this.t("copyFrom")}</span><select data-copy-cover="${esc(id)}"><option value="">${this.t("copyPick")}</option>
        ${Object.keys(d.covers || {}).filter((x) => x !== id && this._hass.states[x]).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
        <div class="sub">${this.t("copyCoverHint")}</div></div>
      <div class="sec"><h4>${this.t("cvShading")}</h4>
        ${(() => { this._sunAuto = this._sunSides(cfg.azimuth, cfg.min_elevation); return ""; })()}
        <div class="inrow">${this._azimuthIn(this.t("cvAzimuth"), bind("azimuth"), cfg.azimuth)}${this._degIn(this.t("cvLeft"), bind("azimuth_left"), cfg.azimuth_left, { min: 0, max: 180, int: true, placeholder: `${this._sunAuto[0]}°` })}${this._degIn(this.t("cvRight"), bind("azimuth_right"), cfg.azimuth_right, { min: 0, max: 180, int: true, placeholder: `${this._sunAuto[1]}°` })}</div>
        <div class="azdiag">${this._azimuthDiagram(cfg.azimuth, cfg.azimuth_left, cfg.azimuth_right, cfg.min_elevation)}</div>
        <div class="sub" style="margin:2px 0 8px">${this.t("cvAngleHint")}</div>
        <div class="in2">${this._degIn(this.t("cvElevation"), bind("min_elevation"), cfg.min_elevation, { min: 0, max: 60, placeholder: "10°" })}${this._posIn(this.t("cvShadePos"), bind("shade_position"), cfg.shade_position, 30)}</div></div>
      <div class="sec"><h4>${this.t("cvVentTitle")}</h4>
        <div class="in2">${this._posIn(this.t("cvVentPos"), bind("vent_position"), cfg.vent_position)}</div>
        <div class="sub">${this.t("cvVentHint")}</div>
        <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-rerender="1" data-bind="${bind("no_contacts")}" ${cfg.no_contacts ? "checked" : ""}> ${this.t("cvNoContacts")}</label>
        ${cfg.no_contacts ? `<div class="sub">${this.t("cvNoContactsHint")}</div>` : `<span class="lbl" style="margin-top:8px">${this.t("cvContacts")}</span>
        <div class="chips">${contacts.map((x) => `<span class="tag">${esc(this._name(x))}<button data-rm-cover-contact="${esc(id)}" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-cover-contact="${esc(id)}"><option value="">${this.t("addContact")}</option>
          ${binary.filter(isContact).sort(sortName).map(opt).join("")}
          ${this._tiltSensors(contacts).length ? `<optgroup label="${this.t("tiltGroup")}">${this._tiltSensors(contacts).sort(sortName).map(opt).join("")}</optgroup>` : ""}
          <optgroup label="…">${binary.filter((x) => !isContact(x)).sort(sortName).map(opt).join("")}</optgroup></select>
        <div class="sub">${this.t("cvContactsHint")}</div>`}</div>
      <div class="sec"><h4>${this.t("cvDaily")}</h4>
        <label class="row"><input type="checkbox" data-type="bool" data-bind="${bind("daily")}" ${cfg.daily !== false ? "checked" : ""}> ${this.t("cvDailyOn")}</label>
        ${cfg.daily !== false ? `<label class="row"><input type="checkbox" data-type="bool" data-rerender="1" data-bind="${bind("sunset_follow")}" ${cfg.sunset_follow ? "checked" : ""}> ${this.t("cvSunsetOn")}</label>
          ${cfg.sunset_follow ? `<div class="in2" style="margin-top:6px">${this._posIn(this.t("cvSunsetPos"), bind("sunset_position"), cfg.sunset_position)}</div><div class="sub">${this.t("cvSunsetHint")}</div>` : ""}` : ""}
        <div class="sub">${this.t("cvDailyHint")}</div></div>
    </div>`;
  }

  _posIn(label, bind, value, fallback = "") {
    const unit = this.t("cvUnitOpen"); // positions are always Home Assistant's: 0 = closed, 100 = fully open
    const sh = (v) => (v === "" || v === undefined || v === null ? "" : `${Number(v)} ${unit}`);
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="numeric" data-type="pos" data-bind="${bind}"
      value="${esc(sh(value))}" placeholder="${esc(sh(fallback) || "–")}"></div></label>`;
  }

  /** Contacts the way the integration finds them: binary sensors of the window/door classes, and the tilt angles
   *  (degrees, or named like a tilt sensor) on the same device. A tilt sensor without such a device is no contact. */
  _contactModel() {
    const h = this._hass, ent = h.entities || {};
    const classes = ["window", "door", "opening", "garage_door"];
    const primary = Object.keys(h.states).filter((id) => id.startsWith("binary_sensor.") && classes.includes(h.states[id].attributes.device_class));
    const byDevice = {};
    for (const id of primary) { const dev = (ent[id] || {}).device_id; if (dev) (byDevice[dev] = byDevice[dev] || []).push(id); }
    const tiltOf = {}, tiltIds = new Set();
    for (const id of Object.keys(h.states)) {
      if (!(id.startsWith("sensor.") || id.startsWith("number."))) continue;
      const dev = (ent[id] || {}).device_id;
      if (!dev || !byDevice[dev]) continue;
      const st = h.states[id];
      if (st.attributes.unit_of_measurement === "°" || /tilt|neigung|kipp|winkel/i.test(`${id} ${st.attributes.friendly_name || ""}`)) {
        (tiltOf[byDevice[dev][0]] = tiltOf[byDevice[dev][0]] || []).push(id);
        tiltIds.add(id);
      }
    }
    return { primary, tiltOf, tiltIds };
  }

  /** The tilt sensors that belong to window contact devices. */
  _tiltSensors(exclude = []) {
    return [...this._contactModel().tiltIds].filter((id) => !exclude.includes(id));
  }

  /** Compass points: 16 directions, 22.5 degrees apart (German uses O for east). */
  _compassPoints() {
    return this._lang === "de"
      ? ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
      : ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  }

  _compassName(deg) { return this._compassPoints()[Math.round(deg / 22.5) % 16]; }

  /** Understands what a phone compass shows: "225", "225°", "225° SW", "SW", "Südwest"... Returns degrees, "" for empty or null if invalid. */
  _parseAzimuth(text) {
    const t = String(text ?? "").trim();
    if (!t) return "";
    const num = t.match(/-?\d+(?:[.,]\d+)?/);
    if (num) {
      const v = parseFloat(num[0].replace(",", "."));
      return Number.isFinite(v) ? Math.round((((v % 360) + 360) % 360) * 10) / 10 : null;
    }
    const key = t.toUpperCase().replace(/Ü/g, "UE").replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/ß/g, "SS").replace(/[^A-Z]/g, "");
    const words = { NORD: 0, NORDEN: 0, NORTH: 0, NORDOST: 45, NORDOSTEN: 45, NORTHEAST: 45, OST: 90, OSTEN: 90, EAST: 90, SUEDOST: 135, SUEDOSTEN: 135, SOUTHEAST: 135,
      SUED: 180, SUEDEN: 180, SUD: 180, SOUTH: 180, SUEDWEST: 225, SUEDWESTEN: 225, SOUTHWEST: 225, WEST: 270, WESTEN: 270, NORDWEST: 315, NORDWESTEN: 315, NORTHWEST: 315 };
    if (key in words) return words[key];
    for (const list of [this._compassPoints(), ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"], ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]]) {
      const i = list.indexOf(key);
      if (i >= 0) return i * 22.5;
    }
    return null;
  }

  /** Explains the shading angles: top view (window direction and the sun range left/right) and side view (minimum sun height). */
  /**
   * How far left and right of a window direction the sun can stand in front of it at this location: over the whole year the
   * sun is above `minElev` only on some compass bearings (at 52 degrees north it never gets far north of north-east). With the
   * whole half in front of the window (90 degrees to each side) as the limit. Returns [left, right] in degrees.
   */
  /** Recommended minimum outdoor temperature for shading: 18 degrees around 50 N, a little warmer further south, cooler further north (a rule of thumb). */
  _recommendedOutdoorMin() {
    const lat = this._hass && this._hass.config && this._hass.config.latitude;
    if (typeof lat !== "number") return 18;
    return Math.round(Math.max(14, Math.min(22, 18 + (50 - Math.abs(lat)) * 0.15)));
  }

  /** Colour of a rating from 0 (good) to 1 (bad): green, through yellow, to red, with no hard edges. */
  _scoreColor(score) {
    const k = Math.max(0, Math.min(1, score));
    const stops = [[0, [52, 211, 153]], [0.5, [250, 204, 21]], [1, [239, 68, 68]]];
    for (let i = 1; i < stops.length; i++) {
      if (k <= stops[i][0]) {
        const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (k - a) / (b - a);
        return `rgb(${ca.map((c, n) => Math.round(c + (cb[n] - c) * f)).join(",")})`;
      }
    }
    return "rgb(239,68,68)";
  }

  /** A value between lo (good, 0) and hi (bad, 1), in between smooth. */
  _score(value, lo, hi) { return value == null || !Number.isFinite(Number(value)) ? null : Math.max(0, Math.min(1, (Number(value) - lo) / (hi - lo))); }

  _sunSides(azimuth, minElev) {
    const lat = this._hass && this._hass.config && this._hass.config.latitude;
    if (typeof azimuth !== "number" || typeof lat !== "number") return [90, 90];
    const rad = Math.PI / 180, phi = lat * rad, e = (Number.isFinite(Number(minElev)) ? Number(minElev) : 10) * rad;
    let left = 0, right = 0;
    for (let k = 0; k <= 40; k++) { // the declination of the sun over the year: -23.44 .. +23.44 degrees
      const dec = (-23.44 + (46.88 * k) / 40) * rad;
      for (let h = 0; h < 360; h += 1) { // the hour angle: the sun's way over the day
        const H = (h - 180) * rad;
        if (Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) < e) continue;
        const a = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / rad + 180 + 360) % 360;
        const off = ((a - azimuth + 540) % 360) - 180;
        if (off >= -90 && off <= 90) { if (off < 0) left = Math.max(left, -off); else right = Math.max(right, off); }
      }
    }
    return [Math.round(left), Math.round(right)];
  }

  _azimuthDiagram(azimuth, left, right, elevation) {
    const has = typeof azimuth === "number";
    const auto = this._sunSides(azimuth, elevation);
    const deg = (v, dflt) => (v === "" || v === undefined || v === null || !Number.isFinite(Number(v)) ? dflt : Math.max(0, Math.min(180, Number(v))));
    const lf = deg(left, auto[0]), rt = deg(right, auto[1]);
    const el = Math.max(0, Math.min(60, Number(elevation ?? 10)));
    const rad = (deg) => (deg * Math.PI) / 180;
    // top view: 0 degrees = north = up, clockwise
    const cx = 86, cy = 88, r = 56;
    const pt = (deg, len) => [(cx + len * Math.sin(rad(deg))).toFixed(1), (cy - len * Math.cos(rad(deg))).toFixed(1)];
    const dirs = this._lang === "de" ? ["N", "O", "S", "W"] : ["N", "E", "S", "W"];
    let top = `<circle class="rose" cx="${cx}" cy="${cy}" r="${r}"/><path class="rose" d="M${cx} ${cy - r - 4}V${cy + r + 4}M${cx - r - 4} ${cy}H${cx + r + 4}"/>
      <text x="${cx}" y="${cy - r - 9}" text-anchor="middle">${dirs[0]}</text><text x="${cx + r + 10}" y="${cy + 3}" text-anchor="middle">${dirs[1]}</text>
      <text x="${cx}" y="${cy + r + 17}" text-anchor="middle">${dirs[2]}</text><text x="${cx - r - 10}" y="${cy + 3}" text-anchor="middle">${dirs[3]}</text>`;
    if (has) {
      const a0 = azimuth - lf, a1 = azimuth + rt, span = lf + rt;
      const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
      if (span >= 360) top += `<circle class="sun" cx="${cx}" cy="${cy}" r="${r}"/>`;
      else if (span > 0) top += `<path class="sun" d="M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${x1} ${y1}Z"/>`;
      const [wx0, wy0] = pt(azimuth - 9, r + 1), [wx1, wy1] = pt(azimuth + 9, r + 1), [tx, ty] = pt(azimuth, r - 4);
      // the compass values of the two edges of the fan: beside each edge, the text running away from the fan
      if (span < 360) {
        const norm = (a) => Math.round(((a % 360) + 360) % 360);
        const label = (angle, away, text) => {
          // away = the direction along the rim that leads out of the fan (counterclockwise for the left edge, clockwise for the right one)
          const dx = away * Math.cos(rad(angle)), dy = away * Math.sin(rad(angle));
          const [px, py] = pt(angle, r - 14);
          // the text runs away from the fan; if it would run mostly up or down, it runs towards the middle of the compass instead
          const anchor = Math.abs(dx) > 0.5 ? (dx > 0 ? "start" : "end") : (Number(px) < cx ? "start" : "end");
          return `<text class="edge" x="${(Number(px) + dx * 7).toFixed(1)}" y="${(Number(py) + dy * 7 + 3).toFixed(1)}" text-anchor="${anchor}">${text}</text>`;
        };
        top += label(a0, -1, `L ${norm(a0)}°`) + label(a1, 1, `R ${norm(a1)}°`);
      }
      top += `<line class="dir" x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}"/><path class="win" d="M${wx0} ${wy0}A${r + 1} ${r + 1} 0 0 1 ${wx1} ${wy1}"/>
        <circle class="house" cx="${cx}" cy="${cy}" r="5"/>`;
    }
    // side view: wall on the left, the sun comes from the right; the shaded wedge is "high enough"
    const ox = 214, oy = 132, len = 74;
    const [ex, ey] = [(ox + len * Math.cos(rad(el))).toFixed(1), (oy - len * Math.sin(rad(el))).toFixed(1)];
    const side = `<line class="rose" x1="${ox - 18}" y1="${oy}" x2="${ox + len + 10}" y2="${oy}"/>
      <path class="sun" d="M${ox} ${oy}L${ex} ${ey}A${len} ${len} 0 0 0 ${ox} ${oy - len}Z"/>
      <line class="dir" x1="${ox}" y1="${oy}" x2="${ex}" y2="${ey}" stroke-dasharray="4 3"/>
      <rect class="house" x="${ox - 14}" y="${oy - 74}" width="14" height="74"/><line class="win" x1="${ox}" y1="${oy - 62}" x2="${ox}" y2="${oy - 22}"/>
      <text x="${(Number(ex) + 6).toFixed(1)}" y="${(Number(ey) + 3).toFixed(1)}">${el}°</text><text x="${ox + len - 8}" y="${oy + 16}" text-anchor="middle">${this.t("diagEl")}</text>`;
    const caption = has ? `${this.t("diagWindow")} ${azimuth}° (${this._compassName(azimuth)}) · ${this.t("diagAz")} ${this.t("diagLeft")} ${lf}° / ${this.t("diagRight")} ${rt}° · ${this.t("diagEl")} ≥ ${el}°` : this.t("diagNone");
    return `<svg viewBox="0 0 330 168" role="img" aria-label="${esc(caption)}"><title>${esc(caption)}</title>
      <text x="4" y="12" class="cap">${this.t("diagTop")}</text><text x="${ox - 18}" y="12" class="cap">${this.t("diagSide")}</text>${top}${side}</svg>
      <div class="cap2">${esc(caption)}</div>`;
  }

  _updateAzDiagram() {
    const box = this._root.querySelector(".azdiag");
    const cfg = (this._draft && this._draft.covers && this._draft.covers[this._selCover]) || null;
    if (box && cfg) box.innerHTML = this._azimuthDiagram(cfg.azimuth, cfg.azimuth_left, cfg.azimuth_right, cfg.min_elevation);
  }

  /** A number of degrees shown with its unit ("45°"); it accepts input with or without the sign. */
  _degIn(label, bind, value, { min = 0, max = 360, int = false, placeholder = "", unit = "°", sep = "" } = {}) {
    const has = typeof value === "number" && Number.isFinite(value);
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="decimal" data-type="deg" data-min="${min}" data-max="${max}" ${int ? "data-int" : ""}
      data-bind="${bind}" value="${has ? esc(`${value}${sep}${unit}`) : ""}" placeholder="${esc(placeholder)}"></div></label>`;
  }

  /** The window's direction: free text (what the phone compass shows) plus a pick list of compass points. */
  _azimuthIn(label, bind, value) {
    const has = typeof value === "number";
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="decimal" data-type="azimuth" data-bind="${bind}"
      value="${has ? esc(`${value}° ${this._compassName(value)}`) : ""}" placeholder="180° S"></div></label>`;
  }

  /** Time input with a small label; the label shows the default time if there is one. */
  _coverGeneral() {
    const cs = this._draft.cover_settings || {};
    const lux = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "illuminance")
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    if (cs.lux_sensor && !lux.includes(cs.lux_sensor)) lux.push(cs.lux_sensor);
    const ent = this._hass.entities || {};
    const ownDevices = new Set([...(this._draft.entities || []), ...Object.keys(this._draft.covers || {})].map((id) => (ent[id] || {}).device_id).filter(Boolean));
    const outdoor = Object.keys(this._hass.states).filter((x) => x.startsWith("weather.")
      || (x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature" && !ownDevices.has((ent[x] || {}).device_id)))
      .sort((a, b) => (a.startsWith("weather.") ? 0 : 1) - (b.startsWith("weather.") ? 0 : 1) || this._name(a).localeCompare(this._name(b)));
    if (cs.outdoor_sensor && !outdoor.includes(cs.outdoor_sensor)) outdoor.push(cs.outdoor_sensor);
    const n = (label, key, o) => this._numIn(label, `cover_settings/${key}`, cs[key], o);
    return `<div class="sec" style="margin-top:14px"><h4>${this.t("cvGeneral")}</h4>
      <div class="sub" style="margin:0 0 12px">${this.t("cvShadeHow")}</div>
      <span class="lbl">${this.t("cvOutdoor")}</span>
      <select data-bind="cover_settings/outdoor_sensor"><option value="">${this.t("none")}</option>
        ${outdoor.map((x) => `<option value="${esc(x)}" ${cs.outdoor_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
      <div class="in2" style="margin-top:8px">${n(this.t("cvOutdoorMin"), "outdoor_min", { min: -30, max: 50, step: 1, placeholder: String(this._recommendedOutdoorMin()) })}</div>
      <div class="sub">${this.t("cvOutdoorHint")}</div>
      <span class="lbl" style="margin-top:14px">${this.t("cvLux")}</span>
      <select data-bind="cover_settings/lux_sensor"><option value="">${this.t("none")}</option>
        ${lux.map((x) => `<option value="${esc(x)}" ${cs.lux_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
      <div class="in2" style="margin-top:8px">${n(this.t("cvLuxThr"), "lux_threshold", { min: 0, max: 200000, step: 1000, unit: "lx", placeholder: "20000" })}
        ${n(this.t("cvShadeDelay"), "shade_delay", { type: "int", min: 0, max: 120, step: 1, unit: "", placeholder: "5" })}</div>
      <div class="in2" style="margin-top:8px">${n(this.t("cvOpenDelay"), "open_delay", { type: "int", min: 0, max: 240, step: 1, unit: "", placeholder: "15" })}
        ${n(this.t("cvManualPause"), "manual_pause", { type: "int", min: 0, max: 1440, step: 5, unit: "", placeholder: "60" })}</div>
      <div class="sub">${this.t("cvGeneralHint")}</div></div>`;
  }

  // -------- windows: settings and all contacts with their state and what reacts to them
  /** Window/door contacts and tilt sensors (plus every contact that is configured somewhere). */
  _windowContacts() {
    const h = this._hass, d = this._draft || this._config || {};
    const model = this._contactModel();
    const ids = new Set(model.primary.filter((id) => this._loc(id).areaId)); // without an area a contact is not found automatically
    for (const c of Object.values(d.devices || {})) for (const id of c.window_sensors || []) ids.add(id);
    for (const c of Object.values(d.covers || {})) for (const id of c.contacts || []) ids.add(id);
    return [...ids].filter((id) => h.states[id] && !model.tiltIds.has(id)); // tilt angles are shown with their contact
  }

  /** Open/tilted/closed for a contact: its own state, or tilted if one of the tilt angles of its device is above the threshold. */
  _contactState(id) {
    const threshold = Number((this._draft || this._config || {}).tilt_threshold) || 0;
    for (const t of this._contactModel().tiltOf[id] || []) {
      const st = this._hass.states[t], n = Number(st && st.state);
      if (st && st.state !== "" && Number.isFinite(n) && n > threshold) return { open: true, label: `${this.t("winTilted")} · ${st.state}${st.attributes.unit_of_measurement || "°"}` };
    }
    return this._ownContactState(id);
  }

  _ownContactState(id) {
    const st = this._hass.states[id];
    const raw = String(st ? st.state : "").trim().toLowerCase();
    const threshold = Number((this._draft || this._config || {}).tilt_threshold) || 0;
    if (!st || ["unknown", "unavailable", ""].includes(raw)) return { open: null, label: this.t("unavailable") };
    if (["on", "open", "opened", "true", "offen"].includes(raw)) return { open: true, label: this.t("winOpen") };
    if (["tilted", "tilt", "kipp", "gekippt"].includes(raw)) return { open: true, label: this.t("winTilted") };
    if (["off", "closed", "close", "false", "zu", "geschlossen"].includes(raw)) return { open: false, label: this.t("winClosed") };
    const n = Number(raw);
    if (Number.isFinite(n)) return n > threshold ? { open: true, label: `${this.t("winTilted")} · ${raw}${st.attributes.unit_of_measurement || "°"}` } : { open: false, label: this.t("winClosed") };
    return { open: null, label: raw };
  }

  /** The entities of the central heating (read-only analysis). */
  /** Settings tab "Heat load": one card per room (Home Assistant area); a switch decides whether the room counts. */
  _setLoad() {
    const rooms = this._loadRooms();
    const cards = rooms.map((r) => {
      const on = this._roomIncluded(r);
      const cfg = this._roomLoadCfg(r);
      const bind = (k) => `room_loads/${esc(r.key)}/${k}`;
      const sizeDev = r.ids.find((x) => Number(((this._draft.devices || {})[x] || {}).room_area) > 0) || r.ids[0];
      const sizeBind = (k) => (sizeDev ? `devices/${esc(sizeDev)}/${k}` : bind(k)); // the size is the one of the radiator settings
      return `<div class="scard"><h3>${esc(r.name)}${r.ids.length ? "" : ` <small style="color:var(--dim);font-weight:400">${this.t("loadNoTrv")}</small>`}</h3>
        ${r.ids.length ? `<div class="sub" style="margin-top:0">${r.ids.map((x) => esc(this._name(x))).join(" · ")}</div>` : ""}
        <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-bind="${bind("include")}" data-rerender="1" ${on ? "checked" : ""}> ${this.t("loadIncl")}</label>
        ${on ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("roomArea"), sizeBind("room_area"), cfg.room_area, { type: "float", min: 2, max: 300, step: 0.5, unit: "m²", placeholder: "–" })}
          ${this._numIn(this.t("roomHeight"), sizeBind("room_height"), cfg.room_height, { type: "float", min: 2, max: 6, step: 0.1, unit: "m", placeholder: "2.5" })}</div>
        ${this._loadSection(`room_loads/${r.key}`, cfg, true, r.ids)}` : ""}</div>`;
    }).join("");
    return `<div class="scard"><h3>${this.t("loadTabTitle")}</h3><div class="sub" style="margin-top:0">${this.t("loadTabHint")}</div></div>${rooms.length ? cards : `<div class="sub">${this.t("loadTabNone")}</div>`}`;
  }

  _setHeating() {
    const d = this._draft, h = d.heating || (d.heating = {});
    // What each role looks like, so a list shows only entities that can be meant (not every sensor of the house) and the likeliest first.
    const num = (st) => st.state !== "" && !Number.isNaN(Number(st.state));
    const unitOf = (st) => st.attributes.unit_of_measurement;
    const kinds = {
      temp: (st) => st.entity_id.startsWith("sensor.") && (st.attributes.device_class === "temperature" || ["°C", "°F"].includes(unitOf(st))),
      text: (st) => st.entity_id.startsWith("sensor.") && !num(st) && !["unknown", "unavailable"].includes(st.state),
      energy: (st) => st.entity_id.startsWith("sensor.") && (["gas", "energy"].includes(st.attributes.device_class) || ["kWh", "Wh", "MWh", "m³", "m3", "ft³"].includes(unitOf(st))),
      binary: (st) => st.entity_id.startsWith("binary_sensor."),
      onoff: (st) => st.entity_id.startsWith("binary_sensor.") || (st.entity_id.startsWith("sensor.") && ["on", "off", "ein", "aus"].includes(String(st.state).toLowerCase())),
      value: (st, likely) => st.entity_id.startsWith("number.") || (st.entity_id.startsWith("sensor.") && num(st) && likely), // a numeric sensor only if its name fits
    };
    const roles = {
      outdoor: ["temp", /outdoor|outside|auss?en|außen/], flow: ["temp", /flow|vorlauf/], state: ["text", /energy.?manager/, /state|zustand|status/], gas: ["energy", /gas/],
      gas_pulse: ["binary", /pulse|impuls/], curve: ["value", /curve|kurve/], cutoff: ["value", /cut.?off|threshold|abschalt/], min_flow: ["value", /min.*(flow|vorlauf)/],
      dhw_active: ["onoff", /domestic.?hot.?water|warmwasser/], dhw_temp: ["temp", /tank|speicher|storage|hot.?water|warmwasser/], dhw_target: ["value", /(target|desired|ziel).*(tank|speicher|storage|water)|(tank|speicher|storage|water).*(target|desired|ziel)/],
      dhw_circ: ["onoff", /circulat|zirkul/], dhw_special: ["text", /special|sonder/],
    };
    const mode0 = (this._heatAll = this._heatAll || {});
    const integ0 = (this._heatCands || []).find((c) => c.entry_id === (d.heating_integration || ""));
    const own = new Set(integ0 ? integ0.entities || [] : []);
    const pick = (key) => {
      const [kind, ...tiers] = roles[key]; // the name patterns, the best one first
      const label = { outdoor: "heatOutdoor", flow: "heatFlow", state: "heatState", gas: "heatGas", gas_pulse: "heatGasPulse", curve: "heatCurve", cutoff: "heatCutoff", min_flow: "heatMinFlow", dhw_active: "heatDhwActive", dhw_temp: "heatDhwTemp", dhw_target: "heatDhwTarget", dhw_circ: "heatDhwCirc", dhw_special: "heatDhwSpecial" }[key];
      const states = Object.values(this._hass.states);
      // 0 = the chosen integration's entities, 1 = the whole house (the gas meter is rarely part of the boiler's integration), 2 = everything
      const mode = mode0[key] ?? (integ0 && !["gas", "gas_pulse"].includes(key) ? 0 : 1);
      const rank = (st) => {
        const text = `${st.entity_id} ${this._name(st.entity_id)}`.toLowerCase();
        const i = tiers.findIndex((re) => re.test(text));
        return i < 0 ? tiers.length : i;
      };
      const fitting = (st) => kinds[kind](st, rank(st) < tiers.length);
      const fits = mode === 2 ? (st) => ["sensor", "binary_sensor", "number"].includes(st.entity_id.split(".")[0]) : mode === 0 ? (st) => own.has(st.entity_id) && fitting(st) : fitting;
      let list = states.filter((st) => fits(st) || st.entity_id === h[key]).sort((a, b) => rank(a) - rank(b) || this._name(a.entity_id).localeCompare(this._name(b.entity_id)));
      if (mode === 0 && list.filter((st) => st.entity_id !== h[key]).length === 0) list = states.filter((st) => own.has(st.entity_id)); // nothing fits: everything of the integration
      const opt = (st) => `<option value="${esc(st.entity_id)}" ${h[key] === st.entity_id ? "selected" : ""}>${esc(this._name(st.entity_id))} · ${esc(st.entity_id)}</option>`;
      const likely = list.filter((st) => rank(st) < tiers.length), others = list.filter((st) => rank(st) === tiers.length);
      const energy = key === "gas" && (d.heating_type || "gas") === "gas" ? `<option value="__energy__" ${h.gas === "__energy__" ? "selected" : ""} ${this._config.energy_gas ? "" : "disabled"}>${this._config.energy_gas ? `${this.t("heatGasEnergy")}: ${esc(this._name(this._config.energy_gas))}` : this.t("heatGasEnergyNone")}</option>` : "";
      return `<label class="in" style="margin-top:14px"><span>${this.t(label)}</span><select data-bind="heating/${key}" data-heat-role="${key}"><option value="">${this.t("none")}</option>${energy}
        ${likely.length ? `<optgroup label="${this.t("pickLikely")}">${likely.slice(0, 20).map(opt).join("")}</optgroup>` : ""}
        ${others.length ? `<optgroup label="${mode === 2 ? this.t("pickAll") : this.t("pickOthers")}">${others.slice(0, mode === 2 ? 400 : 60).map(opt).join("")}</optgroup>` : ""}
        ${mode === 2 ? "" : `<option value="__all__">${this.t(mode === 0 ? "pickHouse" : "pickShowAll")}</option>`}</select></label>`;
    };
    const cands = this._heatCands;
    if (cands === undefined) this._loadHeatCandidates();
    const integ = `<label class="in" style="margin-top:10px"><span>${this.t("heatIntegration")}</span><select data-heat-integ="1"><option value="">${this.t("heatIntegrationPick")}</option>
        ${(cands || []).map((c) => `<option value="${esc(c.entry_id)}" ${d.heating_integration === c.entry_id ? "selected" : ""}>${esc(c.domain)} · ${esc(c.title)}</option>`).join("")}</select></label>
      <div class="sub">${cands == null ? "…" : integ0 ? this.t("heatIntegrationChosen").replace("{n}", own.size) : cands.length ? this.t("heatIntegrationHint") : this.t("heatIntegrationNone")}</div>`;
    const tab = this._heatSetTab = ["heating", "dhw", "gas"].includes(this._heatSetTab) ? this._heatSetTab : "heating";
    const tabs = [["heating", this.t("heatSetTabHeating")], ["dhw", this.t("dhwTitle")], ["gas", this.t("heatSetTabGas")]]
      .map(([id, label]) => `<button role="tab" aria-selected="${tab === id}" class="htab ${tab === id ? "on" : ""}" data-heat-set-tab="${id}">${esc(label)}</button>`).join("");
    const fields = (html) => `<div class="hfields">${html}</div>`;
    const panes = {
      heating: `<div class="scard"><h3>${this.t("heatingTitle")}</h3><div class="sub" style="margin-top:0">${this.t("heatingSetHint")}</div>
        <label class="in" style="margin-top:10px"><span>${this.t("heatTypeTitle")}</span><select data-bind="heating_type" data-rerender="1">
          ${[["gas", "heatTypeGas"], ["heatpump", "heatTypeHeatpump"], ["other", "heatTypeOther"]].map(([k, l]) => `<option value="${k}" ${(d.heating_type || "gas") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
        <div class="sub">${this.t("heatTypeHint")}</div>
        ${integ}
        ${fields(`${pick("outdoor")}${pick("flow")}${pick("state")}`)}
        <div class="sub" style="margin-top:14px">${this.t("heatingSetHint2")}</div>
        ${fields(`${pick("curve")}${pick("cutoff")}${pick("min_flow")}`)}</div>`,
      dhw: `<div class="scard"><h3>${this.t("dhwTitle")}</h3><div class="sub" style="margin-top:0">${this.t("heatingSetHint3")}</div>
        ${fields(`${pick("dhw_active")}${pick("dhw_temp")}${pick("dhw_target")}${pick("dhw_circ")}${pick("dhw_special")}`)}</div>`,
      gas: `<div class="scard"><h3>${this.t("heatSetTabGas")}</h3>
        ${fields(`${pick("gas")}${pick("gas_pulse")}`)}
        ${(d.heating_type || "gas") === "gas" ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("heatPulseM3"), "heating_pulse_m3", d.heating_pulse_m3, { min: 0.0001, max: 10, step: 0.001, unit: "m³", placeholder: "0.01" })}${this._numIn(this.t("heatKwhPerM3"), "heating_kwh_per_m3", d.heating_kwh_per_m3, { min: 1, max: 20, step: 0.1, unit: "kWh/m³", placeholder: "10.3" })}</div>
        <div class="sub">${this.t("heatPulseHint")} <b>${this.t("heatPulseResult")}: ${(((Number(d.heating_pulse_m3) || 0.01) * (Number(d.heating_kwh_per_m3) || 10.3))).toFixed(3)} kWh</b></div>`
          : `<div class="in2" style="margin-top:8px">${this._numIn(this.t("heatKwhPulse"), "heating_kwh_per_pulse", d.heating_kwh_per_pulse, { min: 0.000001, max: 100, step: 0.0001, unit: "kWh", placeholder: "0.001" })}</div>
        <div class="sub">${this.t("heatPulseHint")} <b>${this.t("heatPulseResult")}: ${(Number(d.heating_kwh_per_pulse) || 0.001).toFixed(4)} kWh</b></div>`}</div>`,
    };
    return `<div class="htabs" role="tablist" style="margin-bottom:12px">${tabs}</div>${panes[tab]}${tab === "heating" ? `<div class="scard"><h3>${this.t("applyTitle")}</h3>
        <label class="row"><input type="checkbox" data-type="bool" data-bind="heating_apply/allowed" ${(d.heating_apply || {}).allowed ? "checked" : ""}> ${this.t("applyAllow")}</label>
        <div class="sub">${this.t("applyHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("heatCurve") + " min", "heating_apply/curve_min", (d.heating_apply || {}).curve_min, { min: 0.2, max: 3.5, step: 0.05, unit: "", placeholder: "0.8" })}${this._numIn(this.t("heatCurve") + " max", "heating_apply/curve_max", (d.heating_apply || {}).curve_max, { min: 0.2, max: 3.5, step: 0.05, unit: "", placeholder: "1.6" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("heatCutoff") + " min", "heating_apply/cutoff_min", (d.heating_apply || {}).cutoff_min, { min: 5, max: 30, step: 0.5, placeholder: "14" })}${this._numIn(this.t("heatCutoff") + " max", "heating_apply/cutoff_max", (d.heating_apply || {}).cutoff_max, { min: 5, max: 30, step: 0.5, placeholder: "19" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("heatMinFlow") + " min", "heating_apply/min_flow_min", (d.heating_apply || {}).min_flow_min, { min: 15, max: 60, step: 1, placeholder: "25" })}${this._numIn(this.t("heatMinFlow") + " max", "heating_apply/min_flow_max", (d.heating_apply || {}).min_flow_max, { min: 15, max: 60, step: 1, placeholder: "40" })}</div></div>` : ""}`;
  }

  async _loadHeatCandidates() {
    this._heatCands = null; // loading: asked only once
    try {
      this._heatCands = (await this._hass.callWS({ type: "climate_assistant/get_heating_candidates" })).candidates || [];
    } catch (e) {
      this._heatCands = [];
    }
    if (this._view === "settings" && this._tab === "heating") this._renderSettings();
  }

  /** Apply a recommended value to the boiler (only after a confirmation; the backend checks it once more). */
  async _heatApply(param, value) {
    const names = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff"), min_flow: this.t("heatMinFlow") };
    const old = ((this._heat || {}).live || {})[param];
    if (!window.confirm(this.t("applyConfirm").replace("{name}", names[param]).replace("{old}", old ?? "–").replace("{new}", value))) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/apply_heating", param, value });
      this._heatMsg = this.t("applyDone").replace("{name}", names[param]).replace("{new}", value);
    } catch (e) {
      this._heatMsg = `${this.t("applyFailed")}: ${e.message || ""}`;
    }
    if (this._view === "heating") this._openHeating(); // not when the user has gone elsewhere meanwhile
  }

  async _heatReset() {
    if (!window.confirm(this.t("resetConfirm"))) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/reset_heating" });
      this._heatMsg = this.t("resetDone");
    } catch (e) {
      this._heatMsg = `${this.t("applyFailed")}: ${e.message || ""}`;
    }
    if (this._view === "heating") this._openHeating(); // not when the user has gone elsewhere meanwhile
  }

  // ------------------------------------------------------------ room air
  async _openAir() {
    this._view = "air";
    this._markHeader();
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("airTitle")}</span>`;
    const token = (this._airReq = (this._airReq || 0) + 1);
    if (!this._air) R.querySelector(".grid").innerHTML = `<div class="empty">…</div>`;
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_air", days: this._airDays || 7 });
      if (token !== this._airReq) return;
      this._air = res;
    } catch (e) {
      if (token !== this._airReq) return;
      this._air = { rooms: [], limits: {} };
    }
    if (this._view === "air") this._renderAir();
  }

  /** A small line chart of one value over the last 24 hours with the limits as dashed lines. */
  _airChart(series, col, lines, unit) {
    const rows = (series || []).filter((r) => typeof r[col] === "number");
    if (rows.length < 3) return "";
    const W = 300, H = 56, pad = 4;
    const end = rows[rows.length - 1][0], start = Math.min(rows[0][0], end - 6 * 3600);
    const vals = rows.map((r) => r[col]);
    let lo = Math.min(...vals, ...lines.map((l) => l.v)), hi = Math.max(...vals, ...lines.map((l) => l.v));
    if (hi - lo < 1) { lo -= 1; hi += 1; }
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * pad) + pad).toFixed(1);
    const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
    let d = "", prev = null;
    for (const r of rows) { d += prev === null || r[0] - prev > 30 * 60 ? `M${x(r[0])} ${y(r[col])}` : `L${x(r[0])} ${y(r[col])}`; prev = r[0]; }
    const last = rows[rows.length - 1][col];
    return `<svg class="airchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${unit} ${Math.round(last)}`)}">
      ${lines.map((l) => `<line class="al ${l.cls}" x1="${pad}" x2="${W - pad}" y1="${y(l.v)}" y2="${y(l.v)}"/>`).join("")}
      <path class="ap" d="${d}"/></svg>`;
  }

  _renderAir() {
    const R = this._root, a = this._air || { rooms: [] }, rooms = a.rooms || [], lim = a.limits || {};
    const days = this._airDays || 7;
    const count = (v) => rooms.filter((r) => r.verdict === v).length;
    const verdictText = (v) => this.t(v === "good" ? "airGood" : v === "mid" ? "airMid" : v === "bad" ? "airBad" : "airCollect");
    const pct = (v) => Math.round((v || 0) * 100);
    const val = (v, unit = "") => (v == null ? "–" : `${v}${unit}`);
    const cards = rooms.map((r) => {
      const n = r.now || {}, st = r.stats || {};
      const tiles = [
        n.hum != null ? `<div class="at"><span>${this.t("airHum")}</span><b class="${n.hum >= (lim.hum_high || 70) ? "bad" : n.hum < (lim.hum_low || 35) ? "mid" : ""}">${Math.round(n.hum)} %</b>${n.dew != null ? `<small>${this.t("airDew").replace("{d}", n.dew)}</small>` : ""}</div>` : "",
        n.co2 != null ? `<div class="at"><span>${this.t("airCo2")}</span><b class="${n.co2 >= (lim.co2_bad || 1400) ? "bad" : n.co2 >= (lim.co2_mid || 1000) ? "mid" : ""}">${Math.round(n.co2)} ppm</b></div>` : "",
        n.voc != null ? `<div class="at"><span>${this.t("airVoc")}</span><b>${Math.round(n.voc)} ${esc(n.voc_unit || "")}</b></div>` : "",
        n.temp != null ? `<div class="at"><span>${this.t("airTemp")}</span><b>${n.temp.toFixed(1)}${this._hass.config.unit_system.temperature}</b></div>` : "",
      ].join("");
      const ch1 = this._airChart(r.series, 1, [{ v: lim.hum_high || 70, cls: "bad" }], "%"), ch2 = this._airChart(r.series, 2, [{ v: lim.co2_mid || 1000, cls: "mid" }, { v: lim.co2_bad || 1400, cls: "bad" }], "ppm");
      const charts = (ch1 ? `<div class="airl">${this.t("airHum")} · ${this.t("airLast24")}</div>${ch1}` : "") + (ch2 ? `<div class="airl">${this.t("airCo2")} · ${this.t("airLast24")}</div>${ch2}` : "");
      const lines = [
        st.hum_avg != null ? this.t("airStatHum").replace("{a}", Math.round(st.hum_avg)).replace("{lo}", Math.round(st.hum_min)).replace("{hi}", Math.round(st.hum_max)).replace("{h}", pct(st.hum_high)).replace("{l}", pct(st.hum_low)) : "",
        r.venting ? this.t(r.venting.avg_drop > 0.5 ? "airVent" : "airVentNone").replace("{n}", r.venting.count).replace("{m}", r.venting.avg_minutes).replace("{d}", r.venting.avg_drop) : "",
        st.co2_avg != null ? this.t("airStatCo2").replace("{a}", st.co2_avg).replace("{m}", st.co2_max).replace("{mid}", pct(st.co2_mid)).replace("{bad}", pct(st.co2_bad)) : "",
      ].filter(Boolean);
      const flagKey = { mould: "airFlagMould", humid: "airFlagHumid", dry: "airFlagDry", co2_bad: "airFlagCo2Bad", co2_mid: "airFlagCo2Mid" };
      return `<div class="aircard ${esc(r.verdict || "none")}" data-room="${esc(r.key)}">
        <div class="airhd"><h3>${esc(r.name)}</h3><span class="airv ${esc(r.verdict || "none")}">${verdictText(r.verdict)}</span></div>
        <div class="airtiles">${tiles}</div>
        ${charts}
        ${r.verdict === null ? `<div class="sub">${this.t("airNoRoomData")}</div>` : (r.flags || []).map((f) => `<div class="airflag ${esc(f[1])}">${this.t(flagKey[f[0]] || "airFlagHumid")}</div>`).join("")}
        ${lines.length ? `<div class="airstats">${lines.map((l) => `<div>${esc(l)}</div>`).join("")}<div class="dim">${this.t("airStatBase").replace("{h}", st.hours)}</div></div>` : ""}
      </div>`;
    }).join("");
    R.querySelector(".grid").innerHTML = `<div class="airwrap">
      <div class="airtop"><span class="airsum">${rooms.length ? this.t("airSummary").replace("{n}", rooms.length).replace("{g}", count("good")).replace("{m}", count("mid")).replace("{b}", count("bad")) : ""}</span>
        <span class="airdays">${[1, 3, 7].map((n) => `<button class="chip ${days === n ? "on" : ""}" data-air-days="${n}">${this.t(n === 1 ? "airDay1" : "airDays").replace("{n}", n)}</button>`).join("")}</span></div>
      ${rooms.length ? `<div class="airgrid">${cards}</div>` : `<div class="empty">${this.t("airNone")}</div>`}</div>`;
  }

  async _openHeating() {
    this._view = "heating";
    this._markHeader();
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("heatingTitle")}</span>`;
    const token = (this._heatReq = (this._heatReq || 0) + 1);
    if (!this._heat) R.querySelector(".grid").innerHTML = `<div class="empty">…</div>`; // not the previous page under the new title
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_heating", days: this._heatDays || 28 });
      if (token !== this._heatReq) return; // a newer request (another range) is on its way
      this._heat = res;
    } catch (e) {
      if (token !== this._heatReq) return;
      this._heat = null;
    }
    if (this._view === "heating") { this._renderHeating(); this._startHeatLive(); }
  }

  async _setTask(id, state) {
    try { await this._hass.callWS({ type: "climate_assistant/set_task", task_id: id, state }); } catch (e) { /* the list stays as it is */ }
    this._openHeating();
  }

  async _resetTasks(ids) {
    for (const id of ids) { try { await this._hass.callWS({ type: "climate_assistant/set_task", task_id: id, state: "clear" }); } catch (e) { /* next */ } }
    this._openHeating();
  }

  async _heatBackup() {
    try {
      const data = await this._hass.callWS({ type: "climate_assistant/export_heating_data" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
      a.download = "climate-assistant-heating-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) { this._heatMsg = this.t("bkFail"); this._renderHeating(); }
  }

  async _heatImport(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm(this.t("bkImportConfirm"))) return;
      const r = await this._hass.callWS({ type: "climate_assistant/import_heating_data", data });
      this._heatMsg = this.t("bkDone").replace("{n}", r.days);
    } catch (e) { this._heatMsg = this.t("bkFail"); }
    this._openHeating();
  }

  async _heatResetRooms() {
    if (!confirm(this.t("bkConfirm"))) return;
    try { await this._hass.callWS({ type: "climate_assistant/reset_room_data" }); } catch (e) { /* unchanged */ }
    this._openHeating();
  }

  async _addMarker() {
    const d = this._markerDraft || {};
    if (!String(d.text || "").trim()) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/add_marker", text: String(d.text).trim().slice(0, 80), ...(d.day ? { day: d.day } : {}) });
      this._markerDraft = { text: "", day: "" };
    } catch (e) { /* the page shows the old list */ }
    this._openHeating();
  }

  async _deleteMarker(id) {
    try { await this._hass.callWS({ type: "climate_assistant/delete_marker", marker_id: id }); } catch (e) { /* unchanged */ }
    this._openHeating();
  }

  _heatRows() {
    const h = this._heat || {}, de = String(this._hass.language || "").startsWith("de");
    const L = (a, b) => (de ? a : b);
    const rows = [[L("Monate", "Months")], [L("Monat", "Month"), L("Heizenergie kWh", "Heating kWh"), L("Gesamt kWh", "Total kWh"), L("Gradtage", "Degree days"), L("kWh je Gradtag", "kWh per degree day")]];
    for (const m of h.months || []) rows.push([m.month, m.heat, m.kwh, m.hdd, m.hdd ? (m.heat / m.hdd).toFixed(2) : ""]);
    rows.push([], [L("Räume", "Rooms")], [L("Raum", "Room"), L("Heizstunden", "Heating h"), L("Ventil voll h", "Valve full h"), L("zu kalt h", "too cold h"), L("Ventil Ø %", "Valve avg %"), L("Aufheizen K/h", "Heating up K/h"), L("Auskühl-τ h", "Cooling τ h"), L("Fenster h", "Window h"), L("Fenster Öffnungen", "Window openings")]);
    for (const r of h.rooms || []) rows.push([this._name(r.entity_id), r.heated_h, r.full_h, r.short_h, r.valve_avg, r.rise_rate, r.cool_tau, r.win_h, r.win_n]);
    rows.push([], [L("Empfehlungen", "Recommendations")], [L("Art", "Kind"), L("Jetzt", "Now"), L("Vorschlag", "Suggestion")]);
    for (const r of h.recommendations || []) rows.push([r.kind, r.current ?? "", r.suggest ?? ""]);
    return rows;
  }

  _heatCsv() {
    if (!this._heat) return;
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "\ufeff" + this._heatRows().map((r) => r.map(q).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "climate-assistant-heating.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  _heatPrint() {
    if (!this._heat) return;
    const w = window.open("", "_blank");
    if (!w) return;
    const body = this._heatRows().map((r) => (r.length ? `<tr>${r.map((c, i) => (r.length === 1 ? `<th colspan="9" style="text-align:left;padding-top:14px">${esc(c)}</th>` : `<td>${esc(c ?? "")}</td>`)).join("")}</tr>` : "")).join("");
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Climate Assistant</title><style>body{font:13px sans-serif;margin:24px}table{border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:3px 10px}</style><h2>Climate Assistant · ${esc(new Date().toLocaleDateString(this._hass.language))}</h2><table>${body}</table>`);
    w.document.close();
    w.focus();
    w.print();
  }

  async _loadForecast() {
    if (this._forecastBusy || !(this._config || {}).weather_entity) return;
    this._forecastBusy = true;
    try { this._forecast = ((await this._hass.callWS({ type: "climate_assistant/get_heating_forecast" })) || {}).forecast || null; } catch (e) { this._forecast = null; }
    this._forecastBusy = false;
    this._forecastAt = Date.now();
    if (this._view === "heating") this._renderHeating();
  }

  _renderHeating() {
    if (!this._forecastAt || Date.now() - this._forecastAt > 3600000) this._loadForecast();
    const R = this._root, h = this._heat;
    const grid = R.querySelector(".grid");
    if (!h || !h.configured) { grid.innerHTML = `<div class="empty">${this.t("heatNoData")}</div>`; return; }
    const k = h.kpis || {}, live = h.live || {}, days = h.days || [];
    // hot water is shown when its sensors are set up (or gas was already booked to hot water)
    const hasDhw = ["dhw_temp", "dhw_target", "dhw_special", "dhw_circ", "dhw_active"].some((key) => (h.config || {})[key]) || days.some((r) => r.dhw > 0);
    const n = (v, d = 1, u = "") => (v === null || v === undefined ? "–" : `${Number(v).toFixed(d).replace(/\.0+$/, "")}${u}`);
    // a card with an "i": hover shows the explanation, a tap opens it (a phone has no hover)
    // score: 0 = good ... 1 = bad (null = no rating): colours the value and shows where it lies on a green-to-red scale
    const card = (label, value, sub, tip, score = null, scale = "") => `<div class="hcard"><div class="hl">${label}${tip ? ` <button class="tipbtn" data-tip="${tip}" data-text="${esc(this.t("tip_" + tip))}" aria-label="${esc(this.t("tipWhat"))}">ⓘ</button>` : ""}</div><div class="hv" ${score != null ? `style="color:${this._scoreColor(score)}"` : ""}>${value}</div>${sub ? `<div class="hs">${sub}</div>` : ""}${score != null ? `<div class="hscale" title="${esc(`${this.t("scaleTitle")} ${scale}`)}"><i style="left:${(score * 100).toFixed(1)}%;background:${this._scoreColor(score)}"></i></div>` : ""}</div>`;
    const liveRow = (label, value) => `<div class="ovrow"><span>${label}</span><b>${value}</b></div>`;
    const tip = (arr) => arr.join(" · ");
    // daily gas: stacked bars heating / hot water, heating degree days as dots
    const bars = (() => {
      if (!days.length) return `<div class="sub">${this.t("heatCollecting")}</div>`;
      const W = 320, H = 110, padB = 16, pad = 4, bw = (W - 2 * pad) / days.length;
      const max = Math.max(1, ...days.map((r) => r.kwh)), maxH = Math.max(1, ...days.map((r) => r.hdd || 0));
      const y = (v) => (H - padB - (v / max) * (H - padB - 8)).toFixed(1);
      const body = days.map((r, i) => {
        const x = (pad + i * bw + bw * 0.12).toFixed(1), w = (bw * 0.76).toFixed(1);
        const yHeat = y(r.heat), yTop = y(r.heat + r.dhw + r.other);
        const t = tip([r.day, `${n(r.kwh)} kWh`, `${this.t("heatKpiHeat")} ${n(r.heat)}`, `${this.t("heatDhw")} ${n(r.dhw)}`, r.hdd != null ? `${this.t("heatHdd")} ${n(r.hdd)}` : ""].filter(Boolean));
        return `<g><title>${esc(t)}</title><rect class="hb2" x="${x}" y="${yTop}" width="${w}" height="${(yHeat - yTop).toFixed(1)}"/><rect class="hb1" x="${x}" y="${yHeat}" width="${w}" height="${(H - padB - yHeat).toFixed(1)}"/></g>`;
      }).join("");
      const line = days.map((r, i) => (r.hdd == null ? "" : `${i && days[i - 1].hdd != null ? "L" : "M"}${(pad + i * bw + bw / 2).toFixed(1)} ${(H - padB - (r.hdd / maxH) * (H - padB - 8)).toFixed(1)}`)).join("");
      const first = days[0].day.slice(5), last = days[days.length - 1].day.slice(5);
      return `<svg viewBox="0 0 ${W} ${H}" class="hsvg" role="img" aria-label="${esc(this.t("heatDaily"))}">${body}<path class="hl1" d="${line}"/>
        <text x="${pad}" y="${H - 3}" class="ht">${esc(first)}</text><text x="${W - pad}" y="${H - 3}" class="ht" text-anchor="end">${esc(last)}</text></svg>
        <div class="hleg"><span style="--c:#fb923c">${this.t("heatKpiHeat")}</span>${hasDhw ? `<span style="--c:#38bdf8">${this.t("heatDhw")}</span>` : ""}<span style="--c:#e5e7eb" class="hlegtip" tabindex="0" data-text="${esc(this.t("tip_hdd"))}">${this.t("heatHdd")} ⓘ</span></div>`;
    })();
    // value per outdoor temperature (2 degree bins)
    const binChart = (field, unit, guides, max, labelKey, floor = 0) => {
      const bins = (h.bins || []).filter((b) => b[field] != null);
      if (bins.length < 2) return `<div class="sub">${this.t("heatCollecting")}</div>`;
      const W = 320, H = 118, padB = 16, padT = 12, padL = 30, pad = 6, bw = (W - padL - pad) / bins.length;
      const y = (v) => Number((H - padB - ((Math.min(Math.max(v, floor), max) - floor) / (max - floor)) * (H - padB - padT)).toFixed(1));
      const body = bins.map((b, i) => {
        const x = (padL + i * bw + bw * 0.12).toFixed(1), w = (bw * 0.76).toFixed(1), thin = b.n < 12, cx = (padL + i * bw + bw / 2).toFixed(1);
        return `<g><title>${esc(`${b.t}…${b.t + 2} °C: ${n(b[field], 0)}${unit} (${Math.round(b.n * 5 / 60 * 10) / 10} h)`)}</title><rect class="hb3 ${thin ? "thin" : ""}" x="${x}" y="${y(b[field])}" width="${w}" height="${(H - padB - y(b[field])).toFixed(1)}"/>
          <text x="${cx}" y="${(y(b[field]) - 3).toFixed(1)}" class="hv" text-anchor="middle">${n(b[field], 0)}</text>
          <text x="${cx}" y="${H - 3}" class="ht" text-anchor="middle">${b.t}…${b.t + 2}</text></g>`;
      }).join("");
      // the axis: guide lines (dashed) and the lowest/highest value, labelled in the left margin where no bar hides them
      const marks = [...new Set([...guides, floor, max])].sort((a, b) => a - b);
      const g = marks.map((v) => `<line class="hg" x1="${padL}" x2="${W - pad}" y1="${y(v)}" y2="${y(v)}"/><text x="${padL - 3}" y="${(y(v) + 3).toFixed(1)}" class="ht" text-anchor="end">${v}${unit.trim() === "%" ? " %" : "°"}</text>`).join("");
      return `<svg viewBox="0 0 ${W} ${H}" class="hsvg" role="img" aria-label="${esc(this.t(labelKey))}">${g}${body}</svg><div class="sub" style="margin-top:2px">${this.t("heatXaxis")}</div>`;
    };
    const hint = (x) => {
      const key = { mild_valves: "heatHintMild", idle: this._floorWatt(Object.values(this._config.devices || {})) > 0 ? "heatHintIdleFloor" : "heatHintIdle", cycles: "heatHintCycles", limit: "heatHintLimit", circ: "heatHintCirc", charges: "heatHintCharges" }[x.kind];
      return `<div class="hhint">${esc(this.t(key).replace("{vmax}", x.vmax).replace("{flow}", x.flow ?? "–").replace("{share}", x.share).replace("{perday}", x.perday).replace("{minutes}", x.minutes).replace("{days}", x.days).replace("{kwh}", x.kwh).replace("{cutoff}", x.cutoff ?? "–").replace("{hours}", x.hours).replace("{perday}", x.perday))}</div>`;
    };
    const conf = (c) => `<span class="rconf ${c}">${this.t("recConf_" + c)}</span>`;
    const fill = (text, x) => text.replace(/\{(\w+)\}/g, (_, key) => (x[key] === undefined || x[key] === null ? "–" : String(x[key]).replace(/\.0+$/, "")));
    const recKey = { collecting: "recCollecting", curve_down: "recCurveDown", curve_up: "recCurveUp", cutoff_down: "recCutoffDown", cycles_tip: "recCyclesTip", idle_tip: "recIdleTip", circ_tip: "recCircTip", rooms_tip: "recRoomsTip" };
    const ap = h.apply || { allowed: false, writable: {}, cooldown: {}, base: {} };
    const baseNames = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff"), min_flow: this.t("heatMinFlow") };
    const baseRows = Object.entries(ap.base || {}).map(([p, v]) => `${esc(baseNames[p] || p)} ${n(v, 2)}`).join(" · ");
    const resetBar = baseRows ? `<div class="hhint">${this.t("applyBase")}: ${baseRows} <button class="chip" data-heat-reset="1" style="margin-left:8px">${this.t("heatReset")}</button></div>` : "";
    const recs = (h.recommendations || []).length
      ? h.recommendations.map((r) => `<div class="rrec ${r.kind === "collecting" ? "muted" : ""} ${r.suggest === undefined ? "noval" : ""}">${r.suggest !== undefined ? `<div class="rval"><span>${n(r.current, 2)}</span> → <b>${n(r.suggest, 2)}</b></div>` : ""}<div class="rtxt">${esc(fill(this.t(recKey[r.kind] || "recCollecting"), r.rooms ? { ...r, rooms: r.rooms.map((id) => this._name(id)).join(", ") } : r))}${r.param && !r.can_apply && ap.allowed ? `<div class="sub">${esc(this.t(r.limit ? "applyLimit" : ap.writable[r.param] ? "applyWait" : "applyNotNumber").replace("{h}", ap.cooldown[r.param]))}</div>` : ""}</div>
        <div class="rside">${r.confidence ? conf(r.confidence) : ""}${r.can_apply ? `<button class="chip save" data-heat-apply="${r.param}" data-val="${r.suggest}">${this.t("heatApply")}</button>` : ""}</div></div>`).join("")
      : `<div class="sub" style="margin-top:0">${this.t("recNone")}</div>`;
    const paramName = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff") };
    const effects = (h.effects || []).map((e) => {
      const head = `${esc(paramName[e.param] || e.param)} ${n(e.old, 2)} → ${n(e.new, 2)} (${esc(e.day)})`;
      if (e.before == null || e.after == null) return `<div class="hhint">${head}: ${esc(this.t("effNone").replace("{n}", e.days_after))}</div>`;
      const pct = Math.round((e.after / e.before - 1) * 100);
      const weather = e.t_before != null && e.t_after != null && Math.abs(e.t_before - e.t_after) > 4 ? ` ${esc(this.t("effWeather").replace("{a}", n(e.t_before, 1)).replace("{b}", n(e.t_after, 1)))}` : "";
      return `<div class="hhint">${head}: ${esc(this.t("heatPerHdd"))} ${n(e.before, 2)} → <b>${n(e.after, 2)}</b> kWh (${pct > 0 ? "+" : ""}${pct} %).${weather}</div>`;
    }).join("");
    const diag = h.diagnosis || { kind: "none", rooms: [] };
    const roomRows = (h.rooms || []).filter((r) => r.full_h > 0 || r.short_h > 0);
    const maxFull = Math.max(1, ...roomRows.map((r) => r.full_h));
    // radiator values (saved settings) against the demand at the moment a room was too cold
    const cfgNow = this._config || {};
    const ass = cfgNow.assumptions || {};
    const annualHdd = Number(ass.annual_hdd) || 3000, scop = Number(ass.scop) || 3, roomPct = Number(ass.room_temp_pct) || 6; // your own values (settings, General) or guide values
    const radSrc = { entities: cfgNow.entities || [], devices: cfgNow.devices || {}, building_standard: cfgNow.building_standard || "" };
    const radHouse = k.house_design_w ? { design: k.house_design_w, perK: k.house_w_per_k, days: k.house_days, incl: !!k.house_incl_dhw } : null;
    const radVerdict = (r) => {
      if (!(r.short_h > 0) || !radSrc.entities.includes(r.entity_id)) return null;
      const dev = radSrc.devices[r.entity_id] || {};
      if (!this._radPower(dev, 50) && !radSrc.entities.some((x) => x !== r.entity_id && this._loc(x).areaId && this._loc(x).areaId === this._loc(r.entity_id).areaId && this._radPower(radSrc.devices[x] || {}, 50))) return { kind: "none" };
      const ck = r.flow_short != null && r.t_short != null ? this._roomCheck(r.entity_id, r.flow_short, r.t_short, radSrc, radHouse) : null;
      if (!ck || ck.share == null) return { kind: "none" };
      return { kind: ck.share < 100 ? "small" : "ok", ck, flow: r.flow_short };
    };
    const verdicts = roomRows.map((r) => [r, radVerdict(r)]).filter(([, v]) => v);
    const radSmall = verdicts.filter(([, v]) => v.kind === "small").length, radOk = verdicts.filter(([, v]) => v.kind === "ok").length;
    const radLine = (r) => {
      const v = (verdicts.find(([x]) => x === r) || [])[1];
      if (!v) return "";
      if (v.kind === "none") return `<br><small>${esc(this.t("roomsRadNone"))}</small>`;
      const ck = v.ck;
      if (v.kind === "ok") return `<br><small>${esc(this.t("roomsRadOk").replace("{p}", ck.share).replace("{f}", n(v.flow, 0)))}</small>`;
      return `<br><small class="radbad">${esc(this.t("roomsRadSmall").replace("{f}", n(v.flow, 0)).replace("{p}", ck.share).replace("{h}", ck.have).replace("{n}", ck.now))} ${esc(ck.flowNow != null ? this.t("roomsRadFlow").replace("{t}", ck.flowNow) : this.t("roomsRadNever"))}</small>`;
    };
    const roomsSec = roomRows.length ? `<div class="hsec"><h3>${this.t("roomsTitle")}</h3>
      <div class="hhint" style="padding-top:0">${esc(this.t("roomsDiag_" + diag.kind).replace("{n}", diag.rooms.length).replace("{of}", diag.of ?? "").replace("{names}", diag.rooms.map((id) => this._name(id)).join(", ")).replace("{hours}", diag.hours ?? ""))}</div>
      ${radSmall || radOk ? `<div class="hhint">${esc(this.t("roomsRadSum").replace("{a}", radSmall).replace("{b}", radOk))}</div>` : ""}
      <div class="rtable">${roomRows.map((r) => `<div class="rtr ${r.short_share >= 5 && r.short_h >= 1 ? "bad" : ""}">
        <span class="rn">${esc(this._name(r.entity_id))}</span>
        <span class="rb"><i style="width:${(r.full_h / maxFull * 100).toFixed(0)}%"></i><i class="s" style="width:${(r.short_h / maxFull * 100).toFixed(0)}%"></i></span>
        <span class="rv">${n(r.full_h)} h <small>${this.t("roomsFull")}</small></span>
        <span class="rv">${r.short_h > 0 ? `<b>${n(r.short_h)} h</b> <small>${this.t("roomsShort")}${r.deficit != null ? `, Ø −${n(r.deficit)} °C` : ""}${r.t_short != null ? `, ${n(r.t_short, 0)} °C ${this.t("roomsOutside")}` : ""}${r.flow_short != null ? `, ${this.t("roomsFlow")} ${n(r.flow_short, 0)} °C` : ""}</small>${radLine(r)}` : `<small>–</small>`}</span></div>`).join("")}</div>
      <div class="sub">${this.t("roomsNote")}</div></div>` : "";
    // room behaviour measured from operation: valve opening, heating up, cooling, window time
    const behSec = (() => {
      const rows = (h.rooms || []).filter((r) => r.valve_avg != null || r.rise_rate != null || r.cool_tau != null || r.win_h > 0);
      if (!rows.length) return "";
      const taus = rows.map((r) => r.cool_tau).filter((v) => v != null).sort((a, b) => a - b);
      const med = taus.length >= 3 ? taus[Math.floor(taus.length / 2)] : null;
      const cell = (r) => {
        const notes = [];
        if (r.valve_avg != null && r.heated_h >= 20) { if (r.valve_avg < 25) notes.push(this.t("behValveLow")); else if (r.valve_avg >= 70) notes.push(this.t("behValveHigh")); }
        if (med != null && r.cool_tau != null) { if (r.cool_tau < 0.6 * med) notes.push(this.t("behCoolFast")); else if (r.cool_tau > 1.5 * med) notes.push(this.t("behCoolSlow")); }
        if (r.rise_rate != null) notes.push(this.t("behPre").replace("{m}", Math.round(120 / r.rise_rate)));
        if (r.valve_sun != null) notes.push(this.t("behSun").replace("{a}", r.valve_sun).replace("{b}", r.valve_nosun));
        if (r.win_n >= 3) { const avg = r.win_h * 60 / r.win_n; if (avg >= 30) notes.push(this.t("behWinLong").replace("{m}", Math.round(avg))); else if (avg <= 12) notes.push(this.t("behWinShort").replace("{m}", Math.round(avg))); }
        return notes.length ? `<div class="sub" style="margin:2px 0 0">${notes.map(esc).join(" · ")}</div>` : "";
      };
      return `<div class="hsec"><h3>${this.t("behTitle")}</h3><div class="sub" style="margin-top:0">${this.t("behIntro")}</div>
        <div class="rtable">${rows.map((r) => `<div class="rtr behrow"><span class="rn">${esc(this._name(r.entity_id))}</span>
          <span class="rv"><small>${this.t("behValve")}</small> <b>${r.valve_avg != null ? r.valve_avg + " %" : "–"}</b></span>
          <span class="rv"><small>${this.t("behRise")}</small> <b>${r.rise_rate != null ? esc(this.t("behRiseVal").replace("{r}", n(r.rise_rate, 1)).replace("{m}", Math.round(60 / r.rise_rate))) : "–"}</b></span>
          <span class="rv"><small>${this.t("behCool")}</small> <b>${r.cool_tau != null ? esc(this.t("behCoolVal").replace("{t}", n(r.cool_tau, 0))) : "–"}</b></span>
          <span class="rv"><small>${this.t("behWin")}</small> <b>${r.win_h > 0 ? esc(this.t("behWinVal").replace("{h}", n(r.win_h)).replace("{n}", r.win_n)) : "–"}</b></span>
          <div style="grid-column:1 / -1">${cell(r)}</div></div>`).join("")}</div>
        <div class="sub">${this.t("behNote")}</div></div>`;
    })();
    // radiators against the heat demand of each room (from the saved settings; the same estimate as in the settings dialog)
    const radData = (() => {
      const src = radSrc, house = radHouse;
      const flow = live.flow != null ? Number(live.flow) : null, outdoor = live.outdoor != null ? Number(live.outdoor) : null;
      const groups = new Map();
      for (const x of src.entities.filter((e) => this._typeOf(e, src) !== "ac")) {
        const a = this._loc(x).areaId || x;
        if (!groups.has(a)) groups.set(a, []);
        groups.get(a).push(x);
      }
      const rows = [...groups.entries()].map(([a, ids]) => {
        const name = a !== ids[0] ? (((this._hass.areas || {})[a] || {}).name || this._name(ids[0])) : this._name(ids[0]);
        const hasRad = ids.some((x) => this._radPower(src.devices[x] || {}, flow));
        const hasSize = ids.some((x) => Number((src.devices[x] || {}).room_area) > 0);
        const area = Number(((ids.map((x) => src.devices[x] || {}).find((d) => Number(d.room_area) > 0)) || {}).room_area) || null;
        const norm = ids.reduce((a2, x) => a2 + ((this._radPower(src.devices[x] || {}, flow) || {}).norm || 0), 0);
        return { name, ids, hasRad, hasSize, area, norm, check: this._roomCheck(ids[0], flow, outdoor, src, house) };
      });
      const done = rows.filter((r) => r.check && r.check.now != null).sort((x, y) => (x.check.share ?? 999) - (y.check.share ?? 999));
      return { flow, outdoor, rows, done };
    })();
    const priceSt = cfgNow.energy_price_entity ? this._hass.states[cfgNow.energy_price_entity] : null;
    const priceLive = priceSt ? parseFloat(String(priceSt.state).replace(",", ".")) / (/ct|cent/i.test((priceSt.attributes || {}).unit_of_measurement || "") ? 100 : 1) : NaN; // a price in ct/kWh is converted to €
    const elSt = cfgNow.electricity_price_entity ? this._hass.states[cfgNow.electricity_price_entity] : null;
    const elLive = elSt ? parseFloat(String(elSt.state).replace(",", ".")) / (/ct|cent/i.test((elSt.attributes || {}).unit_of_measurement || "") ? 100 : 1) : NaN;
    const elPrice = elLive > 0 ? elLive : Number(cfgNow.electricity_price) > 0 ? Number(cfgNow.electricity_price) : null;
    const electric = h.electric || [];
    this._elec = Object.fromEntries(electric.map((e) => [e.key, e.peak_w]));
    const elKwh7 = electric.reduce((a, e) => a + (e.kwh_7 || 0), 0), elToday = electric.reduce((a, e) => a + (e.today_kwh || 0), 0), elPeak = Math.max(0, ...electric.map((e) => e.peak_w || 0));
    const price = priceLive > 0 ? priceLive : Number(cfgNow.energy_price) > 0 ? Number(cfgNow.energy_price) : null; // the entity wins, the fixed price is the fallback
    const co2 = ass.co2 != null && ass.co2 !== "" ? Number(ass.co2) : this._generator() === "gas" ? 0.2 : this._generator() === "heatpump" ? 0.38 : null; // kg per kWh: natural gas / the German electricity mix (a guide)
    const money = (kwh) => (price ? `${n(kwh * price, 2)} €` : "");
    const roomOf = (r) => (h.rooms || []).find((x) => r.ids.includes(x.entity_id)) || {};
    const rowName = (entityId) => { const r = radData.rows.find((x) => x.ids.includes(entityId)); return r ? r.name : this._name(entityId); };
    // (8) anomalies: rooms that behave differently in the last 3 days
    const anomalySec = (h.anomalies || []).length ? `<div class="hsec"><h3>${this.t("anoTitle")}</h3>${h.anomalies.map((a) => `<div class="hhint bad">${esc(this.t(a.kind === "slower" ? "anoSlower" : "anoValve").replace("{room}", rowName(a.entity_id)).replace("{now}", a.kind === "slower" ? n(a.now, 1) : a.now).replace("{before}", a.kind === "slower" ? n(a.before, 1) : a.before))}</div>`).join("")}</div>` : "";
    // (1) hydraulic balancing hints from valve opening and radiator reserve
    const balanceSec = (() => {
      const rooms = (h.rooms || []).filter((r) => r.valve_avg != null && r.heated_h >= 20);
      const high = rooms.filter((r) => r.valve_avg >= 70).map((r) => rowName(r.entity_id));
      const low = rooms.filter((r) => r.valve_avg < 25).map((r) => rowName(r.entity_id));
      if (!high.length && !low.length) return "";
      const uniq = (l) => [...new Set(l)].join(", ");
      return `<div class="hsec"><h3>${this.t("balTitle")}</h3>
        ${low.length ? `<div class="hhint">${esc(this.t("balLow").replace("{names}", uniq(low)))}</div>` : ""}
        ${high.length ? `<div class="hhint">${esc(this.t("balHigh").replace("{names}", uniq(high)))}</div>` : ""}
        <div class="sub">${this.t("balNote")}</div></div>`;
    })();
    // optional room heat load (walls, windows, ...) next to the radiators and the measured load of the house
    const loadSec = (() => {
      const src = { ...radSrc, room_loads: cfgNow.room_loads || {} };
      const incl = this._loadRooms(src).filter((r) => this._roomIncluded(r, src));
      const rows = incl.map((r) => ({ r, c: this._roomLoad(r, src) })).filter((x) => x.c && x.c.total != null);
      if (!rows.length) return "";
      const W = (v) => Math.round(v / 10) * 10;
      const full = rows.filter((x) => x.c.complete);
      const sum = full.reduce((a, x) => a + x.c.total, 0);
      const measured = this._house && this._house.design ? this._house.design : null;
      const comparable = measured && full.length === incl.length;
      return `<div class="hsec"><h3>${this.t("loadAnTitle")}</h3><div class="rtable">${rows.map(({ r, c }) => {
        const have = r.ids.reduce((a, x) => a + ((this._radPower(radSrc.devices[x] || {}, 55) || {}).now || 0), 0);
        const cover = have && c.total ? Math.round(have / c.total * 100) : null;
        return `<div class="rtr behrow"><span class="rn">${esc(r.name)}${c.complete ? "" : ` <small>(${this.t("loadAnPartialRoom")})</small>`}</span>
          <span class="rv"><small>${this.t("loadAnLoad")}</small> <b>${W(c.total)} W${c.wm2 != null ? ` · ${Math.round(c.wm2)} W/m²` : ""}${c.manual ? ` <small>(${this.t("loadAnManual")})</small>` : ""}</b></span>
          <span class="rv"><small>${this.t("loadAnRad")}</small> <b>${have ? W(have) + " W" : "–"}</b></span>
          <span class="rv"><small>${this.t("loadAnCover")}</small> <b style="color:${cover == null ? "inherit" : cover >= 100 ? "#34d399" : cover >= 80 ? "#facc15" : "#ef4444"}">${cover != null ? cover + " %" : "–"}</b></span></div>`;
      }).join("")}</div>
        ${comparable ? `<div class="hhint">${esc(this.t("loadAnSum").replace("{a}", W(sum)).replace("{b}", W(measured)).replace("{p}", Math.round((sum - measured) / measured * 100)))}</div>` : `<div class="hhint">${esc(this.t("loadAnPartial").replace("{n}", full.length).replace("{m}", incl.length))}</div>`}
        <div class="sub">${this.t("loadAnNote")}</div></div>`;
    })();
    // unheated rooms (laundry cellar): how close they stay to the heated house = the buffer they give the neighbours
    const obsSec = (() => {
      const list = (h.observed || []).filter((o) => (o.days || []).length);
      if (!list.length) return "";
      return `<div class="hsec"><h3>${this.t("obsAnTitle")}</h3>${list.map((o) => {
        const pts = o.days;
        const lastDay = pts[pts.length - 1];
        const W = 220, H = 56, pad = 4;
        const all = pts.flatMap((q) => [q.t, q.out, q.house]);
        const lo = Math.min(...all) - 1, hi = Math.max(...all) + 1;
        const x = (i) => (pts.length < 2 ? W / 2 : pad + (i / (pts.length - 1)) * (W - 2 * pad)).toFixed(1);
        const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
        const line = (key, color, dash) => `<path d="${pts.map((q, i) => `${i ? "L" : "M"}${x(i)} ${y(q[key])}`).join(" ")}" fill="none" stroke="${color}" stroke-width="1.6" ${dash ? 'stroke-dasharray="3 3"' : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
        const share = o.share, pct = share != null ? Math.round(share * 100) : null;
        const verdict = share == null ? this.t("obsAnNone") : share < 0.3 ? this.t("obsAnCold") : share < 0.6 ? this.t("obsAnMid") : this.t("obsAnWarm");
        const st = this._hass.states[o.entity_id];
        return `<div class="rtr behrow" style="display:block"><div><b>${esc(this._name(o.entity_id))}</b> <small>${st && !Number.isNaN(parseFloat(st.state)) ? n(parseFloat(st.state), 1) + " °C" : ""}</small></div>
          <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block;margin:6px 0" role="img" aria-label="${esc(this.t("obsAnTitle"))}">${line("house", "#34d399", true)}${line("out", "#38bdf8", true)}${line("t", "#facc15")}</svg>
          <small style="color:var(--dim)"><span style="color:#facc15">━</span> ${this.t("obsAnRoom")} · <span style="color:#34d399">╌</span> ${this.t("obsAnHouse")} · <span style="color:#38bdf8">╌</span> ${this.t("obsAnOut")}</small>
          <div class="hhint">${pct != null ? `<b>${pct} %</b> ${this.t("obsAnShare").replace("{n}", o.n)} ` : ""}${esc(verdict)}</div></div>`;
      }).join("")}<div class="sub">${this.t("obsAnNote")}</div></div>`;
    })();
    // (9) comparison of the rooms
    const compareSec = (() => {
      const total = radData.done.reduce((a, r) => a + (r.check.design || 0), 0);
      const week = days.slice(-7).reduce((a, r) => a + (r.heat || 0), 0);
      const rows = radData.rows.map((r) => ({ r, d: roomOf(r), wm2: r.check && r.area ? r.check.design / r.area : null })).filter((x) => x.wm2 != null || x.d.cool_tau != null || x.d.short_share != null);
      if (rows.length < 2) return "";
      rows.sort((a, b) => (b.wm2 ?? -1) - (a.wm2 ?? -1));
      return `<div class="hsec"><h3>${this.t("cmpTitle")}</h3><div class="rtable">${rows.map(({ r, d, wm2 }) => `<div class="rtr behrow"><span class="rn">${esc(r.name)}</span>
        <span class="rv"><small>${this.t("cmpLoad")}</small> <b>${wm2 != null ? n(wm2, 0) + " W/m²" : "–"}</b></span>
        <span class="rv"><small>${this.t("behCool")}</small> <b>${d.cool_tau != null ? "τ " + n(d.cool_tau, 0) + " h" : "–"}</b></span>
        <span class="rv"><small>${this.t("cmpCold")}</small> <b>${d.short_share != null ? n(d.short_share, 0) + " %" : "–"}</b></span>
        <span class="rv"><small>${this.t("cmpCost")}</small> <b>${price && total && r.check && week ? money(week * (r.check.design / total)) : "–"}</b></span></div>`).join("")}</div>
        <div class="sub">${this.t("cmpNote")}</div></div>`;
    })();
    // (2) radiator replacement and (3) low temperature: what the radiators would have to be for a lower flow temperature
    const lowTempSec = (() => {
      const done = radData.done;
      if (!done.length) return "";
      const lines = [35, 45, 55].map((T) => {
        const ok = done.filter((r) => r.check.flowDesign != null && r.check.flowDesign <= T);
        const bad = done.filter((r) => !ok.includes(r));
        return `<div class="hhint">${esc(this.t("lowLine").replace("{t}", T).replace("{a}", ok.length).replace("{b}", done.length))}${bad.length && T <= 55 ? ` <small style="color:var(--dim)">${esc(this.t("lowNot").replace("{names}", bad.map((r) => r.name).join(", ")))}</small>` : ""}</div>`;
      }).join("");
      const need55 = (design) => design / Math.pow((55 - 25) / 49.83, 1.3);
      const swaps = done.filter((r) => r.check.design && (r.check.flowDesign == null || r.check.flowDesign > 55) && (radSrc.devices[r.ids[0]] || {}).radiator_type !== "towel").slice(0, 5).map((r) => {
        const dev = radSrc.devices[r.ids[0]] || {};
        const height = Number(dev.radiator_height) || 600;
        const want = need55(r.check.design);
        const others = r.norm - ((this._radPower(dev, null) || {}).norm || 0);
        const order = ["11", "21", "22", "33"];
        const cur = order.indexOf(dev.radiator_type);
        for (const t of order.slice(Math.max(0, cur))) {
          const perM = (this._radPower({ radiator_type: t, radiator_height: height, radiator_length: 1000 }, null) || {}).norm;
          if (!perM) continue;
          const len = Math.ceil(Math.max(0, want - others) / perM * 10) * 100;
          if (len <= 2000) return `<div class="hhint">${esc(this.t("swapLine").replace("{name}", r.name).replace("{w}", Math.round(want / 10) * 10).replace("{have}", r.norm).replace("{type}", t).replace("{h}", height).replace("{l}", Math.max(400, len)))}</div>`;
        }
        return `<div class="hhint">${esc(this.t("swapNone").replace("{name}", r.name).replace("{w}", Math.round(want / 10) * 10).replace("{have}", r.norm))}</div>`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("lowTitle")}</h3>${lines}${swaps ? `<div class="hhint" style="font-weight:600;border-top:0">${this.t("swapTitle")}</div>${swaps}` : ""}<div class="sub">${this.t("lowNote")}</div></div>`;
    })();
    // (4) tomorrow: weather forecast and the heating it needs
    const fc = this._forecast && this._forecast.avg != null ? this._forecast : null;
    const forecastSec = (() => {
      if (!cfgNow.weather_entity) return "";
      if (!fc) return `<div class="hsec"><h3>${this.t("fcTitle")}</h3><div class="sub" style="margin-top:0">${this.t("fcNone")}</div></div>`;
      const hdd = fc.avg < 15 ? Math.max(0, 20 - fc.avg) : 0;
      const kwh = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * hdd : null;
      const flows = radData.rows.map((r) => (radSrc.entities.length ? this._roomCheck(r.ids[0], radData.flow, fc.avg, radSrc, radHouse) : null)).filter((c) => c && c.flowNow != null).map((c) => c.flowNow);
      const colder = radData.outdoor != null && fc.avg <= radData.outdoor - 3;
      return `<div class="hsec"><h3>${this.t("fcTitle")}</h3>
        <div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("fcLine").replace("{avg}", n(fc.avg, 0)).replace("{lo}", fc.low != null ? n(fc.low, 0) : "–").replace("{hi}", n(fc.high, 0)))}</div>
        ${kwh != null ? `<div class="hhint">${esc(this.t("fcKwh").replace("{k}", n(kwh, 0)).replace("{g}", n(hdd, 1)))}${price ? ` (${esc(money(kwh))})` : ""}</div>` : ""}
        ${flows.length ? `<div class="hhint">${esc(this.t("fcFlow").replace("{t}", Math.max(...flows)))}</div>` : ""}
        ${colder ? `<div class="hhint">${esc(this.t("fcColder").replace("{d}", n(radData.outdoor - fc.avg, 0)))}</div>` : ""}</div>`;
    })();
    // (10) the same month a year earlier, corrected for the weather by degree days
    const yearSec = (() => {
      const ms = h.months || [];
      const by = Object.fromEntries(ms.map((m) => [m.month, m]));
      const lines = ms.slice().reverse().map((m) => {
        const [y, mo] = m.month.split("-");
        const old = by[`${Number(y) - 1}-${mo}`];
        if (!old || m.hdd < 30 || old.hdd < 30 || m.days < 20 || old.days < 20) return null;
        const a = m.heat / m.hdd, b = old.heat / old.hdd, ch = Math.round((a / b - 1) * 100);
        return `<div class="hhint">${esc(this.t("yearLine").replace("{m}", `${mo}/${y}`).replace("{a}", n(a, 2)).replace("{o}", `${mo}/${Number(y) - 1}`).replace("{b}", n(b, 2)).replace("{p}", (ch > 0 ? "+" : "") + ch))}</div>`;
      }).filter(Boolean).slice(0, 4);
      if (!ms.length) return "";
      return `<div class="hsec"><h3>${this.t("yearTitle")}</h3>${lines.length ? lines.join("") : `<div class="sub" style="margin-top:0">${this.t("yearNone")}</div>`}</div>`;
    })();
    // what-if: the effect of a lower flow temperature or another room temperature on consumption and costs (from your own consumption per degree day)
    const gen = this._generator();
    const wi = this._whatif = this._whatif || { flow: 0, temp: 0 };
    const annualHeat = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * annualHdd : null; // degree days a year: your value or a guide of 3000
    const whatIfCalc = (flowD, tempD) => {
      if (annualHeat == null) return `<div class="sub" style="margin-top:0">${this.t("wiNoData")}</div>`;
      const perK = gen === "gas" ? [0.4, 0.7] : gen === "heatpump" ? [2, 3] : null;
      const parts = [[0, 0]];
      const flowSave = perK && flowD < 0 ? [-flowD * perK[0], -flowD * perK[1]] : perK && flowD > 0 ? [-flowD * perK[1], -flowD * perK[0]] : [0, 0];
      const tempSave = [-tempD * roomPct * 0.85, -tempD * roomPct * 1.15].sort((a, b) => a - b);
      const lo = Math.min(flowSave[0] + tempSave[0], flowSave[1] + tempSave[1]), hi = Math.max(flowSave[0] + tempSave[0], flowSave[1] + tempSave[1]);
      const kw = (p) => Math.round(annualHeat * p / 100 / 10) * 10;
      const fmt = (v) => (v > 0 ? "−" : v < 0 ? "+" : "±") + Math.abs(v);
      const cost = price ? ` (${fmt(Math.round(kw(lo) * price))} … ${fmt(Math.round(kw(hi) * price))} €)`.replace(/−/g, "−") : "";
      const reserve = radData.flow != null && radData.done.length ? Math.round(radData.flow - Math.max(...radData.done.map((r) => r.check.flowNow ?? 0))) : null;
      const warn = flowD < 0 ? (reserve == null ? this.t("wiNoRes") : -flowD > reserve ? this.t("wiWarn").replace("{r}", Math.max(0, reserve)) : this.t("wiOk").replace("{r}", reserve)) : "";
      const word = (v) => (v > 0 ? this.t("wiSave") : this.t("wiMore"));
      return `<div class="hhint" style="padding-top:0;border-top:0"><b>${esc(this.t("wiResult").replace("{a}", fmt(kw(lo))).replace("{b}", fmt(kw(hi))))}</b>${esc(cost)}</div>${warn ? `<div class="hhint">${esc(warn)}</div>` : ""}`;
    };
    this._wiCalc = whatIfCalc;
    const whatIfSec = `<div class="hsec"><h3>${this.t("wiTitle")}</h3>
      <div class="in2">${this._numIn(this.t("wiFlow"), "wi_flow", wi.flow, { type: "float", min: -15, max: 10, step: 1, unit: "K", placeholder: "0" }).replace('data-bind="wi_flow"', 'data-whatif="flow"')}
        ${this._numIn(this.t("wiTemp"), "wi_temp", wi.temp, { type: "float", min: -3, max: 3, step: 0.5, unit: "K", placeholder: "0" }).replace('data-bind="wi_temp"', 'data-whatif="temp"')}</div>
      <div class="wiout" style="margin-top:8px">${whatIfCalc(Number(wi.flow) || 0, Number(wi.temp) || 0)}</div>
      <div class="sub">${this.t("wiNote").replace("{h}", annualHdd).replace("{p}", n(roomPct, 0))}</div></div>`;
    // measures: what the user did, and the consumption per degree day before and after
    const md = this._markerDraft = this._markerDraft || { text: "", day: "" };
    const markerSec = `<div class="hsec"><h3>${this.t("mkTitle")}</h3>
      ${(h.markers || []).map((m) => {
        const eff = m.before != null && m.after != null ? (() => { const ch = Math.round((m.after / m.before - 1) * 100); return this.t("mkEffect").replace("{b}", n(m.before, 2)).replace("{a}", n(m.after, 2)).replace("{p}", (ch > 0 ? "+" : "") + ch); })() : this.t("mkWait").replace("{n}", m.days_after);
        return `<div class="hhint"><b>${esc(m.text)}</b> <small style="color:var(--dim)">${esc(m.day)}</small> <button class="chip" data-marker-del="${esc(m.id)}" aria-label="${esc(this.t("remove"))}">×</button><br><small>${esc(eff)}</small></div>`;
      }).join("") || `<div class="sub" style="margin-top:0">${this.t("mkNone")}</div>`}
      <div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("mkText")}</span><div class="inw"><input type="text" maxlength="80" data-marker-text="1" value="${esc(md.text)}" placeholder="${esc(this.t("mkPlaceholder"))}"></div></label>
        <label class="in"><span>${this.t("mkDay")}</span><div class="inw"><input type="date" data-marker-day="1" value="${esc(md.day)}"></div></label></div>
      <div class="chips" style="margin-top:8px"><button class="chip save" data-marker-add="1">${this.t("mkAdd")}</button></div>
      <div class="sub">${this.t("mkNote")}</div></div>`;
    // the building: heating limit, key figure per m2, which rooms to improve first, planning aid for a heat pump
    const buildingSec = (() => {
      const lines = [];
      const bt = h.balance_t;
      if (bt != null) {
        const cut = live.cutoff != null ? Number(live.cutoff) : null;
        let hint = "";
        if (cut != null && cut > bt + 1.5) hint = this.t("bldLimitHigh").replace("{c}", n(cut, 0)).replace("{s}", Math.round(bt + 1));
        else if (cut != null && cut < bt - 1.5) hint = this.t("bldLimitLow").replace("{c}", n(cut, 0));
        lines.push(`<div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("bldLimit").replace("{t}", n(bt, 1)))}${hint ? " " + esc(hint) : ""}</div>`);
      }
      const area = radData.rows.reduce((a, r) => a + (r.area || 0), 0);
      const withArea = radData.rows.filter((r) => r.area).length;
      const dhwDay = days.length ? days.reduce((a, r) => a + (r.dhw || 0), 0) / days.length : 0;
      const annualAll = annualHeat != null ? annualHeat + dhwDay * 365 : null;
      if (area > 0 && annualAll != null) {
        const v = annualAll / area;
        const cls = [[30, "A+"], [50, "A"], [75, "B"], [100, "C"], [130, "D"], [160, "E"], [200, "F"], [250, "G"]].find(([lim]) => v < lim);
        lines.push(`<div class="hhint">${esc(this.t("bldKey").replace("{v}", Math.round(v)).replace("{c}", cls ? cls[1] : "H").replace("{a}", Math.round(area)).replace("{n}", withArea).replace("{m}", radData.rows.length))}</div>`);
      }
      const cmp = radData.rows.map((r) => ({ r, w: r.check && r.area ? r.check.design / r.area : null, tau: roomOf(r).cool_tau })).filter((x) => x.w != null);
      if (cmp.length >= 3) {
        const med = cmp.map((x) => x.w).sort((a, b) => a - b)[Math.floor(cmp.length / 2)];
        const taus = cmp.map((x) => x.tau).filter((v) => v != null).sort((a, b) => a - b);
        const tmed = taus.length >= 3 ? taus[Math.floor(taus.length / 2)] : null;
        const worst = cmp.map((x) => ({ ...x, score: x.w / med + (tmed && x.tau ? tmed / x.tau : 1) })).sort((a, b) => b.score - a.score).slice(0, 3).filter((x) => x.w > med * 1.15 || (tmed && x.tau && x.tau < tmed * 0.7));
        if (worst.length) lines.push(`<div class="hhint">${esc(this.t("bldImprove").replace("{names}", worst.map((x) => `${x.r.name} (${n(x.w, 0)} W/m²${x.tau ? `, τ ${n(x.tau, 0)} h` : ""})`).join(", ")))}</div>`);
      }
      if (annualAll != null && (gen === "gas" || gen === "other")) {
        const el = annualAll / scop; // the assumed seasonal performance factor
        lines.push(`<div class="hhint">${esc(this.t("bldHeatpump").replace("{s}", n(scop, 1)).replace("{e}", Math.round(el / 10) * 10).replace("{a}", Math.round(el * 0.15 / 10) * 10).replace("{b}", Math.round(el * 0.25 / 10) * 10))}</div>`);
      }
      return lines.length ? `<div class="hsec"><h3>${this.t("bldTitle")}</h3>${lines.join("")}<div class="sub">${this.t("bldNote").replace("{h}", annualHdd)}</div></div>` : "";
    })();
    // data quality: how much data each figure rests on
    const dataSec = (() => {
      const rooms = h.rooms || [];
      const row = (label, have, need, unit) => `<div class="ovrow"><span>${esc(label)}</span><b style="color:${have >= need ? "#34d399" : "#fbbf24"}">${have} ${esc(unit)} · ${esc(this.t(have >= need ? "dqEnough" : "dqFew").replace("{n}", need))}</b></div>`;
      return `<div class="hsec"><h3>${this.t("dqTitle")}</h3>
        ${row(this.t("dqDays"), k.days || 0, 28, this.t("dqDaysUnit"))}
        ${row(this.t("dqHouse"), k.house_days || 0, 10, this.t("dqColdDays"))}
        ${row(this.t("dqRise"), rooms.filter((r) => r.rise_rate != null).length, Math.max(1, rooms.length), this.t("dqRooms"))}
        ${row(this.t("dqCool"), rooms.filter((r) => r.cool_tau != null).length, Math.max(1, rooms.length), this.t("dqRooms"))}
        ${row(this.t("dqMonths"), (h.months || []).length, 13, this.t("dqMonthsUnit"))}
        <div class="sub">${this.t("dqNote")}</div></div>`;
    })();
    const exportSec = `<div class="hsec"><h3>${this.t("exTitle")}</h3><div class="chips"><button class="chip" data-act="heat-csv">${this.t("exCsv")}</button><button class="chip" data-act="heat-print">${this.t("exPrint")}</button></div><div class="sub">${this.t("exNote")}</div></div>`;
    const dg = h.diagnostics;
    const age = (m) => (m === null || m === undefined ? "–" : m < 1 ? "<1 min" : m < 120 ? `${Math.round(m)} min` : `${Math.round(m / 60)} h`);
    const roleName = { outdoor: "heatOutdoor", flow: "heatFlow", state: "heatState", gas: "heatGas", gas_pulse: "heatGasPulse", curve: "heatCurve", cutoff: "heatCutoff", min_flow: "heatMinFlow", dhw_temp: "heatDhwTemp", dhw_target: "heatDhwTarget", dhw_special: "heatDhwSpecial", dhw_circ: "heatDhwCirc", dhw_active: "heatDhwActive" };
    const diagInner = () => { const dg = h.diagnostics; return dg ? `<h3>${this.t("diagTitle")}</h3>
      <div class="ovrow"><span>${this.t("diagNow")}</span><b>${esc({ heat: this.t("heatKpiHeat"), dhw: this.t("heatDhw"), other: this.t("diagOther") }[dg.category] || dg.category)}${dg.state_text ? ` (${esc(dg.state_text)})` : ""}</b></div>
      ${dg.gas && dg.gas.entity_id ? `<div class="ovrow"><span>${this.t("diagGas")}</span><b>${dg.gas.source === "pulse" ? `${this.t("diagPulses")}: ${dg.gas.events_today} ${this.t("diagToday")}${dg.gas.interval_s ? `, ${this.t("diagEvery")} ${n(dg.gas.interval_s, 0)} s` : ""}${dg.gas.power_kw ? `, ≈ ${n(dg.gas.power_kw)} kW` : ""}` : `${this.t("diagChanges")}: ${dg.gas.events_today} ${this.t("diagToday")}${dg.gas.step != null ? `, ${this.t("diagStep")} ${n(dg.gas.step, 3)} kWh` : ""}`}${dg.gas.since_change_min != null ? `, ${this.t("diagLast")} ${age(dg.gas.since_change_min)}` : ""}</b></div>
      <div class="ovrow"><span>${this.t("diagKwhToday")}</span><b>${this.t("heatKpiHeat")} ${n(dg.gas.kwh_today.heat, 2)} · ${this.t("heatDhw")} ${n(dg.gas.kwh_today.dhw, 2)} · ${this.t("diagOther")} ${n(dg.gas.kwh_today.other, 2)} kWh · ${dg.gas.cycles_today} ${this.t("diagRuns")}</b></div>` : ""}
      ${(dg.sensors || []).map((s) => `<div class="ovrow"><span>${esc(this.t(roleName[s.role] || "diagSensor"))}<br><small style="color:var(--dim)">${esc(s.entity_id)}</small></span><b>${s.available ? `${esc(s.state)}${s.unit ? " " + esc(s.unit) : ""} <small style="color:var(--dim)">(${this.t("diagChanged")} ${age(s.age_min)})</small>` : `<span style="color:var(--red,#f87171)">${this.t("unavailable")}</span>`}</b></div>`).join("")}
      <div class="sub">${this.t("diagHint")}</div>` : ""; };
    const diagSec = h.diagnostics ? `<div class="hsec" data-live="diag">${diagInner()}</div>` : "";
    const special = Object.entries(k.special_7 || {}).map(([key, min]) => `${esc(key)}: ${Math.round(min)} min`).join(" · ");
    const dhwProfile = h.dhw_profile || [];
    const dhwMax = Math.max(1, ...dhwProfile);
    const dhwExtra = dhwProfile.some((v) => v > 0) ? `<div class="hsec"><h3>${this.t("dhwProfile")}</h3>
      <svg viewBox="0 0 240 70" class="hsvg" style="max-width:520px;height:auto" role="img" aria-label="${esc(this.t("dhwProfile"))}">${dhwProfile.map((v, i) => `<g><title>${i}:00 · ${v} min</title><rect class="hb2" x="${(i * 10 + 1).toFixed(0)}" y="${(52 - v / dhwMax * 48).toFixed(1)}" width="8" height="${(v / dhwMax * 48).toFixed(1)}" style="fill:#38bdf8"/></g>`).join("")}
        ${[0, 6, 12, 18].map((i) => `<text x="${i * 10 + 1}" y="66" class="ht">${i}</text>`).join("")}</svg>
      ${k.circ_h_7 != null && k.circ_h_7 >= 14 ? `<div class="hhint">${esc(this.t("dhwCircLong").replace("{h}", n(k.circ_h_7, 0)))}</div>` : ""}
      <div class="sub">${this.t("dhwProfileNote")}</div></div>` : (k.circ_h_7 != null && k.circ_h_7 >= 14 ? `<div class="hsec"><div class="hhint" style="border-top:0">${esc(this.t("dhwCircLong").replace("{h}", n(k.circ_h_7, 0)))}</div></div>` : "");
    const dhwSec = hasDhw && (k.dhw_temp_7 != null || k.circ_h_7 != null || k.charges_7 != null || live.dhw_temp != null) ? `<div class="hsec"><h3>${this.t("dhwTitle")}</h3><div class="hcards" style="margin-bottom:0">
        ${card(this.t("dhwTemp"), k.dhw_temp_7 != null ? `${n(k.dhw_temp_7)} <small>°C</small>` : "–", this.t("last7"))}
        ${card(this.t("dhwTarget"), k.dhw_target != null ? `${n(k.dhw_target)} <small>°C</small>` : "–", "")}
        ${card(this.t("dhwCirc"), k.circ_h_7 != null ? `${n(k.circ_h_7)} <small>h</small>` : "–", this.t("dhwPerDay"))}
        ${card(this.t("dhwCharges"), k.charges_7 != null ? `${n(k.charges_7)}` : "–", this.t("dhwPerDay"))}</div>
        ${special ? `<div class="sub">${this.t("dhwSpecial")}: ${special} (${this.t("last7")})</div>` : ""}</div>` : "";
    const range = [7, 28, 90].map((d) => `<button class="chip ${(this._heatDays || 28) === d ? "on" : ""}" data-heat-days="${d}">${d} ${this.t("heatDaysUnit")}</button>`).join("");
    const nowInner = () => {
      const live = h.live || {}, cat = (h.diagnostics || {}).category || "other";
      const tile = (label, value, cls = "") => `<div class="htile ${cls}"><span>${label}</span><b>${value}</b></div>`;
      const chip = (label, value) => `<span class="hchip">${label} <b>${value}</b></span>`;
      return `<div class="hstate ${cat}"><i></i><div><span>${this.t("heatState")}</span><b>${esc(live.state ?? "–")}</b></div></div>
        <div class="htiles">${tile(this.t("heatOutdoor"), n(live.outdoor, 1, " °C"))}${tile(this.t("heatFlow"), n(live.flow, 1, " °C"))}${tile(this.t("heatPower"), n(live.power, 1, " kW"))}${tile(this.t("heatValveMax"), n(live.valve_max, 0, " %"))}
          ${live.dhw_temp != null ? tile(this.t("dhwTemp"), `${n(live.dhw_temp, 1)} °C${live.dhw_target != null ? ` <small>→ ${n(live.dhw_target, 1)}</small>` : ""}`) : ""}</div>
        <div class="hchips">${chip(this.t("heatCurve"), n(live.curve, 2))}${chip(this.t("heatCutoff"), n(live.cutoff, 1, " °C"))}${chip(this.t("heatMinFlow"), n(live.min_flow, 1, " °C"))}
          ${live.circulation != null ? chip(this.t("dhwCirc"), live.circulation ? this.t("stateOn") : this.t("stateOff")) : ""}${live.dhw_special != null && !/^(none|off|normal)$/i.test(live.dhw_special) ? chip(this.t("dhwSpecialShort"), esc(live.dhw_special)) : ""}</div>`; };
    this._heatLive = { diag: diagInner, now: nowInner };
    const tab = this._heatTab = ["overview", "improve", "analysis", "rad", "dhw", "data", "diag"].includes(this._heatTab) ? this._heatTab : "overview";
    const available = (id) => (id !== "diag" || h.diagnostics) && (id !== "dhw" || dhwSec);
    if (!available(tab)) this._heatTab = "overview";
    const tabs = [["overview", this.t("heatTabOverview")], ["improve", this.t("heatTabImprove")], ["analysis", this.t("heatTabAnalysis")], ["rad", this.t("heatTabRad")], ["dhw", this.t("dhwTitle")], ["data", this.t("heatTabData")], ["diag", this.t("diagTitle")]]
      .filter(([id]) => available(id)).map(([id, label]) => `<button role="tab" aria-selected="${this._heatTab === id}" class="htab ${this._heatTab === id ? "on" : ""}" data-heat-tab="${id}">${esc(label)}</button>`).join("");
    // ratings: energy per degree day against the earlier days of the range (lower is better), runs per day and their length, idle running
    const hddDays = days.slice(0, -7).filter((r) => r.hdd != null && r.hdd >= 3 && r.heat > 0);
    const baseHdd = hddDays.length >= 7 ? hddDays.reduce((a, r) => a + r.heat, 0) / hddDays.reduce((a, r) => a + r.hdd, 0) : null;
    // until there are enough earlier days: a rough fixed guide (TODO: drop it once the own history is enough; a heat pump needs about a third of the energy, "other" has no guide)
    const g = this._generator();
    const guide = g === "gas" ? [1.5, 6] : g === "heatpump" ? [0.5, 2] : null;
    const hddOwn = baseHdd && k.kwh_per_hdd_7 != null;
    // today against what the same weather needed on the earlier days (heating energy per degree day), scaled to the part of the day that has passed; only from noon on and with a baseline of its own
    const nowL = new Date(), today = days[days.length - 1];
    const frac = (nowL.getHours() * 60 + nowL.getMinutes()) / 1440;
    const todayOk = baseHdd && today && today.day === `${nowL.getFullYear()}-${String(nowL.getMonth() + 1).padStart(2, "0")}-${String(nowL.getDate()).padStart(2, "0")}` && today.hdd != null && today.hdd >= 3 && frac >= 0.5;
    const todayScore = todayOk ? this._score(today.heat / (baseHdd * today.hdd * frac), 0.8, 1.4) : null;
    const hddScore = hddOwn ? this._score(k.kwh_per_hdd_7 / baseHdd, 0.85, 1.25) : guide && k.kwh_per_hdd_7 != null ? this._score(k.kwh_per_hdd_7, guide[0], guide[1]) : null;
    const cycScore = k.cycles_per_day_7 == null ? null : Math.max(this._score(k.cycles_per_day_7, 4, 20), k.cycle_minutes_7 != null ? this._score(k.cycle_minutes_7, 20, 4) ?? 0 : 0);
    const floorHouse = this._floorWatt(Object.values(this._config.devices || {})) > 0; // a mechanically regulated underfloor loop draws heat while every valve is shut: part of the idle share is intended
    const idleScore = floorHouse && k.idle_share_14 != null ? Math.min(0.45, this._score(k.idle_share_14, 5, 35)) : this._score(k.idle_share_14, 5, 35);
    const kpis = `<div class="hcards">
        ${card(this.t("heatToday"), `${n(k.today_kwh)} <small>kWh</small>`, "", "gas", todayScore, this.t("scaleToday"))}
        ${card(this.t("heatPerHdd"), k.kwh_per_hdd_7 != null ? `${n(k.kwh_per_hdd_7, 2)} <small>kWh</small>` : "–", this.t(k.incl_dhw ? "heatPerHddSubAll" : "heatPerHddSub"), "hdd", hddScore, this.t(hddOwn ? "scaleHdd" : "scaleHddGuide"))}
        ${card(this.t("heatCycles"), k.cycles_per_day_7 != null ? `${n(k.cycles_per_day_7)}` : "–", k.cycle_minutes_7 != null ? `Ø ${n(k.cycle_minutes_7)} min` : this.t("last7"), "cycles", cycScore, this.t("scaleCycles"))}
        ${card(this.t("heatIdle"), k.idle_share_14 != null ? `${k.idle_share_14} <small>%</small>` : "–", this.t(floorHouse ? "heatIdleSubFloor" : "heatIdleSub"), "idle", idleScore, this.t("scaleIdle"))}
        ${electric.length ? card(this.t("elCardTitle"), `${n(elKwh7)} <small>kWh</small>`, `${this.t("elCardSub").replace("{t}", n(elToday, 1)).replace("{w}", Math.round(elPeak))}${elPrice ? ` · ${this.t("elCost").replace("{c}", n(elKwh7 * elPrice, 2))}` : ""}`, "el") : ""}
      </div>`;
    // weekly report: the last 7 days against the 7 before, weather corrected by degree days
    const weekSec = (() => {
      const heating = (list) => ({ k: list.reduce((a, r) => a + (r.heat || 0), 0), g: list.reduce((a, r) => a + (r.hdd || 0), 0) });
      const last = days.slice(-7), prev = days.slice(-14, -7);
      if (last.length < 7) return `<div class="hsec"><h3>${this.t("weekTitle")}</h3><div class="sub" style="margin-top:0">${this.t("weekNoData")}</div></div>`;
      const a = heating(last), b = prev.length === 7 ? heating(prev) : null;
      const per = (x) => (x.g >= 5 ? n(x.k / x.g, 2) : "–");
      const lines = [this.t("weekNow").replace("{k}", n(a.k, 0)).replace("{g}", n(a.g, 0)).replace("{p}", per(a))];
      if (b) lines.push(this.t("weekPrev").replace("{k}", n(b.k, 0)).replace("{g}", n(b.g, 0)).replace("{p}", per(b)));
      if (b && a.g >= 5 && b.g >= 5) {
        const ch = Math.round((a.k / a.g) / (b.k / b.g) * 100 - 100);
        lines.push(Math.abs(ch) < 4 ? this.t("weekSame") : ch < 0 ? this.t("weekBetter").replace("{p}", -ch) : this.t("weekWorse").replace("{p}", ch));
      }
      const wk = last.reduce((x, r) => x + (r.kwh || 0), 0);
      if (price) lines.push(this.t("weekCost").replace("{c}", n(wk * price, 2)).replace("{k}", n(wk, 0)).replace("{p}", n(price, 2)) + (co2 ? " " + this.t("weekCo2").replace("{x}", n(wk * co2, 0)) : ""));
      else if (co2) lines.push(this.t("weekCo2").replace("{x}", n(wk * co2, 0)));
      const cold = (diag.rooms || []).map((id) => this._name(id));
      lines.push(cold.length ? this.t("weekRooms").replace("{names}", cold.join(", ")) : this.t("weekRoomsNone"));
      const open = (h.recommendations || []).filter((r) => r.suggest !== undefined || /_tip$/.test(r.kind)).length;
      if (open) lines.push(this.t("weekRecs").replace("{n}", open));
      return `<div class="hsec"><h3>${this.t("weekTitle")}</h3>${lines.map((l, i) => `<div class="hhint" ${i === 0 ? 'style="padding-top:0;border-top:0"' : ""}>${esc(l)}</div>`).join("")}</div>`;
    })();
    const recSec = `<div class="hsec hrecs"><h3>${this.t("recTitle")}</h3>${this._heatMsg ? `<div class="hhint">${esc(this._heatMsg)}</div>` : ""}${recs}${resetBar}<div class="sub">${this.t("recNote")}</div></div>`;
    const hintSec = `<div class="hsec"><h3>${this.t("heatHints")}</h3>${(h.hints || []).length ? h.hints.map(hint).join("") : `<div class="sub" style="margin-top:0">${this.t("heatNoHints").replace("{n}", k.days || 0)}</div>`}</div>`;
    const radSec = (() => {
      const src = radSrc, house = radHouse;
      const { flow, outdoor, rows, done } = radData;
      if (!done.length && !rows.some((r) => r.hasRad)) return `<div class="hsec"><h3>${this.t("radTabTitle")}</h3><div class="sub" style="margin-top:0">${this.t("radTabEmpty")}</div></div>`;
      const missing = rows.filter((r) => !done.includes(r)).map((r) => `<div class="ovrow"><span>${esc(r.name)}</span><b>${esc(this.t(!r.hasRad ? "radTabMissingRad" : !r.hasSize && !house && !src.building_standard ? "radTabMissingStd" : !r.hasSize ? "radTabMissingSize" : "radTabMissingStd"))}</b></div>`).join("");
      const names = (list) => list.map((r) => esc(r.name)).join(", ");
      const never = done.filter((r) => r.check.flowDesign == null);
      const low = done.filter((r) => r.check.share != null && r.check.share < 100 && !never.includes(r));
      const big = done.filter((r) => r.check.share != null && r.check.share >= 200);
      const worst = (key) => done.reduce((a, r) => (r.check[key] != null && (!a || r.check[key] > a.check[key]) ? r : a), null);
      const wd = worst("flowDesign"), wn = worst("flowNow");
      const flowN = flow != null && wn ? wn.check.flowNow : null;
      const reserve = flowN != null ? Math.round(flow - flowN) : null;
      const gen = this._generator();
      const perK = gen === "gas" ? [0.4, 0.7] : gen === "heatpump" ? [2, 3] : null;
      const usable = reserve != null ? Math.max(0, reserve - 3) : 0; // keep 3 K as a safety margin
      const annual = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * annualHdd : null;
      const cautious = (h.diagnosis || {}).kind && h.diagnosis.kind !== "none";
      const advice = [
        never.length || reserve == null ? "" : reserve >= 6 && !cautious ? `<div class="hhint">${this.t("radTabReserve").replace("{f}", n(flow, 0)).replace("{n}", flowN).replace("{r}", reserve)}${wd && wd.check.flowDesign != null ? " " + this.t("radTabDesignNote").replace("{d}", wd.check.flowDesign) : ""}</div>` : "",
        reserve != null && reserve < 0 && wn ? `<div class="hhint bad">${this.t("radTabTight").replace("{f}", n(flow, 0)).replace("{n}", flowN).replace("{name}", esc(wn.name))}</div>` : "",
        reserve != null && reserve >= 6 && !cautious && perK && annual && usable > 0 ? `<div class="hhint">${this.t("radTabSave").replace("{a}", perK[0]).replace("{b}", perK[1]).replace("{h}", annualHdd).replace("{k}", usable).replace("{x}", Math.round(annual * perK[0] / 100 * usable / 10) * 10).replace("{y}", Math.round(annual * perK[1] / 100 * usable / 10) * 10)}</div>` : "",
        reserve != null && reserve >= 6 && cautious ? `<div class="hhint">${this.t("radTabCaution")}</div>` : "",
      ].join("");
      const msgs = advice + [
        never.length ? `<div class="hhint bad">${this.t("radTabTooSmall").replace("{names}", names(never))}</div>` : "",
        !never.length && wd ? `<div class="hhint">${this.t("radTabLimitDesign").replace("{t}", wd.check.flowDesign).replace("{name}", esc(wd.name))}</div>` : "",
        wn ? `<div class="hhint">${this.t("radTabLimitNow").replace("{t}", wn.check.flowNow).replace("{name}", esc(wn.name))}</div>` : "",
        low.length && flow != null ? `<div class="hhint bad">${this.t("radTabLow").replace("{names}", names(low))}</div>` : "",
        big.length ? `<div class="hhint">${this.t("radTabBig").replace("{names}", names(big))}</div>` : "",
      ].join("");
      const c0 = done[0] || rows.find((r) => r.check);
      const measured = !!(c0 && c0.check && c0.check.measured);
      const sum = this.t("radTabSummary").replace("{a}", done.length).replace("{b}", rows.length).replace("{w}", house ? house.design : "–").replace("{src}", this.t(measured ? "radTabSrcMeasured" : "radTabSrcStandard")).replace("{flow}", flow != null ? `${n(flow, 0)} °C` : "–").replace("{out}", outdoor != null ? `${n(outdoor, 0)} °C` : "–");
      const table = done.map((r) => {
        const ck = r.check, cls = ck.share >= 100 ? "ok" : ck.share >= 70 ? "mid" : "bad";
        const flows = [ck.flowNow != null ? this.t("radTabFlowNeed").replace("{t}", ck.flowNow) : "", ck.flowDesign != null ? this.t("radTabFlowDesign").replace("{t}", ck.flowDesign) : this.t("radTabNever")].filter(Boolean).join(" · ");
        return `<div class="rtr radrow ${cls}"><span class="rn">${esc(r.name)}</span>
          <span class="rb"><i class="${cls}" style="width:${(Math.min(ck.share ?? 0, 150) / 150 * 100).toFixed(0)}%"></i></span>
          <span class="rv"><b>${ck.share ?? "–"} %</b> <small>${ck.have != null ? this.t("radTabHave").replace("{h}", ck.have).replace("{n}", ck.now) : ""}</small></span>
          <span class="rv"><small>${esc(flows)}${ck.partial ? ` · ${esc(this.t("roomPartial"))}` : ""}</small></span></div>`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("radTabTitle")}</h3>
        <div class="sub" style="margin-top:0">${this.t("radTabIntro")}</div><div class="sub">${esc(sum)}</div>${msgs}
        ${table ? `<div class="rtable">${table}</div>` : ""}</div>
        ${missing ? `<div class="hsec"><h3>${this.t("radTabMissingTitle")}</h3>${missing}</div>` : ""}
        <div class="hsec"><div class="sub" style="margin-top:0">${this.t("radTabNote")}</div></div>`;
    })();
    // to-dos: everything the analysis found, sorted by benefit; done / later / not correct is stored for all devices
    const taskState = h.tasks || {};
    const tasks = [];
    for (const r of h.recommendations || []) if (r.suggest !== undefined && r.kind !== "collecting") tasks.push({ id: `rec:${r.kind}`, benefit: 3, text: this.t("tkRec").replace("{p}", paramName[r.param] || r.kind).replace("{a}", n(r.current, 2)).replace("{b}", n(r.suggest, 2)) });
    for (const a of h.anomalies || []) tasks.push({ id: `ano:${a.entity_id}:${a.kind}`, benefit: 3, text: this.t(a.kind === "slower" ? "anoSlower" : "anoValve").replace("{room}", rowName(a.entity_id)).replace("{now}", a.kind === "slower" ? n(a.now, 1) : a.now).replace("{before}", a.kind === "slower" ? n(a.before, 1) : a.before) });
    (() => {
      const rooms = (h.rooms || []).filter((r) => r.valve_avg != null && r.heated_h >= 20);
      const uniq = (l) => [...new Set(l)].join(", ");
      const low = rooms.filter((r) => r.valve_avg < 25).map((r) => rowName(r.entity_id)), high = rooms.filter((r) => r.valve_avg >= 70).map((r) => rowName(r.entity_id));
      if (low.length) tasks.push({ id: "bal:low", benefit: 2, text: this.t("balLow").replace("{names}", uniq(low)) });
      if (high.length) tasks.push({ id: "bal:high", benefit: 2, text: this.t("balHigh").replace("{names}", uniq(high)) });
      for (const r of rooms) if (r.win_n >= 3 && r.win_h * 60 / r.win_n >= 30) tasks.push({ id: `win:${r.entity_id}`, benefit: 1, text: this.t("tkWin").replace("{name}", rowName(r.entity_id)).replace("{m}", Math.round(r.win_h * 60 / r.win_n)) });
    })();
    for (const [r, v] of verdicts) if (v.kind === "small") tasks.push({ id: `rad:${r.entity_id}`, benefit: 2, text: this.t("tkRad").replace("{name}", rowName(r.entity_id)).replace("{p}", v.ck.share).replace("{f}", n(v.flow, 0)) });
    tasks.sort((a, b) => b.benefit - a.benefit);
    const hiddenTasks = tasks.filter((t) => taskState[t.id]);
    const shownTasks = tasks.filter((t) => !taskState[t.id]).slice(0, 6);
    const tasksSec = `<div class="hsec"><h3>${this.t("tkTitle")}</h3>
      ${shownTasks.map((t, i) => `<div class="hhint" ${i === 0 ? 'style="padding-top:0;border-top:0"' : ""}>${esc(t.text)}<div class="chips" style="margin-top:6px"><button class="chip" data-task="${esc(t.id)}" data-task-state="done">${this.t("tkDone")}</button><button class="chip" data-task="${esc(t.id)}" data-task-state="later">${this.t("tkLater")}</button><button class="chip" data-task="${esc(t.id)}" data-task-state="wrong">${this.t("tkWrong")}</button></div></div>`).join("") || `<div class="sub" style="margin-top:0">${this.t("tkNone")}</div>`}
      ${hiddenTasks.length ? `<div class="sub">${esc(this.t("tkHidden").replace("{n}", hiddenTasks.length))} <button class="chip" data-task-reset="${esc(hiddenTasks.map((t) => t.id).join("|"))}">${this.t("tkBack")}</button></div>` : ""}
      <div class="sub">${this.t("tkNote")}</div></div>`;
    // what is still missing for the analysis, with a jump to the setting
    const readySec = (() => {
      const noSize = radData.rows.filter((r) => !r.hasSize).length, noRad = radData.rows.filter((r) => !r.hasRad).length;
      const items = [
        [noSize === 0 && radData.rows.length > 0, this.t("rdSizes").replace("{n}", noSize), "devices"],
        [noRad === 0 && radData.rows.length > 0, this.t("rdRad").replace("{n}", noRad), "devices"],
        [!!cfgNow.building_standard || !!k.house_design_w, this.t("rdBuilding"), "general"],
        [!!price, this.t("rdPrice"), "general"],
        [!!cfgNow.weather_entity, this.t("rdWeather"), "general"],
        [!!cfgNow.notify_service, this.t("rdNotify"), "general"],
      ];
      const done = items.filter((i) => i[0]).length;
      return `<div class="hsec"><h3>${this.t("rdTitle")}</h3>
        <div class="hhint" style="padding-top:0;border-top:0"><b>${esc(this.t("rdProgress").replace("{a}", done).replace("{b}", items.length))}</b>
          <div class="hscale" style="margin-top:6px;background:linear-gradient(90deg,#ef4444,#facc15 50%,#34d399)"><i style="left:${(done / items.length * 100).toFixed(0)}%;background:#34d399"></i></div></div>
        ${items.filter((i) => !i[0]).map((i) => `<div class="ovrow"><span>${esc(i[1])}</span><button class="chip" data-goset="${i[2]}">${this.t("rdSet")}</button></div>`).join("")}</div>`;
    })();
    // how good were the estimates
    const backtestSec = (() => {
      const bt = h.backtest;
      const year = h.hdd_year != null ? this.t("btYear").replace("{y}", h.hdd_year).replace("{a}", annualHdd) : this.t("btYearNone").replace("{a}", annualHdd);
      return `<div class="hsec"><h3>${this.t("btTitle")}</h3>
        ${bt ? `<div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("btLine").replace("{n}", bt.weeks.length).replace("{e}", bt.mean_error))}</div>${bt.weeks.slice().reverse().map((w) => `<div class="hhint"><small>${esc(this.t("btWeek").replace("{d}", w.from).replace("{p}", w.predicted).replace("{a}", w.actual).replace("{e}", (w.error > 0 ? "+" : "") + w.error))}</small></div>`).join("")}` : `<div class="sub" style="margin-top:0">${this.t("btNone")}</div>`}
        <div class="hhint">${esc(year)}</div></div>`;
    })();
    const backupSec = `<div class="hsec"><h3>${this.t("bkTitle")}</h3><div class="chips"><button class="chip" data-act="heat-backup">${this.t("bkBackup")}</button><button class="chip" data-act="heat-import">${this.t("bkImport")}</button><button class="chip" data-act="heat-reset-rooms">${this.t("bkReset")}</button></div>
      ${this._heatMsg ? `<div class="hhint">${esc(this._heatMsg)}</div>` : ""}<input type="file" accept="application/json,.json" data-heat-import-file="1" hidden><div class="sub">${this.t("bkNote")}</div></div>`;
    // electric heating (measured): the thermostat valves of the room on days with and without it, and what the electricity costs
    const elecSec = (() => {
      if (!electric.length) return "";
      const names = Object.fromEntries(this._loadRooms(this._config).map((r) => [r.key, r.name]));
      const gasPrice = price ? price / 0.9 : null; // gas price per kWh of heat (boiler efficiency about 90 %)
      const blocks = electric.map((e) => {
        const c = e.compare || { on: { n: 0 }, off: { n: 0 } }, on = c.on, off = c.off, lines = [];
        if (on.n >= 3 && off.n >= 3 && on.valve != null && off.valve != null) {
          lines.push(this.t("elCmpValve").replace("{a}", n(on.valve, 0)).replace("{n}", on.n).replace("{oa}", n(on.out, 1)).replace("{b}", n(off.valve, 0)).replace("{m}", off.n).replace("{ob}", n(off.out, 1)));
          const diff = off.valve - on.valve;
          lines.push(this.t(diff >= 5 ? "elCmpLess" : "elCmpSame").replace("{d}", n(diff, 0)));
          if (on.out != null && off.out != null && Math.abs(on.out - off.out) > 3) lines.push(this.t("elCmpWeather").replace("{a}", n(on.out, 1)).replace("{b}", n(off.out, 1)));
        } else lines.push(this.t("elCmpFew").replace("{n}", on.n).replace("{m}", off.n));
        if (on.kwh != null) lines.push(this.t("elCmpUse").replace("{k}", n(on.kwh, 1)) + (elPrice ? " " + this.t("elCmpCost").replace("{c}", n(on.kwh * elPrice, 2)) : ""));
        if (elPrice && gasPrice) lines.push(this.t("elCmpPrice").replace("{e}", n(elPrice, 2)).replace("{g}", n(gasPrice, 2)).replace("{x}", n(elPrice / gasPrice, 1)));
        return `<div class="hhint" style="padding-top:0;border-top:0"><b>${esc(names[e.key] || e.key)}</b></div>${lines.map((l) => `<div class="hhint">${esc(l)}</div>`).join("")}`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("elCmpTitle")}</h3>${blocks}<div class="sub">${this.t("elCmpNote")}</div></div>`;
    })();
    // one sentence for the whole page: the worst of the four ratings above
    const rated = [[todayScore, "heatToday"], [hddScore, "heatPerHdd"], [cycScore, "heatCycles"], [idleScore, "heatIdle"]].filter(([sc]) => sc != null);
    const badOnes = rated.filter(([sc]) => sc >= 0.67).map(([, key]) => this.t(key)), midOnes = rated.filter(([sc]) => sc >= 0.34 && sc < 0.67).map(([, key]) => this.t(key));
    const level = !rated.length ? "none" : badOnes.length ? "bad" : midOnes.length ? "mid" : "ok";
    const openRecs = (h.recommendations || []).filter((r) => r.suggest !== undefined || /_tip$/.test(r.kind)).length;
    const verdict = `<div class="hverdict ${level}"><i></i><div><b>${esc(level === "none" ? this.t("verdictNone") : level === "ok" ? this.t("verdictOk") : this.t(level === "bad" ? "verdictBad" : "verdictMid").replace("{list}", (level === "bad" ? badOnes : midOnes).join(", ")))}</b>
      <span>${esc(this.t("verdictTodo").replace("{n}", shownTasks.length).replace("{r}", openRecs))}</span></div><button class="chip" data-heat-tab="improve">${this.t("verdictGo")}</button></div>`;
    const views = {
      overview: `${verdict}${kpis}<div class="hmain"><div>${tasksSec}${weekSec}${forecastSec}</div>
        <div><div class="hsec"><h3>${this.t("heatDaily")}</h3>${bars}</div></div></div>`,
      improve: `${recSec}${whatIfSec}${effects ? `<div class="hsec"><h3>${this.t("effTitle")}</h3>${effects}</div>` : ""}${markerSec}`,
      data: `${buildingSec}${yearSec}${readySec}${backtestSec}${dataSec}${exportSec}${backupSec}`,
      analysis: `${roomsSec}${elecSec}${loadSec}${obsSec}${balanceSec}${behSec}${compareSec}<div class="hgrid">
        <div class="hsec"><h3>${this.t("heatValveChart")}</h3>${binChart("vmax", " %", [50, 80], 100, "heatValveChart")}<div class="sub">${this.t("heatValveHint")}</div></div>
        <div class="hsec"><h3>${this.t("heatFlowChart")}</h3>${binChart("flow", " °C", [], Math.ceil(Math.max(...((h.bins || []).map((b) => b.flow || 0))) / 5) * 5 + 5, "heatFlowChart", Math.floor(Math.min(...((h.bins || []).filter((b) => b.flow != null).map((b) => b.flow)), 60) / 5) * 5 - 5)}</div></div>${hintSec}`,
      rad: radSec + lowTempSec,
      dhw: dhwSec ? dhwSec + dhwExtra : dhwSec,
      diag: diagSec,
    };
    this._setHtml(grid, `<div class="heatwrap">
      <div class="hhero" data-live="now">${nowInner()}</div>
      <div class="hbar"><div class="htabs" role="tablist">${tabs}</div><div class="hrange">${range}</div></div>
      <div class="sub hnote">${this.t(ap.allowed ? "heatReadOnlyApply" : "heatReadOnly")}</div>
      ${views[this._heatTab]}</div>`);
  }

  /** While the heating page is open: the diagnostics and the current values follow live, the whole page is refreshed once a minute. */
  _startHeatLive() {
    clearInterval(this._heatTimer);
    this._heatFull = Date.now();
    this._heatTimer = setInterval(() => this._heatLiveTick(), 4000);
  }

  async _heatLiveTick() {
    if (this._view !== "heating" || !this._heat) { clearInterval(this._heatTimer); this._heatTimer = null; return; }
    try {
      if (Date.now() - this._heatFull > 60000) {
        this._heat = await this._hass.callWS({ type: "climate_assistant/get_heating", days: this._heatDays || 28 });
        this._heatFull = Date.now();
        if (this._view === "heating") this._renderHeating();
        return;
      }
      const res = await this._hass.callWS({ type: "climate_assistant/get_heating_live" });
      if (this._view !== "heating" || !this._heat) return;
      this._heat.diagnostics = res.diagnostics;
      this._heat.live = res.live;
      const grid = this._root.querySelector(".grid");
      for (const key of ["diag", "now"]) {
        const el = grid.querySelector(`[data-live="${key}"]`);
        if (el && this._heatLive && this._heatLive[key]) this._setHtml(el, this._heatLive[key]());
      }
      grid._html = null; // the live parts changed: the next full render must not be skipped as "unchanged"
    } catch (e) { /* the next tick tries again */ }
  }

  /** Read-only list of what can be set generally and what per device. */
  _setOverview() {
    const data = this.t("ovData") || [];
    const at = Math.min(this._ovTab || 0, Math.max(0, data.length - 1));
    const tabs = data.map(([title], i) => `<button role="tab" aria-selected="${at === i}" class="htab ${at === i ? "on" : ""}" data-ov-tab="${i}">${esc(title)}</button>`).join("");
    const [title, text, rows] = data[at] || ["", "", []];
    return `<div class="htabs" role="tablist" style="margin-bottom:12px">${tabs}</div>
      <div class="ovsec"><h3>${esc(title)}</h3><div class="sub">${esc(text)}</div>
      ${rows.map(([name, value]) => `<div class="ovrow"><span>${esc(name)}</span><b>${esc(value)}</b></div>`).join("")}</div>`;
  }

  _setWindows() {
    const d = this._draft;
    const contacts = this._windowContacts();
    // what reacts to which contact (from the current, possibly unsaved settings)
    const areaOn = d.area_windows !== false;
    const ignored = d.ignored_contacts || [];
    const q = (this._windowFilter || "").toLowerCase();
    const inArea = (contact, device) => { const a = this._loc(contact).areaId; return !!a && a === this._loc(device).areaId; };
    const heating = (contact) => d.entities.filter((id) => {
      const c = d.devices[id] || {};
      return (c.window_sensors || []).includes(contact) || (areaOn && c.use_area_windows !== false && inArea(contact, id) && this._isContactId(contact) && !ignored.includes(contact));
    });
    const shutters = (contact) => Object.keys(d.covers || {}).filter((id) => {
      if ((d.covers[id] || {}).no_contacts) return false;
      const own = (d.covers[id] || {}).contacts || [];
      return own.length ? own.includes(contact) : inArea(contact, id) && this._isContactId(contact) && !ignored.includes(contact);
    });
    const groups = this._floorGroups(contacts);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = contacts.length ? groups.map((g) => `${showFloors ? `<div class="listhd" style="margin-top:10px">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const s = this._contactState(id), l = this._loc(id);
      const h = heating(id).map((x) => this._name(x)), c = shutters(id).map((x) => this._name(x));
      const affects = [h.length ? `${this.t("winHeating")}: ${h.map(esc).join(", ")}` : "", c.length ? `${this.t("winShutters")}: ${c.map(esc).join(", ")}` : ""].filter(Boolean).join(" · ");
      const off = ignored.includes(id);
      const dev = (this._hass.devices || {})[((this._hass.entities || {})[id] || {}).device_id] || {};
      const made = [dev.manufacturer, dev.model].filter(Boolean).join(" ");
      const hay = `${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase();
      return `<div class="wrow ${off ? "ign" : ""}" data-name="${esc(hay)}" ${q && !hay.includes(q) ? "hidden" : ""}>
        <label class="ck" title="${this.t("winUse")}"><input type="checkbox" data-contact-use="${esc(id)}" ${off ? "" : "checked"}></label>
        <i class="wdot ${s.open === null ? "unknown" : s.open ? "open" : ""}"></i>
        <div class="wn"><b title="${esc(id)}">${esc(this._name(id))}</b><small>${l.areaName ? esc(l.areaName) + " · " : ""}${made ? esc(made) + " · " : ""}${off ? this.t("winIgnored") + (affects ? " · " + this.t("winAffects") + " " + affects : "") : affects ? `${this.t("winAffects")} ${affects}` : this.t("winNoEffect")}</small></div>
        <span class="ws ${s.open ? "open" : ""}">${esc(s.label)}</span></div>`;
    }).join("")}`).join("") : `<div class="sub">${this.t("winNone")}</div>`;
    // a setting as a tile: label, the field and an "i" with the long explanation (a bubble, like on the heating page)
    const tipBtn = (hint) => `<button type="button" class="tipbtn" data-tip="1" data-text="${esc(hint)}" aria-label="${esc(this.t("tipWhat"))}">ⓘ</button>`;
    const tile = (label, hint, input) => `<div class="stile">${input(`${esc(label)} ${tipBtn(hint)}`)}</div>`;
    const nowOpen = contacts.filter((id) => this._contactState(id).open).length;
    return `<div class="cards2 wins">
      <div class="scard"><h3>${this.t("windowsSection")}</h3>
        <div class="sgrid">
          <div class="stile stoggle"><label class="swrow"><input type="checkbox" data-type="bool" data-bind="area_windows" ${d.area_windows !== false ? "checked" : ""}><span>${this.t("areaWindows")}</span></label>
            <div class="sub">${this.t("areaHint")}</div></div>
          ${tile(this.t("tiltThreshold"), this.t("tiltHint"), (lbl) => this._numIn(lbl, "tilt_threshold", d.tilt_threshold, { min: 0, max: 90, step: 1, unit: "°", placeholder: "0" }))}
          ${tile(this.t("doorDelay"), this.t("doorDelayHint"), (lbl) => this._numIn(lbl, "door_delay", d.door_delay, { type: "int", min: 0, max: 3600, step: 5, unit: "s", placeholder: this.t("lblDoorDefault") }))}
          ${tile(this.t("windowAlert"), this.t("windowAlertHint"), (lbl) => this._numIn(lbl, "window_alert", d.window_alert, { type: "int", min: 0, max: 1440, step: 5, unit: "min", placeholder: this.t("stateOff") }))}
        </div></div>
      <div class="scard"><div class="chd"><h3>${this.t("winContacts")} <small class="cnt">${contacts.length}${nowOpen ? ` · ${nowOpen} ${this.t("winOpenNow")}` : ""}</small> ${tipBtn(`${this.t("winContactsHint")} ${this.t("winContactsHint2")}`)}</h3>
        ${contacts.length ? `<div class="msearch"><input type="text" class="wflt" placeholder="${this.t("winFilter")}" value="${esc(this._windowFilter || "")}">
          <button class="chip" data-contact-all="1">${this.t("selAll")}</button><button class="chip" data-contact-all="0">${this.t("selNone")}</button></div>` : ""}</div>
        <div class="wlist">${list}</div></div>
    </div>`;
  }

  /** Contacts that count for a whole room automatically (the others only where they are chosen by hand). */
  _isContactId(id) { return this._contactModel().primary.includes(id); }

  // -------- schedules (heating and shutters): list on the left, editor on the right
  _setPlans() {
    const d = this._draft;
    const ids = d.entities.filter((id) => this._hass.states[id]);
    const n = d.schedules.length;
    if (this._selPlan >= n) this._selPlan = Math.max(0, n - 1);
    const i = this._selPlan;
    const isCover = (sc) => sc && sc.kind === "cover";
    const isAc = (sc) => sc && sc.kind === "ac";
    const radiators = ids.filter((x) => this._typeOf(x) === "radiator"), acs = ids.filter((x) => this._typeOf(x) === "ac");
    const list = d.schedules.map((sc, k) => `<button class="mname plan ${k === i ? "sel" : ""}" data-sel-plan="${k}">
      <span><b class="dot ${sc.enabled !== false ? "on" : ""}"></b>${esc(sc.name || "–")}</span>
      <small>${this.t(isCover(sc) ? "kindCover" : isAc(sc) ? "kindAc" : "kindHeating")} · ${(sc.entities || []).length} ${this.t(isCover(sc) ? "coversTab" : (sc.entities || []).length === 1 ? "deviceOne" : "deviceMany")} · ${(sc.kind === "ac" ? (sc.variants || []).reduce((n, v) => n + (v.entries || []).length, 0) : (sc.entries || []).length)} ${this.t("planWindows")}</small></button>`).join("");
    const sc = d.schedules[i];
    const head = !sc ? "" : `<div class="dhead"><input type="text" class="pname" maxlength="64" data-bind="schedules/${i}/name" value="${esc(sc.name)}">
        <label class="row"><input type="checkbox" data-type="bool" data-bind="schedules/${i}/enabled" ${sc.enabled !== false ? "checked" : ""}> ${this.t("enabled")}</label>
        <button class="chip" data-rm-schedule="${i}">${this.t("remove")}</button></div>`;
    // one row per floor: a button for the whole floor (none / some / all of its devices in the plan) and the devices
    const floorRows = (list) => {
      const groups = this._floorGroups(list);
      const showFloors = groups.some((g) => g.key !== "__none");
      return groups.map((g) => {
        const n = g.ids.filter((id) => (sc.entities || []).includes(id)).length;
        const state = n === 0 ? "none" : n === g.ids.length ? "all" : "part";
        return `<div class="fgrp">${showFloors ? `<button class="fchip ${state}" data-floor-sched="${i}" data-floor-key="${esc(g.key)}" title="${this.t("floorSelect")}">${esc(g.name)}<small>${n}/${g.ids.length}</small></button>` : ""}<div class="chips">${g.ids.map((id) => `<button class="chip ${(sc.entities || []).includes(id) ? "on" : ""}" data-arr="schedules/${i}/entities" data-val="${esc(id)}">${esc(this._title(id))}</button>`).join("")}</div></div>`;
      }).join("");
    };
    // the time windows of a plan (owner = the plan) or of a variant of an air conditioner plan (owner = the variant); tok finds the owner again
    const windowsSec = (hint = "scheduleHint", owner = sc, path = `schedules/${i}`, tok = `${i}`, title = true) => `      <div class="${title ? "sec" : "vwin"}">${title ? `<h4>${this.t("planWindows")}</h4>` : ""}
        ${owner.entries.map((e, j) => `<div class="entry">
          <div class="days"><button class="chip wide ${e.daytype === "workday" ? "on" : ""}" data-entry-daytype="${tok}.${j}.workday">${this.t("dayWork")}</button>
            <button class="chip wide ${e.daytype === "free" ? "on" : ""}" data-entry-daytype="${tok}.${j}.free">${this.t("dayFree")}</button>
            ${this.t("days").map((nm, k) => `<button class="chip ${!e.daytype && (e.days || []).includes(k) ? "on" : ""}" data-entry-day="${tok}.${j}.${k}">${nm.slice(0, 2)}</button>`).join("")}</div>
          <div class="tms">
            <span class="tm"><span>${this.t("from")}</span><input type="time" data-bind="${path}/entries/${j}/start" value="${esc(e.start || "06:00")}"></span>
            <span class="tm"><span>${this.t("to")}</span><input type="time" data-bind="${path}/entries/${j}/end" value="${esc(e.end || "22:00")}"></span>
            <button class="chip x" data-rm-entry="${tok}.${j}" title="${this.t("remove")}" aria-label="${this.t("remove")}">×</button></div></div>`).join("")}
        <button class="chip" data-add-entry="${tok}" style="margin-top:8px">+ ${this.t("addWindow")}</button>
        ${hint ? `<div class="sub">${this.t(hint)}</div>` : ""}</div>`;
    const heatingEditor = () => `${head}
      <div class="sec"><h4>${this.t("planTemps")}</h4>
        <div class="inrow">${this._numIn(this.t("lblTarget"), `schedules/${i}/target`, sc.target)}${this._numIn(this.t("lblSetback"), `schedules/${i}/setback`, sc.setback)}${this._numIn(this.t("lblWindow"), `schedules/${i}/window`, sc.window, { placeholder: "–" })}</div>
        <div class="sub">${this.t("planTempsHint")}</div></div>
      <div class="sec"><h4>${this.t("scheduleDevices")}</h4>
        ${floorRows(radiators)}</div>
${windowsSec()}`;
    // the modes to choose from: what the chosen air conditioners offer (all of them while none is chosen); the stored one stays visible
    const acPicked = (sc && sc.entities || []).filter((x) => this._typeOf(x) === "ac");
    const acModeCount = Object.fromEntries(["cool", "heat", "heat_cool", "auto", "dry", "fan_only"].map((m) => [m, acPicked.filter((x) => (((this._hass.states[x] || {}).attributes || {}).hvac_modes || []).includes(m)).length]));
    const acModeOptions = ["cool", "heat", "heat_cool", "auto", "dry", "fan_only"].filter((m) => !acPicked.length || acModeCount[m] > 0 || (sc && (sc.variants || []).some((v) => (v.ac_mode || "cool") === m)));
    // fan speeds and swing modes of the chosen air conditioners (what each device offers itself)
    const attrUnion = (key) => [...new Set(acPicked.flatMap((x) => ((this._hass.states[x] || {}).attributes || {})[key] || []))];
    const fanModes = attrUnion("fan_modes"), swingModes = attrUnion("swing_modes"), swingHModes = attrUnion("swing_horizontal_modes");
    const roomSensors = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature")
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const pickOpts = (list, cur, none) => `<option value="" ${cur ? "" : "selected"}>${none}</option>${[...new Set([...list, ...(cur ? [cur] : [])])].map((x) => `<option value="${esc(x)}" ${cur === x ? "selected" : ""}>${esc(x)}</option>`).join("")}`;
    const variantCard = (v, n) => {
      const path = `schedules/${i}/variants/${n}`;
      return `<div class="sec vcard"><div class="vhead"><h4>${this.t("variantTitle").replace("{n}", n + 1)}</h4>
          ${(sc.variants || []).length > 1 ? `<button class="chip" data-rm-variant="${i}.${n}">${this.t("remove")}</button>` : ""}</div>
        <div class="in2"><label class="in"><span>${this.t("variantSeason")}</span><select data-bind="${path}/season">
            ${[["", "seasonAlways"], ["winter", "seasonWinter"], ["summer", "seasonSummer"]].map(([k, l]) => `<option value="${k}" ${(v.season || "") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
          <label class="in"><span>${this.t("acMode")}</span><select data-bind="${path}/ac_mode">
            ${acModeOptions.map((x) => `<option value="${x}" ${(v.ac_mode || "cool") === x ? "selected" : ""}>${this.t(x)}${acModeCount[x] < acPicked.length ? ` (${this.t("acModeSome")})` : acModeCount[x] === 0 ? ` (${this.t("acModeNone")})` : ""}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acTarget"), `${path}/ac_target`, v.ac_target, { placeholder: this.t("acTargetSame") })}</div>
        ${["heat_cool", "auto"].includes(v.ac_mode) ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("acTargetLow"), `${path}/ac_target_low`, v.ac_target_low, { placeholder: this.t("acTargetSame") })}${this._numIn(this.t("acTargetHigh"), `${path}/ac_target_high`, v.ac_target_high, { placeholder: this.t("acTargetSame") })}</div>
          <div class="sub">${this.t("acRangeHint")}</div>` : ""}
        <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-bind="${path}/ac_off" ${v.ac_off !== false ? "checked" : ""}> ${this.t("acOff")}</label>
        <h5 class="vsub">${this.t("acRooms")}</h5>
        <div class="chips">${(v.sensors || []).map((x, k) => `<span class="tag">${esc(this._name(x))}<button data-rm-vsensor="${i}.${n}.${k}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <div class="in2"><label class="in"><span>${this.t("acRoomAdd")}</span><select data-add-vsensor="${i}.${n}"><option value="">${this.t("acRoomPick")}</option>
            ${roomSensors.filter((x) => !(v.sensors || []).includes(x)).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
          <label class="in"><span>${this.t("acRoomMode")}</span><select data-bind="${path}/sensor_mode">
            ${[["avg", "acRoomAvg"], ["max", "acRoomMax"], ["min", "acRoomMin"]].map(([k, l]) => `<option value="${k}" ${(v.sensor_mode || "avg") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label></div>
        <div class="sub">${this.t("acRoomsHint")}</div>
        <h5 class="vsub">${this.t("acFanSwing")}</h5>
        <div class="in2"><label class="in"><span>${this.t("acFan")}</span><select data-bind="${path}/fan_mode">${pickOpts(fanModes, v.fan_mode, this.t("acTargetSame"))}</select></label>
          <label class="in"><span>${this.t("acSwing")}</span><select data-bind="${path}/swing_mode">${pickOpts(swingModes, v.swing_mode, this.t("acTargetSame"))}</select></label>
          ${swingHModes.length || v.swing_horizontal_mode ? `<label class="in"><span>${this.t("acSwingH")}</span><select data-bind="${path}/swing_horizontal_mode">${pickOpts(swingHModes, v.swing_horizontal_mode, this.t("acTargetSame"))}</select></label>` : ""}</div>
        <label class="in" style="margin-top:8px"><span>${this.t("acPreset")}</span><select data-bind="${path}/preset_mode">${pickOpts(attrUnion("preset_modes"), v.preset_mode, this.t("acTargetSame"))}</select></label>
        <h5 class="vsub">${this.t("acConditions")}</h5>
        <div class="in2">${this._numIn(this.t("acOutMin"), `${path}/outdoor_min`, v.outdoor_min, { min: -40, max: 50, step: 1, placeholder: "–" })}${this._numIn(this.t("acOutMax"), `${path}/outdoor_max`, v.outdoor_max, { min: -40, max: 50, step: 1, placeholder: "–" })}</div>
        <div class="sub">${this.t("acOutHint")}</div>
        <div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("acPvSensor")}</span><select data-bind="${path}/pv_sensor"><option value="" ${v.pv_sensor ? "" : "selected"}>${this.t("none")}</option>
            ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && ["power", "energy"].includes(this._hass.states[x].attributes.device_class) || x === v.pv_sensor).sort((a, b) => this._name(a).localeCompare(this._name(b)))
              .map((x) => `<option value="${esc(x)}" ${v.pv_sensor === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acPvMin"), `${path}/pv_min`, v.pv_min, { min: 0, max: 100000, step: 100, unit: "W", placeholder: "1500" })}
          ${this._numIn(this.t("acPvDelta"), `${path}/pv_delta`, v.pv_delta, { min: 0, max: 10, step: 0.5, placeholder: "1.5" })}</div>
        <div class="sub">${this.t("acPvHint")}</div>
        ${v.ac_mode === "dry" ? `<div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("acHumSensor")}</span><select data-bind="${path}/humidity_sensor"><option value="" ${v.humidity_sensor ? "" : "selected"}>${this.t("none")}</option>
            ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "humidity" || x === v.humidity_sensor).sort((a, b) => this._name(a).localeCompare(this._name(b)))
              .map((x) => `<option value="${esc(x)}" ${v.humidity_sensor === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acHumTarget"), `${path}/humidity_target`, v.humidity_target, { min: 20, max: 90, step: 1, unit: "%", placeholder: "55" })}</div>
        <div class="sub">${this.t("acHumHint")}</div>` : ""}
        <h5 class="vsub">${this.t("planWindows")}</h5>
        ${windowsSec("", v, path, `${i}~${n}`, false)}</div>`;
    };
    const acEditor = () => `${head}
      <div class="sec"><h4>${this.t("scheduleDevices")}</h4>
        ${acs.length ? floorRows(acs) : `<div class="sub">${this.t("noAcs")}</div>`}</div>
      <div class="sec"><h4>${this.t("acSettings")}</h4><div class="sub" style="margin-top:0">${this.t("acHint")}</div></div>
      ${(sc.variants || []).map(variantCard).join("")}
      <button class="chip save" data-add-variant="${i}" style="margin-top:4px">+ ${this.t("addVariant")}</button>`;
    const coverEditor = () => {
      const covers = Object.keys(d.covers || {}).filter((id) => this._hass.states[id]);
      const gs = d.cover_settings || {};
      return `${head}
      <div class="sec"><h4>${this.t("scheduleCovers")}</h4>
        ${covers.length ? floorRows(covers)
          : `<div class="sub">${this.t("noCoverToAdd")} <button class="chip" data-tab="covers">${this.t("coversTab")}</button></div>`}</div>
      <div class="sec"><h4>${this.t("planWindows")}</h4>
        ${sc.entries.map((e, j) => `<div class="entry">
          <div class="days"><button class="chip wide ${e.daytype === "workday" ? "on" : ""}" data-entry-daytype="${i}.${j}.workday">${this.t("dayWork")}</button>
            <button class="chip wide ${e.daytype === "free" ? "on" : ""}" data-entry-daytype="${i}.${j}.free">${this.t("dayFree")}</button>
            ${this.t("days").map((nm, k) => `<button class="chip ${!e.daytype && (e.days || []).includes(k) ? "on" : ""}" data-entry-day="${i}.${j}.${k}">${nm.slice(0, 2)}</button>`).join("")}</div>
          <div class="tms">
            <span class="tm"><span>${this.t("openAt")}</span><input type="time" data-bind="schedules/${i}/entries/${j}/start" value="${esc(e.start || "06:30")}"></span>
            <span class="tm"><span>${this.t("closeAt")}</span><input type="time" data-bind="schedules/${i}/entries/${j}/end" value="${esc(e.end || "21:00")}"></span>
            <button class="chip x" data-rm-entry="${i}.${j}" title="${this.t("remove")}" aria-label="${this.t("remove")}">×</button></div></div>`).join("")}
        <button class="chip" data-add-entry="${i}" style="margin-top:8px">+ ${this.t("addWindow")}</button></div>
      <div class="sec"><h4>${this.t("coverPositions")}</h4>
        <div class="inrow">${this._posIn(this.t("cvOpenPos"), `schedules/${i}/open_position`, sc.open_position, gs.open_position ?? 100)}${this._posIn(this.t("cvClosePos"), `schedules/${i}/close_position`, sc.close_position, gs.close_position ?? 0)}</div>
        <div class="sub">${this.t("coverScheduleHint")}</div></div>`;
    };
    const editor = !sc ? `<div class="sub">${this.t("noSchedules")}</div>` : isCover(sc) ? coverEditor() : isAc(sc) ? acEditor() : heatingEditor();
    return `<div class="md">
      <div class="mlist"><div class="list">${list || `<div class="sub" style="padding:6px">${this.t("noSchedules")}</div>`}</div>
        <button class="chip save" style="margin-top:8px;width:100%;justify-content:center" data-add-schedule="heating">+ ${this.t("newHeatingSchedule")}</button>
        <button class="chip save" style="margin-top:6px;width:100%;justify-content:center" data-add-schedule="ac">+ ${this.t("newAcSchedule")}</button>
        <button class="chip save" style="margin-top:6px;width:100%;justify-content:center" data-add-schedule="cover">+ ${this.t("newCoverSchedule")}</button></div>
      <div class="mdetail">${editor}</div></div>`;
  }

  // draft helpers -----------------------------------------------------------
  _path(path) {
    const keys = path.split("/");
    let o = this._draft;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] === undefined) o[keys[i]] = {};
      o = o[keys[i]];
    }
    return [o, keys[keys.length - 1]];
  }

  _set(path, value) {
    const [o, k] = this._path(path);
    if (value === "" || value === null || (typeof value === "number" && Number.isNaN(value))) delete o[k];
    else o[k] = value;
  }

  _toggleCover(id) {
    if (id in this._draft.covers) delete this._draft.covers[id];
    else this._draft.covers[id] = {};
    this._selCover = id;
  }

  _toggle(path, val) {
    const [o, k] = this._path(path);
    const arr = o[k] || (o[k] = []);
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1); else arr.push(val);
  }

  /** Keys that make up the settings: they go into a backup file and come back from one. */
  static BACKUP_KEYS = ["entities", "profiles", "plan", "devices", "schedules", "covers", "cover_settings", "area_windows", "keep_heating", "humidity_boost",
    "summer_entity", "vacation_entity", "workday_entity", "ignored_contacts", "tilt_threshold", "door_delay", "window_alert", "notify_service",
    "presence_entities", "observed_sensors", "room_loads", "away_delay", "away_cool", "building_standard", "energy_price", "energy_price_entity", "electricity_price", "electricity_price_entity", "weather_entity", "assumptions", "heating_type", "heating", "heating_integration", "heating_apply", "heating_pulse_m3", "heating_kwh_per_m3", "heating_kwh_per_pulse"];

  _exportBackup() {
    const config = {};
    for (const k of ClimateAssistantPanel.BACKUP_KEYS) if (this._draft[k] !== undefined) config[k] = this._draft[k];
    const blob = new Blob([JSON.stringify({ climate_assistant_backup: 1, exported: new Date().toISOString(), config }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `climate-assistant-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /** Read a backup file into the unsaved draft: nothing is stored until the user saves. */
  async _importBackup(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.climate_assistant_backup !== 1 || typeof data.config !== "object") throw new Error("format");
      for (const k of ClimateAssistantPanel.BACKUP_KEYS) if (data.config[k] !== undefined) this._draft[k] = data.config[k];
      this._normalizeDraft(); // a hand-made or old file must not break the editors
      this._error = "";
      this._renderSettings();
      this._updateDirty();
    } catch (e) {
      this._error = this.t("importError");
      this._renderSettings();
    }
  }

  async _saveSettings() {
    if (this._saving) return; // a second click while the first save is on its way
    this._saving = true;
    try { await this._saveSettingsNow(); } finally { this._saving = false; }
  }

  async _saveSettingsNow() {
    const d = this._draft;
    const schedules = d.schedules.map((sc) => ({
      id: sc.id, name: sc.name || "Schedule", enabled: sc.enabled !== false, kind: ["cover", "ac"].includes(sc.kind) ? sc.kind : "heating", // every kind keeps its kind when saved
      target: sc.target ?? "", setback: sc.setback ?? "", window: sc.window ?? "", 
      open_position: sc.open_position ?? "", close_position: sc.close_position ?? "", sunset_position: "",
      entities: sc.entities || [],
      entries: sc.entries.map((e) => ({ days: (e.days || []).slice().sort(), daytype: e.daytype || "", start: e.start || "06:00", end: e.end || "22:00" })),
      ...(sc.kind !== "ac" && sc.kind !== "cover" && sc.ac_mode !== undefined ? { ac_mode: sc.ac_mode, ac_target: sc.ac_target ?? "", ac_off: sc.ac_off !== false } : {}), // an older heating plan keeps its air conditioner part
      ...(sc.kind === "ac" ? { variants: (sc.variants || []).map((v) => ({ season: v.season || "", ac_mode: v.ac_mode || "cool", ac_target: v.ac_target ?? "", ac_off: v.ac_off !== false,
        sensors: v.sensors || [], sensor_mode: v.sensor_mode || "avg", fan_mode: v.fan_mode || "", swing_mode: v.swing_mode || "", swing_horizontal_mode: v.swing_horizontal_mode || "", preset_mode: v.preset_mode || "",
        ac_target_low: v.ac_target_low ?? "", ac_target_high: v.ac_target_high ?? "", outdoor_min: v.outdoor_min ?? "", outdoor_max: v.outdoor_max ?? "", pv_sensor: v.pv_sensor || "", pv_min: v.pv_min ?? "", pv_delta: v.pv_delta ?? "", humidity_sensor: v.humidity_sensor || "", humidity_target: v.humidity_target ?? "",
        entries: v.entries.filter(Boolean).map((e) => ({ days: (e.days || []).slice().sort(), daytype: e.daytype || "", start: e.start || "06:00", end: e.end || "22:00" })) })) } : {}),
    }));
    const devices = {};
    for (const id of d.entities) {
      const c = d.devices[id] || {};
      devices[id] = { use_area_windows: c.use_area_windows !== false, window_sensors: c.window_sensors || [], temp_sensor: c.temp_sensor || "", humidity_sensor: c.humidity_sensor || "", co2_sensor: c.co2_sensor || "", valve_sensor: c.valve_sensor || "" };
      if (c.window_open_delay !== undefined) devices[id].window_open_delay = c.window_open_delay;
      if (c.window_close_delay !== undefined) devices[id].window_close_delay = c.window_close_delay;
      devices[id].door_open_delay = c.door_open_delay ?? "";
      devices[id].preheat_minutes = c.preheat_minutes ?? "";
      devices[id].device_type = c.device_type || "";
      devices[id].cooling_only = !!c.cooling_only;
      devices[id].linked_trvs = c.linked_trvs || [];
      for (const k of ["trv_hold", "min_on_minutes", "min_off_minutes", "ac_min_temp", "ac_max_temp", "filter_hours", "radiator_type", "radiator_height", "radiator_length", "radiator_watt", "room_area", "room_height", "floor_heating_m2", "ext_push", "load_watt", "load_wall_len", "load_window_m2", "load_wall", "load_wall_u", "load_glazing", "load_ceiling", "load_floor"]) devices[id][k] = c[k] ?? "";
      for (const k of ["target_temp", "setback_temp", "window_temp"]) devices[id][k] = ""; // moved into the heating plans
    }
    try {
      this._config = await this._hass.callWS({
        type: "climate_assistant/set_config", entities: d.entities, profiles: d.profiles, area_windows: d.area_windows !== false, keep_heating: d.keep_heating !== false, humidity_boost: !!d.humidity_boost, door_delay: d.door_delay ?? "", away_cool: d.away_cool ?? "", building_standard: d.building_standard || "", energy_price: d.energy_price ?? "", energy_price_entity: d.energy_price_entity || "", electricity_price: d.electricity_price ?? "", electricity_price_entity: d.electricity_price_entity || "", weather_entity: d.weather_entity || "", assumptions: d.assumptions || {}, heating_type: d.heating_type || "gas", heating_kwh_per_pulse: d.heating_kwh_per_pulse ?? "", heating: d.heating || {}, heating_integration: d.heating_integration || "", heating_pulse_m3: d.heating_pulse_m3 ?? "", heating_kwh_per_m3: d.heating_kwh_per_m3 ?? "", heating_apply: d.heating_apply || {}, window_alert: d.window_alert ?? "", presence_entities: d.presence_entities || [], observed_sensors: d.observed_sensors || [], room_loads: d.room_loads || {}, away_delay: d.away_delay ?? "", notify_service: d.notify_service || "", summer_entity: d.summer_entity || "", vacation_entity: d.vacation_entity || "", workday_entity: d.workday_entity || "", tilt_threshold: d.tilt_threshold ?? "", ignored_contacts: d.ignored_contacts || [],
        plan: { target: d.plan.target, setback: d.plan.setback, window: d.plan.window ?? "" }, devices, schedules,
        covers: Object.fromEntries(Object.entries(d.covers || {}).map(([id, c]) => [id, {
          azimuth: c.azimuth ?? "", azimuth_left: c.azimuth_left ?? "", azimuth_right: c.azimuth_right ?? "", min_elevation: c.min_elevation ?? "", shade_position: c.shade_position ?? "",
          vent_position: c.vent_position ?? "", contacts: c.contacts || [], no_contacts: c.no_contacts ? true : "", daily: c.daily !== false, sunset_follow: c.sunset_follow === true, sunset_position: c.sunset_follow === true ? (c.sunset_position ?? "") : "" }])),
        cover_settings: { lux_sensor: (d.cover_settings || {}).lux_sensor || "", outdoor_sensor: (d.cover_settings || {}).outdoor_sensor || "", outdoor_min: (d.cover_settings || {}).outdoor_min ?? "", lux_threshold: (d.cover_settings || {}).lux_threshold ?? "",
          shade_delay: (d.cover_settings || {}).shade_delay ?? "", open_delay: (d.cover_settings || {}).open_delay ?? "", manual_pause: (d.cover_settings || {}).manual_pause ?? "",
          sunset_position: "" }, // the sunset action is set per shutter
      });
      // stay on the settings page: take over what was saved (new ids...), clear the "unsaved" mark and say so
      this._buildDraft();
      this._error = "";
      this._savedNote = true;
      clearTimeout(this._savedTimer);
      this._savedTimer = setTimeout(() => { this._savedNote = false; const note = this._root.querySelector(".saved"); if (note) note.hidden = true; }, 2500);
      this._renderSettings();
    } catch (e) {
      this._error = `${this.t("saveError")}: ${e.message || ""}`;
      this._renderSettings();
    }
  }

  // ------------------------------------------------------------------ events
  _onInput(e) {
    const dsx = e.target.dataset || {};
    if (dsx.whatif) { // the what-if card: recompute in place (the page is not rebuilt, so typing is not interrupted)
      this._whatif = this._whatif || { flow: 0, temp: 0 };
      this._whatif[dsx.whatif] = e.target.value === "" ? 0 : parseFloat(e.target.value);
      const out = this._root.querySelector(".wiout");
      if (out && this._wiCalc) out.innerHTML = this._wiCalc(Number(this._whatif.flow) || 0, Number(this._whatif.temp) || 0);
      return;
    }
    if (dsx.markerText !== undefined || dsx.markerDay !== undefined) {
      this._markerDraft = this._markerDraft || { text: "", day: "" };
      if (dsx.markerText !== undefined) this._markerDraft.text = e.target.value; else this._markerDraft.day = e.target.value;
      return;
    }
    if (this._view === "main" && e.target.dataset.ftext !== undefined) {
      this._filter.text = e.target.value;
      const reset = this._root.querySelector("[data-freset]");
      if (reset) reset.hidden = !this._filterActive();
      this._render();
      return;
    }
    if (this._view === "log" && e.target.dataset.logfilter === "text") {
      this._logFilter.text = e.target.value; this._renderLogRows(); return;
    }
    if (this._view !== "settings") return;
    const el = e.target;
    if (el.classList.contains("wflt")) {
      const q = el.value.toLowerCase();
      this._root.querySelectorAll(".wrow").forEach((r) => (r.hidden = !r.dataset.name.includes(q)));
      this._windowFilter = el.value;
      return;
    }
    if (el.classList.contains("flt")) {
      const q = el.value.toLowerCase();
      this._root.querySelectorAll(".list .mrow").forEach((r) => (r.hidden = !r.dataset.name.includes(q)));
      this._root.querySelectorAll(".list .lgroup").forEach((g) => (g.hidden = !g.querySelector(".mrow:not([hidden])")));
      return;
    }
    if (el.dataset.bind && (el.type === "text" || el.type === "number" || el.type === "time")) {
      this._bind(el);
      const rm = /^devices\/(.+)\/(room_area|room_height)$/.exec(el.dataset.bind);
      if (rm) { // the same room: hand the value on to the other thermostats of the room that have none yet
        const value = ((this._draft.devices || {})[rm[1]] || {})[rm[2]];
        if (value !== undefined && value !== "") for (const x of this._roomSiblings(rm[1])) {
          const dev = (this._draft.devices = this._draft.devices || {})[x] = this._draft.devices[x] || {};
          this._handed = this._handed || {};
          const key = `${x}/${rm[2]}`;
          if (dev[rm[2]] === undefined || dev[rm[2]] === "" || dev[rm[2]] === this._handed[key]) { dev[rm[2]] = value; this._handed[key] = value; } // typing "14" passes "1" first: replace what was handed on
        }
      }
      if (/\/(azimuth|azimuth_left|azimuth_right|min_elevation)$/.test(el.dataset.bind)) this._updateAzDiagram();
      if (/^(room_loads\/.+|devices\/.+\/(room_area|room_height))$/.test(el.dataset.bind) && e.type === "change") this._renderSettings(); // the heat load result follows the inputs
      this._updateDirty();
    }
  }

  _bind(el) {
    let v = el.value;
    if (el.dataset.type === "int") v = v === "" ? "" : parseInt(v, 10);
    else if (el.dataset.type === "float") v = v === "" ? "" : parseFloat(v);
    else if (el.dataset.type === "bool") v = el.checked;
    else if (el.dataset.type === "deg") {
      const n = parseFloat(String(el.value).replace(",", ".").match(/-?\d+(?:\.\d+)?/)?.[0] ?? "");
      if (el.value.trim() === "") v = "";
      else if (!Number.isFinite(n)) { el.classList.add("bad"); el.title = this.t("cvDirectionBad"); return; }
      else v = Math.max(Number(el.dataset.min), Math.min(Number(el.dataset.max), el.dataset.int !== undefined ? Math.round(n) : Math.round(n * 10) / 10));
      el.classList.remove("bad"); el.title = "";
    } else if (el.dataset.type === "pos") {
      const n = parseInt(String(el.value).trim(), 10);
      if (el.value.trim() === "") v = "";
      else if (!Number.isFinite(n)) { el.classList.add("bad"); el.title = this.t("cvDirectionBad"); return; }
      else v = Math.max(0, Math.min(100, n));
      el.classList.remove("bad"); el.title = "";
    } else if (el.dataset.type === "azimuth") {
      v = this._parseAzimuth(el.value);
      el.classList.toggle("bad", v === null);
      el.title = v === null ? this.t("cvDirectionBad") : "";
      if (v === null) return; // typing something unfinished: keep the last valid value
    }
    this._set(el.dataset.bind, v);
  }

  _onChange(e) {
    const el = e.target;
    if (el.dataset && el.dataset.heatImportFile !== undefined) { this._heatImport(el.files && el.files[0]); el.value = ""; return; }
    if (this._view === "log") {
      if (el.dataset.logfilter) { this._logFilter[el.dataset.logfilter] = el.value; this._renderLogRows(); }
      return;
    }
    if (this._view === "settings") {
      if (el.dataset.contactUse !== undefined) {
        const list = this._draft.ignored_contacts;
        const k = list.indexOf(el.dataset.contactUse);
        if (el.checked && k >= 0) list.splice(k, 1);
        else if (!el.checked && k < 0) list.push(el.dataset.contactUse);
        this._renderSettings();
      } else if ((el.dataset.type === "azimuth" || el.dataset.type === "deg" || el.dataset.type === "pos") && el.dataset.bind) {
        this._bind(el);
        const az = /^covers\/(.+)\/azimuth$/.exec(el.dataset.bind || "");
        const cfg = az && (this._draft.covers || {})[az[1]];
        if (cfg && typeof cfg.azimuth === "number") { // a direction is set: both sides start with where the sun can stand in front of the window here
          const auto = this._sunSides(cfg.azimuth, cfg.min_elevation);
          ["azimuth_left", "azimuth_right"].forEach((side, n) => { if (cfg[side] === undefined || cfg[side] === "" || cfg[side] === null) cfg[side] = auto[n]; });
        }
        if (!el.classList.contains("bad")) this._renderSettings(); // normalises the text ("225° SW" becomes 225)
      } else if (el.dataset.coverToggle !== undefined && el.type === "checkbox") {
        this._toggleCover(el.dataset.coverToggle);
        this._renderSettings();
      } else if (el.dataset.addCoverContact !== undefined) {
        if (el.value) { this._toggle(`covers/${el.dataset.addCoverContact}/contacts`, el.value); this._renderSettings(); }
      } else if (el.dataset.heatRole !== undefined && el.value === "__all__") {
        const role = el.dataset.heatRole;
        const lists = this._heatAll = this._heatAll || {};
        const integ = (this._heatCands || []).find((x) => x.entry_id === (this._draft.heating_integration || ""));
        lists[role] = (lists[role] ?? (integ && !["gas", "gas_pulse"].includes(role) ? 0 : 1)) + 1; // wider list: integration -> whole house -> everything
        el.value = (this._draft.heating || {})[role] || "";
        this._renderSettings();
      } else if (el.dataset.heatInteg !== undefined) {
        const c = (this._heatCands || []).find((x) => x.entry_id === el.value);
        this._draft.heating_integration = el.value;
        this._heatAll = {}; // the lists follow the integration again
        if (c) {
          const h = this._draft.heating || (this._draft.heating = {});
          for (const [role, entity] of Object.entries(c.suggest)) h[role] = entity; // the gas meter stays as it is
        }
        this._renderSettings();
      } else if (el.dataset.copyDev !== undefined) {
        const src = (this._draft.devices || {})[el.value] || {};
        if (el.value) {
          const dst = (this._draft.devices[el.dataset.copyDev] = this._draft.devices[el.dataset.copyDev] || {});
          for (const k of ["window_open_delay", "window_close_delay", "door_open_delay", "preheat_minutes", "use_area_windows"]) { if (src[k] === undefined) delete dst[k]; else dst[k] = src[k]; }
          this._renderSettings();
        }
      } else if (el.dataset.copyCover !== undefined) {
        const src = (this._draft.covers || {})[el.value] || {};
        if (el.value) {
          const dst = this._draft.covers[el.dataset.copyCover];
          for (const k of ["azimuth_left", "azimuth_right", "min_elevation", "shade_position", "vent_position", "daily", "sunset_follow", "sunset_position"]) { if (src[k] === undefined) delete dst[k]; else dst[k] = src[k]; }
          this._renderSettings();
        }
      } else if (el.dataset.importFile !== undefined) {
        this._importBackup(el);
      } else if (el.dataset.priceAll !== undefined) {
        this._priceAll = el.checked; this._renderSettings();
      } else if (el.dataset.addObserved !== undefined) {
        if (el.value) { this._toggle("observed_sensors", el.value); this._renderSettings(); }
      } else if (el.dataset.addPresence !== undefined) {
        if (el.value) { this._toggle("presence_entities", el.value); this._renderSettings(); }
      } else if (el.dataset.addLinked !== undefined) {
        if (el.value) { const dv = (this._draft.devices[el.dataset.addLinked] = this._draft.devices[el.dataset.addLinked] || {}); (dv.linked_trvs = dv.linked_trvs || []).push(el.value); this._renderSettings(); }
      } else if (el.dataset.addVsensor !== undefined) {
        const [si, vi] = el.dataset.addVsensor.split(".").map(Number);
        const v = this._draft.schedules[si].variants[vi];
        if (el.value) { (v.sensors = v.sensors || []).push(el.value); this._renderSettings(); }
      } else if (el.dataset.addContact !== undefined) {
        if (el.value) { this._toggle(`devices/${el.dataset.addContact}/window_sensors`, el.value); this._renderSettings(); }
      } else if (el.dataset.arr && el.type === "checkbox") {
        this._toggle(el.dataset.arr, el.dataset.val);
        this._renderSettings();
      } else if (el.dataset.bind && (el.tagName === "SELECT" || el.type === "checkbox")) {
        this._bind(el);
        if (el.dataset.bind === "cover_settings/outdoor_sensor" && el.value) { // a sensor is chosen: start with the recommended minimum outdoor temperature
          const cs = (this._draft.cover_settings = this._draft.cover_settings || {});
          if (cs.outdoor_min === undefined || cs.outdoor_min === "" || cs.outdoor_min === null) { cs.outdoor_min = this._recommendedOutdoorMin(); this._renderSettings(); }
        }
        this._updateDirty();
        if (el.dataset.rerender !== undefined) this._renderSettings();
      }
      return;
    }
    if (el.dataset.fsel) {
      this._filter[el.dataset.fsel] = el.value;
      this._saveFilter(); this._filterSig = "";
      el.blur(); this._render();
      return;
    }
    const sel = el.closest("select[data-preset]");
    if (!sel) return;
    this._hass.callService("climate", "set_preset_mode", { entity_id: sel.closest(".card").dataset.id, preset_mode: sel.value });
  }

  _loadExpanded() {
    try { return new Set(JSON.parse(localStorage.getItem("climate_assistant_expanded") || "[]")); } catch (e) { return new Set(); }
  }

  /** Bulk actions only touch the filtered devices; without a filter they apply to all managed ones. */
  /** A pure heater outside summer mode is never left off (option keep_heating): the Off button would do nothing. */
  _mustStayOn(s) {
    if (this._summer || (this._config && this._config.keep_heating === false)) return false;
    const m = (s.attributes && s.attributes.hvac_modes) || [];
    return m.includes("heat") && !m.includes("cool") && !m.includes("heat_cool");
  }

  _targetIds() {
    return this._visibleIds && this._visibleIds.length ? { entity_id: this._visibleIds } : {};
  }

  /** Bulk menu: apply a profile or a mode to all (or all filtered) devices. */
  _bulkPick(value) {
    const [kind, v] = value.split(":");
    if (kind === "profile") this._hass.callService("climate_assistant", "apply_profile", { profile: v, ...this._targetIds() });
    else if (kind === "mode") this._hass.callService("climate_assistant", "set_hvac_mode", { hvac_mode: v, ...this._targetIds() });
  }

  _onClick(e) {
    if (this._bulkOpen && !e.target.closest(".bulkwrap")) { this._bulkOpen = false; this._render(); } // click outside closes the menu
    const tipEl = e.target.closest(".tipbtn");
    if (tipEl && this._view !== "heating") { // explanation bubble in the settings
      const was = tipEl.classList.contains("open");
      this._root.querySelectorAll(".tipbtn.open").forEach((x) => x.classList.remove("open"));
      if (!was) tipEl.classList.add("open");
      e.preventDefault();
      return;
    }
    if (!e.target.closest(".tipbtn")) this._root.querySelectorAll(".tipbtn.open").forEach((b) => b.classList.remove("open")); // a click elsewhere hides an open explanation
    const el = e.target.closest("button, h2");
    if (!el) return;
    if (this._view === "log") { if (el.dataset.act === "back") this._goMain(); return; }
    if (this._view === "air") {
      if (el.dataset.act === "back") this._goMain();
      else if (el.dataset.airDays) { this._airDays = Number(el.dataset.airDays); this._openAir(); }
      return;
    }
    if (this._view === "heating") {
      if (el.dataset.act === "back") this._goMain();
      else if (el.dataset.heatTab) { this._heatTab = el.dataset.heatTab; this._renderHeating(); }
      else if (el.dataset.task) this._setTask(el.dataset.task, el.dataset.taskState);
      else if (el.dataset.taskReset) this._resetTasks(el.dataset.taskReset.split("|"));
      else if (el.dataset.goset) { this._openSettings(); this._tab = el.dataset.goset; this._renderSettings(); }
      else if (el.dataset.act === "heat-backup") this._heatBackup();
      else if (el.dataset.act === "heat-import") { const f = this._root.querySelector("[data-heat-import-file]"); if (f) f.click(); }
      else if (el.dataset.act === "heat-reset-rooms") this._heatResetRooms();
      else if (el.dataset.markerAdd !== undefined) this._addMarker();
      else if (el.dataset.markerDel) this._deleteMarker(el.dataset.markerDel);
      else if (el.dataset.act === "heat-csv") this._heatCsv();
      else if (el.dataset.act === "heat-print") this._heatPrint();
      else if (el.dataset.heatDays) { this._heatDays = Number(el.dataset.heatDays); this._openHeating(); }
      else if (el.dataset.heatApply) this._heatApply(el.dataset.heatApply, Number(el.dataset.val));
      else if (el.dataset.heatReset !== undefined) this._heatReset();
      else if (el.dataset.tip) { // a tap (no hover on a phone) shows the bubble, another tap hides it; the card does not change
        const was = el.classList.contains("open");
        this._root.querySelectorAll(".tipbtn.open").forEach((b) => b.classList.remove("open"));
        if (!was) el.classList.add("open");
      }
      return;
    }
    if (el.dataset.act === "reload-config") { this._loadConfig(); return; }
    if (el.dataset.act === "heating") { this._openHeating(); return; }
    if (el.dataset.act === "air") { this._openAir(); return; }
    if (this._view === "settings") return this._onSettingsClick(el);
    if (el.dataset.bulkToggle !== undefined) { this._bulkOpen = !this._bulkOpen; this._render(); return; }
    if (el.dataset.bulkPick !== undefined) { this._bulkPick(el.dataset.bulkPick); this._bulkOpen = false; this._render(); return; }
    if (el.dataset.ffloor !== undefined) {
      const key = el.dataset.ffloor;
      const fl = this._filter.floors;
      this._filter.floors = key === "" ? [] : fl.includes(key) ? fl.filter((k) => k !== key) : [...fl, key];
      this._saveFilter(); this._filterSig = ""; this._render(); return;
    }
    if (el.dataset.expand !== undefined) {
      this._expanded = this._expanded || this._loadExpanded();
      const key = el.dataset.expand;
      if (this._expanded.has(key)) this._expanded.delete(key); else this._expanded.add(key);
      try { localStorage.setItem("climate_assistant_expanded", JSON.stringify([...this._expanded])); } catch (e) { /* ignore */ }
      this._render(); return;
    }
    if (el.dataset.cover) { this._hass.callService("cover", el.dataset.cover, { entity_id: el.dataset.id }); return; }
    if (el.dataset.ftoggle !== undefined) { this._filterOpen = !this._filterOpen; this._filterSig = ""; this._render(); return; }
    if (el.dataset.freset !== undefined) {
      this._filter = { floors: [], area: "", status: "", type: "", text: "" };
      this._saveFilter(); this._filterSig = ""; this._render(); return;
    }
    const card = el.closest(".card");
    const id = card && card.dataset.id;
    if (el.dataset.mode && id) {
      this._hass.callService("climate_assistant", "set_hvac_mode", { entity_id: id, hvac_mode: el.dataset.mode });
    } else if (el.dataset.stepDir && id) {
      const s = this._hass.states[id];
      const m = this._managed[id] || {};
      const step = parseFloat(card.dataset.step);
      const a = s.attributes;
      const pend = (this._pending = this._pending || {});
      const shownNow = m.target ?? a.temperature ?? 0;
      const base = this._pendingTarget(id, shownNow); // what the card shows, also while the last value is still on its way to the device
      let v = base + step * parseInt(el.dataset.stepDir, 10);
      v = Math.min(a.max_temp ?? 35, Math.max(a.min_temp ?? 5, v));
      v = +(Math.round(v / step) * step).toFixed(2); // no 21.700000000000003
      this._debounce = this._debounce || {};
      clearTimeout(this._debounce[id]);
      card.querySelector(".val").textContent = `${v.toFixed(1)}${this._hass.config.unit_system.temperature}`;
      pend[id] = { v, until: Date.now() + 8000 }; // stays until the new target arrives (or 8 s): clicks right after the send go on counting
      this._debounce[id] = setTimeout(() => {
        this._hass.callService("climate_assistant", "set_temperature", { entity_id: id, temperature: v });
      }, 600);
    } else if (el.dataset.more) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.more } }));
    }
  }

  /** The target a card shows: the value just clicked while it is on its way, else the real one. */
  _pendingTarget(id, target) {
    const p = this._pending && this._pending[id];
    if (!p) return target;
    if (Date.now() > p.until || (typeof target === "number" && Math.abs(target - p.v) < 1e-6)) { delete this._pending[id]; return target; }
    return p.v;
  }

  _onSettingsClick(el) {
    const d = this._draft;
    const ds = el.dataset;
    if (ds.act === "save") return this._saveSettings();
    if (ds.act === "cancel" || ds.act === "back") { this._goMain(); return; }
    if (ds.selDev !== undefined) { this._selDev = ds.selDev; return this._renderSettings(); }
    if (ds.contactAll !== undefined) { // all / none of the contacts that are visible (after filtering)
      const ids = [...this._root.querySelectorAll(".wrow:not([hidden]) [data-contact-use]")].map((i) => i.dataset.contactUse);
      const rest = d.ignored_contacts.filter((id) => !ids.includes(id));
      d.ignored_contacts = ds.contactAll === "1" ? rest : [...new Set([...rest, ...ids])];
      return this._renderSettings();
    }
    if (ds.selCover !== undefined) { this._selCover = ds.selCover; return this._renderSettings(); }
    if (ds.coverToggle !== undefined) { this._toggleCover(ds.coverToggle); return this._renderSettings(); }
    if (ds.rmCoverContact) { this._toggle(`covers/${ds.rmCoverContact}/contacts`, ds.val); return this._renderSettings(); }
    if (ds.selPlan !== undefined) { this._selPlan = Number(ds.selPlan); return this._renderSettings(); }
    if (ds.addDev !== undefined) { if (!d.entities.includes(ds.addDev)) d.entities.push(ds.addDev); return this._renderSettings(); }
    if (ds.tab) { this._tab = ds.tab; return this._renderSettings(); }
    if (ds.selall !== undefined) {
      const on = ds.selall === "1";
      this._root.querySelectorAll(".list .mrow:not([hidden]) input[type=checkbox]").forEach((i) => {
        if (i.checked !== on) this._toggle("entities", i.dataset.val);
      });
      return this._renderSettings();
    }
    if (ds.devSched !== undefined) {
      const sc = d.schedules[Number(ds.devSched)];
      if (sc) {
        sc.entities = sc.entities || [];
        const k = sc.entities.indexOf(ds.dev);
        if (k >= 0) sc.entities.splice(k, 1); else sc.entities.push(ds.dev);
      }
      return this._renderSettings();
    }
    if (ds.floorSched !== undefined) {
      const sc = d.schedules[Number(ds.floorSched)];
      const pool = sc && sc.kind === "cover" ? Object.keys(d.covers || {}) : d.entities.filter((id) => this._typeOf(id) === (sc && sc.kind === "ac" ? "ac" : "radiator"));
      const group = this._floorGroups(pool.filter((id) => this._hass.states[id])).find((g) => g.key === ds.floorKey);
      if (sc && group) {
        const all = group.ids.every((id) => sc.entities.includes(id));
        sc.entities = all ? sc.entities.filter((id) => !group.ids.includes(id)) : [...new Set([...sc.entities, ...group.ids])];
      }
      return this._renderSettings();
    }
    if (ds.applyPreheat) {
      const dev = (d.devices[ds.applyPreheat] = d.devices[ds.applyPreheat] || {});
      dev.preheat_minutes = Number(ds.val);
      return this._renderSettings();
    }
    if (ds.act === "export") return this._exportBackup();
    if (ds.act === "import") { const inp = this._root.querySelector("[data-import-file]"); if (inp) inp.click(); return; }
    if (ds.rmContact) { this._toggle(`devices/${ds.rmContact}/window_sensors`, ds.val); return this._renderSettings(); }
    if (ds.arr) { this._toggle(ds.arr, ds.num ? Number(ds.val) : ds.val); return this._renderSettings(); }
    if (ds.addSchedule) {
      const name = `${this.t("schedules")} ${d.schedules.length + 1}`;
      if (ds.addSchedule === "cover") {
        d.schedules.push({ kind: "cover", name, enabled: true, entities: Object.keys(d.covers || {}),
          entries: [{ daytype: "workday", start: "06:30", end: "21:00" }, { daytype: "free", start: "08:30", end: "22:30" }] });
      } else if (ds.addSchedule === "ac") {
        d.schedules.push({ kind: "ac", name, enabled: true, entities: d.entities.filter((x) => this._typeOf(x) === "ac"), entries: [],
          variants: [{ season: "", ac_mode: "cool", ac_target: "", ac_off: true, sensors: [], sensor_mode: "avg", fan_mode: "", swing_mode: "", swing_horizontal_mode: "", preset_mode: "", ac_target_low: "", ac_target_high: "", outdoor_min: "", outdoor_max: "", pv_sensor: "", pv_min: "", pv_delta: "", humidity_sensor: "", humidity_target: "", entries: [{ days: [0, 1, 2, 3, 4], start: "08:00", end: "18:00" }] }] });
      } else {
        d.schedules.push({ kind: "heating", name, enabled: true, target: d.plan.target, setback: d.plan.setback, entities: d.entities.filter((x) => this._typeOf(x) === "radiator"),
          entries: [{ days: [0, 1, 2, 3, 4], start: "06:00", end: "22:00" }, { days: [5, 6], start: "08:00", end: "23:00" }] });
      }
      this._selPlan = d.schedules.length - 1;
      return this._renderSettings();
    }
    if (ds.heatSetTab !== undefined) { this._heatSetTab = ds.heatSetTab; return this._renderSettings(); }
    if (ds.ovTab !== undefined) { this._ovTab = Number(ds.ovTab); return this._renderSettings(); }
    if (ds.entryDaytype !== undefined) { // workdays / free days instead of weekdays
      const [tok, j, type] = ds.entryDaytype.split(".");
      const e = this._entryOwner(tok).entries[Number(j)];
      if (e.daytype === type) delete e.daytype; else { e.daytype = type; e.days = []; }
      return this._renderSettings();
    }
    if (ds.entryDay !== undefined) {
      const [tok, j, k] = ds.entryDay.split(".");
      const e = this._entryOwner(tok).entries[Number(j)];
      delete e.daytype;
      e.days = e.days || [];
      const at = e.days.indexOf(Number(k));
      if (at >= 0) e.days.splice(at, 1); else e.days.push(Number(k));
      return this._renderSettings();
    }
    if (ds.radType !== undefined && ds.radDev) {
      const dev = (d.devices[ds.radDev] = d.devices[ds.radDev] || {});
      dev.radiator_type = dev.radiator_type === ds.radType ? "" : ds.radType; // a second click clears it
      return this._renderSettings();
    }
    if (ds.rmLinked !== undefined) {
      const [dev, k] = [ds.rmLinked.slice(0, ds.rmLinked.lastIndexOf(".")), Number(ds.rmLinked.slice(ds.rmLinked.lastIndexOf(".") + 1))];
      ((d.devices[dev] || {}).linked_trvs || []).splice(k, 1);
      return this._renderSettings();
    }
    if (ds.resetFilter !== undefined) {
      if (!window.confirm(this.t("acFilterConfirm"))) return;
      this._hass.callWS({ type: "climate_assistant/reset_filter", entity_id: ds.resetFilter }).then(() => { const m = this._managed[ds.resetFilter]; if (m) m.filter_hours = 0; this._renderSettings(); }).catch(() => {});
      return;
    }
    if (ds.rmVsensor !== undefined) {
      const [si, vi, k] = ds.rmVsensor.split(".").map(Number);
      d.schedules[si].variants[vi].sensors.splice(k, 1);
      return this._renderSettings();
    }
    if (ds.addVariant !== undefined) {
      const sc = d.schedules[Number(ds.addVariant)];
      const used = (sc.variants || []).map((v) => v.season || "");
      const season = !used.length ? "" : !used.includes("summer") ? "summer" : !used.includes("winter") ? "winter" : "";  // the next one is for the season that has no variant yet
      (sc.variants = sc.variants || []).push({ season, ac_mode: season === "winter" ? "heat" : "cool", ac_target: "", ac_off: true, sensors: [], sensor_mode: "avg", fan_mode: "", swing_mode: "", swing_horizontal_mode: "", preset_mode: "", ac_target_low: "", ac_target_high: "", outdoor_min: "", outdoor_max: "", pv_sensor: "", pv_min: "", pv_delta: "", humidity_sensor: "", humidity_target: "", entries: [{ days: [0, 1, 2, 3, 4], start: "08:00", end: "18:00" }] });
      return this._renderSettings();
    }
    if (ds.rmVariant !== undefined) {
      const [si, vi] = ds.rmVariant.split(".").map(Number);
      if (!window.confirm(this.t("rmVariantConfirm").replace("{n}", vi + 1))) return;
      d.schedules[si].variants.splice(vi, 1);
      return this._renderSettings();
    }
    if (ds.rmSchedule !== undefined) {
      const doomed = d.schedules[Number(ds.rmSchedule)];
      if (!window.confirm(this.t("rmPlanConfirm").replace("{name}", (doomed && doomed.name) || "–"))) return;
      d.schedules.splice(Number(ds.rmSchedule), 1);
      this._selPlan = Math.max(0, Math.min(this._selPlan, d.schedules.length - 1));
      return this._renderSettings();
    }
    if (ds.addEntry !== undefined) {
      const owner = this._entryOwner(ds.addEntry);
      owner.entries.push(this._entryKindOf(ds.addEntry) === "cover" ? { daytype: "workday", start: "06:30", end: "21:00" } : { days: [0, 1, 2, 3, 4, 5, 6], start: "06:00", end: "22:00" });
      return this._renderSettings();
    }
    if (ds.rmEntry !== undefined) {
      const [tok, j] = ds.rmEntry.split(".");
      this._entryOwner(tok).entries.splice(Number(j), 1);
      return this._renderSettings();
    }
  }
}

customElements.define("climate-assistant-panel", ClimateAssistantPanel);
