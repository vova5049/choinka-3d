from pathlib import Path
from playwright.sync_api import sync_playwright
import gzip

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox'])
    p=browser.new_page(locale="pl-PL")
    p.set_default_timeout(25000)
    p.on('dialog',lambda dialog:dialog.accept())
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    data=gzip.decompress(Path('main/panel.gz').read_bytes())
    sent=[]
    image=Path("Aktualizacja-C6.bin").read_bytes()
    def route(r):
        if r.request.method=='GET':
            r.fulfill(body=data,content_type='text/html; charset=utf-8')
            return
        assert r.request.headers.get('x-choinka')=='1'
        body=r.request.post_data_buffer
        sent.append(body)
        slot=image[176:180].hex()+" ota_1" if image in sent else "12345678 ota_0"
        active=next((x for x in reversed(sent) if x in (b'AUTO1A 667',b'IDLE 0')),None)
        idle=65535 if active==b'AUTO1A 667' else 0
        r.fulfill(body=f'@INFO 1 1 1 0 667 192.0.2.1 {idle} 1 2.1.0 '+slot if body==b'STATUS' else 'OK')
    p.route('https://choinka.local/**',route)
    p.goto('https://choinka.local/')
    p.wait_for_function('document.querySelector("#report").textContent.includes("ota_0")')
    p.click('#upload')
    p.wait_for_function('!busy')
    assert sent[-3].startswith(b'MAP7 ') and sent[-2]==b'STATUS' and sent[-1]==b'LIGHT 1 110 0'
    p.click('summary:has-text("3　Wi-Fi")')
    p.click('#autoBudget')
    p.wait_for_function('!busy')
    assert b'AUTO1A 667' in sent and '133 mA' in p.inner_text('#powerInfo')
    assert p.input_value('#idle')==''
    p.fill('#idle','0')
    p.click('#saveIdle')
    p.wait_for_function('!busy')
    assert b'IDLE 0' in sent
    p.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    p.fill('#pass','test')
    p.click('#net')
    p.wait_for_function('!busy')
    assert sent[-2:]==[b'NET - - 74657374',b'RESTART']
    p.fill('#broker','mqtt://10.0.0.5:1883')
    p.fill('#mqttUser','ala')
    before=len(sent)
    p.click('#net')
    p.wait_for_function('!busy')
    assert len(sent)==before and 'hasło MQTT' in p.inner_text('#msg')
    p.fill('#pass','test')
    p.click('#net')
    p.wait_for_function('!busy')
    assert not any(x.startswith(b'NET ') for x in sent[before:])
    assert sent[-2]==b'MQTT '+b'mqtt://10.0.0.5:1883'.hex().encode()+b' 616c61 - - 74657374',sent[-2]
    p.fill('#broker','mqtts://dom:8883')
    p.fill('#pass','test')
    before=len(sent)
    p.click('#net')
    p.wait_for_function('!busy')
    assert len(sent)==before and 'certyfikatu CA' in p.inner_text('#msg')
    p.fill('#broker','')
    p.fill('#pass','')
    p.set_input_files('#otaFile','Aktualizacja-C6.bin')
    p.click('#ota')
    p.wait_for_function('!busy')
    assert sent[-2]==image and 'ota_1' in p.inner_text('#otaResult'),p.inner_text('#msg')
    assert not errors,errors
    browser.close()
    print('Panel HTTPS, zapis mapy, pomiar, MQTT i OTA z atrapą OK')
