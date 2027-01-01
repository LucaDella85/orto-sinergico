#!/usr/bin/env python3
"""Scarica le previsioni a 16 giorni da Open-Meteo e stampa il documento JSON
per meteo/previsioni dell'app Orto sinergico. Uso: python3 meteo.py LAT LON "Luogo".

Ogni giorno porta anche la media climatica 1991-2020 dello stesso giorno
(nmax, nmin, npioggia), calcolata una sola volta dall'archivio storico di
Open-Meteo e salvata in clima.json accanto a questo script. Se l'archivio non
e' raggiungibile le previsioni escono comunque, senza medie.

Nei primi 3 giorni temperature, pioggia e vento vengono da ICON-2I
(ItaliaMeteo-ARPAE, circa 2 km), se disponibile: i valori del modello generale
restano in "gen". Se ICON-2I manca, le previsioni escono comunque senza."""
import json, os, sys, urllib.request, urllib.error, datetime, time

lat, lon = float(sys.argv[1]), float(sys.argv[2])
luogo = sys.argv[3] if len(sys.argv) > 3 else ""
CLIMA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clima.json")
GIORNI_AFFIDABILI = 7  # oltre: tendenza


def scarica(url, timeout=60, tentativi=4):
    for tentativo in range(tentativi):
        try:
            return json.load(urllib.request.urlopen(url, timeout=timeout))
        except urllib.error.HTTPError as e:
            if e.code != 429 or tentativo == tentativi - 1:
                raise
            time.sleep(30 * (tentativo + 1))


def chiave(day):  # "MM-DD", il 29 febbraio conta come 28
    k = day[5:10]
    return "02-28" if k == "02-29" else k


def calcola_clima():
    url = ("https://archive-api.open-meteo.com/v1/archive?latitude=%s&longitude=%s"
           "&start_date=1991-01-01&end_date=2020-12-31"
           "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto") % (lat, lon)
    dl = scarica(url, timeout=180)["daily"]
    per = {}
    for i, day in enumerate(dl["time"]):
        v = (dl["temperature_2m_max"][i], dl["temperature_2m_min"][i], dl["precipitation_sum"][i])
        if None not in v:
            per.setdefault(chiave(day), []).append(v)
    ref = datetime.date(2001, 1, 1)  # anno non bisestile
    keys = [(ref + datetime.timedelta(n)).strftime("%m-%d") for n in range(365)]
    norm = {}
    for n, k in enumerate(keys):  # media mobile di 15 giorni centrata
        vals = [v for j in range(-7, 8) for v in per.get(keys[(n + j) % 365], [])]
        if vals:
            norm[k] = [round(sum(x[0] for x in vals) / len(vals), 1),
                       round(sum(x[1] for x in vals) / len(vals), 1),
                       round(sum(x[2] for x in vals) / len(vals), 2)]
    return {"lat": lat, "lon": lon, "periodo": "1991-2020", "fonte": "Open-Meteo, archivio ERA5", "norm": norm}


def leggi_clima():
    try:
        with open(CLIMA) as f:
            c = json.load(f)
        if abs(c["lat"] - lat) < 0.01 and abs(c["lon"] - lon) < 0.01 and c.get("norm"):
            return c
    except Exception:
        pass
    try:
        c = calcola_clima()
        with open(CLIMA, "w") as f:
            json.dump(c, f)
        return c
    except Exception as e:
        print("Medie climatiche non disponibili: %s" % e, file=sys.stderr)
        return None


def leggi_icon():
    """{giorno: {tmin,tmax,pioggia,vento,codice}} da ICON-2I, solo giorni con tutte le 24 ore."""
    try:
        h = scarica(("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s"
                     "&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code"
                     "&models=italia_meteo_arpae_icon_2i&timezone=auto&forecast_days=3") % (lat, lon),
                    tentativi=2)["hourly"]
        ore = {}
        for t, *v in zip(h["time"], h["temperature_2m"], h["precipitation"], h["wind_speed_10m"], h["weather_code"]):
            if None not in v:
                ore.setdefault(t[:10], []).append(v)
        return {day: {"tmin": round(min(x[0] for x in v), 1), "tmax": round(max(x[0] for x in v), 1),
                      "pioggia": round(sum(x[1] for x in v), 1), "vento": round(max(x[2] for x in v), 1),
                      "codice": max(x[3] for x in v)}
                for day, v in ore.items() if len(v) == 24}
    except Exception as e:
        print("ICON-2I non disponibile: %s" % e, file=sys.stderr)
        return {}


url = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s"
       "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code"
       "&hourly=soil_temperature_6cm&timezone=auto&forecast_days=16") % (lat, lon)
d = scarica(url)
dl, hr = d["daily"], d.get("hourly", {})
suolo = {}
for t, v in zip(hr.get("time", []), hr.get("soil_temperature_6cm", [])):
    if v is not None:
        suolo.setdefault(t[:10], []).append(v)
clima = leggi_clima()
norm = clima["norm"] if clima else {}
icon = leggi_icon()
giorni = []
for i, day in enumerate(dl["time"]):
    if dl["temperature_2m_max"][i] is None:
        continue
    s = suolo.get(day)
    g = {"d": day, "tmin": dl["temperature_2m_min"][i], "tmax": dl["temperature_2m_max"][i],
         "pioggia": dl["precipitation_sum"][i] or 0, "prob": dl["precipitation_probability_max"][i],
         "vento": dl["wind_speed_10m_max"][i] or 0, "codice": dl["weather_code"][i],
         "suolo": round(sum(s) / len(s), 1) if s else None}
    if day in icon:
        g["gen"] = {k: g[k] for k in ("tmin", "tmax", "pioggia", "vento")}
        g.update(icon[day], modello="ICON-2I")
    n = norm.get(chiave(day))
    if n:
        g["nmax"], g["nmin"], g["npioggia"] = n
    giorni.append(g)


def sintesi(gs, nome):
    gs = [g for g in gs if "nmax" in g]
    if not gs:
        return None
    t = sum((g["tmax"] + g["tmin"]) / 2 for g in gs) / len(gs)
    tn = sum((g["nmax"] + g["nmin"]) / 2 for g in gs) / len(gs)
    p, pn = sum(g["pioggia"] for g in gs), sum(g["npioggia"] for g in gs)
    return {"nome": nome, "dal": gs[0]["d"], "al": gs[-1]["d"], "t": round(t, 1), "tn": round(tn, 1),
            "anom": round(t - tn, 1), "pioggia": round(p, 1), "npioggia": round(pn, 1),
            "gelo": sum(1 for g in gs if g["tmin"] <= 0)}


periodi = [x for x in (sintesi(giorni[:GIORNI_AFFIDABILI], "Prossimi 7 giorni"),
                       sintesi(giorni[GIORNI_AFFIDABILI:], "Tendenza seconda settimana")) if x]
out = {"aggiornato": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
       "luogo": luogo, "fonte": "Open-Meteo", "affidabili": GIORNI_AFFIDABILI, "giorni": giorni}
if clima:
    out["clima"] = clima["periodo"]
    out["periodi"] = periodi
print(json.dumps(out, ensure_ascii=False))
