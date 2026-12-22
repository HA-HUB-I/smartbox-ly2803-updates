from pathlib import Path
src=Path(__file__).resolve().parent
def render():
    page=(src/'template.html').read_text(encoding='utf-8')
    assert page.count('<!--bg-->')==page.count('/*bgcode*/')==1
    return page.replace('<!--bg-->',(src/'channel.html').read_text(encoding='utf-8')).replace('/*bgcode*/',(src/'channel.js').read_text(encoding='utf-8'))
if __name__=='__main__':(src/'index.html').write_bytes(render().encode())
