"""Mapa z dwóch ujęć: panel używa gotowych położeń, a po wymazaniu ujęcia wraca do modelu."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];n=30
view=[[i/(n-1),i/(n-1)] for i in range(n)];exact=[[i/(n-1),.25,.75] for i in range(n)]
data=lambda e:[{'name':'m.json','mimeType':'application/json','buffer':json.dumps({'n':n,'turns':3,'views':[view,None,None,None],'exact':e,'caption':'A'}).encode()}]
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(locale="pl-PL");errors=[];g.on('pageerror',lambda e:errors.append(str(e)));g.goto((root/'Choinka.html').as_uri())
    def load(e):
        g.set_input_files('#file',data(e));g.wait_for_timeout(300);return g.evaluate('points.map(p=>p.xyz)')
    assert load(exact)==exact
    assert g.evaluate('mapData().exact')==exact
    for bad in (None,exact[:-1],[[2,0,0]]*n,'x'):
        assert load(bad)!=exact and g.evaluate('exact')is None
    load(exact);g.evaluate("document.querySelector('#clear')?.click()")
    g.evaluate("()=>{views[0]=null;exact=null;rebuild()}");assert g.evaluate('points.map(p=>p.xyz)')!=exact
    # Wzmocnienie diod idzie na płytkę zaraz po mapie i znika razem z nią.
    g.evaluate("()=>{window.sent=[];send=async s=>{sent.push(s);return ''}}")
    strong=[64]*(n-1)+[255];f=data(exact);d=json.loads(f[0]['buffer'])
    def put(v):
        f[0]['buffer']=json.dumps({**d,'gain':v}).encode();g.set_input_files('#file',f);g.wait_for_timeout(300);return g.evaluate('mapData().gain')
    assert put(strong)==strong
    g.evaluate("()=>{sent.length=0;const b=document.querySelector('#upload');b.disabled=false;b.click()}");g.wait_for_function("sent.length>3")
    out=g.evaluate('sent.map(s=>s.split(" ")[0])');assert out==['MAP7','GAIN','STATUS','LIGHT'],out
    assert g.evaluate('sent[1]')=='GAIN '+'40'*(n-1)+'ff'
    for bad in (None,[64]*(n-1),[0]*n,[300]*n,'x'):assert put(bad)is None and ('gain' in g.inner_text('#msg'))==(bad is not None)
    put(strong);g.evaluate("()=>{const b=document.querySelector('#clear');b.disabled=false;b.click()}");g.wait_for_timeout(200);assert g.evaluate('gain')is None
    assert not errors,errors;b.close()
print('Mapa 3D w panelu OK')
