/* Western Australian Years 7–10 Science reading editions. */
(() => {
'use strict';
const {mount,chapterSection,example}=window.Year11ScienceTextbooks;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const syllabus='https://k10outline.scsa.wa.edu.au/__data/assets/pdf_file/0004/1228558/Science-Scope-and-sequence-of-the-mandated-curriculum-content-P-10__For-implementation-in-2026.PDF';
const editors={
  7:[window.Year7StudentModules,window.Year7StudentPlayer,window.Year7ScienceTopics],
  8:[window.Year8StudentModules,window.Year8StudentPlayer,window.Year8ScienceTopics],
  9:[window.MiddleScienceModules,window.MiddleSciencePlayer,window.Year9ScienceTopics],
  10:[window.MiddleScienceModules,window.MiddleSciencePlayer,window.Year10ScienceTopics]
};
const titleMap={
 'Build the idea':'Key ideas','Read the visual model':'Read the diagram',
 'Try it independently':'Write your own explanation','Check a common misconception':'Check a common mistake'
};
const lowerCases={
 'classification-keys':['Identify an unknown from a key','An unknown has six legs and one pair of wings. A key first separates organisms with six legs from those with eight. Among six-legged organisms it then separates one pair of wings from two pairs. Which path do you follow?',['Use the first visible feature: take the six-legged branch. Ignore the eight-legged branch.','At the next step choose one pair of wings. Keep following the key until you reach the matching endpoint.','Use observable features in the key. If a wing is damaged or hidden, check another feature before identifying the specimen.']],
 'food-webs':['Follow indirect effects through a web','Grass is eaten by grasshoppers. Frogs eat grasshoppers and snakes eat frogs. Predict two changes that could follow a fall in frog numbers.',['Write the energy pathway: grass → grasshopper → frog → snake.','With fewer frogs, less predation may allow grasshopper numbers to rise. More grasshoppers could increase grazing pressure on the grass.','Snakes may have less food and decline or switch prey. These are predictions because other food links and conditions matter.']],
 'separation':['Recover salt and sand separately','A dry sample contains salt, sand and iron filings. Explain how to collect the three materials separately.',['Move a magnet over the dry mixture to collect the magnetic iron.','Add water to the remaining sample. Salt dissolves while sand stays largely insoluble. Filter and retain the sand on the filter.','Evaporate the water from the filtrate to recover the salt. Each step uses a different physical property.']],
 'moon':['Explain the first quarter Moon','A student sees half of the Moon’s visible disc illuminated. Explain the phase in terms of the Sun, Earth and Moon.',['The Sun illuminates about half of the whole Moon most of the time.','At first quarter, the Moon is roughly 90° from the Sun as seen from Earth, and we see half of its illuminated side.','The changing lit shape comes from our viewing angle. Earth’s shadow causes a lunar eclipse, a separate event.']],
 'forces':['Work out the direction of the net force','A hand pushes a box to the right with 18 N. Friction acts to the left with 7 N. What is the horizontal net force?',['Choose right as positive. Draw one arrow to the right for the push and one to the left for friction.','Horizontal net force = +18 − 7 = +11 N. The box’s acceleration is to the right.','On a level floor the vertical forces can balance while the horizontal forces are unbalanced.']],
 'microscopes':['Calculate total magnification','A microscope has a 10× eyepiece and a 40× objective. Find total magnification. Estimate the actual size of a cell if its measured image is 20 mm at that magnification.',['Multiply the lens magnifications: 10 × 40 = 400×.','Actual size = image size ÷ magnification = 20 mm ÷ 400 = 0.050 mm.','There are 1,000 μm in 1 mm, so 0.050 mm = 50 μm. This assumes the stated magnification applies to the measured image.']],
 'reaction-evidence':['Test a claim about bubbles','A student sees bubbles when water boils and when two solutions are mixed. Does bubbling alone show that a chemical reaction happened?',['At boiling the liquid water becomes water vapour. The particles are still water molecules.','When solutions are mixed, bubbles might indicate a new gas or release a gas that was already dissolved.','Look for independent evidence of a new substance, such as the result of a suitable teacher-led gas test. Explain what the evidence distinguishes.']],
 'convergent-boundaries':['Predict what happens where two plates meet','An oceanic plate moves towards a continental plate. Explain why earthquakes and a volcanic arc may occur.',['The denser oceanic plate can descend beneath the continental plate. The boundary is a subduction zone.','Stress builds and is released along parts of the plate boundary, producing earthquakes.','Water released from the slab can help rock in the overlying mantle melt. Some magma rises and feeds volcanoes.']],
 'series-parallel':['Predict which lamp stays lit','Two lamps have separate branches connected to the same battery. One lamp is removed. Predict what happens to the other.',['Trace a complete path from one battery terminal to the other through each branch.','Removing the first lamp opens only its branch. The other branch is still complete, so its lamp remains on.','In series, both lamps share one path. Removing either lamp then opens the whole circuit.']],
 'y9-quadrats':['Estimate a plant population from area','Four 0.50 m² quadrats contain 3, 5, 4 and 8 plants. Estimate the population in a 60 m² area.',['Mean count = (3 + 5 + 4 + 8)/4 = 5 plants per quadrat.','Density = 5/0.50 = 10 plants per m². Estimated abundance = 10 × 60 = 600 plants.','Use random or systematic placement across representative habitat. Clumping makes this estimate uncertain.']],
 'y9-balancing':['Balance magnesium oxide','Magnesium reacts with oxygen to form magnesium oxide. Balance Mg + O₂ → MgO and explain your first coefficient choice.',['O₂ supplies two oxygen atoms, so put 2 before MgO to give two O atoms on both sides.','There are now two Mg atoms on the right. Put 2 before Mg on the left: 2Mg + O₂ → 2MgO.','Recount both elements. Changing MgO to MgO₂ would change the substance.']],
 'y9-carbon-cycle':['Track a carbon transfer','A forest fire occurs. Explain what happens to some of the carbon in the trees and why regrowth can change the later balance.',['Burning transfers some carbon from biomass into the atmosphere, including as carbon dioxide.','If plants regrow, photosynthesis takes up carbon dioxide and stores some carbon in new biomass.','The net long-term change depends on the amount burned, regrowth, soil carbon and later disturbance.']],
 'y9-echoes':['Remember the two-way path','An echo returns 0.80 s after a clap. The speed of sound is 340 m/s. Find the distance to the wall.',['The sound travels from the person to the wall and back. Its total path is 340 × 0.80 = 272 m.','The one-way distance is 272 ÷ 2 = 136 m, or about 1.4 × 10² m to two significant figures.','If a microphone was placed by the wall and recorded the direct arrival, that time would describe a one-way path.']],
 'y10-punnett':['Separate genotype and phenotype probabilities','Two heterozygotes Aa have offspring. The A allele is completely dominant. Find the probability of an affected recessive phenotype and of an unaffected carrier.',['Each parent makes A and a gametes with equal probability in this simple model. Fill the four Punnett square cells: AA, Aa, aA, aa.','Only aa shows the recessive phenotype, so its probability is 1/4. The two heterozygotes are unaffected carriers, so their probability is 2/4.','Given an offspring is unaffected, two of the three unaffected outcomes are carriers. This conditional probability is 2/3.']],
 'y10-reaction-rate':['Compare average rates over two intervals','A gas volume is 0 mL at 0 s, 30 mL at 15 s and 42 mL at 30 s. Compare average rates.',['From 0 to 15 s, average rate = (30 − 0)/15 = 2.0 mL/s.','From 15 to 30 s, average rate = (42 − 30)/15 = 0.80 mL/s. The volume still increases, but the increase per second is smaller.','On a volume–time graph the second secant line is less steep. These averages do not give the exact rate at every instant.']],
 'y10-star-cycle':['Predict two stellar paths','Two stars spend time on the main sequence. One is similar in mass to the Sun and the other is much more massive. Compare the likely endpoints.',['A Sun-like star expands into a red giant. It loses its outer layers and leaves a white dwarf.','A sufficiently massive star can become a supergiant and undergo core collapse. Its remnant can be a neutron star or black hole, depending on the mass and evolution of the core.','Mass affects both how fast a star uses its fuel and what occurs after core fuel is exhausted.']],
 'y10-second-law':['Use net force, then compare masses','A 4.0 kg trolley is pulled right with 18 N while friction is 6 N left. Find its acceleration. Recalculate for an 8.0 kg trolley with the same forces.',['Choose right as positive. The free-body diagram includes 18 N right, 6 N left, weight down and a normal force up.','The net horizontal force is +12 N. With m = 4.0 kg, a = 12/4.0 = +3.0 m/s².','At the same net force, doubling the mass halves acceleration to +1.5 m/s².']],
 'y10-efficiency':['Read a simple energy budget','An appliance takes in 200 J and provides 150 J of useful output. Calculate its efficiency and the energy transferred to the surroundings.',['Efficiency = useful output ÷ input × 100 = 150/200 × 100 = 75%.','Energy transferred in other ways = 200 − 150 = 50 J. In a Sankey diagram this branch is one quarter of the input width.','Every branch is part of the energy balance. The energy transferred in unwanted forms is still accounted for.']]
};

const inquiry=[
 {id:'y7-asking-questions',title:'Ask a testable question and make a prediction',
 aim:'Turn a broad observation into a question you can test with measurements.',
 a:'A testable question names what you will change and what you will measure. Instead of asking which surface is best, ask how the type of surface affects the distance a model car rolls after leaving a fixed ramp.',
 b:'A prediction states the result you expect and why. On felt the car may roll a shorter distance than on smooth card because the rougher surface may produce greater resistance to motion.',
 sections:[['Variables in the car test','Change the surface type. Measure the distance from the end of the ramp to the resting position. Keep the car, release point and ramp angle the same. Repeat each surface several times.']],
 worked:['Rewrite “Does the ramp matter?” as a question about ramp height.',['Choose one variable to change: the ramp height.','Choose a measurable outcome: how far the same model car travels after leaving the ramp.','Ask: How does ramp height affect the distance a model car rolls after leaving the ramp, when the car and floor surface stay the same?']],
 diagram:['Ramp height','Distance rolled','Car and surface fixed'],
 checks:[['Which variable is changed?',['Ramp height','Distance rolled','Car type'],0,'The ramp height is the independent variable.'],['What is measured?',['Time of day','Rolling distance','Ramp material'],1,'The dependent variable is the distance the car rolls.'],['Which is a fair comparison?',['Use the same car','Change the car every trial','Push one car harder'],0,'Keeping the car the same limits a competing explanation.']]
 },
 {id:'y7-planning-fair-tests',title:'Plan a fair test and take repeat measurements',
 aim:'Plan a repeatable method with one change at a time, clear measurements and safe controls.',
 a:'A fair test changes one independent variable at a time and keeps relevant conditions the same. A repeatable method tells another student exactly what to do, including starting positions, measuring points and units.',
 b:'Repeating a measurement helps reveal natural variation and reading differences. Repeats cannot correct a ruler with a damaged zero mark. Check equipment before collecting data.',
 sections:[['Plan with safety in mind','For a rolling-car test keep the track clear, use a low stable ramp and position a soft barrier beyond the measuring area. Record each result rather than choosing only results that agree with the prediction.']],
 worked:['Compare how far the same car rolls across felt and smooth card. Write a fair method.',['Fix the ramp angle and mark the release point. Release the car from rest without a push.','Change only the surface. Measure from the end of the ramp to the same part of the stopped car in centimetres.','Repeat each surface at least three times. Record every distance and calculate a mean to compare the surfaces.']],
 diagram:['Set the controls','Repeat each test','Record every result'],
 checks:[['How should each trial start?',['Push harder on felt','Use the same marked release point','Swap the car'],1,'A consistent starting point gives a fairer comparison.'],['Why repeat measurements?',['To reveal variation','To change the conclusion','To guarantee no bias'],0,'Repeated readings show how much the results vary.'],['Which is a safety control?',['Keep the track clear','Use a steeper ramp each time','Use an unmarked starting point'],0,'A clear track limits trips and collisions.']]
 },
 {id:'y7-making-sense-of-data',title:'Use tables, averages and graphs',
 aim:'Record measurements with units and use a graph to describe a pattern.',
 a:'A results table groups measurements by the variable you changed. A heading should identify the quantity and unit. When comparing categories such as surfaces, a column graph is useful. When exploring two numerical variables, use plotted points to investigate their relationship.',
 b:'A mean gives a simple summary. Add the results and divide by the number of results. Always retain the original readings so you can compare the spread and explain any unusual measurements.',
 sections:[['Read a pattern','Compare the overall pattern first. Quote two values with units when supporting a claim. A result outside the pattern should prompt a check of the method or another trial.']],
 worked:['Three trials on felt give rolling distances of 24, 28 and 26 cm. Three trials on card give 48, 44 and 46 cm. Compare the results.',['Felt mean = (24 + 28 + 26) ÷ 3 = 26 cm. Card mean = (48 + 44 + 46) ÷ 3 = 46 cm.','The car rolled 20 cm farther on card on average under these conditions.','Use surface type along the horizontal axis and mean distance in cm on the vertical axis. Start the column graph at zero.']],
 diagram:['Felt: 24, 28, 26 cm','Card: 48, 44, 46 cm','Means: 26 and 46 cm'],
 checks:[['What is the mean of 24, 28 and 26 cm?',['24 cm','26 cm','28 cm'],1,'Add the readings and divide by three.'],['Which unit belongs in the distance heading?',['cm','s','g'],0,'Centimetres are a unit of length.'],['Which graph compares the two surface categories?',['Column graph','Map','Pie chart'],0,'Separate columns suit comparisons between categories.']]
 },
 {id:'y7-evidence-and-explanations',title:'Write an evidence-based conclusion',
 aim:'Answer an investigation question using a claim, evidence and scientific reasoning.',
 a:'A conclusion answers the original question. State the claim, support it with your measurements, and explain how a scientific idea connects the evidence to the claim.',
 b:'Explain one limitation and a specific improvement. A different class can learn more from a clear method, original data and honest description of what was difficult to measure.',
 sections:[['Separate observation and interpretation','“Mean rolling distance was 26 cm” reports a result. “The felt surface probably produced greater resistance” interprets it. Label the interpretation and explain how the evidence supports it.']],
 worked:['Mean rolling distances were 26 cm on felt and 46 cm on card. Write a conclusion and one improvement.',['The car rolled farther on card in this test. The means were 46 cm and 26 cm, a difference of 20 cm.','Greater resistance to rolling on felt could explain the shorter distance. The measurements show a pattern consistent with that idea.','A release gate would reduce variations caused by accidentally pushing the car, giving a stronger comparison.']],
 diagram:['Claim','Evidence','Reasoning and limitation'],
 checks:[['Which statement reports evidence?',['Card is better for all cars','Mean distance on card was 46 cm','Friction explains every difference'],1,'The measurement is direct evidence from the test.'],['What makes an improvement specific?',['Repeat better','Use a release gate','Write more'],1,'A release gate targets differences in how the car is released.'],['Which claim is supported?',['The car went farther on card in this test','All cars roll twice as far on card','Friction was zero'],0,'The conclusion stays within the conditions tested.']]
 }
];

const mirrors={
 id:'y9-curved-mirrors',title:'Ray diagrams for concave and convex mirrors',
 aim:'Use the position of the focus to explain how curved mirrors form different images.',
 a:'A concave mirror curves towards the incoming light. Rays parallel to its principal axis reflect towards the focus. A convex mirror curves away. Its reflected rays spread out and appear to come from a focus behind the mirror.',
 b:'A real image forms where reflected rays actually meet and can be caught on a screen. A virtual image forms where backward extensions of reflected rays appear to meet. Real and virtual refer to the path of the rays.',
 sections:[['Choose two useful rays','For a concave mirror, draw a parallel ray that reflects through the focus. A second ray aimed through the focus reflects parallel to the axis. The image forms where the reflected rays meet.'],['Object position matters','With a concave mirror and the object beyond the centre of curvature, the image is real, inverted and reduced. An object inside the focal length gives an upright, enlarged virtual image. A convex mirror gives an upright, reduced virtual image for a real object in front of it.']],
 worked:['Predict the image in a concave mirror when the object is beyond the centre of curvature. Explain why a convex safety mirror is useful.',['Mark C and F in front of the concave mirror. Trace the parallel ray back through F and use a second ray to find the crossing point.','The rays meet between C and F, below the axis in the diagram. This gives a real, inverted, smaller image.','Reflected rays from a convex mirror diverge, producing a reduced upright virtual image. The wide field of view helps users see more of their surroundings.']],
 checks:[['Where does a ray parallel to the axis reflect for a concave mirror?',['Through the focus','Always straight back','Behind the mirror without reflecting'],0,'A parallel incoming ray reflects through the focus.'],['Can a real image be caught on a screen?',['Yes','Only if it is upright','No'],0,'Real rays cross at the image location.'],['Which mirror gives a wide field of view with reduced images?',['Convex','Concave when used as a make-up mirror','Plane only'],0,'A convex mirror spreads out the rays.']]
};

function flow(labels){
  return '<figure class="lower-science-flow"><div role="img" aria-label="'+escape(labels.join(' then '))+'">'+
    labels.map(l=>'<span>'+escape(l)+'</span>').join('')+'</div></figure>';
}
function dataFigure(){
  return '<figure class="science-textbook-original"><svg viewBox="0 0 560 270" role="img" aria-label="The mean rolling distance is 26 centimetres on felt and 46 on card"><title>Mean rolling distance by surface</title>'+
    '<path d="M110 35V222H516" stroke="#16384d" stroke-width="2" fill="none"/><path d="M106 222H110 M106 154H510 M106 86H510" stroke="#adc6c6" fill="none"/>'+
    '<rect x="190" y="133.6" width="93" height="88.4" fill="#449b90"/><rect x="359" y="65.6" width="93" height="156.4" fill="#35799d"/>'+
    '<g font-size="15" fill="#16384d" font-family="system-ui"><text x="119" y="27">Mean distance (cm)</text><text x="88" y="227">0</text><text x="80" y="159">20</text><text x="80" y="91">40</text><text x="225" y="126">26</text><text x="394" y="57">46</text><text x="221" y="245">Felt</text><text x="390" y="245">Card</text></g></svg>'+
    '<figcaption>Use equal divisions on the distance scale and compare both columns from zero.</figcaption></figure>';
}
function mirrorFigure(){
  const art='<svg viewBox="0 0 590 235" role="img" aria-label="Two rays cross under the axis between C and F"><title>Concave mirror with the object beyond C</title>'+
    '<path d="M25 126H570" fill="none" stroke="#7892a2" stroke-dasharray="6 5"/><path d="M500 24Q537 116 502 211" fill="none" stroke="#16384d" stroke-width="5"/>'+
    '<path d="M68 126V58L61 70M68 58L75 70 M321 126V156L315 147M321 156L327 147" fill="none" stroke="#16384d" stroke-width="3"/>'+
    '<path d="M68 58H510L201 222 M68 58L524 156H149" fill="none" stroke="#087f71" stroke-width="2"/>'+
    '<path d="M286 53L296 58L286 63 M406 109L395 119L398 107 M285 151L274 156L285 161 M248 91L259 99L246 101" fill="none" stroke="#087f71" stroke-width="2"/>'+
    '<g font-size="15" fill="#16384d" font-family="system-ui"><text x="39" y="47">Object</text><text x="237" y="119">C</text><text x="376" y="119">F</text><text x="334" y="186">Real image</text><text x="466" y="228">Concave mirror</text></g></svg>';
  return '<figure class="science-textbook-original"><div class="science-textbook-table">'+art+'</div><figcaption>The two reflected rays meet below the principal axis between C and F. Drawing the paths reveals the image type and position.</figcaption></figure>';
}
function forceFigure(){
  return '<figure class="science-textbook-original"><svg viewBox="0 0 540 180" role="img" aria-label="Pull 18 newtons right, friction 6 newtons left, normal up and weight down"><title>Free-body diagram of the trolley</title>'+
    '<path d="M275 88H465l-12 -6m12 6l-12 6 M275 88H208l12 -6m-12 6l12 6 M275 88V39l-6 12m6 -12l6 12 M275 88v49l-6 -12m6 12l6 -12" fill="none" stroke="#16756b" stroke-width="3"/><circle cx="275" cy="88" r="6" fill="#16384d"/>'+
    '<g font-size="15" fill="#16384d" font-family="system-ui"><text x="383" y="75">Pull 18 N</text><text x="85" y="94">Friction 6 N</text><text x="290" y="44">Normal force</text><text x="289" y="141">Weight</text></g></svg><figcaption>Choose right as positive. The vertical forces balance, so use the difference between the horizontal forces.</figcaption></figure>';
}

const authored=new Map();
function addLesson(year,unit,lesson,after){
  const questions=lesson.checks.map(([q,o,a,why])=>[q,o,a,why]);
  const m={id:lesson.id,year:String(year),title:lesson.title,description:lesson.aim,unit,
    icon:year===7?'🔎':'🔦',subtitle:'Reading, worked example and practice'};
  const topics=editors[year][2];
  const list=topics[unit] ||= [];
  if(after)list.splice(list.findIndex(t=>t.id===after)+1,0,m);else list.push(m);
  authored.set(m.id,{m,lesson,questions});
}
inquiry.forEach(lesson=>addLesson(7,'Science Inquiry',lesson));
addLesson(9,'Physical Sciences',mirrors,'y9-reflection');

function practice(question,id){
  const [prompt,options,answer,why]=question;
  return example(prompt,[options[answer]+'. '+why],'Apply what you learned',null,id);
}
function newLesson(host,entry,player){
  const {m,lesson,questions}=entry;
  const figure=m.id===mirrors.id?mirrorFigure():m.id==='y7-making-sense-of-data'?dataFigure():flow(lesson.diagram);
  const outline=[['science-key-ideas','Key ideas'],...lesson.sections.map(([title],i)=>['science-extension-'+i,title])];
  const content='<p>'+escape(lesson.aim)+'</p>'+chapterSection('Key ideas','<p>'+escape(lesson.a)+'</p>'+
    figure+'<p>'+escape(lesson.b)+'</p>','science-key-ideas')+
    lesson.sections.map(([title,p],i)=>chapterSection(title,'<p>'+escape(p)+'</p>','science-extension-'+i)).join('');
  return mount(host,'Science',m,{content,outline,check:questions,
    worked:example(...lesson.worked,'Worked example'),
    practice:practice(questions[1],m.id+'-practice'),
    links:[['WA Science curriculum scope and sequence',syllabus]]
  },player,'sv-lower-science-');
}
function activityMarkup(panels){
  return panels.map(({html,index,title})=>'<section data-lower-activity="'+index+'"><h4>'+escape(title)+'</h4>'+html+'</section>').join('');
}
const rates=window.RatesHomeschool, reactions=window.ReactionsHomeschool;
if(rates||reactions){
  const chemistry=editors[10][2]['Chemical Sciences'];
  const index=chemistry.findIndex(topic=>topic.id==='y10-reaction-rate');
  chemistry.splice(index<0?chemistry.length:index,0,...(reactions?.topics||[]),...(rates?.topics||[]));
}

function open(topic,host,rawYear){
  const year=Number(rawYear), config=editors[year];
  if(!config)return false;
  const [modules,player]=config;
  if(year===10&&(rates?.open(topic.id,host,player)||reactions?.open(topic.id,host,player)))return true;
  const fresh=authored.get(topic.id);
  if(fresh)return newLesson(host,fresh,player);
  const existing=modules[topic.id];
  if(!existing)return false;
  const m={...existing,year:String(year)};
  const outline=[],activities=[],html=[];
  let intro='';
  for(const [index,screen] of player.screens(existing).entries()){
    if(index===0){
      const box=document.createElement('div');
      box.innerHTML=screen.html;
      box.querySelector('h2')?.remove();
      box.querySelector('span')?.remove();
      intro=box.innerHTML;
      continue;
    }
    if(screen.title==='Follow a worked example')continue;
    if(screen.type==='interactive'||screen.type==='practice'){
      const box=document.createElement('div');box.innerHTML=screen.html;
      box.querySelectorAll('textarea').forEach((input,i)=>input.dataset.textbookDraft='written-'+index+'-'+i);
      box.querySelectorAll('p').forEach(p=>{if(p.textContent.startsWith('Your writing stays on this screen'))p.remove()});
      activities.push({title:titleMap[screen.title]||screen.title,html:box.innerHTML,index});
      continue;
    }
    const title=titleMap[screen.title]||screen.title,id='science-read-'+index;
    outline.push([id,title]);
    html.push(chapterSection(title,screen.html,id));
  }
  const extra=lowerCases[m.id];
  const solution=example(m.example,m.solution,'Worked example 1')+(extra?
    (m.id==='y10-second-law'?forceFigure():'')+example(extra[1],extra[2],'Worked example 2 · '+extra[0]):'');
  const ratesIndex=rates&&['y10-reaction-rate','y10-rate-factors'].includes(m.id)?rates.links():reactions&&['y10-bonding','y10-formulae-naming','y10-precipitation','y10-acids-bases','y10-acid-reactions','y10-balancing'].includes(m.id)?reactions.links():'';
  return mount(host,'Science',m,{content:ratesIndex+intro+html.join(''),outline,
    worked:solution,practice:activityMarkup(activities),
    check:player.bank(existing).map(q=>[q.q,q.o,q.a,q.why]),
    links:[['WA Science curriculum scope and sequence',syllabus]],
    afterMount(root){root.querySelectorAll('[data-lower-activity]').forEach(panel=>player.wire(panel,existing));}
  },player,'sv-lower-science-');
}
const style=document.createElement('style');
style.textContent=`
.lower-science-flow>div { display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:.65rem; }
.lower-science-flow span { padding:.7rem; background:#e6f4f0; color:#18374d; border:1px solid #abcfc8; border-radius:8px; text-align:center; }
[data-lower-science-reading] [data-lower-activity]+[data-lower-activity] { margin-top:1.5rem; padding-top:.8rem; border-top:1px solid #b5cfcd; }
[data-lower-science-reading] figure svg { max-width:100%; }
[data-lower-science-reading] figure img { max-width:100%; height:auto; }
`;
document.head.append(style);
window.LowerScienceTextbooks={open};
})();

