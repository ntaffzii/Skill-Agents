"""Draw cartoon characters as transparent PNGs from a short recipe. Original art, drawn in code.

    python scripts/make_character.py hero.json -o slides/images     # your own character
    python scripts/make_character.py --bundled                      # maintainers: redraw assets/characters/

Recipe (only "name" is required):
    { "name": "hero", "kind": "human", "hair": "spiky", "hair_color": "#2f6f5e", "outfit": "hoodie",
      "color": "#7fb3e6", "skin": "#ffe3cf", "glasses": false, "poses": ["wave", "think"] }
Needs: pip install playwright pillow, and Chromium or Microsoft Edge
"""
import argparse, io, json, pathlib, re, sys
INK="#1e1b18"; BLUSH="#ff9d86"; YEL="#ffd84d"; COR="#ff7a59"; WHT="#fffdf7"
def P(d,f="none",w=6,s=INK,x=""): return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {x}/>'
def C(x,y,r,f,w=6,s=INK): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{s}" stroke-width="{w}"/>'
def E(x,y,a,b,f,w=0,s=INK): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" stroke="{s}" stroke-width="{w}"/>'
def arm(d,r):
    col=r["color"]
    g=P(d,w=46)+P(d,w=34,s=col)
    if r["outfit"]!="jacket":  # hide the shoulder outline so the sleeve grows out of the top
        x,y=map(int,d[1:].split("Q")[0].split()); k=-1 if x>200 else 1
        g+=f'<path d="M{x} {y}h{k*26}" stroke="{col}" stroke-width="33"/>'
    return g
def hand(x,y,SKIN,kind="fist",flip=1):
    g=""
    if kind=="open":
        for dx,dy in((-17,-22),(-6,-30),(7,-30),(18,-21)): g+=P(f"M0 0L{dx} {dy}",w=17)
        g+=P("M0 0L-23 -2",w=17)+C(0,0,17,SKIN,6)
        for dx,dy in((-17,-22),(-6,-30),(7,-30),(18,-21),(-23,-2)): g+=P(f"M0 0L{dx} {dy}",w=8,s=SKIN)
    elif kind in("point","thumb"):
        t={"point":"M0 0L-40 -14","thumb":"M-3 -4L-6 -36"}[kind]
        g+=P(t,w=22)+C(0,0,19,SKIN,6)+P(t,w=11,s=SKIN)+P("M4 -6q9 1 9 6M3 4q9 1 8 6",w=4)
    else: g+=C(0,0,18,SKIN,6)
    return f'<g transform="translate({x} {y}) scale({flip} 1)">{g}</g>'
def eye(x,y,look=(0,0),big=1):
    a,b=17*big,25*big; lx,ly=look
    return E(x,y,a,b,WHT,5)+E(x+lx,y+ly+2,a-4,b-6,"#4a2f22")+E(x+lx,y+ly+6,a-9,b-13,INK)+E(x+lx-5,y+ly-7,6,7,WHT)+E(x+lx+5,y+ly+9,3,3.5,WHT)+P(f"M{x-a-3} {y-b+9}Q{x} {y-b-9} {x+a+3} {y-b+9}",w=8)
def face(k):
    L,R,Y=157,243,196; g=E(130,226,15,8,BLUSH)+E(270,226,15,8,BLUSH)
    brow=lambda a,b,c,d:P(f"M{L-17} {a}L{L+15} {b}M{R-15} {c}L{R+17} {d}",w=6)
    if k=="smile": g+=eye(L,Y)+eye(R,Y)+brow(155,150,150,155)+P("M182 232Q200 256 218 232Z",COR,5)
    if k=="point": g+=eye(L,Y,(-4,0))+eye(R,Y,(-4,0))+brow(153,150,150,153)+P("M186 235Q200 247 216 233",w=6)
    if k=="wink": g+=eye(L,Y)+P(f"M{R-19} {Y+4}Q{R} {Y-18} {R+19} {Y+4}",w=8)+brow(155,150,148,152)+P("M178 230Q200 262 222 230Z",COR,5)
    if k=="confused": g+=eye(L,Y,(0,0))+eye(R,Y,(0,0),.86)+brow(158,146,152,164)+P("M180 242q7 -10 13 0t13 0t13 0",w=6)
    if k=="think": g+=eye(L,Y,(5,-6))+eye(R,Y,(5,-6))+brow(152,157,148,146)+P("M190 241Q200 235 211 241",w=6)
    if k=="aha":
        for x in(L,R): g+=eye(x,Y,big=1.12)+P(f"M{x-1} {Y-16}l4 9 9 4-9 4-4 9-4-9-9-4 9-4z",YEL,0)
        g+=brow(148,142,142,148)+P("M176 229Q200 236 224 229Q222 264 200 264Q178 264 176 229Z","#8e2f2a",5)+E(200,256,13,6,COR)
    if k=="shocked":
        for x in(L,R): g+=C(x,Y,25,WHT,6)+C(x,Y,6,INK,0)
        g+=brow(157,146,146,157)+E(200,247,13,18,"#8e2f2a",5)+P("M116 128v26M130 122v24M144 120v18",w=5,s="#7fa6c9")
    return g
