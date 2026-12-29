from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from concurrent.futures import ThreadPoolExecutor
import numpy as np, math, wave, json, re, subprocess
R=Path(__file__).resolve().parent
W,H=1280,720
BG='#f5f8f7';INK='#18384d';TEAL='#0b756a';BLUE='#245d9d';RED='#b44d45';MUTED='#526d7b';GOLD='#b36c15';PALE='#edf5f7'
def f(s,b=False): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',s)
def text(d,x,y,s,sz=26,c=INK,b=False,a=None):d.text((x,y),s,font=f(sz,b),fill=c,anchor=a)
def rr(d,b,c,outline=None,r=16):d.rounded_rectangle(b,r,fill=c,outline=outline,width=2)
def arrow(d,x1,y1,x2,y2,c=BLUE,w=6):
 d.line((x1,y1,x2,y2),fill=c,width=w);a=math.atan2(y2-y1,x2-x1)
 d.polygon([(x2,y2),(x2-17*math.cos(a-.54),y2-17*math.sin(a-.54)),(x2-17*math.cos(a+.54),y2-17*math.sin(a+.54))],fill=c)
def pivot(d,x,y):d.polygon([(x,y),(x-25,y+36),(x+25,y+36)],fill='#b7cfd4',outline=INK,width=2)
def base(p,i,h,sub):
 im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im);text(d,42,24,'LEARNING VAULT · YEAR 12 ATAR PHYSICS',21,TEAL,True);text(d,1236,24,p['title'].upper(),16,MUTED,True,'ra');d.line((42,62,1238,62),fill='#bfd7d5',width=2)
 text(d,42,84,h,39,INK,True);text(d,43,144,sub,21,MUTED);rr(d,(42,200,1238,620),'white','#d0e2df');rr(d,(75,236,775,584),PALE);rr(d,(803,236,1205,584),PALE)
 rr(d,(42,645,1238,655),'#d5e4e0',r=4);rr(d,(42,645,42+1196*(i+1)/3,655),TEAL,r=4)
 text(d,42,671,'Term 1 · Week 3 · Lesson '+p['id'][-1],18,MUTED);text(d,1238,671,f'{i+1} / 3',18,MUTED,True,'ra')
 return im,d
def box(d,head,rows,result=None):
 text(d,825,260,head,23,INK,True)
 y=311
 for s,c in rows:
  if d.textlength(s,font=f(23,True))>356: sz=19
  else:sz=23
  text(d,825,y,s,sz,c,True);y+=49
 if result:
  rr(d,(822,496,1186,556),'#d7eee5');text(d,1004,526,result,24,TEAL,True,'mm')
def dim(d,x1,y1,x2,y2,label,off=0):
 d.line((x1,y1,x2,y2),fill=MUTED,width=2);ang=math.atan2(y2-y1,x2-x1);dx=7*math.sin(ang);dy=7*math.cos(ang)
 for x,y in [(x1,y1),(x2,y2)]:d.line((x-dx,y+dy,x+dx,y-dy),fill=MUTED,width=2)
 text(d,(x1+x2)/2,(y1+y2)/2+off,label,18,BLUE,True,'ma')
