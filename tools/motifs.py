"""Rysuje motywy galerii do map 32 × 32 dla firmware i panelu. Uruchom po zmianie kształtów w web/gallery.js."""
from pathlib import Path
import base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
MOTIFS=[('Serce',0),('Błyskawica',2),('Nuta',3),('Gwiazda',1),('Choinka',10),('Śnieżynka',11),('Ogień',26),('Wiatrak',33),
        ('Kometa',37),('Promienie',46),('Pasy',40),('Łuk tęczy',49)]
JS='''id=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');
 const s=.25/.97;g.setTransform(s,0,0,s,16-64*s,16-68*s);gallery.render(g,id,0);
 const d=g.getImageData(0,0,32,32).data,o=[];for(let i=0;i<4096;i+=4)for(let j=0;j<3;j++)o.push(Math.round(d[i+j]*d[i+3]/255));return o}'''
with sync_playwright() as p:
    b=p.chromium.launch();page=b.new_page();page.set_content('<p></p>')
    page.add_script_tag(content=(root/'web/gallery.js').read_text()+';globalThis.gallery=gallery;')
    maps=[bytes(page.evaluate(JS,i)) for _,i in MOTIFS];b.close()
assert all(len(m)==3072 and max(m)>200 for m in maps)
h='// Plik generuje tools/motifs.py. Mapy RGB 32 × 32, jedno pole to 4 jednostki sceny 128.\n#pragma once\n#include <stdint.h>\nstatic const uint8_t motif_maps[12][3072]={\n'
for (name,_),m in zip(MOTIFS,maps):
    h+=' { // '+name+'\n'+''.join('  '+','.join(map(str,m[i:i+96]))+',\n' for i in range(0,3072,96))+' },\n'
(root/'main/motifs.h').write_text(h+'};\n')
(root/'web/motifs.js').write_text('"use strict";\n// Plik generuje tools/motifs.py.\nglobalThis.motifMaps = [\n'+''.join('  "'+base64.b64encode(m).decode()+'",\n' for m in maps)+'].map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));\n')