SHORT="M88 192C80 120 118 62 200 60C286 60 322 122 312 192C304 172 298 158 288 146C284 158 278 164 270 168C268 150 262 138 250 128C232 150 190 160 150 154C154 146 156 142 156 134C128 146 100 164 88 192Z"
FRINGE="M88 200C74 120 124 60 200 60C280 60 326 122 312 200C300 180 294 164 290 144C278 156 262 160 246 158C250 150 250 142 248 132C230 152 204 160 178 158C184 150 186 142 184 132C164 152 138 162 112 160C100 172 94 184 88 200Z"
SPIKY="M88 196C80 160 78 130 92 112L74 92L112 88L108 54L146 70L164 32L190 60L224 28L238 64L280 46L278 82L320 84L304 110C322 134 320 164 312 196C304 176 300 164 292 150L276 168L262 138L236 160L214 134L186 160L166 136L142 164L124 146C106 160 96 176 88 196Z"
SWEPT="M88 200C74 120 124 60 200 60C280 60 326 122 312 200C306 168 286 130 236 112C200 150 136 150 88 200Z"
CAP="M92 210C84 110 140 80 200 80C260 80 316 110 308 210L298 226L102 226Z"
def tint(c,k=.35): return "#"+"".join(f"{round(int(c[i:i+2],16)+(255-int(c[i:i+2],16))*k):02x}" for i in (1,3,5))
def shade(c,k=.14): return "#"+"".join(f"{round(int(c[i:i+2],16)*(1-k)):02x}" for i in (1,3,5))
def hair(style,H):
    """(behind the head, in front of the face)"""
    shine=P("M130 96Q150 79 180 76",w=7,s=tint(H))
    tuft=P("M202 62C194 44 210 32 230 30C224 42 228 52 236 64",H)
    bob=P("M90 186C92 100 140 80 200 80C260 80 308 100 310 186C326 220 326 246 312 272C286 282 262 276 250 262L150 262C138 276 114 282 88 272C74 246 76 220 90 186Z",H)
    return {"short":(P(CAP,H),P(SHORT,H)+tuft+shine), "bob":(bob,P(FRINGE,H)+tuft+shine),
        "long":(P("M90 186C92 100 140 80 200 80C260 80 308 100 310 186C330 250 334 310 322 366C300 378 276 374 258 362L142 362C124 374 100 378 78 366C66 310 70 250 90 186Z",H),P(FRINGE,H)+shine),
        "bun":(C(200,48,38,H)+P("M178 40Q200 24 222 42",w=5)+P(CAP,H),P(SWEPT,H)+shine),
        "spiky":(P(CAP,H),P(SPIKY,H)),
        "ponytail":(P("M286 92C352 84 372 150 352 232C346 256 332 262 326 246C330 200 318 160 276 140Z",H)+P(CAP,H),P(FRINGE,H)+C(300,104,12,COR,5)+shine),
        "none":("","")}[style]