def ladder(d,mode):
 # 60-degree geometry, foot at left, vertical wall on right.
 x,y=275,522;X,Y=420,271
 d.line((120,y,690,y),fill=INK,width=4);d.line((X,Y-18,X,y),fill=INK,width=4)
 d.line((x,y,X,Y),fill='#7389a0',width=13)
 for k in range(1,7):
  t=k/7;xx=x+(X-x)*t;yy=y+(Y-y)*t;d.line((xx-11,yy-6,xx+11,yy+6),fill='white',width=4)
 cx,cy=(x+X)/2,(y+Y)/2
 arrow(d,X,Y,X-109,Y,BLUE);text(d,X-120,Y-22,'Wall reaction',20,BLUE,True,'rs')
 arrow(d,cx,cy,cx,cy+83,RED);text(d,cx+13,cy+58,'W = 200 N',20,RED,True,'lm')
 arrow(d,x,y,x,y-104,TEAL);text(d,x-10,y-105,'N',20,TEAL,True,'rs')
 arrow(d,x,y,x+92,y,GOLD);text(d,x+92,y+14,'Friction',19,GOLD,True,'la')
 d.arc((x-54,y-54,x+54,y+54),300,360,fill=GOLD,width=3);text(d,x+57,y-19,'60°',19,GOLD,True)
 if mode>=1:
  dim(d,X+53,Y,X+53,y,'',0);text(d,X+61,(Y+y)/2,'5 sin 60°',19,BLUE,True,'lm')
  d.line((cx,cy+84,cx,y+31),fill=MUTED,width=2)
  dim(d,x,y+32,cx,y+32,'',0);text(d,(x+cx)/2,y+42,'2.5 cos 60°',17,BLUE,True,'ma')
 if mode==2:text(d,574,523,'Smooth wall',18,MUTED,True,'ma')
def pendulum(d,mode):
 px,py=425,278;L=225
 d.line((px-95,py,px+95,py),fill=INK,width=10)
 d.ellipse((px-7,py-7,px+7,py+7),fill=INK)
 for ang,light in [(-15,True),(0,False),(15,True)]:
  a=math.radians(ang);x=px+L*math.sin(a);y=py+L*math.cos(a)
  d.line((px,py,x,y),fill='#a0b5bf' if light else INK,width=3)
  d.ellipse((x-19,y-19,x+19,y+19),fill='#c0d8d5' if light else TEAL,outline=INK,width=2)
 d.arc((px-118,py+L-78,px+118,py+L+52),25,155,fill=BLUE,width=4)
 dim(d,px+108,py,px+108,py+L,'',0);text(d,px+120,py+L/2,'Length L',23,BLUE,True,'lm')
 text(d,px,py+L+45,'Bob centre',20,INK,True,'ma')
 if mode!=1:text(d,px-103,py+61,'Small angle',19,GOLD,True,'ra')
 if mode==1:
  rr(d,(96,284,252,390),'white','#bfd7d5');text(d,174,312,'10 swings',21,INK,True,'ma');text(d,174,354,'14.2 s',25,TEAL,True,'ma')
def graph(d,example=False):
 # Diagram of ideal linear trend; explicitly illustrative, not assessment data.
 x,y=168,520;xx,yy=704,285
 arrow(d,x,y,xx,y,INK,4);arrow(d,x,y,x,yy,INK,4)
 text(d,435,554,'Length L (m)',22,INK,True,'ma');text(d,111,278,'T² (s²)',21,INK,True)
 for k in range(1,5):
  a=x+k*105;b=y-k*48
  d.line((a,y-4,a,y+4),fill=MUTED,width=2);d.line((x-4,b,x+4,b),fill=MUTED,width=2)
  off=[0,9,-4,6,-5][k];d.ellipse((a-6,b+off-6,a+6,b+off+6),fill=BLUE)
 d.line((x+5,y-2,xx-30,y-231),fill=TEAL,width=4)
 d.line((x+122,y-56,x+410,y-56,x+410,y-185),fill=GOLD,width=3)
 text(d,x+280,y-49,'ΔL',19,GOLD,True,'ma');text(d,x+425,y-115,'ΔT²',19,GOLD,True,'lm')
 text(d,408,252,'Illustrative trend — not measured data',18,MUTED,True,'ma')
def table(d):
 x,y=120,282; widths=[120,130,130,140];heads=['Length / m','Trial 1 / s','Trial 2 / s','Mean T / s']
 for i,w in enumerate(widths):
  xx=x+sum(widths[:i]);rr(d,(xx,y,xx+w-2,y+53),'#c8e3df',r=3);text(d,xx+w/2,y+26,heads[i],17,INK,True,'mm')
 for j in range(3):
  for i,w in enumerate(widths):
   xx=x+sum(widths[:i]);yy=y+57+j*55;rr(d,(xx,yy,xx+w-2,yy+52),'white','#d0e2df',r=3);text(d,xx+w/2,yy+26,'—',20,MUTED,False,'mm')
 text(d,381,527,'Example structure — record your own data.',19,MUTED,True,'ma')
