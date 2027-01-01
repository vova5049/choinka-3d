"""Każde miejsce programu, które ustawia długość taśmy, uwzględnia mapę."""
from pathlib import Path
import re
s=(Path(__file__).resolve().parents[1]/'main/tree.c').read_text()
auto=s[s.index('!strcmp(s,"AUTO1A")'):];auto=auto[:auto.index('return true')]
assert auto.index('strip_leds_for(leds,map_leds)')<auto.index('nvs_set_u16(store,"leds",leds)')<auto.index('strip_leds=leds')
grow=s.index('strip_grows(n)');assert grow<s.index('save("scene", &next_scene')<s.index('map_leds=scene.n;',grow)
assert set(re.findall(r'\bstrip_leds=([^;]+);',s))=={'leds','n','strip_leds_for(length,map_leds)'}
print('Limit prądu uwzględnia mapę OK')
