(function(){
'use strict';
const W=window;
const existing=W.PhysicsLessonVisuals2027;
const index=W.PhysicsInteractiveIndex2027||{};
const artwork=W.PhysicsComicArtwork2027||{};
if(!existing)return;
// Each Year 12 row is in the exact curriculum order (four lessons per week).
// An explicit model list supersedes a less relevant concept-library illustration.
const weeks={
't1-w01':[
'|Identify the object first. Only draw forces acting on that object; the weight and normal reaction need not always balance.',
'|Compare the perpendicular distance from the pivot to each force’s line of action, not simply the length of the lever.',
'levercalc|Write clockwise and anticlockwise moments separately. A 30 N force at a perpendicular distance of 0.40 m produces 12 N m.',
'|Follow the vertical line from the centre of mass. Tipping becomes possible when that line crosses an edge of the base.'
],
't1-w02':[
'beam|Check both vertical force balance and moment balance. Opposite moments alone do not guarantee equilibrium.',
'levercalc|Taking moments about the pivot removes the unknown pivot reaction from the torque equation.',
'beam,torque|A simply supported bridge has two reactions; a cantilever has a fixed support that can also exert a moment.',
'cables|Resolve each tension into horizontal and vertical components. Symmetry only implies equal tensions when the geometry and load are symmetric.'
],
't1-w03':[
'ladder|At a smooth vertical wall the reaction is horizontal. Take moments about the foot so the two ground forces have zero moment arm.',
'pendulum,pendgraph|Measure L to the bob centre; time several cycles, then calculate T. Squaring T linearises the small-angle model.',
'pendulum,pendgraph|Use your own measurements and teacher instructions. The example graph is a model, not an assessment result.',
'beam|Choose a pivot at an unknown reaction, compute the second reaction, then apply vertical force balance to find the first.'
],
't1-w04':[
'circle|The speed may stay constant, but the direction of velocity changes continually. Acceleration points toward the centre.',
'circleperiod|One revolution covers 2πr. Divide that distance by T for speed; f counts revolutions per second.',
'accel|For the same radius, doubling speed gives four times the centripetal acceleration.',
'circleforce|The centripetal force is the inward resultant, not an additional arrow on the free-body diagram.'
],
't1-w05':[
'circleforce|For an object on a horizontal surface, the radial force might be tension or friction. Vertical forces balance if there is no vertical acceleration.',
'conical|The vertical component of tension balances weight; its horizontal component changes the velocity direction.',
'bank|Notice the normal reaction is perpendicular to the track. Its radial component supplies centripetal acceleration in the frictionless model.',
'circleforce,circgraph|Vary speed while holding radius and mass fixed. Decide how you would measure force; the model graph shows an expected trend only.'
],
't1-w06':[
'vertical|At the top, inward is downward; at the bottom, inward is upward. Weight points down in both positions.',
'apploop|A scale measures normal force. At the bottom of a circular dip the normal force is greater than mg for a positive inward acceleration.',
'loopenergy,loopenergygraph|Rising through 2r increases gravitational potential energy by 2mgr; for negligible losses the kinetic energy decreases equally.',
'minloop|At the top of an inside loop or string circle, zero support force is the limiting case. Gravity alone supplies mv²/r.'
],
't1-w07':[
'circgraph,measure|Use a measured radius and count repeated revolutions. Separate measurement uncertainty from variation in the controlled variables.',
'circgraph,measure|Plan analysis from your own data, including axes, units and uncertainty. No assessment values are supplied.',
'beam,circleforce,vertical|Distinguish ΣF = 0 for equilibrium from ΣF radial = mv²/r for circular motion; neither is a formula for an extra force.',
'prep|Before the test, sketch representative diagrams from memory and explain the assumptions. Follow the teacher’s test conditions.'
],
't1-w08':[
'gravpair|The mutual gravitational forces are equal and opposite, even when the masses differ. Separation is centre to centre.',
'gravity,fieldradial|Field lines point toward a mass; field strength is force per unit test mass. Doubling r quarters g.',
'workg,gravpotential|Gravity does positive work on an inward displacement. Moving outward increases gravitational potential energy.',
'incline|Resolve mg parallel and perpendicular to the slope. The component downhill acts regardless of whether the object is sliding.'
],
't1-w09':[
'hproj,fall|Compare equal-time positions: horizontal spacing is uniform while downward spacing increases. The initial vertical velocity is zero.',
'projectile,vector|Resolve initial velocity into two perpendicular components; only the vertical component changes in the ideal model.',
'projectile,hprojectilegraph|At maximum height vᵧ is zero, not the total velocity. Range formulas for equal launch and landing heights have limited assumptions.',
'hproj,projectile|Split horizontal and vertical motion, find the shared time, and check whether the landing height differs from launch.'
],
't1-w10':[
'orbit|In a circular orbit gravity is the radial resultant; the satellite is continually falling around the central mass.',
'keplergraph|For the same central mass, a graph of T² against a³ is a straight line in the ideal model.',
'sattypes|Compare low, medium and geostationary orbits. A geostationary satellite must be equatorial with the sidereal rotation period and prograde motion.',
'gravity,orbit,keplergraph|Choose the relationship that matches the requested quantity. The orbital radius is measured from the central mass’s centre.'
],
't2-w01':[
'frames|Describe how an object moves relative to each observer. Inertial frames move at constant relative velocity.',
'lightframes|The laws of physics agree in inertial frames, and both observers measure the same vacuum light speed c.',
'simul|Events at separated positions can be simultaneous in one frame and not in another. Compare the light arrival times with signal travel times.',
'gamma|At low relative speed γ is near 1; it rises nonlinearly as v approaches c.'
],
't2-w02':[
'lightclock,gamma|The rest frame sees the shortest light path between clock ticks; the moving clock has a longer path in the other frame.',
'lightclock|Proper time belongs to a clock present at both events, not automatically to the observer described as stationary.',
'lightclock,gamma|Identify Δτ first and use γ based on relative speed; then check that the other elapsed time is at least as large.',
'muonflight|In Earth’s frame a moving muon has a longer mean lifetime than in its rest frame. In the muon frame the atmosphere is contracted.'
],
't2-w03':[
'length,gamma|Only the dimension along the direction of relative motion contracts. L₀ is the length measured in the object’s rest frame.',
'length|Identify the frame in which the object is at rest, and measure the two endpoints simultaneously in any chosen frame.',
'relvelocity|The denominator of the velocity-addition equation matters at high speed. Neither frame measures a material object exceeding c.',
'gps|GPS satellite clocks are affected by motion and gravitational potential. Accurate ranging needs both corrections.'
],
't2-w04':[
'gravity,lightclock,length|Use Newtonian gravity only within its intended limits and apply γ to the proper time or length in the relevant relativistic frame.',
'simul,lightclock,relvelocity|Use two frames and clearly identify the measured events before explaining why different values do not contradict the physics.',
'gravity,projectile,relvelocity|Connect equations with diagrams before substituting. Check the distance, direction, frame and assumptions.',
'prep|Use a reference-frame sketch and an inverse-square model to revise. Follow the teacher’s assessment conditions.'
],
't2-w05':[
'beam,levercalc|Choose a pivot that eliminates one unknown. A separate force-balance equation gives the remaining reaction.',
'bank,vertical,loopenergygraph|Mark the radial direction at each position before choosing force signs; connect different speeds to energy conservation.',
'gravity,hproj,orbit|Identify whether the situation is a near-surface projectile, a gravitational field or a circular orbit before choosing a model.',
'lightclock,length,relvelocity|Label the rest frame, proper quantity and relative velocity before manipulating equations.'
],
't2-w06':[
'levercalc,circleforce,gravity,gamma|Practise describing relationships using direction, proportionality and conditions rather than formula-only statements.',
'beam,projectile,orbit|Sketch the situation and annotate the known values, then select and combine relationships in a logical sequence.',
'stability,vertical,muonflight|Explain a chain of cause and effect using the diagram, physical laws and valid assumptions.',
'prep|Examination session: no test content is shown. Use only materials permitted by your teacher.'
],
't2-w07':[
'prep|Scheduled examination session. Follow the examination instructions; this visual is a general preparation checklist.',
'levercalc,accel,keplergraph,lightclock|Explain what the gradient of each linearised graph means, including its units and controlled variables.',
'beam,vertical,projectile,relvelocity|Choose diagrams that reveal the unknown and write relationships with directions and frames clearly defined.',
'beam,projectile,length|Re-draw the relevant diagram before correcting an error. Compare your original reasoning with the feedback.'
],
't2-w08':[
'fieldcharges,plates|Electric field arrows point in the direction of force on a positive test charge; field lines begin on positive and end on negative charges.',
'coulomb|The electric force can be attractive or repulsive depending on charge signs. The magnitude follows an inverse-square relationship.',
'potential,energy|Potential difference describes energy transferred per unit charge. Keep the sign of charge and direction of displacement clear.',
'plates|Away from the edges of ideal parallel plates, spacing between field lines is uniform and E = ΔV/d.'
],
't2-w09':[
'wirefield|Use the right-hand grip rule. Around a straight current-carrying wire, field lines are circular.',
'bgraph|With length and B fixed and the wire perpendicular to B, the force–current gradient is BL.',
'bgraph,measure|Use your own experimental data and teacher instructions. Consider uncertainty in the slope; no assessment answers are supplied.',
'bcharge,bwire|Magnetic force acts perpendicular to velocity (or conventional current) and the magnetic field; reverse direction for a negative charge.'
],
't2-w10':[
'bwire|When conventional current is perpendicular to the field, F = BIL. The force reverses if current or field alone reverses.',
'motor|Opposite forces on the sides of a coil produce a turning effect. A split-ring commutator reverses current each half-turn in a simple DC motor.',
'motional|Motion across magnetic field lines separates charges in a conductor; the ideal perpendicular geometry gives ε = Bℓv.',
'flux|The angle used in Φ = BA cos θ is between the field and the area normal, not the plane of the loop.'
],
't3-w01':[
'induction,fluxgraph|The magnitude of induced emf depends on the rate of change of flux linkage, not simply the amount of flux.',
'lenzdir|The induced magnetic field opposes the CHANGE in flux. It does not always oppose the original magnetic field.',
'generator,acwave|Mechanical rotation changes flux linkage periodically, producing an alternating emf.',
'fluxgraph,lenzdir|Use the slope of the flux-linkage graph for emf magnitude; use Lenz’s law for polarity or direction.'
],
't3-w02':[
'transformer|A changing primary current produces changing flux through the shared core. The ideal voltage ratio equals the turns ratio.',
'transmission|At fixed transmitted power, raising voltage reduces current, so resistive losses I²R decrease.',
'induction,lenzdir|An induced current opposes the change that produced it. The required external work is transferred to electrical energy and losses.',
'bwire,motor,fluxgraph,transformer|Distinguish force on a current, torque on a coil, flux change, and voltage transformation before choosing an equation.'
],
't3-w03':[
'electroacc,energy|An electric field can change a charged particle’s kinetic energy. A charge accelerated through a suitable potential difference gains kinetic energy.',
'deflect,chargecircle|Magnetic force is perpendicular to velocity and does no work. In a uniform perpendicular field it produces a curved trajectory.',
'cyclotronpath,linac|A cyclotron alternates accelerating gaps and curved paths; a linear accelerator uses successive accelerating fields along a straight path.',
'synchpath|Magnets bend the beam around a ring; radio-frequency cavities increase energy. The field is adjusted as momentum increases.'
],
't3-w04':[
'relmomentum,gamma|Relativistic momentum grows as γmv; classical mv is a good approximation only well below c.',
'massenergy,relenergy|Rest energy mc² is distinct from kinetic energy. Total relativistic energy is γmc².',
'chargecircle,transformer,relenergy|Draw the magnetic trajectory and transformer core; keep momentum, energy and voltage relationships distinct.',
'prep|General revision only: identify the appropriate diagram and justify the relationships. Follow the test conditions.'
],
't3-w05':[
'polarise,wave|Polarisation selects a direction of electric-field oscillation; electromagnetic waves are transverse.',
'interference,diffraction|Slit width and wavelength control spreading. Stable path differences determine interference maxima and minima.',
'blackbody|A hotter blackbody peaks at a shorter wavelength and emits more power per unit area. Classical predictions fail at short wavelengths.',
'photon|A higher frequency means larger photon energy, not necessarily more photons per second.'
],
't3-w06':[
'photo|A photon transfers energy to an electron. Emission requires enough energy to overcome the metal’s work function.',
'photograph|The threshold frequency is the x-intercept; the slope of Kmax against frequency is Planck’s constant.',
'spectra|Discrete energy levels give discrete photon energies; ΔE = hf.',
'spectralines,spectra|Emission lines appear as bright wavelengths; absorption lines are dark at matching transition wavelengths.'
],
't3-w07':[
'debroglie|For matter waves, λ = h/p. Larger momentum corresponds to a shorter wavelength.',
'dual,photo|Wave-like interference and localised detection are different aspects of quantum phenomena.',
'planckgraph,photograph|Choose the relevant model for the experiment specified by your teacher. A linear energy–frequency relationship can be used to estimate h.',
'planckgraph,measure|Use your own results and the stated method. Show axes, units and uncertainty without supplying confidential assessment data.'
],
't3-w08':[
'redshift|Compare the same identifiable spectral features at rest and in the observed spectrum; longer observed wavelengths indicate redshift.',
'hubble|The low-redshift speed–distance trend has gradient H₀. More distant galaxies generally recede faster.',
'bigbang,photo|Expansion, the cosmic microwave background and light-element abundance support the hot Big Bang model; use diagrams to link evidence and conclusion.',
'prep|Use representative models for revision, not assessment answers. Follow the teacher’s test instructions.'
],
't3-w09':[
'beam,fieldcharges,photon,redshift|Practise naming the physical principle in each diagram and explaining the direction or proportionality.',
'projectile,fluxgraph,relmomentum,photo|Separate mechanics, induction, relativistic momentum and photon-energy models; annotate units at every step.',
'muonflight,lenzdir,dual,bigbang|Structure long explanations as claim, model, evidence and conclusion, with each diagram supporting the reasoning.',
'prep|Examination session. Use only permitted materials and follow the teacher’s instructions.'
],
't3-w10':[
'projectile,fluxgraph,photo|Match the feedback to a diagram and reconstruct your reasoning before attempting a similar question.',
'beam,vertical,orbit,relvelocity|Check torque signs, the inward direction, orbital radius and reference frames when analysing mechanics errors.',
'bcharge,motor,spectra,redshift|Check force direction, current reversal, transition energy and the spectral reference wavelength when correcting errors.',
'measure,levercalc,photo|Prioritise questions you missed, re-draw the underlying models, and practise with retrieval and spaced review.'
],
't4-w01':[
'beam,levercalc,stability|Use the pivot and support base to distinguish moment balance, force balance and tipping.',
'circleforce,bank,vertical|Identify the real inward resultant, then resolve forces in the radial direction rather than inventing a centripetal force.',
'projectile,gravity,orbit|Resolve projectile motion into components and distinguish constant-g models from inverse-square fields.',
'lightclock,length,relvelocity|Identify the proper time or length and frame velocities before applying Lorentz transformations.'
],
't4-w02':[
'fieldcharges,coulomb,bcharge|Distinguish electric field forces from magnetic forces. A magnetic force needs motion across the field.',
'fluxgraph,transformer,transmission|Connect changing flux, voltage ratios and resistive transmission losses.',
'chargecircle,cyclotronpath,relenergy|Identify acceleration and deflection stages. Use relativistic energy where the classical approximation is insufficient.',
'photo,spectra,debroglie,bigbang|Match each piece of evidence to the relevant quantum or cosmological model.'
],
't4-w03':[
'fbd,circleforce,gravity|Make each short response explicit: the direction, physical relationship, condition and conclusion.',
'plates,bwire,fluxgraph|Use field directions and units to set up multi-step calculations, then check signs and limiting cases.',
'simul,muonflight,dual|Build an explanation from the frame or quantum model to a measured effect, supported by a diagram.',
'beam,fluxgraph,relenergy,photo|Use worked diagram checks in timed practice. Record which conceptual or algebraic step caused each mistake.'
],
't4-w04':[
'beam,hproj,fieldcharges,bwire|Choose a targeted diagram from your error log; turn the diagram into equations and check the conditions.',
'polarise,photon,redshift,hubble|Connect wave behaviour, photon energy and the observed astronomical evidence without mixing their variables.',
'measure,pendgraph,planckgraph|Choose graph axes and units to isolate the expected relationship, then describe uncertainty and the meaning of the gradient.',
'levercalc,relvelocity,transformer,photo|Read the equation-sheet symbols, identify units and assumptions, and practise drawing the associated physical model.'
]};
const authored={};
for(const [week,rows] of Object.entries(weeks))rows.forEach((row,i)=>{
 const [models,cue]=row.split('|');
 authored['y12-'+week+'-l'+(i+1)]={keys:models?models.split(','):null,cue};
});
const special={
levercalc:['Moments about a pivot','τ = Fd⊥','A perpendicular 30 N force at 0.40 m gives 12 N m.'],
beam:['Support reactions','ΣF = 0; Στ = 0','The supports balance both the downward load and its moment.'],
cables:['Cable tension components','ΣFₓ = 0; ΣFᵧ = 0','The vertical components support the load; the horizontal components cancel in the symmetric case.'],
ladder:['Ladder force diagram','Rwall L sin θ = W(L/2) cos θ','A smooth wall gives a horizontal reaction. Ground friction balances it.'],
pendgraph:['Linearised pendulum data','T² = (4π²/g)L','Ideal model only: slope of T² versus L is 4π²/g.'],
circleperiod:['One complete revolution','v = 2πr/T; f = 1/T','The distance in one revolution is the circumference, and T is the time.'],
circleforce:['Real forces in a horizontal circle','ΣF inward = mv²/r','The string tension is a real inward force; velocity is perpendicular to it. Weight and normal reaction act vertically.'],
circgraph:['Force versus speed squared','F = (m/r)v²','Ideal linear trend for fixed mass and radius. Slope = m/r.'],
apploop:['Apparent weight in a circular dip','N − mg = mv²/r at bottom','At the lowest point the inward direction is up, so N exceeds mg.'],
loopenergygraph:['Energy from bottom to top','ΔUg = 2mgr; ΔK = −2mgr','Top and bottom differ in height by 2r. Total mechanical energy stays constant without losses.'],
measure:['Investigation data and evidence','Repeat → average → graph → evaluate','Use your own data, label axes and units, identify uncertainties and explain the result.'],
prep:['Assessment preparation','Recall → sketch → check','General study routine only. Follow all teacher instructions; no assessment questions or answers are provided.'],
gravpair:['Mutual gravitational forces','F = Gm₁m₂/r²','The force on each mass is equal in magnitude and opposite in direction.'],
fieldradial:['Radial gravitational field','g = GM/r²','Arrows point towards the central mass; field strength decreases as distance increases.'],
gravpotential:['Gravitational potential energy','Ug = −GMm/r','With zero at infinity, potential energy increases towards zero as separation increases.'],
hproj:['Horizontal launch','x = uₓt; y = ½gt² downward','Equal-time horizontal spacing stays constant. Vertical spacing increases.'],
hprojectilegraph:['Vertical velocity over time','vᵧ = uᵧ − gt','At the peak vᵧ = 0; the gradient is −g throughout the flight.'],
keplergraph:['Kepler linearisation','T² = (4π²/GM)a³','For one central mass, plot T² against a³. The slope is 4π²/GM.'],
sattypes:['Satellite orbits','v = √(GM/r); T = 2πr/v','Larger circular orbital radius means lower orbital speed and longer period. Orbits are schematic.'],
lightframes:['Same vacuum light speed','c in both inertial frames','Two inertial observers each measure vacuum light at c.'],
simul:['Simultaneity in two frames','Simultaneity is frame-dependent','A moving train observer can be closer to one flash when the flashes occur in the ground frame. Correct for signal travel time in each frame.'],
lightclock:['The light clock','Δt = γΔτ','The moving clock has a longer light path between ticks in the laboratory frame.'],
muonflight:['Muon lifetime and distance','Δt = γΔτ; L = L₀/γ','In the Earth frame the muon’s mean lifetime is longer; in its own frame the atmosphere is contracted.'],
relvelocity:['Velocity addition','u = (u′+v)/(1+u′v/c²)','The object’s velocity u′ is in the moving frame, which moves at v relative to the ground.'],
fieldcharges:['Electric field lines','E = F/q for a positive test charge','The field points away from a positive charge and towards a negative charge.'],
wirefield:['Field around a straight wire','Right-hand grip rule','Thumb follows conventional current; curled fingers give the magnetic field direction.'],
bgraph:['Magnetic force data','F = BIL for perpendicular geometry','Force against current is linear in the ideal model; slope = BL.'],
fluxgraph:['Flux linkage and emf','ε = −d(NΦ)/dt','At flat parts of the flux-linkage curve the emf is zero; steeper segments produce larger emf magnitude.'],
lenzdir:['Lenz’s law in action','Induced field opposes change in Φ','A north pole approaching the loop induces a north-facing loop surface; when receding, the near face becomes south.'],
acwave:['Alternating induced emf','ε = εmax sin(ωt) for an ideal generator','A rotating coil produces alternating emf; positive and negative values alternate.'],
transmission:['Power transmission','P = VI; Ploss = I²R','Step-up transformers reduce current for a given transmitted power, reducing line loss. A step-down transformer reduces voltage at the load.'],
chargecircle:['Magnetic deflection','r = p/(|q|B) for perpendicular motion','A uniform magnetic field bends the particle without changing its speed. The example is a positive charge.'],
cyclotronpath:['Cyclotron acceleration','r = p/(|q|B)','The particle gains energy across the alternating gap; the magnetic field bends the paths inside the dees.'],
linac:['Linear accelerator','ΔK = qΔV for an accelerating gap','Successive accelerating gaps increase particle kinetic energy along a straight path.'],
synchpath:['Synchrotron ring','p = |q|Br for a circular orbit','Bending magnets guide a beam around the ring; radio-frequency cavities accelerate it.'],
relmomentum:['Relativistic momentum','p = γmv','The relativistic curve rises above the classical p = mv as speed approaches c.'],
relenergy:['Rest, kinetic and total energy','E = γmc²; K = (γ−1)mc²','Total energy includes rest energy and kinetic energy.'],
polarise:['Polarisation','Transverse electric-field oscillations','An ideal polariser passes the electric-field component along its transmission axis.'],
spectralines:['Emission and absorption','ΔE = hf','The bright emission lines match the dark absorption lines for the same allowed transitions.'],
planckgraph:['Photon energy versus frequency','E = hf','The ideal graph is linear through the origin; gradient = h. For photoelectrons, Kmax = hf − φ instead.']
};
function element(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function drawSpecial(canvas,key){
 const c=canvas.getContext('2d');if(!c)return false;canvas.width=1200;canvas.height=620;c.scale(2,2);
 const ink='#263849',blue='#2367b3',green='#168367',red='#c54d3d',orange='#a86213',soft='#e9f3fa',paper='#fffbef';
 c.fillStyle=paper;c.fillRect(0,0,600,310);c.lineCap='round';c.lineJoin='round';
 function line(x,y,a,b,col=ink,w=3,dash=[]){c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.moveTo(x,y);c.lineTo(a,b);c.stroke();c.setLineDash([])}
 function arrow(x,y,a,b,col=blue,w=3){line(x,y,a,b,col,w);const t=Math.atan2(b-y,a-x);c.beginPath();c.fillStyle=col;c.moveTo(a,b);c.lineTo(a-12*Math.cos(t-.48),b-12*Math.sin(t-.48));c.lineTo(a-12*Math.cos(t+.48),b-12*Math.sin(t+.48));c.closePath();c.fill()}
 function text(s,x,y,col=ink,n=18,align='center'){c.font='700 '+n+'px system-ui, sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)}
 function rect(x,y,w,h,fill=soft,stroke=ink){c.beginPath();c.roundRect(x,y,w,h,8);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
 function circle(x,y,r,fill=soft,stroke=ink){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke()}}
 function poly(points,col=blue,w=3){for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],col,w)}
 function pivot(x,y){c.beginPath();c.moveTo(x,y);c.lineTo(x-18,y+29);c.lineTo(x+18,y+29);c.closePath();c.fillStyle='#d9ddd9';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()}
 function plot(xlabel,ylabel,tag,fn,start=0,end=1){arrow(72,253,550,253,ink,2);arrow(72,253,72,38,ink,2);text(xlabel,310,281);text(ylabel,82,20,ink,16,'left');const pts=[];for(let i=0;i<=64;i++){let x=start+(end-start)*i/64;pts.push([72+x*465,253-fn(x)*207])}poly(pts,blue,4);text(tag,355,58,green,16)}
 function diagramFlow(nodes){nodes.forEach((s,i)=>{const x=19+i*147;rect(x,96,128,118,i%2?'#d7ebd9':'#dbe9fa');circle(x+64,123,17,'#fff',blue);text(String(i+1),x+64,123,blue,17);const lines=s.split('/');lines.forEach((l,j)=>text(l,x+64,160+j*22,ink,14));if(i<3)arrow(x+128,155,x+145,155,orange,2)})}
 function fieldInto(){for(let x=55;x<=550;x+=55)for(let y=60;y<=255;y+=48){line(x-4,y-4,x+4,y+4,'#959da4',1.5);line(x-4,y+4,x+4,y-4,'#959da4',1.5)}text('B into page',95,20,ink,15)}
 function wave(f,col,offset=0){let pts=[];for(let i=0;i<120;i++){let x=i/119;pts.push([60+x*480,155+offset-42*Math.sin(f*x*Math.PI*2)])}poly(pts,col,3)}
 switch(key){
 case 'levercalc':line(95,170,520,170,ink,9);pivot(198,177);arrow(448,55,448,158,red);text('30 N',448,34,red);line(198,225,448,225,blue,2);line(198,216,198,234,blue);line(448,216,448,234,blue);text('0.40 m',323,244,blue);text('pivot',198,208,ink,15);text('τ = 12 N m',320,90,green,25);break;
 case 'beam':line(90,165,510,165,ink,9);pivot(90,173);pivot(510,173);arrow(90,265,90,175,green);arrow(510,265,510,175,green);arrow(225,58,225,152,red);text('load W',225,39,red);text('Rₐ',90,284,green);text('Rᵦ',510,284,green);line(90,205,225,205,blue,2);line(225,205,510,205,blue,2);text('d₁',155,223,blue,15);text('d₂',360,223,blue,15);break;
 case 'cables':line(75,45,525,45,ink,6);line(110,48,300,175);line(490,48,300,175);circle(300,175,7,ink);rect(265,194,70,58,'#f0cb83');arrow(300,175,165,85,blue);arrow(300,175,435,85,blue);arrow(300,250,300,294,red);text('T₁',143,75,blue);text('T₂',456,75,blue);text('W',324,287,red);line(300,175,300,95,green,2,[5,5]);text('vertical components',300,79,green,16);break;
 case 'ladder':line(88,267,520,267,ink,4);line(405,28,405,267,ink,5);line(230,267,405,36,ink,10);for(let i=1;i<6;i++){let x=230+i*175/6,y=267-i*231/6;line(x-11,y-6,x+11,y+6,'#faf4d7',3)}arrow(405,36,300,36,blue);text('wall reaction',260,18,blue,15);arrow(230,267,230,185,green);text('N',215,177,green);arrow(230,267,315,267,orange);text('friction',333,290,orange,15);arrow(318,151,318,226,red);text('weight',350,206,red,16);text('smooth wall',484,52,ink,15);break;
 case 'pendgraph':plot('Length L (m)','Period squared T² (s²)','slope = 4π²/g',x=>.85*x);break;
 case 'circleperiod':case 'circleforce':circle(279,150,101,null,ink);circle(279,150,7,ink);circle(380,150,17,'#f3d17d');line(279,150,380,150,ink,2,[6,4]);text('radius r',329,171,ink,15);arrow(380,150,285,150,green,4);arrow(380,150,380,51,blue,4);text('velocity',430,52,blue);text(key==='circleforce'?'tension':'inward',336,126,green,15);text(key==='circleperiod'?'one lap = 2πr':'top view',279,280,ink);break;
 case 'circgraph':plot('Speed squared v² (m²/s²)','Radial force F (N)','slope = m/r',x=>.85*x);break;
 case 'apploop':c.beginPath();c.arc(300,100,120,0,Math.PI);c.strokeStyle=ink;c.lineWidth=5;c.stroke();rect(270,177,60,35,'#efc580');arrow(300,174,300,55,green,5);arrow(300,212,300,265,red);text('normal N',385,68,green);text('weight mg',393,259,red);text('inward ↑',100,99,blue);break;
 case 'loopenergygraph':for(let i=0;i<2;i++){let x=150+i*300;const vals=i?[70,150]:[190,30];rect(x-48,250-vals[0],48,vals[0],'#b9d8f6');rect(x,250-vals[1],48,vals[1],'#bce2c7');text('K',x-24,269,blue);text('U',x+24,269,green);text(i?'top':'bottom',x,28);text('same total',x,48,ink,14)}arrow(238,150,360,150,orange);break;
 case 'measure':diagramFlow(['Record/measurements','Repeat/and average','Graph with/units','Evaluate/uncertainty']);break;
 case 'prep':diagramFlow(['Recall/key models','Sketch/diagrams','Check/units','Explain/assumptions']);break;
 case 'gravpair':circle(145,155,65,'#b9dddf');circle(460,155,32,'#f1d49b');arrow(190,155,300,155,red);arrow(428,155,318,155,red);text('F on m₁',247,132,red);text('F on m₂',368,187,red);text('m₁',145,155);text('m₂',460,155);line(145,255,460,255,blue,2);text('centre-to-centre r',302,276,blue);break;
 case 'fieldradial':circle(300,155,44,'#add6df');text('M',300,155);for(let i=0;i<8;i++){let a=i*Math.PI/4;arrow(300+130*Math.cos(a),155+130*Math.sin(a),300+53*Math.cos(a),155+53*Math.sin(a),blue,3)}text('toward mass',470,260,blue);break;
 case 'gravpotential':arrow(70,55,550,55,ink,2);arrow(70,275,70,35,ink,2);text('0 at infinity',476,32,ink,16);text('r',560,55);text('U',55,24);{let pts=[];for(let i=0;i<65;i++){let t=.17+.83*i/64;pts.push([70+480*t,55+37/t])}poly(pts,blue,4);text('U increases towards 0',367,152,blue,18)}break;
 case 'hproj':line(68,73,145,73,ink,7);for(let i=0;i<5;i++){let x=145+85*i,y=73+12*i*i;circle(x,y,7,blue,null);if(i<4)arrow(x,y,x+38,y,green,2)}arrow(510,149,510,232,red);text('gravity',515,133,red,15);text('equal times',310,28);text('constant horizontal speed',305,282,green,16);break;
 case 'hprojectilegraph':arrow(80,150,550,150);arrow(80,280,80,25);line(80,45,535,255,blue,4);line(307.5,150,307.5,270,ink,1,[5,4]);text('vᵧ',45,26);text('time',550,174);text('peak: vᵧ = 0',307,126,green,17);text('gradient = −g',405,218,blue,17);break;
 case 'keplergraph':plot('Semi-major axis cubed a³','Period squared T²','slope = 4π²/GM',x=>.85*x);break;
 case 'sattypes':circle(280,152,29,'#90c5d9');[55,95,135].forEach(r=>circle(280,152,r,null,blue));circle(335,152,8,orange);circle(280,57,8,orange);circle(145,152,8,orange);text('LEO',377,152,green,15);text('MEO',280,42,green,15);text('GEO',87,153,green,15);break;
 case 'lightframes':for(let i=0;i<2;i++){let y=58+i*128;rect(60,y,480,92,'#dcebf5');circle(127,y+46,15,'#eaca8d');arrow(158,y+46,484,y+46,orange,4);text('light speed c',354,y+25,orange);text(i?'moving frame':'ground frame',127,y+76,ink,15)}break;
 case 'simul':rect(66,92,468,116,'#dbeaf6');line(60,233,540,233);circle(100,150,12,'#f2c369');circle(500,150,12,'#f2c369');arrow(118,150,285,150,orange);arrow(482,150,315,150,orange);circle(300,150,12,blue);circle(358,191,12,green);arrow(358,218,439,218,green);text('flash A',100,71,orange);text('flash B',500,71,orange);text('ground midpoint',300,116,blue,15);text('moving observer',361,266,green,15);break;
 case 'lightclock':for(let i=0;i<2;i++){let x=140+i*255;line(x-55+(i?70:0),65,x+55+(i?70:0),65,ink,7);line(x-55,235,x+55,235,ink,7);arrow(x,235,x+(i?70:0),65,orange,4);text(i?'longer diagonal path':'rest clock',x,35,ink,16);if(i)arrow(x,268,x+89,268,green,2)}break;
 case 'muonflight':rect(65,50,470,42,'#dce8f4');rect(65,254,470,32,'#bae1cb');text('upper atmosphere',300,71);text('Earth surface',300,270);arrow(215,93,215,248,blue,4);circle(215,140,11,orange);text('moving muon',323,144,orange);text('Earth frame: Δt = γΔτ',365,190,blue,16);break;
 case 'relvelocity':rect(65,88,465,104,'#d6eaf6');circle(145,140,16,'#ecc172');arrow(172,140,365,140,blue,4);text('u′ inside moving frame',309,115,blue,16);arrow(220,238,430,238,green,4);text('frame velocity v',322,263,green,16);text('ground velocity u',300,49,ink,20);break;
 case 'fieldcharges':circle(150,155,26,'#f5c6ad');circle(450,155,26,'#bedaf9');text('+',150,155,red,25);text('−',450,155,blue,25);arrow(180,155,420,155,green);for(const y of [85,225]){poly([[165,132+(y>155?46:0)],[230,y],[370,y],[435,132+(y>155?46:0)]],green);arrow(285,y,330,y,green)}break;
 case 'wirefield':circle(300,155,22,'#f2c47b');circle(300,155,6,ink);for(let r of [60,100,136]){circle(300,155,r,null,blue);arrow(300+r*.17,155-r*.985,300-r*.17,155-r*.985,blue,3)}text('current out of page',300,25,ink,16);text('B anticlockwise',300,292,blue,16);break;
 case 'bgraph':plot('Current I (A)','Force F (N)','slope = BL',x=>.87*x);break;
 case 'fluxgraph':arrow(65,150,550,150,ink,2);arrow(65,275,65,32,ink,2);for(let i=0;i<2;i++){let pts=[];for(let j=0;j<100;j++){let q=j/99;pts.push([65+475*q,150-65*(i?Math.sin(4*Math.PI*q):Math.cos(4*Math.PI*q))])}poly(pts,i?red:blue,3)}text('flux linkage',164,40,blue,15);text('induced emf (scaled)',439,278,red,15);text('time',550,170,ink,15);break;
 case 'lenzdir':for(let i=0;i<2;i++){let x=20+i*290;rect(x+15,111,58,57,'#a9ccea');rect(x+73,111,58,57,'#f0b5a3');text('S',x+44,139);text('N',x+102,139);c.beginPath();c.ellipse(x+213,140,28,76,0,0,Math.PI*2);c.strokeStyle=green;c.lineWidth=5;c.stroke();arrow(x+140+(i?38:0),83,x+140+(i?0:38),83,orange);text(i?'receding':'approaching',x+143,54,ink,16);text(i?'S near face':'N near face',x+205,245,green,16)}break;
 case 'acwave':arrow(60,155,550,155,ink,2);arrow(60,270,60,34,ink,2);wave(2,blue);text('emf ε',75,22);text('time',550,180);text('+',36,81,green);text('−',36,229,red);break;
 case 'transmission':diagramFlow(['Generator/AC supply','Step up/voltage','Long lines/lower I²R loss','Step down/at load']);break;
 case 'chargecircle':fieldInto();circle(300,155,90,null,blue);circle(390,155,12,'#eccc79');arrow(390,155,300,155,red);arrow(390,155,390,80,blue);text('F inward',337,132,red,15);text('v tangent',444,66,blue,15);text('+q',422,164,green);break;
 case 'cyclotronpath':rect(85,50,207,210,'#d6eadc');rect(308,50,207,210,'#cbdff4');for(let i=0;i<4;i++){let r=25+i*22,center=300; c.beginPath();c.arc(center,155,r,i%2?Math.PI/2:-Math.PI/2,i%2?Math.PI*1.5:Math.PI/2);c.strokeStyle=blue;c.lineWidth=3;c.stroke()}text('dee',180,76,green);text('dee',410,76,blue);text('accelerating gap',300,284,orange,16);break;
 case 'linac':for(let i=0;i<4;i++){let x=74+i*119;rect(x,100,70,110,'#dbe8f6');circle(x+35,154,10,'#e7c378');if(i<3)arrow(x+75,154,x+114,154,green,3+i)}text('accelerating gaps',300,72,green);text('beam direction →',300,249,blue);break;
 case 'synchpath':circle(300,153,105,null,blue);for(let a=0;a<Math.PI*2;a+=Math.PI/4)rect(300+105*Math.cos(a)-17,153+105*Math.sin(a)-12,34,24,'#c0dfc9');rect(268,28,64,40,'#f5d293');text('RF',300,48,orange,16);text('magnets bend beam',300,173,green,17);text('RF cavity adds energy',300,285,orange,16);break;
 case 'relmomentum':{arrow(65,253,550,253,ink,2);arrow(65,253,65,35,ink,2);line(65,253,515,180,green,3);let pts=[];for(let i=0;i<=60;i++){let x=.94*i/60;pts.push([65+480*x,253-75*x/Math.sqrt(1-x*x)])}poly(pts,blue,4);text('p = γmv',429,62,blue,17);text('mv',403,180,green);text('v/c',308,280);text('p',47,30);break}
 case 'relenergy':rect(115,93,160,125,'#c3e0d1');rect(275,93,190,125,'#cbdef6');text('rest energy',195,139,green);text('mc²',195,174,green,22);text('kinetic energy',370,139,blue);text('(γ−1)mc²',370,174,blue,22);text('total E = γmc²',290,55,ink,25);break;
 case 'polarise':{arrow(40,155,565,155,ink,2);for(let i=0;i<2;i++){let pts=[];for(let j=0;j<80;j++){let q=j/79;pts.push([45+235*q,155+(i?25:48)*Math.sin(q*Math.PI*4+(i?1.4:0))])}poly(pts,i?red:blue,3)}rect(286,48,34,214,'#efd8a5');for(let y=62;y<250;y+=22)line(302,y-9,302,y+9,ink,2);let pts=[];for(let j=0;j<80;j++){let q=j/79;pts.push([324+230*q,155+48*Math.sin(q*Math.PI*4)])}poly(pts,blue,3);text('multiple components',151,32,ink,15);text('polariser',303,23,orange,15);text('one component',448,32,green,15);text('schematic transmission',300,288,ink,16);break}
 case 'spectralines':for(let i=0;i<2;i++){let y=58+i*137;rect(70,y,460,55,i?'#294153':'#e0e9ec');for(let j=0;j<7;j++){const cs=['#714abd','#3760c1','#16929b','#32a365','#d8a933','#db7827','#c6423e'];if(!i)c.fillStyle=cs[j],c.fillRect(73+j*65,y+3,64,49)}for(const [j,x] of [145,273,438].entries())line(x,y+4,x,y+51,i?['#496fe9','#3dc6a4','#ed825d'][j]:ink,6);text(i?'bright emission lines':'dark absorption lines',300,y-18,ink,17)}break;
 case 'planckgraph':plot('Frequency f (Hz)','Photon energy E (J)','slope = h',x=>.85*x);break;
 default:return false;
 }
 return true;
}
function plansFor(meta){
 const row=index[meta.id];if(!row||![11,12].includes(meta.year))return null;
 const a=authored[meta.id],keys=a?.keys||row.keys;
 const modes=['exam','test','portfolio'];
 // Assessment sessions get general preparation only; portfolio data stays illustrative.
 return {keys:row.mode==='exam'||row.mode==='test'?['prep']:keys,cue:a?.cue||'',restricted:modes.includes(row.mode)};
}
function mascot(canvas){
 const c=canvas.getContext('2d');if(!c)return;
 canvas.width=176;canvas.height=204;c.scale(2,2);
 const ink='#263849';
 function shape(path,fill){c.beginPath();path();c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=2.4;c.stroke()}
 shape(()=>{c.moveTo(10,100);c.quadraticCurveTo(10,68,29,65);c.lineTo(56,65);c.quadraticCurveTo(76,70,79,100);c.closePath()},'#e1f0f4');
 shape(()=>{c.moveTo(33,66);c.lineTo(44,79);c.lineTo(55,66);c.lineTo(61,73);c.lineTo(44,100);c.lineTo(27,73);c.closePath()},'#fff');
 shape(()=>{c.ellipse(44,39,25,30,0,0,Math.PI*2)},'#eac096');
 shape(()=>{c.moveTo(19,39);c.quadraticCurveTo(9,5,38,6);c.quadraticCurveTo(70,0,68,37);c.quadraticCurveTo(51,27,40,19);c.quadraticCurveTo(32,34,19,39);c.closePath()},'#3e536a');
 c.fillStyle=ink;for(const x of [34,54]){c.beginPath();c.arc(x,44,2.7,0,Math.PI*2);c.fill()}
 c.strokeStyle=ink;c.lineWidth=2.3;c.beginPath();c.arc(44,53,7,.15,Math.PI-.15);c.stroke();
 c.fillStyle='#f3c04e';c.beginPath();c.arc(66,82,7,0,Math.PI*2);c.fill();c.stroke();
}
function modelCard(key,n){
 const s=special[key],old=existing.specs[key];
 if(!s&&!old)return null;
 const [title,relationship,caption]=s||[old.title,old.relationship,old.caption];
 const card=element('article','lv-comic-panel');const h=element('h3','lv-comic-panel-title',title);card.append(h);
 if(old?.kind==='flow'&&!s){
  const flow=element('div','lv-comic-flow');
  for(const [i,word] of caption.split(' → ').entries()){if(i)flow.append(element('span','lv-comic-arrow','→'));flow.append(element('span','lv-comic-node',word))}
  card.append(flow);
 }else{
  const figure=element('figure','lv-comic-figure'),canvas=element('canvas');
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',caption);
  let drawn=false;
  try{drawn=s?drawSpecial(canvas,key):existing.draw(canvas,old.kind,key)}catch(e){console.warn('Visual summary diagram unavailable',key,e)}
  if(drawn){figure.append(canvas);card.append(figure)}
 }
 card.append(element('div','lv-comic-formula',relationship));
 if(!(old?.kind==='flow'&&!s))card.append(element('p','lv-comic-caption',caption));
 return card;
}
function illustratedComic(meta){
 const a=artwork[meta.id];if(!a||a.file!==meta.id+'.webp')return null;
 const fig=element('figure','lv-comic-artwork'),img=element('img','lv-comic-artwork-img');
 const src='learning-vault-assets/physics-2027/comics/'+a.file;
 img.setAttribute('alt',a.alt);img.setAttribute('width',String(a.width));img.setAttribute('height',String(a.height));img.setAttribute('loading','lazy');img.setAttribute('decoding','async');
 img.src=src;fig.append(img);
 const link=element('a','lv-comic-fullsize','Open full-size comic');link.setAttribute('href',src);link.setAttribute('target','_blank');link.setAttribute('rel','noopener');fig.append(link);
 return {figure:fig,img};
}
function mount(page,meta){
 const plan=plansFor(meta);if(!plan||!plan.keys.length)return false;
 const existingSection=page.querySelector('.lv-comic-summary');if(existingSection)existingSection.remove();
 const section=element('details','lv-comic-summary');
 section.open=true;
 section.dataset.lessonId=meta.id;
 const summary=element('summary','lv-comic-heading','Visual lesson summary');section.append(summary);
 const illustrated=illustratedComic(meta);
 if(illustrated)section.append(illustrated.figure);
 const intro=element('div','lv-comic-intro'),avatar=element('canvas','lv-comic-mascot');
 avatar.setAttribute('aria-hidden','true');mascot(avatar);
 const bubble=element('div','lv-comic-bubble');bubble.append(element('strong','lv-comic-cue-title',plan.restricted?'Study prep':'Remember this!'));
 bubble.append(element('p','',plan.cue||'Connect the picture, the physical relationship and the explanation.'));
 intro.append(avatar,bubble);
 const panels=element('div','lv-comic-panels');
 for(const [i,k] of plan.keys.entries()){const card=modelCard(k,i);if(card)panels.append(card)}
 if(!panels.children.length)return false;
 if(illustrated){
  const detail=element('details','lv-comic-detailed-models');detail.open=false;detail.append(element('summary','','Detailed diagrams and relationships'),intro,panels);section.append(detail);
  illustrated.img.addEventListener?.('error',()=>{illustrated.figure.remove();detail.open=true;},{once:true});
 }else section.append(intro,panels);
 const sub=page.querySelector('.p27-lesson-meta');if(sub)sub.after(section);else page.prepend(section);
 return true;
}
W.PhysicsVisualOverview2027={mount,plansFor,special,authored,artwork,drawSpecial};
})();