def beam(d,i):
 x1,x2,y=160,700,421;load=x1+(x2-x1)/4
 d.line((x1,y,x2,y),fill=INK,width=13);pivot(d,x1,y+8);pivot(d,x2,y+8)
 arrow(d,load,y-105,load,y-12,RED);text(d,load,y-117,'90 N',23,RED,True,'ms')
 arrow(d,x1,y+91,x1,y+12,TEAL);arrow(d,x2,y+91,x2,y+12,TEAL)
 text(d,x1,y+102,'Rₐ' if i<2 else '67.5 N',22,TEAL,True,'ma');text(d,x2,y+102,'Rᵦ' if i<2 else '22.5 N',22,TEAL,True,'ma')
 dim(d,x1,y+39,load,y+39,'1 m',7);dim(d,load,y+39,x2,y+39,'3 m',7)
 if i==1:text(d,540,290,'Take moments about A',23,BLUE,True,'ma')
def scene(p,i):
 n=int(p['id'][-1])
 if n==1:
  h=['Draw the ladder’s forces','Take moments about the foot','Solve force and moment balance'];sub=['Smooth wall: no friction at the wall.','Uniform 5.0 m ladder, weight 200 N, angle 60°.','The reaction forces must satisfy both conditions.']
  im,d=base(p,i,h[i],sub[i]);ladder(d,i)
  if i==0:box(d,'External forces',[('Weight at centre',RED),('Wall reaction horizontal',BLUE),('Normal + friction at foot',TEAL)])
  elif i==1:box(d,'Perpendicular arms',[('Wall: 5 sin 60°',BLUE),('Weight: 2.5 cos 60°',RED),('Στ about foot = 0',TEAL)])
  else:box(d,'Balance torques',[('R × 5 sin 60°',BLUE),('= 200 × 2.5 cos 60°',RED),('Friction = R; N = 200 N',INK)],'R = 57.7 N')
 elif n==2:
  h=['Measure the pendulum period','Worked timing example','Linearise the relationship'];sub=['Measure length from pivot to bob centre; keep amplitude small.','Time multiple oscillations to reduce reaction-time effects.','At small amplitudes: T² = (4π²/g)L.']
  im,d=base(p,i,h[i],sub[i]);(graph(d) if i==2 else pendulum(d,i))
  if i==0:box(d,'Record the variables',[('L: length (m)',BLUE),('T: period (s)',TEAL),('Small release angle',GOLD)],'T = 2π√(L/g)')
  elif i==1:box(d,'Calculate the period',[('Time for 10 = 14.2 s',BLUE),('T = 14.2 ÷ 10',TEAL),('T² = 1.42²',INK)],'T² ≈ 2.02 s²')
  else:box(d,'Interpret the gradient',[('y = T², x = L',INK),('Gradient = ΔT² / ΔL',GOLD),('Gradient = 4π² / g',TEAL)],'g = 4π² / gradient')
 elif n==3:
  h=['Plan the investigation','Organise your own measurements','Analyse and evaluate'];sub=['Preparation only — follow your teacher’s assessment instructions.','Use your own experimental data.','Explain what your own results show and justify your conclusions.']
  im,d=base(p,i,h[i],sub[i]);(pendulum(d,0) if i==0 else table(d) if i==1 else graph(d))
  if i==0:box(d,'Identify variables',[('Independent: length',BLUE),('Dependent: period',TEAL),('Control: release angle',GOLD)])
  elif i==1:box(d,'Good records',[('Repeat timing trials',TEAL),('Calculate mean period',BLUE),('Use headings and units',INK)])
  else:box(d,'Evaluation checklist',[('Label axes and units',INK),('Describe the pattern',BLUE),('Discuss uncertainty',GOLD),('Use your own evidence',TEAL)])
 else:
  h=['Draw and isolate','Take moments strategically','Check both equilibrium conditions'];sub=['Identify loads, reactions and their lines of action.','A light 4 m beam carries a 90 N load 1 m from the left.','An upward reaction is positive in the force balance.']
  im,d=base(p,i,h[i],sub[i]);beam(d,i)
  if i==0:box(d,'Problem-solving order',[('1. Free-body diagram',BLUE),('2. Choose a useful pivot',INK),('3. Apply ΣF = 0; Στ = 0',TEAL)])
  elif i==1:box(d,'Moments about A',[('Clockwise: 90 × 1',RED),('Anticlockwise: Rᵦ × 4',TEAL),('Rᵦ × 4 = 90',INK)],'Rᵦ = 22.5 N')
  else:box(d,'Vertical force balance',[('Rₐ + Rᵦ − 90 = 0',INK),('Rₐ = 90 − 22.5',BLUE),('Both reactions upward',TEAL)],'Rₐ = 67.5 N')
 return im