def head(r,k):
    skin=r["skin"]
    if r["kind"]=="robot":
        return P("M200 84V46",w=8)+C(200,38,14,YEL)+P("M84 168H70V226H84M316 168H330V226H316",shade(skin,.25))+f'<rect x="86" y="82" width="228" height="196" rx="46" fill="{skin}" stroke="{INK}" stroke-width="6"/><rect x="106" y="132" width="188" height="130" rx="34" fill="{WHT}" stroke="{INK}" stroke-width="5"/>'+face(k)+P("M126 106H166",w=6,s=tint(skin,.6))
    skull=P("M92 178C92 96 308 96 308 178C312 238 262 278 200 278C138 278 88 238 92 178Z",skin)
    if r["kind"]=="cat":
        dark=shade(skin,.22)
        ears=P("M96 160L88 62Q92 52 102 58L172 104ZM304 160L312 62Q308 52 298 58L228 104Z",skin)+P("M108 128L104 82L142 106ZM292 128L296 82L258 106Z",BLUSH,0)
        cat=P("M88 190C84 122 132 86 200 86C268 86 316 122 312 190C314 240 262 278 200 278C138 278 86 240 88 190Z",skin)
        return ears+cat+P("M200 92V122M176 96V116M224 96V116",w=9,s=dark)+face(k)+P("M193 216H207L200 224Z",COR,4)+P("M84 214L52 206M84 230L54 236M316 214L348 206M316 230L346 236",w=5)
    back,front=hair(r["hair"],r["hair_color"])
    ears=C(92,204,17,skin)+C(308,204,17,skin) if r["hair"] in("short","spiky","bun","none") else ""
    g=("" if r["hair"]=="long" else back)+ears+skull+face(k)
    if r["glasses"]: g+=E(157,197,30,31,"none",6)+E(243,197,30,31,"none",6)+P("M187 194Q200 187 213 194M127 192L98 186M273 192L302 186",w=6)
    if r["hair"]=="bob": front+=P("M272 116L306 138M278 138L302 114",w=15)+P("M276 118L304 134M280 134L300 116",w=9,s=YEL)
    return g+front
def body(r):
    c,dark=r["color"],shade(r["color"])
    legs=P("M160 402L240 402L244 474L206 474L200 428L194 474L156 474Z","#39404f")+P("M150 474H194V492H142Q140 480 150 474ZM206 474H250Q260 480 258 492H206Z",WHT)
    if r["kind"]=="cat": legs=P("M250 440Q330 452 326 386",w=24)+P("M250 440Q330 452 326 386",w=13,s=r["skin"])+legs
    if r["outfit"]=="jacket":
        t=P("M150 288Q200 266 250 288L260 412H140Z",WHT)+P("M152 286Q138 300 134 414H172L176 280ZM248 286Q262 300 266 414H228L224 280Z",c)
        return legs+t+P("M182 276L200 330L218 276",w=6,s="#3b4a63")+P("M184 330H216V368H184Z",YEL,5)+P("M192 344H208M192 355H203",w=4)
    t=P("M150 288Q200 268 250 288L264 414H136Z",c)
    if r["outfit"]=="hoodie": return legs+t+P("M150 290Q200 322 250 290Q240 264 200 266Q160 264 150 290Z",dark)+P("M168 364H232L240 396H160Z",dark,5)+P("M184 306V332M216 306V332",w=5)
    if r["outfit"]=="uniform": return legs+t+P("M172 280L200 304L228 280",WHT,5)+P("M193 304H207L212 366L200 382L188 366Z","#3b4a63",5)
    return legs+t+P("M174 280Q200 304 226 280",r["skin"],5)+P("M200 330l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z",WHT,4)
def mark(k):
    if k=="confused": return P("M318 74C318 44 364 44 362 76C360 96 340 94 340 114M340 134v1",w=20)+P("M318 74C318 44 364 44 362 76C360 96 340 94 340 114M340 134v1",w=10,s=COR)
    if k=="think": return "".join(C(x,y,r,WHT,5) for x,y,r in((318,92,8),(338,68,12),(366,38,19)))
    if k=="aha": return P("M340 30C368 30 380 60 362 78Q356 86 356 94H324Q324 86 318 78C300 60 312 30 340 30Z",YEL)+P("M328 104H352",w=8)+P("M340 6v8M296 26l8 6M384 26l-8 6M286 62h10M384 62h10",w=6)
    if k=="shocked": return P("M330 78Q352 108 330 118Q308 108 330 78Z","#a8dcff",5)
    return ""
def fig(r,pose):
    k={"wave":"smile","thumbsup":"wink"}.get(pose,pose); b=body(r)
    if r["kind"]=="human" and r["hair"]=="long": b=hair("long",r["hair_color"])[0]+b  # long hair falls behind the clothes
    h=head(r,k); m=mark(k); sk=r["skin"]
    A=lambda d:arm(d,r); D=lambda *a:hand(a[0],a[1],sk,*a[2:])
    dn=lambda s:A("M154 306Q122 338 128 376" if s<0 else "M246 306Q278 338 272 376")+D(128 if s<0 else 272,388)
    if k=="smile": return dn(-1)+b+h+A("M246 308Q312 316 334 262")+D(338,236,"open",-1)
    if k=="point": return dn(1)+b+h+A("M154 310Q108 322 70 292")+D(56,284,"point")
    if k=="wink": return dn(-1)+b+h+A("M248 308Q306 350 316 314")+D(318,292,"thumb")
    if k=="confused": return dn(-1)+b+A("M246 308Q334 304 322 216")+h+D(318,186)+m
    if k=="think": return b+h+A("M246 312Q292 366 232 316")+D(222,288)+A("M154 312Q124 368 206 362")+D(222,360)+m
    if k=="aha": return dn(-1)+b+h+A("M246 308Q318 304 326 236")+D(328,208,"thumb")+m
    if k=="shocked": return b+h+A("M154 312Q96 326 104 272")+D(108,246)+A("M246 312Q304 326 296 272")+D(292,246)+m
