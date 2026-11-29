/* Scrollable independent-study unit for Learning Vault. */
(()=>{
'use strict';
const {mount,chapterSection,example}=window.Year11ScienceTextbooks;
const unit='Chemical Sciences';
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p=value=>'<p>'+e(value)+'</p>';
const line=(d,colour='#19384d',dotted=false)=>'<path d="'+d+'" fill="none" stroke="'+colour+'" stroke-width="3"'+(dotted?' stroke-dasharray="7 5"':'')+'/>';
const dot=(x,y,colour='#167c70')=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+colour+'"/>';
const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+e(t)+'</text>';
function svg(label,markup,caption){
 return '<figure class="rates-model"><div><svg viewBox="0 0 650 225" role="img" aria-label="'+e(label)+'"><title>'+e(label)+'</title><g font-family="system-ui" font-size="15" fill="#19384d">'+markup+'</g></svg></div><figcaption>'+e(caption)+'</figcaption></figure>';
}
function flow(items){
 return '<figure class="rates-flow" aria-label="Sequence">'+items.map(([head,body])=>'<div><strong>'+e(head)+'</strong>'+p(body)+'</div>').join('')+'</figure>';
}
const green='#087f70',blue='#2a6497',orange='#ad5434';
const diagrams={
 collisions:()=>flow([['Particles meet','Collision occurs.'],['Check energy and orientation','The pathway has an energy barrier.'],['Successful collision','Reactants can form products.']]),
 curves:()=>svg('Two product curves with the same final volume',
  line('M90 36V180H600')+line('M90 55H590','#78929e',true)+line('M90 180C144 76 208 55 320 55H590',green)+line('M90 180C251 101 347 65 502 55H590',blue)+
  text(92,25,'Gas volume (mL)')+text(537,207,'Time (s)')+text(97,48,'Same final volume')+text(150,88,'Faster run')+text(318,125,'Slower run'),
  'Compare slope near the start for initial rate, and compare plateau height for final amount. Curves are schematic.'),
 tangent:()=>svg('Tangent and secant on a product–time curve',
  line('M90 36V180H600')+line('M90 180Q290 54 575 54',green)+line('M152 145L464 59',orange,true)+line('M110 149L450 39',blue)+
  dot(264,99,blue)+text(94,25,'Product (mL)')+text(528,207,'Time (s)')+text(453,48,'Tangent guide')+text(438,98,'Secant guide'),
  'A tangent represents local slope at one point. A secant represents a slope across an interval. Sketch is schematic.'),
 barrier:()=>svg('Energy profiles with different activation barriers',
  line('M88 29V186H600')+line('M106 126H181C238 126 226 45 315 45S392 151 458 151H560',blue)+line('M106 126H181C235 126 244 83 315 83S385 151 458 151H560',green)+
  text(98,25,'Energy')+text(420,210,'Reaction progress')+text(322,45,'Higher barrier')+text(324,93,'Lower barrier')+text(110,148,'Reactants')+text(469,173,'Products'),
  'The peaks represent different activation barriers. Warming along one unchanged pathway does not move its peak.'),
 apparatus:()=>svg('Laboratory sketch of a flask attached to a gas syringe',
  line('M139 74V113L105 171Q100 185 116 185H224Q240 185 235 171L201 113V74Z M172 74V43H346V87 M346 87H550V123H346Z M507 87V123 M550 105H590')+
  line('M118 159H222',green)+text(105,211,'Reacting mixture')+text(210,33,'Delivery tube')+text(353,145,'Gas syringe and plunger')+
  [372,393,414,435,456,477].map(x=>line('M'+x+' 87v9','#78929e')).join(''),
  'Gas travels through the tube and displaces the plunger. Read the syringe scale at set times. This is a laboratory method diagram.'),
 particles:()=>svg('Equal volumes with different concentrations',
  '<rect x="76" y="58" width="184" height="112" fill="#e5f3ee" stroke="#19384d"/><rect x="384" y="58" width="184" height="112" fill="#e5f3ee" stroke="#19384d"/>'+
  [[101,78],[158,112],[228,145],[191,75],[114,146]].map(([x,y])=>dot(x,y)).join('')+
  [[412,78],[461,112],[539,145],[517,75],[420,144],[439,98],[529,114],[462,145],[495,140],[487,77]].map(([x,y])=>dot(x,y)).join('')+
  text(76,39,'Lower concentration')+text(384,39,'Higher concentration')+text(76,201,'Same model volume')+text(384,201,'Same model volume'),
  'Dots represent solute particles. Ten dots occupy the same model volume that contains five dots on the left.'),
 surface:()=>svg('One large square and separated parts with extra exposed boundaries',
  '<rect x="98" y="54" width="110" height="110" fill="#d5eae3" stroke="#19384d" stroke-width="3"/>'+
  [[371,53],[436,53],[371,118],[436,118]].map(([x,y])=>'<rect x="'+x+'" y="'+y+'" width="55" height="55" fill="#d5eae3" stroke="#19384d" stroke-width="3"/>').join('')+
  text(84,33,'One piece')+text(363,33,'Pieces separated')+text(99,204,'Same total material')+text(370,204,'More exposed edges'),
  'The two-dimensional model shows new edges after cutting. Real solids expose additional three-dimensional faces.'),
 investigation:()=>flow([['Change','Starting temperature'],['Measure','Time to a defined endpoint'],['Keep the same','Tablet, water volume, cup and timing rule']]),
 table:()=>'<figure><table><caption>Illustrative fizzing endpoint results</caption><thead><tr><th scope="col">Temperature</th><th scope="col">Trial 1 (s)</th><th scope="col">Trial 2 (s)</th><th scope="col">Trial 3 (s)</th><th scope="col">Mean (s)</th></tr></thead><tbody><tr><th scope="row">15 °C</th><td>79</td><td>82</td><td>79</td><td>80</td></tr><tr><th scope="row">22 °C</th><td>58</td><td>60</td><td>62</td><td>60</td></tr><tr><th scope="row">30 °C</th><td>39</td><td>40</td><td>41</td><td>40</td></tr></tbody></table></figure>'
};
Object.assign(diagrams,{
 transfer:()=>svg('Ion formation by electron transfer',
  dot(145,101,green)+dot(484,101,blue)+line('M175 101H455L441 93 M455 101L441 109',orange)+dot(319,101,orange)+
  text(111,67,'Na atom')+text(449,67,'Cl atom')+text(258,84,'One electron')+text(94,159,'Forms Na⁺')+text(447,159,'Forms Cl⁻'),
  'Sodium loses an electron and chlorine gains one. The resulting ions attract each other.'),
 charges:()=>flow([['One magnesium ion','Mg²⁺ gives +2.'],['Two chloride ions','2Cl⁻ give −2.'],['Neutral ratio','MgCl₂ has one Mg²⁺ to two Cl⁻.']]),
 sharing:()=>svg('Two hydrogen nuclei and a shared electron pair',
  '<circle cx="256" cy="108" r="75" fill="#dbeeea" stroke="#167c70"/><circle cx="348" cy="108" r="75" fill="#d8e8f3" fill-opacity=".75" stroke="#2a6497"/>'+
  dot(292,104,green)+dot(313,114,blue)+text(208,112,'H')+text(381,112,'H')+text(251,30,'Shared pair in overlap')+line('M312 39L304 88','#78929e')+text(277,207,'H–H'),
  'The two dots show one shared electron pair. The overlapping regions are schematic.'),
 models:()=>flow([['Molecular formula','CO₂ gives one C and two O atoms.'],['Structural formula','O=C=O shows how the atoms connect.'],['Interpret the lines','Each double bond represents two shared pairs.']]),
 inventory:()=>'<figure><table><caption>Atom inventory for CH₄ + 2O₂ → CO₂ + 2H₂O</caption><thead><tr><th scope="col">Element</th><th scope="col">Reactants</th><th scope="col">Products</th></tr></thead><tbody><tr><th scope="row">C</th><td>1</td><td>1</td></tr><tr><th scope="row">H</th><td>4</td><td>2 × 2 = 4</td></tr><tr><th scope="row">O</th><td>2 × 2 = 4</td><td>2 + 2 × 1 = 4</td></tr></tbody></table></figure>',
 equationpath:()=>flow([['Identify substances','Write each reactant and product formula.'],['Count and adjust','Balance each element using coefficients.'],['Recount both sides','Check conservation and simplest ratio.']]),
 precip:()=>svg('Particle model of calcium carbonate settling',
  '<rect x="75" y="65" width="188" height="118" fill="#e6f3fa" stroke="#19384d"/><rect x="378" y="65" width="188" height="118" fill="#e6f3fa" stroke="#19384d"/>'+
  text(81,46,'Mixed ions')+text(378,46,'After settling')+
  text(92,99,'Na⁺')+text(170,103,'CO₃²⁻')+text(116,149,'Ca²⁺')+text(217,144,'Cl⁻')+
  text(403,102,'Na⁺')+text(499,119,'Cl⁻')+
  '<rect x="390" y="152" width="164" height="29" fill="#fff" stroke="#78929e"/>'+text(411,172,'CaCO₃ solid')+
  line('M283 117H357L344 109 M357 117L344 125',green),
  'Illustrative ion types only. Calcium and carbonate enter the solid; sodium and chloride remain dissolved.'),
 solubility:()=>flow([['List ions','Carry each ion with its charge.'],['Test combinations','Use the supplied solubility rules.'],['Predict the outcome','A poorly soluble product can settle as a solid.']]),
 ph:()=>svg('pH scale from zero to fourteen',
  '<rect x="84" y="87" width="240" height="32" fill="#f4c0a7"/><path d="M324 79V119" stroke="#256a43" stroke-width="3"/><rect x="325" y="87" width="239" height="32" fill="#bddbed"/>'+
  text(114,69,'Acidic')+text(297,69,'Neutral')+text(433,69,'Alkaline')+
  [[84,'0'],[204,'3.5'],[324,'7'],[444,'10.5'],[564,'14']].map(([x,v])=>line('M'+x+' 119v10','#78929e')+text(x-5,151,v)).join(''),
  'At ordinary classroom temperature, pH 7 is neutral. The colours here distinguish regions and are not a calibration for an indicator.'),
 neutral:()=>flow([['Before','Hydrogen ions and hydroxide ions are available.'],['Net change','H⁺(aq) + OH⁻(aq) → H₂O(l).'],['Salt','Identify the other ions present.']]),
 reactionpatterns:()=>flow([['Acid + hydroxide','Salt and water.'],['Acid + reactive metal','Salt and hydrogen.'],['Acid + carbonate','Salt, carbon dioxide and water.']]),
 gaslogic:()=>flow([['Observe','Bubbles show a gas may be present.'],['Predict','Known reactants suggest a likely gas.'],['Verify','Use the supplied independent test result.']]),
 evidence:()=>flow([['Describe','Cloudiness, settling or bubbling.'],['Interpret','Use known ions or reaction patterns.'],['Evaluate','Look for a comparison and other explanations.']])
});

function createUnit(readings,prefix,name){
const topics=readings.map((r,i)=>({id:prefix+r.id,title:(i+1)+'. '+r.title,description:name+' · independent study',year:'10',unit,icon:'⚗'}));
const lookup=new Map(topics.map((t,i)=>[t.id,{topic:t,data:readings[i]}]));
function links(){
 return '<details class="rates-index"><summary>All '+e(name.toLowerCase())+' lessons</summary><ol>'+topics.map(t=>'<li><a href="?'+new URLSearchParams({course:'Science',year:'10',unit,topic:t.id}).toString().replaceAll('&','&amp;')+'">'+e(t.title)+'</a></li>').join('')+'</ol></details>';
}
const counter='<div data-equation-model><p>CH₄ + O₂ → CO₂ + H₂O</p>'+['CH₄','O₂','CO₂','H₂O'].map(symbol=>'<label>'+symbol+' coefficient <input type="number" min="1" max="12" step="1" value="1"></label>').join('')+'<output aria-live="polite"></output></div>';
const simulator='<div data-rates-model><p>This virtual model predicts expected successful encounters. It keeps concentrations constant over the one-second interval and does not model reactants being used up.</p><label>Collisions per second <input data-frequency type="range" min="40" max="400" step="20" value="80"></label><label>Successful fraction (%) <input data-success type="range" min="5" max="50" step="5" value="10"></label><output data-result aria-live="polite"></output></div>';
function open(id,host,player){
 const entry=lookup.get(id);
 if(!entry)return false;
 const {topic,data:d}=entry;
 const vocabulary='<dl>'+d.terms.map(([word,meaning])=>'<dt><strong>'+e(word)+'</strong></dt><dd>'+e(meaning)+'</dd>').join('')+'</dl>';
 const outline=[['rates-goals','Learning intentions and success criteria'],['rates-retrieval','Retrieval practice'],['rates-terms','Key vocabulary']];
 const passedWhen=d.goals.map(s=>'<li>'+e(s)+'</li>').join('');
 let content=links()+chapterSection('Learning intentions and success criteria','<p>By the end, you should be able to:</p><ul>'+passedWhen+'</ul>','rates-goals')+
  chapterSection('Retrieval practice',example(d.recall[0],d.recall[1],'Recall from prior learning'),'rates-retrieval')+chapterSection('Key vocabulary',vocabulary,'rates-terms');
 d.read.forEach(([title,body],i)=>{
  const location='rates-theory-'+i;
  outline.push([location,title]);
  content+=chapterSection(title,p(body),location);
 });
 outline.push(['rates-diagrams','Read the diagrams'],['rates-mistake','Common misconception'],['rates-activity',d.activity[0]],['rates-summary','Lesson summary']);
 content+=chapterSection('Read the diagrams',d.diagrams.map(k=>diagrams[k]()).join(''),'rates-diagrams')+
  chapterSection('Common misconception','<p><strong>'+e(d.misconception[0])+'</strong></p>'+p(d.misconception[1]),'rates-mistake')+
  chapterSection(d.activity[0],p(d.activity[1])+(['basics','temperature','concentration'].includes(d.id)?simulator:d.id==='equations'?counter:''),'rates-activity')+
  chapterSection('Lesson summary','<ul>'+d.goals.map(s=>'<li>'+e(s)+'</li>').join('')+'</ul>'+p(d.misconception[1]),'rates-summary');
 const worked=d.worked.map(([q,steps],i)=>example(q,steps,'I Do · Example '+(i+1))).join('');
 const [q,hint,answer]=d.guided;
 const practice='<div class="science-textbook-example"><h4>We Do · Guided practice</h4>'+p(q)+
   '<details><summary>Show hint</summary>'+p(hint)+'</details><details><summary>Show guided solution</summary>'+p(answer)+'</details></div>'+
  '<h4>You Do · '+(d.id==='assessment'?'Independent assessment':'Independent practice')+'</h4>'+
  d.practice.map(([level,problem,model],i)=>example(problem,model,level,null,'rates-'+i)).join('');
 return mount(host,'Science',topic,{content,outline,worked,practice,check:d.check,links:[
  ['SCSA WA Science curriculum and achievement standards','https://k10outline.scsa.wa.edu.au/home/wa-curriculum/learning-areas/science/p-10-science-curriculum'],
  ...(name==='Rates of reaction'?[['SCSA sample Year 10 rates investigation','https://k10outline.scsa.wa.edu.au/__data/assets/pdf_file/0003/507405/Science-Chemical-Sciences-Year-10-Sample-Assessment-Task-Investigating-rates-of-chemical-reactions.PDF']]:[])
 ],afterMount(root){
  const equation=root.querySelector('[data-equation-model]');
  if(equation){
   const fields=[...equation.querySelectorAll('input')],out=equation.querySelector('output');
   const count=()=>{
    const [a,b,c,d]=fields.map(i=>Number(i.value));
    if([a,b,c,d].some(n=>!Number.isInteger(n)||n<1||n>12)){out.textContent='Use whole numbers from 1 to 12.';return;}
    const rows=[['C',a,c],['H',4*a,2*d],['O',2*b,2*c+d]];
    out.textContent=rows.map(([x,l,r])=>x+': '+l+' left, '+r+' right '+(l===r?'✓':'not balanced')).join(' · ');
   };
   fields.forEach(f=>f.oninput=count);count();
  }
  const panel=root.querySelector('[data-rates-model]');
  if(!panel)return;
  const collisions=panel.querySelector('[data-frequency]'),fraction=panel.querySelector('[data-success]'),out=panel.querySelector('[data-result]');
  const update=()=>{out.textContent=collisions.value+' collisions/s × '+fraction.value+'% = '+Number(collisions.value)*Number(fraction.value)/100+' expected successful collisions/s.';};
  collisions.oninput=update;
  fraction.oninput=update;
  update();
 }},player,'sv-rates-homeschool-');
}
return {topics,open,links};
}
const style=document.createElement('style');
style.textContent='.rates-model>div{overflow:auto}.rates-model svg{display:block;width:100%;min-width:420px}.rates-flow{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:.7rem}.rates-flow>div,.rates-index{padding:.8rem;border:1px solid #a8c9c5;border-radius:.6rem}.rates-index{margin-top:1rem}.rates-index li{margin:.35rem 0}[data-rates-model] label,[data-rates-model] output,[data-equation-model] label,[data-equation-model] output{display:block;margin-block:.65rem}';
document.head.append(style);
window.RatesHomeschool=createUnit(window.RatesHomeschoolContent,'y10-rates-study-','Rates of reaction');
window.ReactionsHomeschool=window.ReactionsHomeschoolContent?createUnit(window.ReactionsHomeschoolContent,'y10-reactions-study-','Chemical reactions'):null;
})();
