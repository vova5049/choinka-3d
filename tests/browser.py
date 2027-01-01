from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--no-sandbox'])
    p = browser.new_page(locale="pl-PL")
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.sent=[];
    let controller;
    const fake={open:async()=>{},
        readable:new ReadableStream({start(c){controller=c}}),
        writable:new WritableStream({write(buf){
           window.sent.push(new TextDecoder().decode(buf).trim());
           if(sent.at(-1)==="STATUS")controller.enqueue(new TextEncoder().encode("@INFO 1 1 1 1 300\\n"));
           controller.enqueue(new TextEncoder().encode("@TREE OK\\n"));
        }})};
    Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>fake}});""")
    p.goto((Path(__file__).resolve().parents[1]/'Choinka.html').as_uri())
    assert p.locator('#fx button').count()==33, errors
    assert p.input_value("#num")=="667"
    p.fill("#num","300"); p.locator("#num").blur()
    p.click('#usb')
    p.click('#fx button:nth-child(4)')
    assert p.eval_on_selector('#smooth','e=>e.selectedIndex')==2
    p.select_option('#smooth',label="Skokowy")
    p.fill('#caption','E')
    assert '40/40' in p.inner_text('#textInfo')
    assert p.is_checked('#autoWidth') and p.is_checked('#autoRate')
    assert p.input_value('#letterWidth')=='8' and p.evaluate('stepMs')==120
    p.fill('#letterWidth','5')
    assert not p.is_checked('#autoWidth')
    assert p.evaluate('stepMs')==180
    assert p.evaluate('points.filter((pt,i)=>color(pt,i,started/1000)).length')==16
    p.fill('#caption','EO')
    assert p.evaluate("""() => {
        const at=(step,k)=>!!color(points[grid[k]],grid[k],(started+180*step+30)/1000);
        return at(2,0) && at(2,6) && !at(2,4) && at(3,5) && !at(3,3);
    }""")
    p.fill('#caption','E')
    p.select_option('#smooth',label="Płynny z korektą położenia")
    p.fill('#gap','4')
    p.select_option('#ink',label='Czerwień i zieleń')
    p.fill('#rate','41')
    assert p.evaluate('stepMs')==100
    p.fill('#letterWidth','8')
    assert p.inner_text('#widthRead')=='8 × 5'
    p.fill('#letterWidth','10')
    assert '50/50' in p.inner_text('#textInfo')
    p.click('#upload')
    p.wait_for_function('sent.length===4', timeout=3000)
    cmds=p.evaluate('sent')
    assert cmds[0]=='HELLO' and len(cmds[1].split()[1])==1800 and cmds[-1]=='LIGHT 1 110 3'
    assert cmds[1].startswith('MAP7 ') and cmds[2]=='STATUS'
    payload=bytes.fromhex(cmds[1].split()[2])
    assert len(payload)==110 and payload[:5]==bytes([10,0x44,2,10,10]) and list(payload[105:])==[31,16,30,16,31]
    assert [int.from_bytes(payload[i:i+2],'little')&1023 for i in range(5,105,2)]==p.evaluate('grid')
    assert any(payload[i]&252 for i in range(6,105,2))
    with p.expect_download() as dl:
        p.click('#download')
    p.fill('#letterWidth','5')
    p.fill('#rate','33')
    p.fill('#gap','0')
    p.select_option('#ink',label='Biały')
    p.set_input_files('#file',dl.value.path())
    p.wait_for_function("document.querySelector('#msg').textContent.includes('Wczytano')",timeout=3000)
    assert p.input_value('#gap')=='4' and p.input_value('#ink')=='Czerwień i zieleń'
    assert p.evaluate('stepMs')==100 and p.input_value('#letterWidth')=='10'
    assert not p.is_checked('#autoWidth') and not p.is_checked('#autoRate')
    p.check('#autoWidth')
    assert p.input_value('#letterWidth')=='8' and p.evaluate('stepMs')==100
    p.check('#autoRate')
    assert p.evaluate('stepMs')==90
    p.click('#off')
    assert p.evaluate('sent.at(-1)')=='LIGHT 0 110 3'
    p.click('summary:has-text("3　Wi-Fi")')
    p.click("#status")
    p.wait_for_function("document.querySelector('#report').textContent.includes('MQTT połączony')",timeout=3000)
    for i in range(5,20):
        p.locator('#fx button').nth(i).click()
        p.click('#play')
        p.wait_for_function(f"sent.at(-1)==='LIGHT 1 110 {i}'",timeout=3000)
    p.goto((Path(__file__).resolve().parents[1]/'Choinka.html').as_uri()+'#pokaz')
    p.reload()
    p.fill("#num","300"); p.locator("#num").blur()
    p.wait_for_function("effect===10 && !document.querySelector('#rotate').checked", timeout=3000)
    p.get_by_role("button", name="Bryły 3D",exact=True).click()
    p.wait_for_function("!document.querySelector('#outlineControl').hidden")
    p.uncheck("#outline")
    assert p.evaluate("effect===16 && !document.querySelector('#outline').checked")
    import subprocess,tempfile
    with tempfile.TemporaryDirectory() as d:
        clip=str(Path(d)/'probe.webm')
        subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=size=160x96:rate=15','-t','2','-an','-c:v','libvpx','-deadline','realtime',clip],check=True)
        p.click('#filmPanel summary')
        p.set_input_files('#filmFile',clip)
        p.wait_for_function('moviePlayer.active && document.querySelector("#filmSource").currentTime>0',timeout=8000)
        p.click('#usb')
        p.click('#stream')
        p.wait_for_function('sent.filter(x=>x.startsWith("RGB ")).length>=4',timeout=8000)
        frames=p.evaluate('sent.filter(x=>x.startsWith("RGB "))')
        assert len(set(frames))>1 and all(len(f)==1806 for f in frames)
        p.select_option('#projection','wrap')
        p.select_option('#fit','contain')
        p.click('#endFilm')
        p.wait_for_function('sent.at(-1)==="END" && !moviePlayer.active')
        print("WebM i transmisja RGB przez atrapę USB OK")
    assert not errors, errors
    # Pierwsza konfiguracja przez USB: sieć, certyfikat i hasło panelu.
    if not p.evaluate('!!writer'):p.click('#usb');p.wait_for_function('!busy')
    p.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    for key,value in (('ssid','Dom'),('wifi','tajne123'),('panelPass','żółw-1234')):p.fill('#'+key,value)
    p.click('#net');p.wait_for_function('!busy')
    net,panel,restart=p.evaluate('sent.slice(-3)')
    assert net=='NET 446f6d 74616a6e65313233 -' and restart=='RESTART',net
    auth,cert,key=(bytes.fromhex(x).decode() for x in panel.split()[1:])
    import base64
    assert auth=='Basic '+base64.b64encode('choinka:żółw-1234'.encode()).decode()
    assert 'BEGIN CERTIFICATE' in cert and 'PRIVATE KEY' in key and p.input_value('#panelPass')==''
    # Najkrótsze hasło musi przejść przez panel i warunek w programie płytki.
    import re
    low=int(re.search(r'AUTH_MIN=(\d+)',(Path(__file__).resolve().parents[1]/'main/control.c').read_text())[1])
    assert low<len('Basic '+base64.b64encode(b'choinka:12345678').decode())+1
    p.fill('#ssid','')
    for password,ok in (('12345678',True),('1234567',False),('ż'*29,True),('ż'*30,False)):
        p.evaluate('sent.length=0');p.fill('#panelPass',password);p.click('#net');p.wait_for_function('!busy')
        got=[s for s in p.evaluate('sent') if s.startswith('PANEL ')]
        assert bool(got)==ok,password
        if ok:assert low<len(bytes.fromhex(got[0].split()[1]))+1<=96
    # Nowy broker wymaga ponownego hasła.
    p.fill('#panelPass','');p.fill('#broker','mqtt://192.0.2.9:1883');p.fill('#mqttUser','ja')
    p.evaluate('sent.length=0');p.click('#net');p.wait_for_function('!busy');assert not p.evaluate('sent')
    # Długość taśmy w trybie Auto nie zależy od domyślnej mapy.
    assert p.evaluate("()=>{delete $('num').dataset.known;views=[null,null,null,null];ack('@INFO 1 1 1 1 300 192.0.2.1 65535 1 2.4.5 00000000 ota_0 0 600');return [n,$('powerInfo').textContent.includes('200 mA')]}")==[600,True]
    # Mapa krótsza niż taśma nie podnosi limitu prądu.
    p.evaluate("()=>{stripTyped=false;ack('@INFO 1 1 1 1 300 192.0.2.1 65535 1 2.4.5 00000000 ota_0 0 600');n=300;sent.length=0}")
    p.evaluate("ack('@INFO 1 1 1 1 300 192.0.2.1 300 1 2.4.5 00000000 ota_0 0 600')") # także po trybie ręcznym
    p.once('dialog',lambda d:d.accept())
    p.click('#autoBudget');p.wait_for_function('!busy');assert 'AUTO1A 600' in p.evaluate('sent'),p.evaluate('sent')
    assert not errors,errors
    print('HTML, USB mock, MAP, LIGHT, JSON OK')
    browser.close()
