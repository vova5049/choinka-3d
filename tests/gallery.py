from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--no-sandbox'])
    p = browser.new_page(locale="pl-PL")
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(10000)
    p.goto(Path('Choinka.html').resolve().as_uri()+'#galeria')
    p.wait_for_function('moviePlayer.active && moviePlayer.info().scene.id===0')
    assert p.locator('#scene option').count()==150
    result = p.evaluate('''() => {
      const c=document.createElement("canvas"); c.width=c.height=128;
      const ctx=c.getContext("2d",{willReadFrequently:true});
      function frame(i,t){
        ctx.clearRect(0,0,128,128);gallery.render(ctx,i,t);
        const data=ctx.getImageData(0,0,128,128).data;
        let hash=0, lit=0;
        for(let j=0;j<data.length;j+=4){
          if(data[j+3])lit++;
          hash=Math.imul(hash,31)+data[j]+256*data[j+1]+65536*data[j+2]|0;
        }
        if(lit<300)throw Error("empty "+i);
        return hash;
      }
      const keys=gallery.entries.map(({id})=>{
        const a=frame(id,.22), b=frame(id,1.3);
        if(a===b)throw Error("static "+id);
        return a+":"+b
      });
      return new Set(keys).size;
    }''')
    assert result==150
    p.get_by_text('Miniatury',exact=True).click()
    p.locator('#tiles button').nth(40).click()
    p.wait_for_function('moviePlayer.info().scene.id===40')
    p.click('#favScene')
    p.select_option('#category','Święta')
    p.select_option('#variant','2')
    assert p.locator('#tiles button').count()==10
    p.click('#favScene')
    p.reload()
    p.select_option('#category','fav')
    assert p.locator('#scene option').count()==2
    p.check('#cycleScene')
    p.evaluate('moviePlayer.tick(performance.now()+8500)')
    assert p.evaluate('moviePlayer.info().scene.id')==110
    p.uncheck('#cycleScene')
    p.select_option('#tone','raw')
    assert p.evaluate('moviePlayer.info().adjustments.compress')==0
    p.select_option('#tone','dark')
    assert p.evaluate('moviePlayer.info().adjustments.gamma')==.75
    p.fill('#black','35')
    assert p.input_value('#tone')=='manual'
    p.click('#resetFilm')
    assert p.input_value('#tone')=='soft'
    p.click('#favScene')
    p.click('#favScene')
    p.wait_for_function('!moviePlayer.active')
    # Jednolity kolor umożliwia kontrolę proporcji RGB po korekcji i transmisji.
    p.reload()
    p.wait_for_function('moviePlayer.active')
    p.evaluate("""() => {
      gallery.render=(g)=>{g.fillStyle='rgb(80,40,20)';g.fillRect(0,0,128,128)};
      window.framesRGB=[];
      writer={write:async data=>{
        framesRGB.push(new TextDecoder().decode(data).trim());
        pending.resolve();pending=null;
      }};
    }""")
    p.select_option('#tone','raw')
    p.click('#stream')
    p.wait_for_function('framesRGB.length>=2')
    assert p.evaluate("framesRGB.at(-1).slice(6).toLowerCase()")=='502814'*667
    p.select_option('#tone','dark')
    p.wait_for_function('framesRGB.at(-1)!==framesRGB[0]')
    rgb=bytes.fromhex(p.evaluate('framesRGB.at(-1).slice(6,12)'))
    assert rgb[0]>80 and abs(rgb[0]-rgb[1]*2)<=1 and abs(rgb[0]-rgb[2]*4)<=2
    p.click('#nextScene')
    p.wait_for_function('moviePlayer.info().scene.id===1 && moviePlayer.info().streaming')
    p.click('#endFilm')
    p.wait_for_function('framesRGB.at(-1)==="END"')
    assert not errors,errors
    browser.close()
    print('150 odrębnych animacji, miniatury, filtry, ulubione, pokaz i korekcja OK')
