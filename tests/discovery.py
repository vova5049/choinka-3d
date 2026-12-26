"""Opis lampy dla Home Assistant: poprawny JSON, pełna lista efektów, najdłuższy identyfikator."""
from pathlib import Path
import json,re,subprocess,tempfile
root=Path(__file__).resolve().parents[1]
src=(root/'main/ha.c').read_text()
part=src[src.index('static char device_id[33];'):src.index('typedef struct {\n    bool known')].replace('_Static_assert','//')
code='#include <stdbool.h>\n#include <stdio.h>\n#include <string.h>\n'+part+'''
int main(int c,char**v){(void)c;if(!prepare(v[1]))return 1;puts(topic_discovery);puts(discovery);}
'''
names=json.loads('['+re.search(r'effects\[\] = \{([^}]+)\}',src)[1]+']')
with tempfile.TemporaryDirectory() as d:
    Path(d,'t.c').write_text(code)
    subprocess.run(['cc','-std=c11','-Wall','-Werror','-Wno-unused-variable','-fsanitize=undefined',d+'/t.c','-o',d+'/t'],check=True)
    for name in ('choinka_a1b2c3','a'*32):
        topic,text=subprocess.check_output([d+'/t',name],text=True).splitlines()
        o=json.loads(text)
        assert topic==f'homeassistant/light/{name}/config' and o['effect_list']==names
        assert o['command_topic']==name+'/set' and o['availability_topic']==name+'/availability'
        assert o['effect_command_topic']==name+'/effect/set' and o['unique_id']==name
    assert subprocess.run([d+'/t','b'*33],capture_output=True).returncode==1
print('Opis dla Home Assistant OK',len(text),'bajtów')
