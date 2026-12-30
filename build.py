#!/usr/bin/env python3
"""Genera index.html (GitHub Pages, dati nel browser) e artifact.html (artifact Claude, dati nel db)."""
import pathlib
d = pathlib.Path(__file__).parent
t = (d / "template.html").read_text()
c = (d / "colture.json").read_text().strip()
assert t.count("/*COLTURE*/[]") == 1 and t.count("/*STANDALONE*/false") == 1
assert t.count("/*LAVAGNA*/") == 1
t = t.replace("/*COLTURE*/[]", c).replace("/*LAVAGNA*/", (d / "lavagna.js").read_text())
(d / "index.html").write_text(t.replace("/*STANDALONE*/false", "true"))
(d / "artifact.html").write_text(t)