def stamp(t):
 m=int(round(t*1000));return f'{m//3600000:02}:{(m//60000)%60:02}:{(m//1000)%60:02}.{m%1000:03}'
def render(p):
 out=R/p['id'];out.mkdir(exist_ok=True)
 for i in range(3):scene(p,i).save(out/f'scene{i}.png')
 if not all((out/f'original{i}.wav').is_file() for i in range(3)):return
 vtt=['WEBVTT',''];elapsed=0
 for i,(script,dur) in enumerate(p['scenes']):
  with wave.open(str(out/f'original{i}.wav')) as w:
   assert w.getsampwidth()==2 and w.getframerate()==48000
   x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float).reshape(-1,w.getnchannels())/32768
  assert abs(len(x)/48000-dur)<.1
  rms=np.sqrt(np.mean(x*x));peak=np.max(np.abs(x));assert .002<rms<.5 and peak<1
  mono=np.max(np.abs(x),axis=1);aud=np.where(mono>.012)[0];assert len(aud) and aud[-1]/48000>dur*.7
  gain=min(.075/rms,.88/peak);x*=gain;n=240;x[:n]*=np.linspace(0,1,n)[:,None];x[-n:]*=np.linspace(1,0,n)[:,None]
  with wave.open(str(out/f'audio{i}.wav'),'wb') as w:w.setparams((x.shape[1],2,48000,0,'NONE','not compressed'));w.writeframes((x*32767).astype('<i2').tobytes())
  print(p['id'],i,'rms',round(rms,4),'peak',round(peak,4),'last active',round(aud[-1]/48000,2),flush=True)
  ss=re.split(r'(?<=[.!?])\s+',script);total=sum(len(z) for z in ss);t=.3;available=dur-1-(len(ss)-1)*.24
  for z in ss:
   end=t+available*len(z)/total;vtt += [stamp(elapsed+t)+' --> '+stamp(elapsed+end),z,''];t=end+.24
  elapsed+=dur
 (out/'images.txt').write_text(''.join(f"file 'scene{i}.png'\nduration {dur}\n" for i,(_,dur) in enumerate(p['scenes']))+"file 'scene2.png'\n")
 (out/'audio.txt').write_text(''.join(f"file 'audio{i}.wav'\n" for i in range(3)))
 stem=p['id']+'-studio';vf=out/(stem+'.vtt');vf.write_text('\n'.join(vtt));mp4=out/(stem+'.mp4')
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(out/'images.txt'),'-f','concat','-safe','0','-i',str(out/'audio.txt'),'-i',str(vf),'-map','0:v','-map','1:a','-map','2:0','-t',str(elapsed),'-vf','fps=8,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','25','-threads','2','-c:a','aac','-b:a','128k','-ar','48000','-ac','2','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart',str(mp4)],check=True)
 print(mp4.name,mp4.stat().st_size,flush=True)
if __name__=='__main__':
 plans=json.loads((R/'plans.json').read_text())
 with ThreadPoolExecutor(max_workers=2) as e:list(e.map(render,plans))
