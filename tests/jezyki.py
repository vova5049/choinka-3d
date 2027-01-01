"""Panel po polsku, ukraińsku i angielsku: kompletność, przełączanie i teksty zmienne."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
url=(root/'Choinka.html').as_uri()
PL=re.compile('[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]');CYR=re.compile('[\u0400-\u04ff]')
ALLOWED='Choinka XIAO LED USB Chrome Edge Wi-Fi Home Assistant MQTT ZIP JSON WebM NVS NTP CA Aktualizacja-C6.bin ESP32-C6 WS2812B WS2812 Polski English gain mqtt mqtts https choinka HA MP4 name ota_0 abcd Saturn GHz Auto 3D IP'.split()
VISIBLE='''()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
while(n=w.nextNode())if(!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)&&n.data.trim()&&n.parentNode.parentNode.id!=='language')o.push(n.data.trim());
document.querySelectorAll('[title],[aria-label]').forEach(e=>{if(e.id!=='language')for(const a of['title','aria-label'])if(e.hasAttribute(a))o.push(e.getAttribute(a))});return o}'''
DYNAMIC=['Serce · zmiana co 10 s. ','Przód: znaleziono 5 z 600 diod. Kliknij „Zapisz mapę i napis w XIAO”. Dla dokładnych boków przestaw kamerę (Prawa strona) i kliknij Mapuj.',
 'Mapowanie 40% · znaleziono 12 · zostało około 90 s','Czas ustawiony. Brak połączenia MQTT. Mapa w XIAO: 600 LED. 2.5.0 abcd ota_0 · https://192.0.2.1/',
 'Auto WS2812B · cel średni 1 A · do 200 mA na światło','Budżet na świecenie 200 mA z 1 A. Limit szacunkowy.','Za mało diod: 7. Zgaś światło, sprawdź kadr i powtórz.',
 'Serce · Puls · Wi-Fi · 17 kl./s · 600 LED','Cała taśma: 600 diod. Czy jest zasilana bezpośrednio z zasilacza 5 V, z pominięciem płytki?','Trwa nagrywanie. Pozostało 5 s.',
 'XIAO odrzuciło dane (400). Sprawdź firmware XIAO.','Potwierdzono uruchomienie 2.5.0 abcd ota_0. Odśwież panel.','Poprawiono LED nr 12']
def leftovers(texts,lang):
    bad=[]
    for t in texts:
        rest=t
        for a in sorted(ALLOWED,key=len,reverse=True):rest=rest.replace(a,'')
        if PL.search(rest) or (lang=='uk' and re.search(r'[A-Za-z]{3,}',re.sub(r'https?://\S+|mqtts?://\S+|SCAN|RGB','',rest))) or (lang=='en' and CYR.search(rest)):bad.append(t)
    return sorted(set(bad))
# Każdy polski tekst w kodzie panelu ma tłumaczenie, także ukryty w rzadkim błędzie.
literals=[]
for f in (root/'web').glob('*.js'):
    if f.name in('lang.js','motifs.js'):continue
    code=re.sub(r'^\s*//.*$','',f.read_text(),flags=re.M)
    literals+=[x for x in re.findall(r'(?:Error|msg|report|progress)\(\s*"([^"]+)"\s*,?\s*\)',code)]+[x for x in re.findall(r'"([^"\n]+)"',code) if PL.search(x) and x.strip()[-1:]=='.' and x[:1].isupper()]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox']);errors=[]
    for locale,lang in(('pl-PL','pl'),('uk-UA','uk'),('en-GB','en'),('de-DE','en')):
        c=b.new_context(locale=locale);p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url)
        assert p.evaluate('[language,document.documentElement.lang,$("language").value]')==[lang]*3,(locale,p.evaluate('language'));c.close()
    c=b.new_context(locale='pl-PL',viewport={'width':390,'height':800});p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url)
    original=p.evaluate(VISIBLE)
    for lang,usb in(('uk','Підключити USB'),('en','Connect USB')):
        p.select_option('#language',lang);p.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)");p.wait_for_timeout(300)
        assert p.inner_text('#usb')==usb
        bad=leftovers(p.evaluate(VISIBLE),lang);assert not bad,(lang,bad)
        out=p.evaluate('a=>a.map(s=>translate(s))',DYNAMIC+literals);bad=leftovers(out,lang)
        assert not bad,(lang,bad)
        notes=p.evaluate('effectNotes.concat(effectNames,gallery.entries.map(e=>e.name)).map(s=>translate(s))');assert not leftovers(notes,lang),leftovers(notes,lang)
        # Zmienny tekst jest tłumaczony od razu, a pętla obrazu nie nadpisuje go bez końca.
        p.evaluate("msg('Zapisano pomiar.')");p.wait_for_timeout(50);assert 'Zapisano' not in p.inner_text('#msg')
        p.evaluate("choose(17)");p.wait_for_timeout(200)
        p.evaluate("()=>{globalThis.hits=0;new MutationObserver(l=>hits+=l.length).observe($('motion'),{subtree:true,childList:true,characterData:true})}");p.wait_for_timeout(400)
        assert p.evaluate('hits')==0
        assert p.evaluate('document.documentElement.scrollWidth')<=390
    assert p.input_value('#caption')=='MERRY CHRISTMAS'
    p.fill('#caption','Щедрик їжак');p.select_option('#language','uk')
    assert p.input_value('#caption')=='Щедрик їжак'
    assert p.evaluate("letters('АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩ').concat(letters('ЬЮЯ')).every(g=>g!==glyphs['?'])")
    # Ї i Й różnią się od І i И, a polskie ogonki znikają.
    assert p.evaluate("['Ї','Й'].every((c,i)=>String(letters(c))!==String(letters('ІИ'[i])))&&String(letters('ŁÓŻ й'))===String(letters('LOZ Й'))")
    # Własny napis zostaje, nawet gdy jest taki sam jak domyślny.
    p.fill('#caption','');p.fill('#caption','WESOŁYCH ŚWIĄT');p.select_option('#language','en');assert p.input_value('#caption')=='WESOŁYCH ŚWIĄT';p.select_option('#language','uk')
    p.reload();assert p.evaluate('language')=='uk'
    p.select_option('#language','pl');p.wait_for_timeout(100)
    assert sorted(x for x in p.evaluate(VISIBLE) if PL.search(x))[:5] and p.inner_text('#usb')=='Połącz USB'
    asked=[];p.on('dialog',lambda d:(asked.append(d.message),d.dismiss()));p.select_option('#language','en');p.evaluate("confirm('Kontynuować?')");assert asked==['Continue?']
    assert not errors,errors;b.close()
print('Języki panelu pl, uk, en OK,',len(literals),'komunikatów z kodu')
