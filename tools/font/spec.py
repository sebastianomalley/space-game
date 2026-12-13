from PIL import Image, ImageDraw, ImageFont
lines=['STARHALT  NOTHING GETS THROUGH.','ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz','0123456789 .,;:!?\'"-+=*/()[]<>%#&$@×·_',
 'A surge of gravity from a distant black hole','has torn the solar system loose. Earth is safe.','ENTERING WORLD 3 · THE GAS GIANTS  LEVEL 12  SCORE 004250']
im=Image.new('RGB',(1900,1240),(12,12,24)); d=ImageDraw.Draw(im); y=20
for st,sz in [('Bold',64),('Regular',52)]:
    f=ImageFont.truetype(f'../../assets/fonts/StarhaltSans-{st}.ttf',sz)
    d.text((20,y),st.upper(),font=ImageFont.truetype(f'../../assets/fonts/StarhaltSans-{st}.ttf',24),fill=(255,120,200)); y+=34
    for l in lines: d.text((20,y),l,font=f,fill=(235,240,255)); y+=int(sz*1.25)
    y+=20
im.save('/tmp/sh/spec.png')
