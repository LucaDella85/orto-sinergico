# Orto sinergico

App per pianificare e gestire un orto sinergico e rigenerativo: calendario delle colture (semenzaio, semina, trapianto, raccolta), piano delle prose con consociazioni e rotazioni, diario dei lavori e delle concimazioni, previsioni meteo per scegliere i giorni di semina.

**Apri l'app:** https://lucadella85.github.io/orto-sinergico/

Sul telefono Android aprila in Chrome, menu ⋮ e "Installa app" / "Aggiungi a schermata Home". Funziona anche senza rete.

Ci sono due versioni dallo stesso sorgente:
- `index.html` (GitHub Pages): prose, diario e luogo sono salvati nel browser del telefono (con backup scaricabile da Impostazioni); il meteo arriva direttamente da Open-Meteo quando apri l'app. Al primo avvio carica `seed.json` (prose e diario 2025).
- `artifact.html` (artifact Claude): dati nel database dell'artifact, meteo scritto ogni mattina da un'attività pianificata con `meteo.py`.

## File
- `template.html` + `lavagna.js` + `colture.json`: sorgenti (`lavagna.js` è la lavagna in scala delle prose). `python3 build.py` genera `index.html` e `artifact.html`.
- `sw.js`: cache per l'uso offline (aumenta `VER` a ogni versione).
- `seed.json`: dati iniziali.
- `meteo.py`: scarica le previsioni da Open-Meteo, con ICON-2I (ItaliaMeteo-ARPAE, circa 2 km) nei primi 3 giorni (`python3 meteo.py LAT LON "Luogo"`); un'attività pianificata le scrive ogni mattina nel database dell'app.
- `manifest.webmanifest`, `icon*`: installazione sul telefono.