POSES=["wave","point","thumbsup","confused","think","aha","shocked"]
DEFAULT={"kind":"human","hair":"short","hair_color":"#3b4a63","outfit":"hoodie","color":YEL,"skin":"#ffe3cf","glasses":False,"poses":POSES}
CHOICES={"kind":["human","cat","robot"],"hair":["short","bob","long","bun","spiky","ponytail","none"],"outfit":["jacket","hoodie","uniform","tshirt"]}
BUNDLED=[
    {"name":"senior","outfit":"jacket","color":COR,"glasses":True},
    {"name":"junior","hair":"bob","hair_color":"#a8623a"},
    {"name":"teacher","hair":"bun","hair_color":"#4a3a42","outfit":"jacket","color":"#5fa88c","glasses":True},
    {"name":"buddy","hair":"spiky","hair_color":"#2b2a33","outfit":"tshirt","color":"#6fa8dc","skin":"#e8b98f"},
    {"name":"freshman","hair":"ponytail","hair_color":"#33303c","outfit":"uniform","color":"#fffdf7"},
    {"name":"artist","hair":"long","hair_color":"#d98a9f","color":"#b9a3e3"},
    {"name":"cat","kind":"cat","skin":"#f6b26b","color":"#7cc4b8"},
    {"name":"robot","kind":"robot","skin":"#a9c3d6","outfit":"tshirt","color":"#8f9fb3"}]
def recipe(o):
    if not isinstance(o,dict): sys.exit("recipe: must be a JSON object")
    bad=[f"{k}: unknown field (use name, {', '.join(DEFAULT)})" for k in o if k!="name" and k not in DEFAULT]
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,40}",str(o.get("name",""))): bad.append('name: use a-z, 0-9 and "-"')
    r={**DEFAULT,**o}
    bad+=[f"{k}: unknown {r[k]!r} (available: {', '.join(v)})" for k,v in CHOICES.items() if r[k] not in v]
    bad+=[f"{k}: {r[k]!r} is not a hex color like #7fb3e6" for k in("hair_color","color","skin") if not re.fullmatch(r"#[0-9a-fA-F]{6}",str(r[k]))]
    if not isinstance(r["glasses"],bool): bad.append("glasses: must be true or false")
    if not isinstance(r["poses"],list) or not r["poses"] or any(p not in POSES for p in r["poses"]): bad.append(f"poses: list of {', '.join(POSES)}")
    if bad: sys.exit("Recipe errors:\n  - "+"\n  - ".join(bad))
    return r
def main():
    ap=argparse.ArgumentParser(); ap.add_argument("recipe",nargs="?"); ap.add_argument("-o","--out",default="."); ap.add_argument("--bundled",action="store_true"); a=ap.parse_args()
    if a.bundled: todo,out=BUNDLED,pathlib.Path(__file__).resolve().parents[1]/"assets"/"characters"
    elif a.recipe: todo,out=json.loads(pathlib.Path(a.recipe).read_text(encoding="utf-8-sig")),pathlib.Path(a.out)
    else: ap.error("give a recipe file, or --bundled")
    todo=[recipe(o) for o in (todo if isinstance(todo,list) else [todo])]
    from PIL import Image
    from playwright.sync_api import sync_playwright
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        try: b=p.chromium.launch()
        except Exception: b=p.chromium.launch(channel="msedge")
        pg=b.new_page(viewport={"width":876,"height":1076})
        for r in todo:
            for pose in r["poses"]:
                # white die-cut sticker edge: the same drawing, dilated, underneath
                svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 438 538" width="876" height="1076"><defs><filter id="o" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"/><feFlood flood-color="#ffffff"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#o)">{fig(r,pose)}</g></svg>'
                pg.set_content(f"<body style='margin:0;background:transparent'>{svg}")
                im=Image.open(io.BytesIO(pg.screenshot(omit_background=True))); im=im.crop(im.getbbox())
                im.quantize(128,method=Image.Quantize.FASTOCTREE).save(out/f"{r['name']}-{pose}.png",optimize=True)
            print(f"{r['name']}: {', '.join(r['poses'])} -> {out}")
        b.close()
if __name__=="__main__": main()
