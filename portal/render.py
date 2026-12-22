from pathlib import Path
src=Path(__file__).resolve().parent
def render():
    page=(src/'template.html').read_text(encoding='utf-8')
    assert page.count('<!--bg-->')==page.count('/*bgcode*/')==1
    page=page.replace('<!--bg-->','<!--bg-->'+(src/'offline.html').read_text(encoding='utf8'))
    page=page.replace('/*bgcode*/','/*bgcode*/\n/*'+(src/'package/LICENSE.txt').read_text(encoding='utf8')+'*/\n'+(src/'package/build/sha256.min.js').read_text(encoding='utf8')+';\n'+(src/'tags.js').read_text(encoding='utf8')+'\n'+(src/'offline.js').read_text(encoding='utf8'))
    return page.replace('<!--bg-->',(src/'channel.html').read_text(encoding='utf-8')).replace('/*bgcode*/',(src/'channel.js').read_text(encoding='utf-8'))
if __name__=='__main__':(src/'index.html').write_bytes(render().encode())
