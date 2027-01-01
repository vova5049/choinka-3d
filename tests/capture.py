from pathlib import Path
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from tempfile import TemporaryDirectory
import json
import subprocess
from shutil import which

with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    p=browser.new_page(locale="pl-PL")
    errors=[]
    p.on("console",lambda msg:print(msg.text,flush=True) if msg.type=="error" else None)
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto((Path(__file__).resolve().parents[1]/'Choinka.html').as_uri()+'#bryly')
    p.eval_on_selector_all('#ssid,#wifi,#pass', '(els)=>els.forEach(el=>el.value="EXCLUDED_SENTINEL")')
    p.click('#camera')
    p.wait_for_function("document.querySelector('#video').readyState>=2",timeout=6000)
    p.click('#capturePanel summary')
    p.select_option('#duration','24')
    for button in ['photo','movie']:
        with p.expect_download(timeout=55000) as dl:
            p.click('#'+button)
        assert p.is_visible("#saveCapture")
        with ZipFile(dl.value.path()) as z:
            assert z.testzip() is None
            assert b'EXCLUDED_SENTINEL' not in z.read('choinka.json')
            data=json.loads(z.read('choinka.json'))
            assert data['panel']['effect']=='Bryły 3D'
            assert len(data['points'])==667
            for sample in data['samples']:
                for name in ['kamera','model']:
                    assert z.read(sample['prefix']+'-'+name+'.jpg')[:2]==b'\xff\xd8'
            if button=='movie':
                assert len(data['samples'])>=6
                f=next(n for n in z.namelist() if n.startswith('film.'))
                assert len(z.read(f))>10000
                if which('ffprobe'):
                    name=z.extract(f,tmp)
                    streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',name]))['streams']
                    assert [s['codec_type'] for s in streams]==['video']
            print(button,z.namelist(),flush=True)
    assert not errors,errors
    browser.close()
