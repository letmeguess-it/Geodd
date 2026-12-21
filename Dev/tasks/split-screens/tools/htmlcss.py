import sys,re
src,dst=sys.argv[1],sys.argv[2]
h=open(src,encoding='utf-8').read()
a=h.index('<style>'); b=h.index('</style>')+len('</style>')
files=['shared','topbar','globe','keycard','compare','lookalikes','study','practice','start']
links='\n'.join('<link rel="stylesheet" href="desktop/%s.css">' % f for f in files)
open(dst,'w',encoding='utf-8').write(h[:a]+links+h[b:])
h=open(dst,encoding='utf-8').read()
m=re.search(r'<script defer src="desktop/app\.js(\?v=[^"]*)?"></script>[^\n]*\n', h); assert m
new=(m.group(0).rstrip('\n')+'<!-- the core: data, state, top bar, address bar; the screen files below use it -->\n'
 '<script defer src="desktop/globe-view.js"></script>\n'
 '<script defer src="desktop/search-ui.js"></script>\n'
 '<script defer src="desktop/keycard.js"></script>\n'
 '<script defer src="desktop/compare.js"></script>\n'
 '<script defer src="desktop/start.js"></script>\n'
 '<script defer src="desktop/boot.js"></script><!-- starts the page: after every screen file above -->\n'
 '<template id="screen-scripts"><!-- loaded by app.js the first time each screen opens; listed here so the publishing step stamps them -->\n'
 '<script src="desktop/lookalikes.js" data-screen="lookalikes"></script>\n'
 '<script src="desktop/study.js" data-screen="study"></script>\n'
 '</template>\n')
h=h[:m.start()]+new+h[m.end():]
open(dst,'w',encoding='utf-8').write(h)
