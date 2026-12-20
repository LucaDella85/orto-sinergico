# Orto sinergico

App per pianificare e gestire un orto sinergico e rigenerativo: calendario delle colture (semenzaio, semina, trapianto, raccolta), piano delle prose con consociazioni e rotazioni, diario dei lavori e delle concimazioni, previsioni meteo per scegliere i giorni di semina.

L'app gira come artifact di Claude (i dati sono salvati nel suo database) ed è pensata anche per il cellulare: aprila dal browser e scegli "Aggiungi a schermata Home".

## File
- `template.html` + `colture.json`: sorgenti. `index.html` si ottiene sostituendo `/*COLTURE*/[]` nel template con il contenuto di `colture.json`.
- `meteo.py`: scarica le previsioni da Open-Meteo (`python3 meteo.py LAT LON "Luogo"`); un'attività pianificata le scrive ogni mattina nel database dell'app.
- `manifest.webmanifest`, `icon*`: installazione sul telefono.
