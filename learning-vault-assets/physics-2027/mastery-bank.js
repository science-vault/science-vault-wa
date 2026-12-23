(function(){
'use strict';
// Original topic-specific explanation and application checks. Each topic supplies three new scored items.
// Columns: question / correct answer / two plausible distractors / worked explanation.
// Numeric prompts have the four-column form "? prompt / numeric answer / units / worked explanation".
const bankText=`
@units
A physical quantity is a number multiplied by a unit. Write a conversion factor as a fraction equal to one so the unwanted units cancel. When converting area or volume, square or cube the whole length conversion factor; the exponent belongs to the unit as well as the number.
Which conversion is correct? / 1 mm² = 10⁻⁶ m² / 1 mm² = 10⁻³ m² / 1 mm² = 10⁶ m² / (10⁻³ m)² = 10⁻⁶ m².
?Convert 54 km/h to SI speed. / 15 / m/s / 54 ÷ 3.6 = 15 m/s.
Which is correctly expressed in scientific notation? / 6.2 × 10⁻⁵ m / 0.62 × 10⁻⁴ m / 62 × 10⁻⁶ m / The coefficient must be at least 1 and less than 10.
@sigfig
Significant figures communicate measurement precision. Leading zeros locate the decimal point, while trailing zeros after a decimal can express measured precision. For multiplication use the least number of significant figures; for addition use the least precise decimal place. Round only at the end.
How many significant figures are in 0.00450? / 3 / 2 / 5 / The digits 4, 5 and the trailing zero are meaningful.
?Report 2.4 × 3.21 to the correct precision. / 7.7 / — / 7.704 rounds to two significant figures.
Which measurement determines addition rounding in 12.3 + 0.456? / 12.3 (tenths place) / 0.456 (thousandths place) / Both have three significant figures so round to three decimals / Addition is controlled by decimal-place precision.
@algebra
An equation stays balanced only if the same operation is applied to both sides. First identify the target, undo addition then multiplication as needed, and apply the inverse operation for powers. A square root gives magnitude; the motion context determines a velocity's sign.
Rearrange F = ma to isolate m. / m = F/a / m = Fa / m = a/F / Divide both sides by a.
?If E = ½mv², E = 36 J and m = 2 kg, calculate speed. / 6 / m/s / v = √(2E/m) = √36 = 6.
Which is a valid rearrangement of V = IR? / R = V/I / R = I/V / R = V − I / Divide both sides by I when I is nonzero.
@uncertainty
Uncertainty is a range around a measurement, not proof of a mistake. A percentage uncertainty compares the absolute uncertainty with the reading. Repeated readings can reduce random uncertainty, whereas a zero error shifts readings in one direction and needs calibration.
?Find percentage uncertainty of (40.0 ± 0.8) cm. / 2 / % / (0.8/40.0) × 100 = 2%.
Two measurements share a fixed +0.3 N zero error. What helps? / Calibrate and subtract the offset / Average more readings only / Report fewer decimal places / Repeats alone do not remove systematic error.
For a conservative quotient uncertainty, what is added? / Fractional uncertainties / Absolute uncertainties in unlike units / Measured values / Divide each uncertainty by its quantity, then add.
@graph
A graph expresses the relationship between measured variables. The gradient is the change in the vertical quantity divided by the change in the horizontal quantity, including their units. A nonzero intercept may indicate an initial value or an instrument offset; it is evidence to interpret, not automatically erase.
?A line passes through (2 s, 5 m) and (6 s, 17 m). Find gradient. / 3 / m/s / (17 − 5)/(6 − 2) = 3 m/s.
A best-fit line has nonzero intercept. What is the best response? / Investigate model and possible offset / Force it through zero / Delete all distant points / Assess whether the intercept is consistent with uncertainties.
Where is the deliberately changed variable plotted? / Horizontal axis / Vertical axis / Always on both axes / The independent variable is conventionally on x.
@vector
Vectors combine by direction as well as magnitude. Set axes, resolve each vector into signed components, add like components, and reconstruct the resultant using Pythagoras and a direction angle. Distance travelled does not cancel; displacement does.
?A displacement is 9 m east then 12 m north. Find its magnitude. / 15 / m / √(9² + 12²) = 15 m.
An object moves 10 m east then 6 m west. What is its displacement? / 4 m east / 16 m east / 4 m west / Taking east as positive gives +10 − 6 = +4 m.
What does a negative x component mean? / It points opposite the positive x axis / It has negative magnitude / The vector is necessarily shrinking / Magnitudes are nonnegative; components carry direction.
@motion
Constant acceleration produces a straight line on a velocity–time graph. From a = (v − u)/t obtain v = u + at. The area is ut + ½at² because the change in velocity grows linearly. Choose the relationship omitting the unknown not needed; if motion reverses, distinguish signed displacement from distance.
?A cart starts at +3 m/s and accelerates at +2 m/s² for 4 s. Find displacement. / 28 / m / 3(4) + ½(2)(4²) = 28 m.
Which quantity is the slope of a velocity–time graph? / Acceleration / Displacement / Distance / Gradient is Δv/Δt.
An object has v = −6 m/s and a = −2 m/s². What happens initially? / Speed increases / Speed decreases / Speed is constant / Velocity and acceleration have the same direction.
@fall
Near Earth with negligible drag, gravity is the only significant force; Fg = mg and F = ma give a = g independent of mass. Choose upward positive so a = −g throughout ascent and descent. At maximum height, velocity is zero for an instant while gravity still accelerates the object downward.
At the top of a vertical throw, what is true? / Velocity zero; acceleration downward / Both zero / Velocity downward; acceleration zero / Gravity remains downward throughout flight.
?An object drops from rest for 2 s. Use g = 9.8 m/s². Find speed. / 19.6 / m/s / v = gt = 19.6 m/s downward.
Two dense objects of different masses are released together in a vacuum. What happens? / Same acceleration / Heavier accelerates more / Lighter accelerates more / mg/m = g.
@force
Newton’s second law uses the resultant external force, not a single force chosen from the diagram. Add signed force components and divide by mass. Newton’s third-law pairs act on different bodies; they never cancel one another on the free-body diagram of one body.
?A 3 kg trolley has 18 N right and 6 N left. Find acceleration to the right. / 4 / m/s² / Net force 12 N, so a = 12/3.
A moving body has zero resultant force. What follows? / Constant velocity / Instant rest / Increasing speed / Zero net force implies zero acceleration.
A swimmer pushes water backward. Where is the reaction force? / Water pushes swimmer forward / On the water in the same direction / On the swimmer backward / A third-law pair acts on distinct bodies.
@fbd
First isolate the system. Draw weight, tension, normal and friction only if the relevant external interactions exist. A normal force acts perpendicular to the contact, and friction along it. Velocity and acceleration arrows convey motion but are not forces.
Which arrow belongs on a free-body diagram of a book resting on a desk? / Desk's normal force on book / Book's force on desk / Book's velocity / The diagram includes forces on the selected book.
On an incline, normal force points... / Perpendicular to slope / Vertically up in every case / Down slope / Normal means perpendicular to the surface.
If the support is removed in ideal free fall, which force persists? / Weight / Normal force / Tension / Gravity acts without contact.
@friction
Static friction takes the value required to prevent relative sliding, up to μsN. Once sliding occurs, the simple kinetic model uses μkN. A force component along the contact drives slipping; the perpendicular balance determines N, which need not equal mg.
A 5 N horizontal push does not move a crate; maximum static friction is 12 N. What friction acts? / 5 N opposing push / 12 N opposing push / 0 N / Static friction adjusts up to its limit.
?If μk = 0.25 and N = 80 N, find kinetic friction magnitude. / 20 / N / μkN = 0.25 × 80.
Increasing normal force generally does what to limiting static friction? / Increases it / Decreases it / Leaves it unchanged / f_s,max = μsN for fixed μs.
@connected
For ideal taut strings, connected bodies share acceleration along the connector. Analyse the combined system to remove internal tension from the total force equation, then isolate one mass to find tension. Include friction and use appropriate pulley assumptions.
?Two connected masses of 2 and 3 kg accelerate under net external force 15 N. Find common acceleration. / 3 / m/s² / a = 15/(2+3).
Why analyse the two masses as a single system first? / Internal tension cancels / Tension becomes zero / Gravity vanishes / Equal internal forces cancel only in the combined system.
A massless ideal cable is taut. Which quantity is shared along it? / Tension magnitude / Each body's weight / Each body's net force / With ideal pulley assumptions the cable transmits the same tension.
@incline
Choose axes parallel and perpendicular to a slope. Resolve weight into mg sinθ down slope and mg cosθ into slope. The normal balance determines reaction; then use the parallel resultant to solve motion. This avoids treating the full weight as the driving force along the incline.
?A 100 N weight rests on a 30° incline. Find downhill component. / 50 / N / 100 sin30° = 50 N.
Which weight component acts into a slope at angle θ? / mg cosθ / mg sinθ / mg tanθ / The perpendicular component is adjacent to θ.
On a frictionless slope with no other forces, acceleration along slope is... / g sinθ / g cosθ / g / Net parallel force is mg sinθ.
@work
Work is energy transferred by a force through displacement. Resolve the force component along displacement: W = Fs cosθ. The resultant work equals change in kinetic energy, whereas the work of a single force is only one contribution. Power is work per unit time.
?A 50 N force acts along 4 m displacement. Find work. / 200 / J / W = Fs = 50 × 4.
A force acts perpendicular to displacement. Work by that force is... / Zero / Fs / Negative Fs / cos90° = 0.
?A motor performs 900 J work in 3 s. Find power. / 300 / W / P = W/t = 900/3.
@workg
Gravity is conservative: near Earth ΔU = mgΔy. Work by gravity is the negative of this change. A falling body transfers gravitational potential energy to kinetic energy if air resistance is negligible; energy conservation can independently verify a speed calculation.
?A 4 kg object rises 2 m, using g=10 m/s². Find work by gravity. / -80 / J / Gravity is opposite displacement, so Wg = −mgΔy = −80.
Work done by gravity depends on... / Change in height / Path length always / Time taken / Gravity is conservative in the stated model.
When an object falls without drag, which energy change matches kinetic gain? / Decrease in gravitational potential energy / Increase in mass / Increase in potential energy / Mechanical energy remains constant.
@energy
Track the energy stores of a defined system. Kinetic energy depends on v², while near-surface gravitational potential energy depends on height relative to a reference. Work transfers energy, and dissipative forces transfer mechanical energy into internal energy rather than destroying total energy.
?Find kinetic energy of a 2 kg object moving at 5 m/s. / 25 / J / ½(2)(25)=25 J.
Doubling speed at fixed mass changes kinetic energy by a factor of... / 4 / 2 / 8 / K is proportional to v².
What happens to energy when brakes heat up? / Mechanical energy transfers to internal energy / Total energy is destroyed / Mass disappears / Energy is conserved across all stores.
@momentum
Momentum is the signed product mv. In an isolated collision, internal forces do equal and opposite impulses, so their momentum changes sum to zero. Elastic collisions also conserve kinetic energy; inelastic collisions do not, although total energy is conserved.
?A 3 kg body travels at −4 m/s. Find signed momentum. / -12 / kg m/s / p = mv = 3(−4).
Two carts stick together in an isolated collision. What must be conserved? / Total momentum / Kinetic energy / Each cart's velocity / Total momentum is conserved; kinetic energy transfers to other stores.
A 2 kg cart at 6 m/s sticks to a 4 kg cart at rest. Shared speed? / 2 m/s / 6 m/s / 3 m/s / 12/(2+4)=2 m/s.
@impulse
The area under the force–time graph is impulse, the change in momentum. A constant or average force gives J=FΔt. For the same momentum change, increasing stopping time reduces average force; this is the principle behind cushioning.
?A constant 12 N force acts for 0.5 s. Find impulse. / 6 / N s / J=12×0.5=6 N s.
A passenger has the same momentum change over twice the time. Average force is... / Halved / Doubled / Unchanged / Favg = Δp/Δt.
Which graph area gives impulse? / Force–time / Position–time / Force–distance / Force × time has units of momentum.
@thermal
Temperature measures mean particle kinetic energy; internal energy includes all microscopic kinetic and potential energy. Heat is transfer due to temperature difference. Without phase change, Q=mcΔT shows larger mass or specific heat needs more energy for the same rise.
?Heat 2 kg of material with c=500 J/(kg K) by 4 K. Find energy. / 4000 / J / Q=2×500×4.
Equal temperatures mean two bodies necessarily have equal... / Average particle kinetic energy in the same classical model / Total internal energy / Mass / Temperature does not determine total internal energy.
For fixed heat input, increasing mass at fixed c changes ΔT how? / Decreases it / Increases it / No change / ΔT=Q/(mc).
@heattransfer
Conduction occurs through microscopic interactions; convection requires bulk fluid motion, and radiation uses electromagnetic waves, so it can cross vacuum. Insulation reduces the rate of transfer. A heat pump moves thermal energy using work, so delivered heat may exceed electrical energy input without violating conservation.
Which transfer can occur in vacuum? / Radiation / Convection / Conduction through air / Electromagnetic waves require no medium.
Warmer fluid rises after becoming less dense. Which process? / Convection / Radiation / Nuclear decay / Bulk movement transports internal energy.
A heat pump delivers 3 kWh of warmth using 1 kWh of electricity. Remaining energy comes from... / Surroundings / Creation from nothing / Loss of charge / It transfers heat from its surroundings.
@calorimetry
Choose an insulated system and use signed heat changes Q=mc(Tfinal−Tinitial). The sum is zero if environmental transfer is negligible. Larger heat capacity weights the equilibrium temperature; the arithmetic mean is valid only when the thermal capacities are equal.
Two equal-mass samples of the same substance at 20°C and 60°C mix without loss. Final temperature? / 40°C / 60°C / 20°C / Equal thermal capacities give the mean.
A hot sample has twice the heat capacity of a cold sample. Equilibrium is... / Closer to hot temperature / Exactly the arithmetic mean / Closer to cold temperature / The larger heat capacity changes temperature less.
If a calorimeter warms during mixing, its energy gain should be... / Included in balance / Ignored always / Subtracted from total mass / The container absorbs energy.
@latent
During melting or boiling at fixed pressure, energy changes the arrangement of particles rather than temperature. Use Q=mL on a phase-change plateau, and Q=mcΔT elsewhere. Include all warming and phase-change terms when a process spans both.
?Melt 0.20 kg of a solid with L=300000 J/kg. Find energy. / 60000 / J / Q=mL.
A pure substance melts at fixed pressure. Its temperature is... / Constant until melting completes / Rising continuously / Falling despite heat input / Energy changes microscopic potential energy.
Which formula applies to a temperature rise without phase change? / Q=mcΔT / Q=mL / P=VI / Specific heat capacity relates energy to temperature.
@wave
Wave speed equals distance propagated in one cycle divided by period: v=λ/T=fλ. Frequency is fixed by the source; speed depends on medium and wave type. Energy can propagate without matter travelling with the wave. Amplitude and wavelength describe different features.
?A wave has frequency 12 Hz and wavelength 0.5 m. Find speed. / 6 / m/s / v=fλ=12×0.5.
A higher-frequency wave travels at the same speed. Its wavelength is... / Shorter / Longer / Unchanged / λ=v/f.
In a longitudinal wave, particle oscillation is... / Parallel to propagation / Perpendicular / Always circular / Compressions and rarefactions move in the propagation direction.
@reflection
Reflection changes direction at a boundary. Measure incidence and reflection angles from the normal, not the surface. For an echo, time measures the outward and return path, so the distance to the reflecting surface is vt/2.
?A sound echo returns in 0.20 s at 340 m/s. Find distance to wall. / 34 / m / Round trip is 68 m; divide by two.
An incident ray makes 30° to the normal. Reflection angle is... / 30° / 60° / 90° / Law of reflection uses the normal.
A pulse reflects from a fixed string end. What changes? / It is inverted / Frequency doubles / It cannot reflect / Fixed boundary constrains displacement to zero.
@refraction
At a boundary, frequency remains continuous while speed and wavelength can change. A wavefront entering the slower medium obliquely rotates toward the normal. Snell’s law follows the ratio of speeds through n=c/v; total internal reflection needs high-to-low index and a sufficiently large angle.
Light enters glass from air obliquely. It usually bends... / Toward the normal / Away from the normal / Along the surface / Higher index means slower speed.
?Find index for light speed 2.0×10⁸ m/s, c=3.0×10⁸ m/s. / 1.5 / — / n=c/v=1.5.
Total internal reflection requires travel from... / Higher index toward lower index / Lower index toward higher index / Vacuum only / Incidence must also exceed critical angle.
@interference
Superposition adds signed displacements, not intensities. Identical coherent sources with path difference nλ reinforce; half-integer times λ cancel if amplitudes match. The phases must be consistent for a stable pattern. Slightly different frequencies create beats.
Path difference 1.5λ for in-phase equal sources gives... / Destructive interference / Constructive interference / No overlap / A half-integer path difference corresponds to opposite phase.
?Two tones are 440 Hz and 446 Hz. Find beat frequency. / 6 / Hz / Absolute frequency difference.
Two equal pulses overlap oppositely. The instantaneous displacement is... / Zero / Twice amplitude / Twice frequency / Signed displacement adds to zero.
@diffraction
The spreading of a wave at an aperture becomes prominent when aperture width is comparable to wavelength. In two-slit interference, small-angle fringe spacing is λL/d. The diffraction envelope depends mainly on slit width; the fringe spacing depends on separation.
What increases diffraction through one aperture? / Narrowing aperture toward wavelength / Increasing aperture far beyond wavelength / Increasing slit separation only / Comparable aperture and wavelength produce greater spreading.
If slit separation doubles at fixed λ and screen distance, fringe spacing... / Halves / Doubles / Quadruples / Δx=λL/d.
Which is the path difference for constructive interference of in-phase sources? / 2λ / 1.5λ / 0.5λ / Integer multiples of wavelength reinforce.
@standing
Oppositely travelling waves superpose to create fixed nodes and antinodes. For fixed ends, each half wavelength fits between adjacent nodes. Boundary conditions determine allowed harmonics; resonance is a large response when driving frequency matches a natural frequency.
Distance between adjacent nodes equals... / λ/2 / λ / λ/4 / Adjacent nodes enclose half a wavelength.
?A both-fixed string 0.8 m long vibrates in fundamental mode. Find wavelength. / 1.6 / m / L=λ/2.
At a node, the displacement amplitude is... / Zero / Maximum / Equal to wavelength / Destructive superposition creates a node.
@pipe
Air columns support acoustic standing waves. An open end is approximately a displacement antinode, a closed end a displacement node. A closed-open pipe fits an odd number of quarter wavelengths; open-open fits integer half wavelengths. End correction adjusts effective length.
?Closed-open pipe effective length 0.25 m, fundamental wavelength? / 1 / m / L=λ/4.
Which harmonics occur in an ideal closed-open pipe? / Odd integers / Even integers only / All integers / Boundary conditions require odd quarter waves.
At an open end, displacement is approximately... / Antinode / Node / Zero wavelength / The air is free to oscillate.
@current
Charge conservation means current measures charge passing a cross-section per time. Potential difference is energy transferred per charge, not current. In steady circuits an ammeter measures through a component; a voltmeter compares two nodes.
?12 C passes a point in 4 s. Find current. / 3 / A / I=Q/t.
?60 J transfers to 5 C. Find potential difference. / 12 / V / V=W/Q.
A voltmeter connects... / In parallel / In series / Only across an open switch / It compares potential difference between nodes.
@ohm
For a resistor under constant physical conditions, V/I is constant. A V-versus-I plot has gradient R; reversing axes gives conductance 1/R. Material, length and cross-section determine wire resistance, and temperature changes may make a component non-ohmic.
?A resistor has 9 V across it and 0.3 A. Find resistance. / 30 / Ω / R=V/I.
For a V versus I graph, gradient unit is... / Ω / A/V / W / V/A is resistance.
At fixed material and area, doubling wire length changes R... / Doubles / Halves / Quadruples / R=ρL/A.
@series
Current is identical throughout a single series path because charge cannot accumulate in steady state. Potential differences sum to the supply voltage, and equivalent resistance adds. The larger resistance receives the larger share of voltage at common current.
?5 Ω and 10 Ω in series have equivalent resistance... / 15 / Ω / Add series resistances.
In series, which is common to both resistors? / Current / Potential difference always / Power always / One path gives equal current.
Two series resistors have R and 2R. Voltage across 2R is... / Twice voltage across R / Half / Equal / V=IR at common I.
@parallel
Parallel branches share both endpoint nodes, so their voltage is equal. At the junction, current divides in accordance with resistance and rejoins. Adding another conducting branch increases total conductance and decreases equivalent resistance.
?Two 12 Ω resistors in parallel have equivalent resistance... / 6 / Ω / 1/R=1/12+1/12.
Which is identical in ideal parallel branches? / Potential difference / Current always / Power always / The endpoints share potentials.
Adding a positive resistor in parallel changes equivalent resistance... / Decreases / Increases / Unchanged / Conductances add.
@combination
Redraw the circuit using nodes. Collapse parallel groups by their conductance, sum series parts, and calculate total current. Then recover voltage drops and branch currents from the reduced circuit before verifying Kirchhoff’s rules.
?6 Ω in series with two parallel 6 Ω resistors. Equivalent resistance? / 9 / Ω / Parallel pair gives 3 Ω; add 6 Ω.
A parallel group in series with another resistor has group voltage... / Given by total current times group resistance / Always full source voltage / Always zero / Other series resistors share supply voltage.
At a junction, sum of currents entering equals... / Sum leaving / Sum of voltages / Resistance sum / Conservation of charge.
@power
Power is the rate of energy transfer, P=VI. Substitute Ohm's law to derive I²R or V²/R for resistive components. The trend with R differs depending on whether current or voltage is held fixed. Energy is P times operating time, with consistent units.
?A 12 V device draws 2 A. Find power. / 24 / W / P=VI.
At fixed voltage, doubling R changes resistor power... / Halves / Doubles / Quadruples / P=V²/R.
?A 2 kW heater runs 1.5 h. Find energy. / 3 / kWh / E=Pt=3 kWh.
@safety
Parallel appliances receive their rated supply voltage independently. A fuse or breaker interrupts excessive current, whereas an RCD detects current imbalance caused by an unintended path. Earth protection provides a fault-current path in appropriate equipment. Use only teacher-approved low-voltage circuits for student investigations.
What condition does an RCD detect? / Difference in active and neutral currents / Every small voltage change / Any warm appliance / Imbalance can indicate current through an unintended path.
Household appliances are connected in which arrangement? / Parallel / One long series chain / No complete circuit / Each needs the supply potential difference.
Why are school circuit investigations low voltage? / To reduce electrical risk / To increase household mains current / To remove need for supervision / Use teacher-approved equipment and supervision.
@decay
Write the nuclide with mass number A and atomic number Z. In alpha emission A decreases by four and Z by two. Beta-minus converts a neutron to a proton and emits an electron and antineutrino; gamma emission changes excitation energy without changing A or Z. Check total charge and nucleon number.
An alpha decay reduces mass number by... / 4 / 2 / 0 / Alpha particle contains two protons and two neutrons.
Beta-minus decay increases atomic number by... / 1 / 2 / 0 / A neutron converts to a proton.
Gamma emission changes... / Nuclear excitation energy / Mass number by four / Atomic number by one / The emitted photon carries energy and momentum.
@half
Individual decay is random, but large populations exhibit exponential decay. In each half-life, half the remaining unstable nuclei decay on average. Correct measured count rate for background before analysing the halving pattern; efficiency affects relationship to true activity.
?A source begins at 800 Bq. After three half-lives, activity is... / 100 / Bq / 800/2³=100.
Measured count rate 120 s⁻¹ includes background 20 s⁻¹. Corrected rate? / 100 s⁻¹ / 140 s⁻¹ / 120 s⁻¹ / Subtract background.
A single unstable nucleus survives one half-life with probability... / 1/2 / 0 / 1 / Half-life is probabilistic, not a deadline.
@nuclear
Nuclear mass defect reflects binding energy: separated nucleons have greater rest energy than the bound nucleus. Energy released in a process equals the reduction in total rest energy where applicable. Binding energy per nucleon helps compare stability; charge and nucleon number are conserved in the nuclear equation.
Which process joins light nuclei? / Fusion / Fission / Gamma reflection / Fusion forms a heavier nucleus.
Binding energy per nucleon measures... / Binding energy divided by nucleon number / Mass number times temperature / Charge per electron / It supports comparisons across different nuclei.
If product rest mass is lower, the difference can appear as... / Released energy / Lost total energy / Lost electric charge / E=Δmc².
@dose
Activity measures decay rate (Bq), not energy absorbed by tissue. Absorbed dose is energy deposited per kilogram (Gy); equivalent dose accounts for radiation type (Sv). Actual effects require context, including distribution and tissue. Study approved simulations and teacher-provided data.
Which unit represents absorbed energy per kg? / Gray / Becquerel / Tesla / 1 Gy=1 J/kg.
?0.004 J is absorbed by 2 kg. Calculate absorbed dose. / 0.002 / Gy / D=E/m.
What does Bq measure? / Decays per second / Energy per kilogram / Electric current / Activity is a decay rate.
`;
const topics=Object.create(null);
function parse(text){let key=null;for(const line0 of text.trim().split('\n')){const line=line0.trim();if(!line)continue;if(line.startsWith('@')){key=line.slice(1).trim();topics[key]={reason:'',items:[]};continue}if(!topics[key].reason){topics[key].reason=line;continue}const p=line.split(' / ');if(p[0].startsWith('?'))topics[key].items.push({prompt:p[0].slice(1),answer:Number(p[1]),unit:p[2],explanation:p[3],type:'number'});else topics[key].items.push({prompt:p[0],options:p.slice(1,4),answer:0,explanation:p[4],type:'choice'});}}
parse(bankText);
window.PhysicsMasteryBank2027={topics,add:parse};
})();
(function(){
'use strict';
window.PhysicsMasteryBank2027.add(`
@period
Period is time per revolution; frequency counts revolutions per second. The distance per revolution is 2πr, hence v=2πr/T=ωr. Points on a rigid rotating body have a common angular speed but different tangential speeds.
?A wheel makes 120 revolutions in 60 s. Find frequency. / 2 / Hz / f=120/60.
?A rotating point has r=0.4 m and ω=5 rad/s. Find speed. / 2 / m/s / v=ωr.
Which is shared by all points of a rigid rotating disk? / Angular speed / Tangential speed / Radial acceleration magnitude / Tangential speed rises with radius.
@accel
An object moving around a circle at constant speed changes the direction of its velocity. The small velocity difference points radially inward in the limit; a=v²/r. Using v=2πr/T also gives a=4π²r/T², so radius trends depend on what is fixed.
?At speed 6 m/s and radius 3 m, find radial acceleration. / 12 / m/s² / v²/r=36/3.
At fixed radius, doubling speed changes radial acceleration... / Quadruples / Doubles / Halves / a is proportional to v².
At fixed period, doubling radius changes radial acceleration... / Doubles / Halves / Unchanged / a=4π²r/T².
@circle
Velocity points tangent to the instantaneous path and radial acceleration points inward. The net inward force equals ma_c; tension, gravity or friction may provide that force. A radial force perpendicular to velocity does no instantaneous work, consistent with constant speed.
?A 2 kg body moves at 3 m/s around a radius 1.5 m. Find radial resultant. / 12 / N / mv²/r=2×9/1.5.
At constant circular speed, the velocity vector... / Changes direction / Is constant / Is zero / Velocity includes direction.
Centripetal force is... / The inward resultant of real forces / Always another force to add / Always gravity only / Identify actual interactions on a free-body diagram.
@horizontal
On a flat turn, the vertical normal and weight balance; static friction can supply the inward force. The condition mv²/r ≤ μs mg gives an ideal speed limit v≤√(μsgr). A smooth tethered object instead obtains radial force from tension.
?A 1000 kg car travels at 10 m/s on a 20 m radius flat curve. Find inward force. / 5000 / N / mv²/r.
Which force normally supplies inward force for a car on a level turn without aerodynamic effects? / Static friction / Vertical weight / Vertical normal / Friction acts horizontally toward the centre.
At excessive turn speed, friction demand... / Exceeds its limiting magnitude / Becomes zero / Becomes independent of speed / Required force grows with v².
@vertical
The inward radial direction changes around a vertical circle. At bottom, inward is up: tension minus weight equals mv²/r. At top, inward is down: tension plus weight provides radial acceleration for a string. Tangential gravity changes speed between these points.
At the bottom of a vertical string circle, equation is... / T−mg=mv²/r / T+mg=mv²/r / T=mg always / Weight points outward at bottom.
At top, gravity acts... / Toward the centre / Away from centre / Tangentially / The centre is below the object.
?A 1 kg object at bottom has speed 4 m/s, r=2 m, g=10 m/s². Find tension. / 18 / N / T=mg+mv²/r=10+8.
@apparent
Apparent weight is the supporting normal force measured by a scale; gravity remains present. In circular motion the reaction may be larger or smaller than mg. Draw which way the support can push before writing the radial balance.
?A 50 kg rider at bottom of a Ferris wheel has upward acceleration 2 m/s², g=10 m/s². Find normal force. / 600 / N / N−mg=ma, so N=50(12).
Weightlessness means... / Zero supporting normal force / Zero gravitational mass / Zero gravity necessarily / Free fall can occur in a strong field.
At the top of a Ferris wheel with seat underneath, normal force is... / Less than mg if moving / Greater than mg always / Always zero / mg−N=mv²/r.
@bank
A tilted normal force has vertical component Ncosθ and inward component Nsinθ. The first balances mg; the second equals mv²/r. Dividing eliminates N and m, giving tanθ=v²/(rg) for the ideal bank without lateral friction.
Ideal no-friction banking condition is... / tanθ=v²/(rg) / sinθ=rg/v² / tanθ=rg/v / Divide horizontal by vertical balances.
Increasing ideal speed for a fixed radius requires... / Steeper bank / Shallower bank / No change / tanθ increases with v².
Which normal-force component supplies inward acceleration? / Nsinθ / Ncosθ / mg / θ is the normal's angle from vertical.
@conical
For a conical pendulum the bob remains at constant height. Tcosθ=mg and Tsinθ=mv²/r, so tanθ=v²/(rg), where r=Lsinθ. The tension is along the string, not horizontal.
A string makes 30° with vertical. Horizontal tension component? / Tsin30° / Tcos30° / Ttan30° / The opposite component is inward.
?A 2 m string at 30° from vertical. Find radius. / 1 / m / r=Lsinθ.
At constant height, vertical resultant is... / Zero / mv²/r / mg upward / Radial acceleration is horizontal.
@loopenergy
For a mass on an ideal string, tension remains perpendicular to motion and does no work. Between bottom and top, kinetic energy decreases by mg(2r), so v_top²=v_bottom²−4gr. Use force balance at each location to obtain tension.
Which quantity is conserved if drag and losses are negligible? / Mechanical energy / Speed everywhere / Tension everywhere / Gravity exchanges kinetic and potential stores.
From bottom to top, height increases... / 2r / r / πr / The vertical separation is the diameter.
?If v_bottom²=100 m²/s², r=1 m and g=10 m/s², find v_top². / 60 / m²/s² / 100−4×10×1=60.
@minloop
For a one-sided string or contact at the top, the smallest admissible tension/reaction is zero. Then mg=mv²/r, giving v_min=√(gr). Conservation from bottom to top gives v_bottom,min=√(5gr) under ideal assumptions.
At the limiting speed at top, string tension is... / Zero / mg / mv²/r plus mg / Gravity alone provides centripetal force.
?For r=2.5 m and g=10 m/s², minimum top speed? / 5 / m/s / √(gr)=√25.
Which assumption is needed for the corresponding ideal bottom-speed formula? / No mechanical energy loss / Constant speed at all points / Gravity absent / Energy balance connects top and bottom.
@circlab
To test F∝v², keep mass and radius fixed, vary speed and calculate it from repeated revolution times. Linearise with F versus v²; slope m/r has units kg/m. A nonzero intercept may arise from sensor offset, so consider uncertainty before constraining the fit.
Plot F against which variable for a straight line? / v² / v / 1/v / F=mv²/r at fixed m,r.
Expected gradient of F versus v² is... / m/r / r/m / mr / Compare coefficients of v².
Why time multiple revolutions? / Reduce fractional timing uncertainty / Increase gravitational mass / Change radius automatically / A longer timing interval reduces relative reaction-time error.
@gravity
For spherical bodies outside their radius, Newton’s law gives F=GMm/r² and dividing by test mass gives g=GM/r². The separation is measured between centres. Gravity field is a vector toward the source and force direction is attractive.
At twice the centre-to-centre distance, gravity strength is... / One quarter / One half / Twice / Inverse square.
A satellite at altitude h above planet radius R uses r=... / R+h / h / R−h / r is measured from centre.
Two gravitationally interacting unequal masses exert forces... / Equal and opposite / Larger on smaller mass / Larger on larger mass / Newton's third law; accelerations differ.
@orbit
Gravity supplies radial acceleration in a circular orbit: GMm/r²=mv²/r, so v=√(GM/r). Using T=2πr/v gives T²=4π²r³/(GM). Satellites and occupants free-fall together, hence apparent weightlessness even in a substantial field.
For a higher circular orbit, speed is... / Lower / Higher / Unchanged / v varies as r^−½.
An astronaut feels weightless because... / Astronaut and craft fall together / Gravity is exactly zero / Mass is zero / Both share orbital acceleration.
At a larger circular radius about the same planet, period... / Increases / Decreases / Stays constant / T grows as r^(3/2).
@kepler
Equate gravitational and centripetal forces then substitute v=2πr/T to derive T²=4π²r³/(GM). For an ellipse use semi-major axis. The ratio depends on central mass, allowing its estimate from a linear plot.
For orbits around same mass plot T² against... / r³ / r / 1/r / Kepler's third law.
If orbital radius rises by factor 4, period rises by factor... / 8 / 4 / 16 / T∝r^(3/2).
The slope of T² versus r³ depends on... / Central mass / Orbiting body's mass only / Satellite colour / Slope is 4π²/(GM).
@satellite
Period, speed and altitude are connected by orbital dynamics. Geostationary orbit is circular, prograde and equatorial with the sidereal rotation period, making its ground position fixed. Low and polar orbits provide different coverage and revisit properties.
Which orbit is fixed over an Earth longitude? / Geostationary / Any polar orbit / Any 90-minute orbit / Equatorial prograde circular orbit with sidereal period.
A satellite with 24-hour period but inclined orbit is necessarily... / Geosynchronous approximately, not necessarily geostationary / Fixed above a single point / In low Earth orbit / Inclination shifts ground track.
Lower circular orbit generally has... / Shorter period / Longer period / Same period / Kepler relation.
@torque
Torque measures turning effect of force about a chosen point. Its magnitude equals force times perpendicular distance from pivot to line of action, or rFsinθ. Give clockwise and anticlockwise signs consistently before summing; force through pivot has zero torque.
?A perpendicular 30 N force acts 0.4 m from pivot. Find moment. / 12 / N m / τ=Fd⊥.
A force passes through pivot. Torque about pivot is... / Zero / Maximum / Equal to force / Perpendicular moment arm is zero.
For equal force and radius, which angle maximises torque? / 90° / 0° / 180° / sin90°=1.
@equilibrium
Static equilibrium requires zero resultant force AND zero resultant torque. A couple of equal opposite forces can create rotation while net force is zero. Select a pivot at an unknown reaction to remove its moment, solve torque balance, then solve force balance for remaining reactions.
A couple produces... / Zero net force and nonzero torque / No torque / Net force only / Separated opposite forces create moments in same sense.
?A 4 m light beam has 100 N load 1 m from left support. Find right reaction. / 25 / N / Taking moments at left: R×4=100×1.
If both force and torque sums are zero for an object at rest, it is... / In static equilibrium / Accelerating / Rotating faster / No translational or angular acceleration.
@stability
Stability depends on the vertical line through centre of mass relative to the support base. As it reaches the tipping edge, the restoring moment approaches zero. Lowering centre of mass or widening base increases tipping resistance; sliding is a separate friction condition.
Which change improves tipping resistance? / Lower centre of mass / Narrower base / Raising load / Centre-of-mass line stays inside wider base longer.
At impending tipping, pivot is... / Support edge / Always geometric centre / Top of object / Contact shifts to the edge.
If friction is insufficient, an object can... / Slide before tipping / Never move / Tip only / Compare separate sliding and tipping criteria.
@pendulum
For a small-angle ideal simple pendulum, T=2π√(L/g), so squaring yields T²=4π²L/g. Plot T² versus L, use line gradient to estimate g, and time multiple cycles to reduce timing uncertainty. Measure L from pivot to bob centre.
What should gradient of T² versus L equal? / 4π²/g / g/4π² / 2πg / Linear coefficient from squared formula.
If length quadruples, small-angle period... / Doubles / Quadruples / Halves / T∝√L.
Time 10 full oscillations in 20 s. Period is... / 2 s / 20 s / 0.5 s / Divide total time by oscillations.
@projectile
Neglecting drag, horizontal acceleration is zero while vertical acceleration is −g with up positive. Both components share time. Resolve launch velocity into u cosθ and u sinθ, solve vertical displacement for physical time, then find x and signed impact components.
For ideal projectile motion, horizontal velocity... / Is constant / Always increases / Is zero at apex / No horizontal force in the model.
?A projectile has horizontal velocity 8 m/s and flight time 3 s. Find horizontal displacement. / 24 / m / x=u_xt.
When landing is higher than launch, may the flat-ground time formula be used directly? / No / Yes always / Only if horizontal velocity is zero / Use actual vertical displacement.
@coulomb
Electrostatic force magnitude follows k|q1q2|/r²; directions are attractive for opposite signs and repulsive for like signs. Resolve forces as vectors for multiple charges. Like gravity, separation is centre-to-centre, and doubling separation reduces force to one quarter.
Doubling separation of two fixed charges changes force magnitude... / To one quarter / To one half / To twice / Inverse square.
A positive and negative charge exert forces that are... / Attractive, equal and opposite / Repulsive / Equal but same direction / Coulomb force and third law.
If both charge magnitudes double at fixed separation, force magnitude... / Quadruples / Doubles / Halves / Product of charges grows by four.
@efield
Electric field defines force per unit positive test charge. Its direction is independent of test charge; a negative charge experiences force opposite the field. Point-charge field magnitude follows k|Q|/r², while fields from several charges add as vectors.
?A +2 μC charge experiences 0.006 N. Find field magnitude. / 3000 / N/C / E=F/q=0.006/(2×10⁻⁶).
A negative test charge experiences force... / Opposite field / Along field / Always perpendicular / F=qE.
Field of isolated positive point charge points... / Radially outward / Radially inward / Tangentially / A positive test charge is repelled.
@potential
Electric potential is potential energy per unit charge, a scalar. ΔU=qΔV and electrostatic field work is −ΔU. A positive test charge naturally accelerates toward lower potential; a negative charge accelerates toward higher potential, reducing its potential energy.
?A +2 C charge crosses a +3 V change. Find ΔU. / 6 / J / ΔU=qΔV.
What is electric field work when ΔU=+8 J? / −8 J / +8 J / 0 J / W_field=−ΔU.
Electric potential differs from field because potential is... / Scalar / Vector / Always zero / Potential has no direction.
@plates
Large parallel plates produce approximately uniform field away from edges. At fixed potential difference E=V/d, and direction is from high to low potential. A fixed charge in the uniform field has constant force qE and constant acceleration when m is constant.
?A 12 V difference across 0.02 m. Find field magnitude. / 600 / V/m / E=V/d=600.
At constant voltage, doubling separation changes field... / Halves / Doubles / Unchanged / E=V/d.
Equipotential surfaces in uniform field are... / Perpendicular to field lines / Parallel to field lines / Random / No work occurs moving along an equipotential.
@electroacc
Electric force can transfer electrical potential energy to kinetic energy. For a charge accelerating through potential magnitude V, kinetic gain is |q|V; for a particle starting from rest nonrelativistically, speed follows √(2|q|V/m). At relativistic speeds use relativistic kinetic energy.
A singly charged particle accelerated through 250 V gains... / 250 eV / 250 C / 250 W / One eV is energy per elementary charge transported through 1 V.
Doubling accelerating voltage, nonrelativistic from rest, speed changes by... / √2 / 2 / 4 / v∝√V.
Which force can supply kinetic energy to a charged particle? / Electric force with a parallel velocity component / Pure magnetic force perpendicular to velocity / Normal force perpendicular to motion / Work needs force component along displacement.
@bfield
Conventional current produces a magnetic field around a wire; the right-hand grip thumb follows current and fingers curl in field direction. In a long solenoid loop fields combine into an approximately uniform internal field. Magnetic flux density B has units tesla.
Field lines around a straight current wire form... / Concentric circles / Radial rays / Parallel lines along wire / Right-hand grip.
Reverse current in a straight wire. Field direction... / Reverses / Remains same / Disappears always / Field follows conventional current.
Inside a long ideal solenoid away from ends, the field is... / Approximately uniform / Exactly zero / Radially outward / Contributions of turns reinforce.
@bcharge
Magnetic force is |q|vBsinθ, perpendicular to the instantaneous velocity and field. Use positive-charge right-hand rule then reverse for a negative charge. Since force is transverse, it changes velocity direction but does no work when only magnetic force acts.
If velocity is parallel to B, magnetic force is... / Zero / Maximum / qvB / sin0°=0.
A negative charge travelling like a positive charge in the same field experiences... / Opposite force direction / Same force direction / No force always / Charge sign reverses qv×B.
A magnetic field alone changes speed of a charged particle... / Not at all / Always increases it / Always decreases it / Force perpendicular to velocity does no work.
@bwire
A current-carrying wire experiences force F=BILsinθ, with θ between current and B. Individual charges experience the magnetic force and transfer it to the conductor. Reverse either current or magnetic field to reverse force; reversing both retains direction.
?B=0.4 T, I=3 A, L=0.5 m, perpendicular. Find force. / 0.6 / N / BIL=0.4×3×0.5.
A wire aligned parallel to B experiences... / Zero magnetic force / Maximum force / Force along current / sin0°=0.
Reverse both B and current directions. Force direction... / Stays the same / Reverses / Becomes undefined / Two sign changes cancel.
@bdata
For fixed perpendicular wire length and field, F=BLI. A graph of F versus I has slope BL in N/A, so dividing slope by active length estimates B. Control angle, assess uncertainty and check instrument zero before fitting.
Expected plot for determining BL is... / F versus I / F versus I² / I versus time / F=BLI.
?Gradient is 0.06 N/A and L=0.2 m. Find B. / 0.3 / T / B=gradient/L.
Nonzero intercept may indicate... / Sensor offset / Necessarily changing length / Correct field always zero / Examine calibration and uncertainties.
@deflect
In a perpendicular uniform magnetic field, qvB=mv²/r gives r=mv/(|q|B)=p/(|q|B). Particle speed stays constant for magnetic force alone; sign controls curvature direction. A component along B produces helical motion.
At fixed B and charge, doubling nonrelativistic momentum changes radius... / Doubles / Halves / Quadruples / r=p/(|q|B).
Two otherwise identical charges with opposite signs curve... / Oppositely / Same direction / Only one curves / Magnetic force direction reverses.
When velocity has a component parallel to B, path may be... / Helical / Necessarily straight / Necessarily stationary / Perpendicular component bends; parallel component continues.
@flux
Flux through a planar loop is Φ=BAcosθ, with θ measured between area normal and field. Flux linkage NΦ accounts for turns. Changing field magnitude, area or orientation changes flux; at fixed geometry a static field yields constant flux.
?B=0.5 T, area=0.2 m², field parallel to normal. Find flux. / 0.1 / Wb / BAcos0°=0.1.
When B lies in the plane of the loop, flux is... / Zero / Maximum / BA / Normal is perpendicular to B.
Which is flux linkage for N identical turns? / NΦ / Φ/N / N/Φ / Sum of fluxes through the turns.
@faraday
An emf is induced when magnetic flux linkage changes: average ε=−NΔΦ/Δt. Faster change produces larger magnitude, while sign is set by Lenz's law. Flux magnitude itself is not sufficient; a stationary constant-flux loop has zero induced emf.
?A 20-turn coil has flux change 0.03 Wb in 0.1 s. Find emf magnitude. / 6 / V / NΔΦ/Δt=20×0.03/0.1.
A stationary coil in a steady field with fixed orientation has... / Zero induced emf / Maximum induced emf / Increasing current always / Flux does not change.
What feature of a flux–time graph determines emf magnitude? / Absolute gradient times turns / Area / Vertical intercept / Faraday law is rate of change.
@lenz
Lenz's law opposes the change in flux, not automatically the original magnetic field. If the original flux increases, induced field opposes it; if flux decreases, induced field supports its previous direction. Use right-hand grip to determine current sense. This opposition is consistent with energy conservation.
A north pole approaches a coil. The near face becomes... / North, opposing approach / South, assisting approach / Always neutral / Induced field opposes increasing flux.
If inward flux decreases, induced field points... / Inward / Outward / Always perpendicular / It opposes the decrease by reinforcing original direction.
Why is external work required to keep a generator turning under load? / Induced torque opposes motion / Current supplies free energy / Gravity vanishes / Lenz's law ensures energy conservation.
@motional
Moving charges in a conductor experience magnetic force qvB in perpendicular geometry. Separation produces an electric field until qE balances magnetic force; E=ε/L gives ε=BLv. With a closed path current can then flow, causing an opposing force.
?B=0.4 T, L=0.5 m, v=3 m/s, mutually perpendicular. Find induced emf. / 0.6 / V / BLv=0.6 V.
A moving rod is open circuit. It can have... / Emf without steady circuit current / Current without emf / Neither under any condition / Charge separation gives a potential difference.
At fixed B and L, doubling speed changes emf... / Doubles / Halves / Quadruples / ε=BLv.
@induction
Induction transfers mechanical work into electrical energy, or induced currents into thermal energy. An induced force resists the change in flux. In an ideal rod-and-rails circuit, mechanical input Fv matches electrical dissipation I²R, so increasing electrical load can increase required pulling force.
What happens when a magnet moves over a conducting plate? / Eddy currents can oppose movement and heat plate / Electricity is generated without energy input / Gravity stops acting / Lenz's law and resistive losses.
?If pulling force 8 N maintains 2 m/s, find mechanical power. / 16 / W / P=Fv.
Generator with load generally requires more input torque because... / Induced magnetic effects oppose rotation / There is no emf / The coil becomes massless / Electrical output must be supplied with energy.
@motor
Opposite sides of a current loop experience opposing magnetic forces at different positions, creating torque. τ=NBIA sinθ uses angle between area normal and field. A split-ring commutator reverses current each half-turn to maintain the desired torque direction in a simple DC motor.
Torque is maximum when angle between coil normal and B is... / 90° / 0° / 180° / sinθ is maximum at 90°.
The split-ring commutator reverses... / Current each half-turn / Gravitational field / Coil area / Reversal sustains the torque direction.
Increasing the number of turns at fixed other quantities changes maximum torque... / Increases linearly / Decreases / Unchanged / τmax=NBIA.
@generator
A rotating coil's flux varies sinusoidally: Φ=BAcosωt when initially aligned. Differentiating gives emf ε=NBAωsinωt. Flux is maximum when instantaneous change is zero; emf peaks a quarter cycle later. Slip rings provide alternating output.
At maximum flux, induced emf is instantaneously... / Zero / Maximum / Infinite / The flux gradient is zero.
Doubling angular speed with other variables fixed changes peak emf... / Doubles / Halves / Unchanged / εmax=NBAω.
What do slip rings provide in a simple alternator? / Continuous connection producing AC / Current reversal to create DC / Mechanical energy without rotation / Each end of coil stays connected to its ring.
@transformer
Changing primary current produces changing core flux and secondary emf. If both windings link the same flux and losses are negligible, Vs/Vp=Ns/Np and VpIp=VsIs. A step-up increases voltage while reducing current for the same power.
?Primary 100 turns, secondary 300 turns, primary 12 V AC. Find secondary voltage. / 36 / V / Vs=VpNs/Np.
For an ideal step-up transformer current on secondary is... / Lower / Higher / Always equal / Equal power implies reciprocal current ratio.
Steady DC on primary after switch-on produces... / No sustained secondary emf / Constant stepped-up secondary emf / Alternating secondary voltage / Flux is no longer changing.
@frames
A reference frame specifies coordinate axes and synchronised clocks. Inertial frames move uniformly relative to each other and physical laws have the same form. Velocities can differ between observers without disagreement about local physical laws; low-speed Galilean addition is an approximation.
Which frame is approximately inertial? / Train moving straight at constant speed / Car accelerating hard / Rotating merry-go-round / No fictitious force is needed in ideal inertial frame.
Observers on a platform and moving train may disagree about... / Velocity of a passenger / Conservation of charge / The form of physical laws / Velocity depends on frame.
Special relativity assumes vacuum light speed is... / Same for inertial observers / Added classically to source speed / Zero for light source / Invariance of c.
@gamma
The Lorentz factor is γ=1/√(1−β²), where β=v/c. γ approaches 1 at low speed and increases without bound as v approaches c. It links coordinate measurements to proper intervals; keep the speed ratio dimensionless.
?At v=0.6c, calculate γ. / 1.25 / — / √(1−0.36)=0.8; 1/0.8=1.25.
At low everyday speed, γ is approximately... / 1 / 0 / Infinite / β² is tiny.
Which input belongs in γ formula? / v/c / v in m/s alone / c/v² / β is dimensionless.
@time
Proper time is the interval between two events occurring at the same place in a clock's rest frame. A moving frame measures Δt=γΔτ for those events. In a light clock, the motion-frame diagonal path is longer but light speed is unchanged, producing a larger interval.
?A proper interval is 4 s and γ=1.5. Find coordinate time. / 6 / s / Δt=γΔτ.
Proper time is measured by... / One clock present at both co-located events / Any two unrelated clocks / The fastest observed clock / Proper time is tied to event locations.
For a moving clock, coordinate interval between its ticks is... / Longer than proper interval / Shorter / Always equal / γ≥1.
@length
Proper length is the object's rest-frame separation of endpoints. Measuring a moving object's length requires measuring its endpoints simultaneously in the observer frame. The parallel dimension contracts by factor 1/γ; the transverse dimension does not change.
?A spacecraft proper length is 120 m and γ=1.5. Find observed parallel length. / 80 / m / L=L0/γ.
Which dimension contracts? / Parallel to relative motion / Perpendicular only / All dimensions equally / Lorentz contraction acts along motion.
A moving object’s endpoints must be recorded... / Simultaneously in observer frame / At arbitrary different times / Only in original rest frame / Otherwise distance includes motion.
@simult
Spatially separated events require a clock synchronisation convention to compare times. Events simultaneous in one inertial frame may be nonsimultaneous in another. Correct for signal travel times before assigning event coordinates; reception times alone do not establish simultaneity.
Two separated events simultaneous on Earth are necessarily simultaneous in a moving frame? / No / Yes / Only if clocks are broken / Lorentz transformation mixes position and time.
Which must be distinguished from emission time? / Signal reception time / Charge magnitude / Rest mass / Propagation takes time.
Two events at the same spacetime point occur... / At the same event in all inertial frames / At different places in every frame / At different event order always / A common event remains common.
@velocity
For collinear signed velocities, u=(u′+v)/(1+u′v/c²). This follows from Lorentz transformations of both distance and time; denominator prevents simple Galilean sums exceeding c for massive objects. Identify frame and signs before substituting.
A spaceship at 0.6c sends probe forward at 0.6c in ship frame. Earth velocity is... / About 0.882c / 1.2c / 0c / (0.6+0.6)/(1+0.36)=0.882.
A light pulse measured by inertial observers in vacuum travels... / c / c+v / c−v / Lorentz addition preserves c.
At ordinary speeds the denominator is approximately... / 1 / 0 / 2 always / u′v/c² is negligible.
@muon
Muons produced high in the atmosphere have short proper lifetimes. In Earth frame time dilation allows many to travel farther before decay; in muon frame atmospheric depth is length-contracted. The two descriptions predict the same events; decay remains probabilistic.
Why do more fast muons reach ground than classical prediction? / Dilated lifetime in Earth frame / Gravity stops decay / Muons become photons / Moving muons have longer coordinate mean lifetime.
In muon rest frame atmospheric depth is... / Contracted / Expanded / Unchanged along motion / Length contraction gives equivalent explanation.
Mean lifetime implies a muon... / Has probabilistic decay time / Always decays exactly at mean / Never decays earlier / Lifetime distribution is statistical.
@gps
Navigation estimates travel time of radio signals, so clock differences accumulate into ranging errors. Satellite motion produces special-relativistic time dilation, whereas higher gravitational potential contributes an opposing general-relativistic rate change. Actual systems correct both effects.
Why do precise satellite clocks need relativistic corrections? / Timing errors affect inferred range / Radio waves have no travel time / Satellites orbit without gravity / Position relies on light travel time.
Motion alone makes an orbiting clock run... / Slower in the selected Earth inertial coordinates / Faster due to special relativity / Exactly equal / Special-relativistic time dilation.
A satellite clock higher in gravitational potential has which general-relativistic tendency relative to surface? / Runs faster / Runs slower / No difference / Gravitational time dilation is distinct from velocity effects.
@massenergy
Rest energy is mc²; a moving particle has total energy γmc² and kinetic energy (γ−1)mc². At small β, this tends to ½mv². In particle reactions, total energy and momentum must be conserved; changed total rest mass can appear as kinetic energy or radiation.
Which equals relativistic kinetic energy? / (γ−1)mc² / γmc² / mc² always / Subtract rest from total energy.
At rest, total energy equals... / mc² / Zero / ½mc² / Rest energy persists when kinetic energy is zero.
A decrease in system rest mass can correspond to... / Energy released / Destruction of total energy / Change in charge alone / Mass-energy accounts for energy balance.
@photon
Individual photons carry E=hf=hc/λ. At fixed frequency increasing intensity increases photon arrival rate, not each photon's energy. A shorter wavelength has higher frequency for light in vacuum and therefore greater photon energy.
If photon frequency doubles, energy... / Doubles / Halves / Quadruples / E=hf.
At fixed frequency, stronger light intensity means... / More photons per second per area / Greater energy per photon / Lower photon energy / Intensity depends on energy delivery rate.
Which wavelength gives larger photon energy? / 400 nm / 800 nm / Same for both / E=hc/λ.
@photo
Einstein’s model treats light energy as individual photons. The work function φ is minimum energy to remove an electron; any excess gives maximum kinetic energy hf−φ. The threshold frequency is φ/h. Higher intensity above threshold increases count rate, while frequency controls energy.
Increasing intensity below threshold frequency gives... / No ordinary single-photon emission / Higher kinetic energy / Always increased photoelectron current / Individual photons lack required energy.
?Photon energy 5 eV and work function 2 eV. Maximum photoelectron kinetic energy? / 3 / eV / Kmax=hf−φ.
Increasing frequency at fixed material above threshold changes stopping potential... / Increases / Decreases / Unchanged / eVs=hf−φ.
@photograph
The linear relation Kmax=hf−φ has slope h if plotted in joules versus frequency. In stopping-potential volts versus frequency, slope is h/e. The horizontal intercept gives threshold frequency; fit only emission data and check instrument offsets.
What does gradient of Kmax in joules versus f represent? / Planck constant h / Work function φ / Threshold frequency / K=hf−φ.
Stopping potential versus frequency has slope... / h/e / h×e / φ/e / Divide photoelectric equation by e.
Horizontal intercept represents... / Threshold frequency / Maximum intensity / Electron mass / When K=0, f=φ/h.
@planck
To estimate h from photoelectric data, fit stopping potential against illumination frequency. Equation Vs=(h/e)f−φ/e predicts gradient h/e, so h=e×gradient. Use several values above threshold and assess calibration, uncertainty and systematic error rather than one reading.
For a stopping-voltage versus frequency plot, h is... / Elementary charge × gradient / Gradient divided by frequency / Vertical intercept / Gradient=h/e.
Which data should be fitted to the linear photoelectric relation? / Above-threshold emission points / All no-emission points as V=0 / Only the lowest point / No-emission cases do not follow the measured stopping-potential line.
Why use repeated measurements? / Estimate random scatter and improve precision / Guarantee no bias / Replace need for control variables / Repeats do not remove systematic offsets.
@blackbody
An ideal blackbody absorbs incident radiation and emits a continuous thermal spectrum. Increasing temperature shifts its peak toward shorter wavelength and raises total emitted energy. Quantised energy exchanges resolved the high-frequency failure of classical theory.
Heating a blackbody shifts peak toward... / Shorter wavelength / Longer wavelength / Unchanged wavelength / Wien's displacement law.
Blackbody emission is... / Continuous thermal spectrum / Only discrete atomic lines / No radiation / Thermal emitters have broad spectra.
Planck introduced which energy exchange assumption? / Discrete multiples of hf / Continuous arbitrarily divided oscillator energy only / Photon energy independent of frequency / Quantisation accounts for measured spectrum.
@spectra
Atomic energy levels are discrete. An emission photon has energy Eupper−Elower, while absorption requires matching transition energy. Photon energy is positive even when bound levels are negative. Spectra identify differences and characteristic transitions.
?An electron drops from −2 eV to −5 eV. Find photon energy. / 3 / eV / Eupper−Elower=−2−(−5)=3.
Larger energy separation produces emitted light of... / Higher frequency / Lower frequency / Same frequency / E=hf.
A line absorption spectrum shows... / Missing specific wavelengths / Every wavelength absent / Continuous emission only / Atoms absorb matching photon energies.
@debroglie
Matter exhibits wave behaviour with wavelength λ=h/p. Higher momentum means shorter wavelength; for nonrelativistic particles p=mv. Electron diffraction is pronounced when wavelength is comparable to lattice spacing. Local impacts remain particle-like.
If momentum doubles, de Broglie wavelength... / Halves / Doubles / Quadruples / λ=h/p.
Which observation supports matter-wave behaviour? / Electron diffraction / Constant mass alone / Chemical colour alone / Interference pattern reveals wave behaviour.
A massive slow particle's total energy is necessarily given by hc/λ? / No / Yes / Only at rest / hc/λ applies to photons, not massive particles' total energy.
@dual
Quantum objects can produce localised detections and statistical interference patterns. A wave model explains diffraction and interference; quantised interactions explain discrete energy exchange. Evidence is the measured pattern or energy transfer, not a claim that the object is literally a classical wave and ball simultaneously.
Electron diffraction demonstrates... / Wave-like behaviour / No momentum / Absence of electrons / Interference requires wave-like amplitudes.
Photoelectric threshold supports... / Quantised energy exchange / Continuous arbitrary energy transfer by intensity alone / No energy conservation / Photon energy depends on frequency.
One electron impact on a detector is... / Localised / A water wave across every pixel / Necessarily spread equally / Individual detections are discrete.
@cyclotron
Alternating electric fields accelerate charges across a gap; a magnetic field bends their path without doing work. For nonrelativistic particles equate qvB=mv²/r to obtain period 2πm/(|q|B), independent of radius. Relativistic effects change timing.
Which field increases particle kinetic energy in a cyclotron? / Electric field at gap / Magnetic field alone / Gravitational field only / Magnetic force is perpendicular to velocity.
In ideal nonrelativistic cyclotron, frequency at fixed q,m,B is... / Independent of radius / Proportional to radius / Inversely proportional to speed / f=|q|B/(2πm).
As speed rises at fixed B in nonrelativistic motion, orbit radius... / Increases / Decreases / Unchanged / r=mv/(|q|B).
@synch
In a synchrotron, accelerating radiofrequency electric fields increase particle energy. Magnet settings are adjusted to keep higher-momentum charged particles on the designed path. Accelerated charges can emit synchrotron radiation; the input energy supplies radiation and particle energy.
What provides energy gain in synchrotron? / Radiofrequency electric fields / Bending magnet alone / No energy input / Electric fields do work.
To maintain fixed radius as momentum rises at fixed charge, B must... / Increase / Decrease / Stay zero / r=p/(|q|B).
Synchrotron radiation arises from... / Accelerated charged particles / Stationary uncharged masses only / Constant temperature alone / Curved trajectories imply acceleration.
@redshift
Measure several known spectral lines and compare observed wavelengths with rest wavelengths. Fractional redshift is z=(λobs−λrest)/λrest. For nearby galaxies at small z, recession speed approximates cz; large cosmological redshifts require an expansion model.
?A rest line at 500 nm is observed at 550 nm. Find redshift. / 0.1 / — / (550−500)/500=0.1.
Positive redshift means observed wavelength is... / Longer / Shorter / Equal / Wavelength shifted to red.
When is v≈cz most appropriate? / Low redshift / Every arbitrarily large redshift / Only zero distance / High-redshift interpretation requires cosmological model.
@hubble
For nearby galaxies the Hubble–Lemaître relation v≈H₀d is evidence for expansion. A straight-line plot of recession speed in km/s versus distance in Mpc has gradient in km/s/Mpc. Peculiar motions and distance uncertainty cause scatter; cosmic expansion has no privileged centre within space.
?For H₀=70 km/s/Mpc and d=20 Mpc, estimate recession speed. / 1400 / km/s / v=H₀d.
Gradient of v versus distance in the nearby-galaxy model represents... / Hubble constant / Galaxy mass / Speed of light / Linear coefficient H₀.
Individual galaxies may scatter about relation because of... / Peculiar velocities and measurement uncertainty / Absence of redshift effects / Necessarily bad physics / Interpret residuals rather than force every point.
@bigbang
The hot early universe expanded and cooled. The redshift-distance relationship, cosmic microwave background and observed light-element abundances independently support the model. Expansion pertains to space between sufficiently separated comoving galaxies, not a blast from one position in pre-existing space.
Which is independent evidence for hot early universe? / Cosmic microwave background / Solar eclipse alone / Ocean tides / Relic thermal radiation supports hot dense early conditions.
Cosmological expansion is best described as... / Expansion of space on large scales / Explosion from one central point in space / All galaxies orbiting Earth / No privileged central location.
Which evidence complements galaxy recession and CMB? / Light-element abundances / Car speed measurements / Atmospheric weather / Primordial nucleosynthesis predicts light-element proportions.
`);
})();
