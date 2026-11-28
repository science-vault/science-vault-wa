/* Year 11 Physics reading chapters for the 2027 WA ATAR syllabus. */
(function () {
'use strict';
const {esc, svg, line, arrow, text} = window.PhysicsScenarioCourse.helpers;
const scsa = 'https://senior-secondary.scsa.wa.edu.au/__data/assets/pdf_file/0008/1263626/Physics_ATAR-Year-11-Syllabus-for-teaching-from-2027.PDF';
// [Key idea, explanation, worked problem, worked solution, misconception check, reading]
const entries = {
'foundations': [
 'Measurements are meaningful only when their units and uncertainty are stated.',
 'Separate random variation, which produces scatter, from systematic bias, which shifts a set of readings. Repetition helps estimate scatter but a zero offset persists until corrected. For sums and differences, add absolute uncertainties. For products and quotients, add fractional or percentage uncertainties for a conservative estimate. On graphs, put the independent variable on the horizontal axis, show uncertainty bars and interpret the units of the gradient and intercept.',
 'A cart travels (1.20 ± 0.01) m in (0.60 ± 0.02) s. Calculate its average speed and estimate the uncertainty.',
 'Speed = 1.20 ÷ 0.60 = 2.00 m/s. Percentage uncertainty ≈ 0.83% + 3.33% = 4.17%, giving about (2.00 ± 0.08) m/s.',
 'A tight cluster of measurements can still be inaccurate if the instrument has a consistent offset.', 'foundations'],
'vectors': [
 'A vector has magnitude and direction. A scalar has magnitude only.',
 'Choose axes and resolve each vector before adding. If the angle is measured from the positive x-axis, use Aₓ = A cos θ and Aᵧ = A sin θ. Keep the signs of components. To subtract a vector, add its negative. After adding components, use Pythagoras for the magnitude and check the quadrant before reporting a direction.',
 'A displacement is 12 m east followed by 5 m north. Find the resultant.',
 'The components are (+12, +5) m. Magnitude = √(12² + 5²) = 13 m. Direction = tan⁻¹(5/12) = 22.6° north of east.',
 'Reversing one component changes the direction even if the magnitude stays the same.', 'motion'],
'motion-graphs': [
 'The gradient of a velocity–time graph is acceleration. Its signed area is displacement.',
 'Read direction from the sign of velocity. A change from positive to negative velocity indicates reversal. A horizontal line at nonzero velocity shows steady motion. On a displacement–time graph, the gradient gives velocity. On an acceleration–time graph, signed area gives change in velocity. For a curved graph, draw a tangent to estimate the gradient at one instant.',
 'A cyclist accelerates from 0 to +8 m/s in 4 s, rides at +8 m/s for 6 s, then brakes uniformly to rest in 2 s. Find displacement and the acceleration while braking.',
 'The areas are +16 m, +48 m and +8 m, totalling +72 m. Braking acceleration = (0 − 8) ÷ 2 = −4.0 m/s².',
 'The sign of acceleration alone does not tell you whether an object is speeding up. Compare it with the sign of velocity.', 'motion'],
'kinematics': [
 'The constant-acceleration equations describe how velocity and position change on one axis.',
 'Choose a positive direction and list initial velocity, final velocity, acceleration, displacement and elapsed time with signs. Select an equation containing the target and the quantities you know. For near-Earth free fall, take a = −9.8 m/s² if up is positive and ignore air resistance when the model requires it. Split motion into intervals when acceleration changes.',
 'A ball is thrown vertically upwards at 14 m/s. Find the time and displacement to its highest point.',
 'At the top v = 0. Time = (0 − 14)/(−9.8) = 1.43 s. From v² = u² + 2as, height = 10.0 m above launch.',
 'The velocity is zero for an instant at the top. Gravity still accelerates the ball downwards.', 'motion'],
'newton': [
 'The net external force on an object determines its acceleration.',
 'Choose the object before drawing a free-body diagram. Show only forces acting on it, such as weight, normal force, friction or tension. Resolve components along useful axes and apply ΣF = ma on each axis. Newton’s third-law pairs are equal and opposite forces on different objects. An object can move at constant velocity with several forces acting, provided their vector sum is zero.',
 'A 6.0 kg trolley is pulled right by 30 N while friction is 12 N left. Find the acceleration.',
 'Choose right as positive. Net force = +30 − 12 = +18 N, so a = 18/6.0 = 3.0 m/s² right.',
 'Weight and normal force can balance on one object, but they cannot form a third-law pair.', 'forces'],
'friction-slopes': [
 'Resolve weight parallel and perpendicular to a slope before applying Newton’s second law.',
 'For incline angle θ, weight has components mg sin θ down the slope and mg cos θ into the slope. The normal force equals mg cos θ when there is no perpendicular acceleration or additional perpendicular force. Static friction adjusts up to μₛN. Kinetic friction has magnitude μₖN in the basic model and opposes sliding.',
 'A 5.0 kg crate slides down a 30° incline with μₖ = 0.20. Find its acceleration.',
 'N = 5.0 × 9.8 × cos 30° = 42.4 N. Friction = 8.49 N up the slope. Net force down the slope = 24.5 − 8.49 = 16.0 N, giving 3.20 m/s².',
 'Friction follows the direction of relative motion or impending relative motion. It does not always point uphill.', 'forces'],
'momentum-impulse': [
 'Impulse is the change in momentum, including its direction.',
 'Momentum is p = mv. For a force acting over an interval, impulse is the signed area on a force–time graph. Use Faverage Δt for the same area. If an object rebounds, initial and final velocities point in opposite directions and must have opposite signs. Increasing stopping time reduces the average force for the same momentum change.',
 'A 0.15 kg ball travels right at 12 m/s and rebounds left at 8.0 m/s. Contact lasts 0.025 s.',
 'Choose right as positive. Δp = 0.15(−8.0 − 12) = −3.0 N·s. Average force = −3.0/0.025 = −120 N, or 120 N left.',
 'Subtracting the two speeds misses the change of direction. Airbags and crumple zones increase the stopping interval.', 'momentum'],
'collisions': [
 'Total momentum is conserved when the net external impulse on the system is negligible.',
 'Set the system boundary around both objects and choose one positive direction. Add signed momenta before and after the interaction. In an elastic collision the total kinetic energy is also conserved. If objects stick together, use their combined mass for the common final velocity. Mechanical energy can leave the kinetic store through heating, sound and deformation.',
 'A 2.0 kg cart moving at +3.0 m/s sticks to a stationary 1.0 kg cart. Find final velocity and the change in total kinetic energy.',
 'Initial momentum = +6.0 kg·m/s. Final velocity = 6.0/3.0 = +2.0 m/s. Kinetic energy falls from 9.0 J to 6.0 J, a decrease of 3.0 J.',
 'A drop in kinetic energy does not mean momentum or total energy has disappeared.', 'momentum'],
'work-energy-power': [
 'Work transfers energy. Power measures how quickly energy is transferred.',
 'For a constant force parallel to displacement use W = Fs. More generally use the component along the displacement. Net work changes kinetic energy. Use ΔEₚ = mgΔh for gravitational potential energy near Earth and Eₖ = ½mv². Account for thermal energy when friction acts. Power is energy transferred divided by elapsed time.',
 'A hoist raises a 20 kg load by 4.0 m at constant speed in 5.0 s. Find useful work and average useful power.',
 'The load gains mgΔh = 20 × 9.8 × 4.0 = 784 J. Average useful power = 784/5.0 = 157 W, about 160 W to two significant figures.',
 'Equal work can be done at different rates. A higher power rating does not by itself imply higher energy efficiency.', 'energy'],
'heat-temperature': [
 'Temperature, internal energy and energy transferred by heating describe different quantities.',
 'In the kinetic model, particles are in motion. Internal energy includes microscopic kinetic energy and potential energy associated with interactions and separation. Temperature is linked to average translational kinetic energy. Energy transfers spontaneously from hotter to cooler bodies until their temperatures are equal. Kelvin and Celsius intervals have the same size even though their origins differ.',
 'Two insulated containers hold 0.20 kg and 1.0 kg of water at 40 °C. Which has more internal energy relative to the same reference state?',
 'The 1.0 kg sample has more internal energy because it has more particles at the same temperature. If the two samples are put into thermal contact, their initial equal temperatures mean no net transfer by heating.',
 'Heat describes energy transferred because of a temperature difference. It is not a store inside an object.', 'thermal'],
'specific-latent': [
 'Energy can raise temperature or change state.',
 'Use Q = mcΔT when the sample stays in one phase and Q = mL for a complete phase change. During an ideal phase change of a pure substance at fixed pressure, temperature stays constant while energy changes particle interactions. For a process that crosses a phase boundary, calculate each stage separately and add the energies.',
 'How much energy melts 0.10 kg of ice at 0 °C and warms the resulting water to 20 °C? Use Lf = 334 kJ/kg and c = 4.18 kJ/(kg·K).',
 'Melting requires 33.4 kJ. Warming requires 0.10 × 4.18 × 20 = 8.36 kJ. Total = 41.76 kJ, about 42 kJ.',
 'A flat region of a heating curve can involve continuous energy input even though the thermometer reading stays constant.', 'thermal'],
'transfer-calorimetry': [
 'In an ideally insulated calorimeter, energy lost by warmer material equals energy gained by cooler material.',
 'Conduction transfers energy through particle interactions. Convection transfers energy by bulk motion of a fluid. Radiation can transfer energy through a vacuum. A refrigerator uses electrical work to move energy from a colder space to warmer surroundings. In a mixing problem, the equilibrium temperature is shared and the calorimeter can also absorb energy.',
 'Mix 0.20 kg of water at 60 °C with 0.30 kg at 20 °C. Ignore heat transfer to the container and surroundings.',
 'Because both samples are water, c cancels. Set 0.20(60 − T) = 0.30(T − 20). Solving gives T = 36 °C.',
 'The final temperature is closer to the starting temperature of the larger sample because its heat capacity is greater.', 'thermal'],
'wave-foundations': [
 'A mechanical wave transfers energy through a medium as particles oscillate.',
 'For a transverse wave, oscillation is perpendicular to propagation. For a longitudinal wave it is parallel, producing compressions and rarefactions. A displacement–distance graph is a snapshot, so use it to find wavelength. A displacement–time graph follows a point, so use it to find period. In both cases amplitude is measured from equilibrium.',
 'A wave has wavelength 0.75 m and period 0.20 s. Find frequency and speed.',
 'f = 1/T = 5.0 Hz. v = fλ = 3.75 m/s, or 3.8 m/s to two significant figures.',
 'A crest can travel a long distance even though each particle oscillates about its own equilibrium position.', 'waves'],
'wave-behaviour': [
 'Reflection returns a wave from a boundary. Refraction occurs when a wave changes speed across a boundary.',
 'Frequency is set by the source and stays the same across a stationary boundary. A lower speed therefore gives a shorter wavelength. At oblique incidence, a wave slowing down bends towards the normal. A reflected pulse can return as an echo. Seismic signals allow scientists to infer underground structures by comparing arrival times and changes in direction.',
 'An echo returns 0.120 s after a short sound pulse. Take sound speed as 343 m/s. Find the distance to the reflecting surface.',
 'Sound travels to the surface and back. One-way distance = vt/2 = 343 × 0.120/2 = 20.6 m.',
 'Using vt without dividing by two gives the total path length of the echo.', 'sound'],
'wave-interference': [
 'Superposition adds wave displacements at the same position and time.',
 'For two coherent sources in phase, path differences mλ give constructive interference and (m + ½)λ give destructive interference, with integer m. Equal amplitudes are needed for complete cancellation. Close frequencies produce beats as the phase relationship repeatedly shifts between reinforcement and cancellation. Beat frequency is the absolute frequency difference.',
 'Two coherent in-phase speakers produce 0.80 m wavelength sound. At one point the path difference is 1.20 m. Separately, two tuning forks have frequencies 438 Hz and 443 Hz.',
 '1.20/0.80 = 1.5, a half-integer, so interference is destructive for the speaker example. The fork beat frequency is |443 − 438| = 5 Hz.',
 'The beat frequency is the rate of the loudness variation. It is much lower than the frequencies of the individual tones.', 'sound'],
'standing-waves': [
 'Standing waves form when counter-propagating waves superpose under the right boundary conditions.',
 'Nodes have zero displacement and antinodes have maximum amplitude. A fixed string end is a displacement node. For air displacement, an open pipe end is an antinode and a closed end a node. Strings fixed at both ends and pipes open at both ends have λ = 2L/n. One-end-closed pipes have λ = 4L/n for odd n. Driving near a natural frequency transfers energy efficiently, producing resonance.',
 'A 0.85 m pipe closed at one end contains air in which sound travels at 340 m/s. Find the first two allowed frequencies.',
 'Fundamental wavelength = 4L = 3.40 m, giving 100 Hz. The next allowed harmonic is n = 3, giving 300 Hz.',
 'Use the boundary conditions before choosing the harmonic number. A one-end-closed pipe has no second harmonic in the ideal model.', 'sound'],
'nuclear-structure': [
 'An atom’s nucleus contains protons and neutrons, and its proton number determines the element.',
 'Mass number A counts protons plus neutrons. Isotopes have the same proton number Z and different neutron counts. The short-range strong interaction binds nearby nucleons and competes with electrostatic repulsion between protons. A proton has quark composition uud and a neutron udd. Beta minus changes a neutron into a proton and beta plus changes a proton into a neutron through the weak interaction.',
 'Find the particles in a neutral carbon-14 atom. Explain how it differs from neutral carbon-12.',
 'Carbon has Z = 6, so both have six protons and six electrons. Carbon-14 has 14 − 6 = 8 neutrons and carbon-12 has 6.',
 'Changing the neutron number changes the isotope. Changing the proton number changes the element.', 'nuclear'],
'nuclear-equations-half-life': [
 'Balance nuclear equations by tracking nucleon number and electric charge.',
 'Alpha emission lowers A by 4 and Z by 2. In beta minus, Z rises by 1 and an electron and antineutrino are emitted. In beta plus, Z falls by 1 and a positron and neutrino are emitted. Gamma emission removes energy without changing A or Z. Half-life describes an ensemble: N = N₀(½)ⁿ, where n is elapsed time divided by half-life. Individual decay times are unpredictable.',
 'A radionuclide has a 6 h half-life. What activity remains after 18 h from an initial activity of 640 Bq?',
 '18 h is three half-lives. Remaining activity = 640 × (½)³ = 80 Bq. One becquerel means one decay per second.',
 'A constant half-life means a constant fraction decays per interval. The number decaying therefore falls as the sample is depleted.', 'nuclear'],
'radiation-dose': [
 'Absorbed dose is energy deposited per kilogram. Dose equivalent accounts for the type of radiation.',
 'Alpha particles are strongly ionising and have relatively low penetration. Beta particles are intermediate. Gamma photons generally penetrate farther. Exposure depends on source, path and whether material is inside or outside the body. Absorbed dose D = E/m is measured in gray. For the syllabus model, multiply by the given quality factor to find dose equivalent in sievert. In medicine, diagnostic tracers and targeted treatments exploit different radiation properties.',
 'A tissue sample absorbs 2.0 × 10⁻⁴ J in 0.50 kg. Calculate absorbed dose and dose equivalent for quality factor 5.',
 'D = 4.0 × 10⁻⁴ Gy. Dose equivalent = 5D = 2.0 × 10⁻³ Sv.',
 'Activity in Bq is a decay rate. It does not tell you the absorbed dose without information about energy deposition.', 'nuclear'],
'nuclear-energy': [
 'Mass differences account for energy changes in nuclear reactions.',
 'The mass defect is the mass of separated nucleons minus the mass of the nucleus. Binding energy is Δmc². For a reaction, compare total initial and final masses using a consistent mass convention. Fission splits a heavy nucleus and fusion joins light nuclei. In both cases energy can be released when products have greater binding energy per nucleon. Stellar nuclear processes form many of the elements around us. Reactor designs use monitoring, cooling and shielding, and radioactive waste management relies on decay behaviour.',
 'A nuclear reaction reduces total mass by 3.0 × 10⁻²⁹ kg. Estimate the released energy.',
 'E = Δmc² = (3.0 × 10⁻²⁹)(3.00 × 10⁸)² = 2.7 × 10⁻¹² J.',
 'The mass defect used in a calculation must correspond to the complete reaction or nucleus being considered.', 'nuclear'],
'charge-current-voltage': [
 'Current is the rate of charge flow. Potential difference is the energy transferred per unit charge.',
 'Use I = ΔQ/Δt and ΔV = ΔE/Q. Conventional current is the direction positive charge would move and is opposite electron drift in a metal. In a simple steady circuit charge is conserved, so a lamp transfers electrical energy without consuming charge. Ammeters go in series and voltmeters go across the component.',
 'A charge of 18 C passes through a lamp in 6.0 s while the potential difference is 4.0 V.',
 'Current = 18/6.0 = 3.0 A. Energy transferred in the lamp = 4.0 × 18 = 72 J.',
 'Voltage is measured between two points. It measures energy transferred per coulomb, not the charge per second.', 'circuits'],
'resistance-energy-power': [
 'Resistance relates potential difference and current. Power measures the rate of electrical energy transfer.',
 'Use R = V/I at a given operating point. At constant temperature, an ohmic resistor gives a straight line through the origin on a V–I graph. A filament warms as current rises, changing its resistance. Use P = IV and E = PΔt. For a resistor, combining with V = IR gives P = I²R or P = V²/R.',
 'A 12 Ω resistor has 6.0 V across it for 40 s. Find current, power and energy.',
 'I = 6.0/12 = 0.50 A. P = IV = 3.0 W. E = 3.0 × 40 = 120 J.',
 'Check which quantity is held fixed before comparing power across different resistors.', 'circuits'],
'series-parallel-circuits': [
 'Current is shared at junctions and potential differences add around loops.',
 'In series, components have the same current and Rtotal = R₁ + R₂ + …. In parallel, branches share the same potential difference and 1/Rtotal = 1/R₁ + 1/R₂ + …. Apply conservation of charge at junctions and conservation of energy around loops. A parallel equivalent resistance is smaller than the smallest branch resistance.',
 'A 6.0 Ω resistor and a 3.0 Ω resistor in parallel are connected to an ideal 6.0 V supply.',
 'Branch currents are 1.0 A and 2.0 A. Total current = 3.0 A. Equivalent resistance = 6.0/3.0 = 2.0 Ω.',
 'The current divides equally only when the branch resistances are equal.', 'circuits'],
'components-ac-safety': [
 'Component behaviour depends on voltage, current direction and physical conditions.',
 'A diode conducts readily when forward biased above its operating region and blocks most reverse current. A thermistor changes resistance with temperature, and a light-dependent resistor changes with illumination. DC has a fixed direction, while AC repeatedly reverses direction. Fuses and circuit breakers interrupt overcurrent. An RCD detects an imbalance between outgoing and returning currents. Earthing and double insulation reduce exposure to dangerous touch voltages.',
 'A device draws 2.2 A through the active conductor, but only 2.0 A returns through neutral. What does the difference indicate?',
 'The 0.2 A difference indicates current is returning by another path. An RCD is designed to detect imbalance and disconnect the affected circuit.',
 'An overcurrent device and an RCD respond to different faults. Classroom investigation examples use low-voltage circuits.', 'circuits']
};

const examples = {
'foundations': [
 ['Check a gradient against a model', 'A force–acceleration graph uses acceleration on the x-axis. The best-fit line goes through (1.0 m/s², 2.4 N) and (3.0 m/s², 6.4 N). Find and interpret the gradient and intercept.', 'Use two points on the fitted line and calculate rise over run.', 'Gradient = (6.4 − 2.4)/(3.0 − 1.0) = 2.0 N/(m/s²) = 2.0 kg. Substitute into F = ma + b to get b = 2.4 − 2.0 × 1.0 = 0.4 N.', 'The gradient represents mass. The intercept could represent a force offset or friction depending on how force was measured. Check the apparatus before deciding.'],
 ['Identify and improve a measurement', 'Repeated times are 1.28 s, 1.32 s and 1.30 s. Estimate the repeatability and suggest how to reduce timing error.', 'Use the mean for a central estimate and half the range for a simple estimate of repeatability.', 'Mean = (1.28 + 1.32 + 1.30)/3 = 1.30 s. Half range = (1.32 − 1.28)/2 = 0.02 s. Report (1.30 ± 0.02) s based on the repeats.', 'Use light gates to reduce reaction-time effects. Half the range alone cannot reveal a systematic offset.']],
'vectors': [
 ['Add two oblique forces', 'A 10.0 N force acts 30° north of east and a 6.0 N force acts west. Find the net force.', 'Set east and north as positive. Resolve the 10 N force before adding the vectors.', 'Fₓ = 10.0 cos 30° − 6.0 = 2.66 N. Fᵧ = 10.0 sin 30° = 5.00 N. Magnitude = √(2.66² + 5.00²) = 5.66 N. Direction = tan⁻¹(5.00/2.66) = 62.0° north of east.', 'Both components are positive, so the result points northeast.'],
 ['Find the force for equilibrium', 'Two cables exert 90 N north and 120 N east. What third force produces equilibrium?', 'First calculate the resultant of the two known forces. The balancing force is the negative of that resultant.', 'Magnitude = √(90² + 120²) = 150 N. The angle to the east–west axis = tan⁻¹(90/120) = 36.9°. The balancing components are 120 N west and 90 N south.', 'Report 150 N at 36.9° south of west. Adding all three components gives zero on each axis.']],
'motion-graphs': [
 ['Find distance after a reversal', 'Velocity falls linearly from +4.0 m/s to −2.0 m/s over 6.0 s. Find acceleration, displacement and distance.', 'Use the gradient for acceleration. Split the area at the time where the line crosses v = 0.', 'a = (−2.0 − 4.0)/6.0 = −1.0 m/s². Zero occurs at 4.0 s. Positive area = ½(4.0)(4.0) = +8.0 m. Negative area = −½(2.0)(2.0) = −2.0 m.', 'Displacement = +6.0 m and distance = 10.0 m. Both answers use the same graph, but distance adds the magnitudes of the two areas.'],
 ['Link acceleration to velocity', 'A trolley has initial velocity −2.0 m/s. Its constant acceleration is +1.5 m/s² for 4.0 s. Sketch the velocity–time graph and find displacement.', 'Find the change in velocity from the area under the acceleration graph. Then use the new velocity as the second endpoint.', 'Δv = +1.5 × 4.0 = +6.0 m/s. The velocity graph is a straight line from (0, −2.0) to (4.0, +4.0). The signed trapezoid area is (−2.0 + 4.0)/2 × 4.0 = +4.0 m.', 'It reverses at t = 2.0/1.5 = 1.33 s. Net motion is in the positive direction even though it starts negative.']],
'kinematics': [
 ['Solve for stopping distance', 'An e-bike travels at 12.0 m/s before braking uniformly at −3.0 m/s². Find braking time and distance.', 'With forward positive, set final velocity to zero. Use v = u + at for time and v² = u² + 2as for distance.', 't = (0 − 12.0)/(−3.0) = 4.0 s. s = (0² − 12.0²)/(2 × −3.0) = 24 m.', 'Average velocity is 6.0 m/s. Multiplying by 4.0 s independently gives 24 m. Reaction distance is outside this braking interval.'],
 ['Use a consistent sign convention', 'A ball is tossed vertically upwards at 14.7 m/s. Ignore air resistance and use g = 9.8 m/s². Find time and height at the top.', 'Take up as positive. At the top, v = 0 and a = −9.8 m/s².', 't = (0 − 14.7)/(−9.8) = 1.50 s. s = 14.7(1.50) + ½(−9.8)(1.50)² = 11.025 m ≈ 11.0 m.', 'The velocity is momentarily zero. Gravity still acts downwards at the top.']],
'newton': [
 ['Use the vertical force balance', 'A person of mass 65 kg stands on a scale in a lift accelerating upwards at 1.2 m/s². Find the normal force.', 'Draw the person with upward normal force N and downward weight mg. Choose up as positive.', 'N − mg = ma, so N = m(g + a) = 65(9.8 + 1.2) = 715 N, or about 7.2 × 10² N.', 'The scale reads more than the 637 N weight because the net force is upward. The person’s weight remains 637 N.'],
 ['Find the interaction force between carts', 'A horizontal 18 N force pushes a 2.0 kg cart against a 4.0 kg cart on a frictionless track. Find the contact force.', 'Use both carts as one system for acceleration. Then isolate the 4.0 kg cart to find the only horizontal force on it.', 'a = 18/(2.0 + 4.0) = 3.0 m/s². Contact force on the 4.0 kg cart = 4.0 × 3.0 = 12 N forward.', 'The 4.0 kg cart pushes back on the 2.0 kg cart with 12 N. Its net force is 18 − 12 = 6 N, matching 2.0 × 3.0.']],
'friction-slopes': [
 ['Check whether a box moves', 'A 5.0 kg box rests on a 20° slope with μₛ = 0.40. Does it slide?', 'Calculate the downhill component of weight and compare it with the maximum static friction.', 'N = 5.0 × 9.8 cos 20° = 46.0 N. Downhill weight = 5.0 × 9.8 sin 20° = 16.8 N. Maximum static friction = 0.40 × 46.0 = 18.4 N.', 'The box stays at rest. Static friction is 16.8 N uphill because that is the amount required for balance.'],
 ['Find acceleration down a slope', 'A 5.0 kg box already slides down a 30° ramp. The coefficient of kinetic friction is 0.20. Find its acceleration.', 'Choose downhill positive. Along the slope the weight component is downhill and kinetic friction is uphill.', 'N = 49 cos 30° = 42.4 N. Friction = 0.20 × 42.4 = 8.49 N. Net force = 49 sin 30° − 8.49 = 16.0 N. a = 16.0/5.0 = 3.20 m/s².', 'The result is positive and smaller than the frictionless value g sin 30° = 4.90 m/s².']],
'momentum-impulse': [
 ['Account for rebound', 'A 0.20 kg ball approaches a wall at 9.0 m/s and rebounds at 6.0 m/s. It is in contact for 0.015 s. Find average net force.', 'Take the approach direction as positive. The outgoing velocity is −6.0 m/s.', 'Δp = m(v − u) = 0.20(−6.0 − 9.0) = −3.0 kg m/s. Average force = Δp/Δt = −3.0/0.015 = −200 N.', 'Report 200 N away from the wall. Rebound makes the momentum change larger than merely coming to a stop.'],
 ['Read impulse from a force graph', 'Net force grows linearly from 0 to 60 N over 0.08 s and then falls linearly to 0 at 0.20 s. A 1.5 kg object starts at rest. Find its final speed.', 'Impulse is the area of the triangle, even though its peak is off-centre.', 'J = ½(0.20)(60) = 6.0 N s. With pᵢ = 0, v = J/m = 6.0/1.5 = 4.0 m/s.', 'The average force is 30 N across the entire 0.20 s interval.']],
'collisions': [
 ['Use signed momentum in a sticking collision', 'A 2.0 kg cart at +3.0 m/s sticks to a 1.0 kg cart at −2.0 m/s. Find the final velocity and kinetic energy lost.', 'Treat both carts as a system with negligible external impulse. Use one shared final velocity.', 'pᵢ = 2.0(3.0) + 1.0(−2.0) = 4.0 kg m/s. v = 4.0/3.0 = +1.33 m/s. Kᵢ = ½(2.0)(3.0²) + ½(1.0)(2.0²) = 11.0 J. Kf = ½(3.0)(4/3)² = 2.67 J.', 'The kinetic energy loss is 8.33 J. The momentum still equals +4.0 kg m/s after impact.'],
 ['Test for an elastic collision', 'A 1.0 kg trolley at +4.0 m/s strikes a stationary 1.0 kg trolley. The first stops and the second leaves at +4.0 m/s. Classify the collision.', 'Compare both total momentum and total kinetic energy before and after.', 'Initial and final momentum are each +4.0 kg m/s. Initial and final kinetic energy are each ½(1.0)(4.0²) = 8.0 J.', 'This is elastic in the idealised data. Momentum conservation alone would not establish that.']],
'work-energy-power': [
 ['Use work by friction in an energy balance', 'A 4.0 kg sled starts at rest and drops through 3.0 m of vertical height. Friction does −36 J of work. Find its final speed.', 'Take the final height as zero. Include the work of friction in the mechanical energy balance.', 'Kf = mgh − 36 = 4.0 × 9.8 × 3.0 − 36 = 81.6 J. Set ½mv² = 81.6. v = √(2 × 81.6/4.0) = 6.39 m/s.', 'This is below the frictionless √(2gh) = 7.67 m/s.'],
 ['Calculate useful power and efficiency', 'A motor lifts a 50 kg load through 8.0 m in 10 s at steady speed. Its electrical input power is 550 W. Find efficiency.', 'Useful output is the rate of increase in gravitational potential energy.', 'ΔEg = 50 × 9.8 × 8.0 = 3920 J. Pout = 3920/10 = 392 W. Efficiency = 392/550 × 100% = 71%.', 'About 158 W is transferred to other forms or surroundings during the lift.']],
'heat-temperature': [
 ['Separate temperature and total energy', 'A 1.0 kg sample of water and a 0.10 kg sample are both heated from 20°C to 30°C. Compare their energy increases.', 'Both samples have equal c and ΔT. Energy transferred is proportional to mass.', 'Using c = 4180 J/(kg °C), the larger sample gains 1.0 × 4180 × 10 = 41 800 J. The smaller gains 0.10 × 4180 × 10 = 4180 J.', 'The larger sample gains ten times as much energy although the temperature increases by the same amount.'],
 ['Predict the direction of heat transfer', 'A cold metal spoon at 16°C is placed in water at 55°C. Explain what changes until equilibrium.', 'Start from the temperature difference and identify the system in thermal contact.', 'Energy transfers from the hotter water into the cooler spoon. The spoon warms and the water cools. In an insulated system their temperatures approach one common value.', 'At equilibrium there is no net heat transfer. The final temperature depends on both heat capacities.']],
'specific-latent': [
 ['Solve a multi-stage energy problem', 'How much energy takes 0.20 kg of ice at 0°C to liquid water at 25°C? Use Lf = 334 000 J/kg and c = 4180 J/(kg °C).', 'Melt the ice at 0°C, then warm the resulting liquid. Calculate the energy for each stage separately.', 'Melting: Q₁ = 0.20 × 334 000 = 66 800 J. Warming: Q₂ = 0.20 × 4180 × 25 = 20 900 J. Total = 87 700 J ≈ 88 kJ.', 'Only the second step changes temperature.'],
 ['Find the amount that can vaporise', 'Water at its boiling point receives 113 kJ. Use Lv = 2.26 MJ/kg. Find the mass vaporised.', 'All usable energy goes into the phase change. Convert energy units before dividing.', 'm = Q/Lv = 113 000/(2.26 × 10⁶) = 0.0500 kg = 50.0 g.', 'This assumes negligible losses and at least 50 g of water is available.']],
'transfer-calorimetry': [
 ['Mix two water samples', 'Mix 0.20 kg of water at 80°C with 0.30 kg at 20°C. Assume the cup absorbs negligible energy. Find the final temperature.', 'Energy lost by the hot water equals energy gained by the cool water. Both are water, so c cancels.', '0.20(80 − T) = 0.30(T − 20). Rearranging, 16 − 0.20T = 0.30T − 6, so 22 = 0.50T and T = 44°C.', '44°C lies between the starting temperatures and is closer to the larger, cooler sample.'],
 ['Infer a metal’s specific heat capacity', 'A 0.10 kg metal at 90°C is placed into 0.20 kg of water at 20°C. The final temperature is 24°C. Neglect losses and the cup.', 'Set energy lost by metal equal to energy gained by water.', 'Qwater = 0.20 × 4180 × (24 − 20) = 3344 J. cm = 3344/[0.10(90 − 24)] = 507 J/(kg °C).', 'A cup that absorbs heat would make this water-only estimate of the metal’s specific heat too low.']],
'wave-foundations': [
 ['Read a wave snapshot', 'Adjacent crests are 1.6 m apart and the crest is 0.25 m above equilibrium. The frequency is 2.5 Hz. Find wavelength, amplitude, period and speed.', 'Read wavelength horizontally across one cycle and amplitude vertically from equilibrium.', 'λ = 1.6 m, A = 0.25 m, T = 1/2.5 = 0.40 s, and v = fλ = 2.5 × 1.6 = 4.0 m/s.', 'The crest-to-trough height is 0.50 m. That is twice the amplitude.'],
 ['Use a particle trace', 'A buoy completes 15 vertical cycles in 30 s. Successive crests are 3.0 m apart. Find phase difference between points 0.75 m apart and the wave speed.', 'Count cycles per second. Compare the point separation with one full wavelength, which corresponds to 360°.', 'f = 15/30 = 0.50 Hz. v = 0.50 × 3.0 = 1.5 m/s. Phase difference = (0.75/3.0) × 360° = 90°.', 'The buoy oscillates locally as the pattern moves along the water.']],
'wave-behaviour': [
 ['Predict refraction from wave speed', 'A 5.0 Hz water wave moves from deep water at 2.0 m/s into shallow water at 1.2 m/s. Find both wavelengths and predict the ray bending for oblique incidence.', 'Frequency is set by the source and stays constant. Use λ = v/f in each region.', 'λdeep = 2.0/5.0 = 0.40 m. λshallow = 1.2/5.0 = 0.24 m. The ray bends towards the normal on entering the slower region.', 'At normal incidence, direction stays the same even though speed and wavelength change.'],
 ['Choose the setup with stronger diffraction', 'A wave has λ = 0.30 m. Compare passage through gaps of width 0.35 m and 2.0 m.', 'Compare each gap width with the wavelength. Strong spreading is expected when the two lengths are comparable.', 'The 0.35 m gap is 0.35/0.30 = 1.17 wavelengths wide. The 2.0 m gap is about 6.7 wavelengths wide. Expect substantially more spreading through the 0.35 m gap.', 'Frequency and wavelength remain the same on both sides if the medium is unchanged.']],
'wave-interference': [
 ['Classify two positions', 'Two coherent in-phase sources emit waves of wavelength 0.40 m. At P the paths are 1.00 and 1.60 m. At Q they are 1.10 and 1.90 m.', 'Find the absolute path difference, then express it in wavelengths.', 'At P, Δr = 0.60 m = 1.5λ, so interference is destructive. At Q, Δr = 0.80 m = 2λ, so interference is constructive.', 'A destructive point is completely quiet only if the amplitudes also match.'],
 ['Add two displacements', 'At a point on a string two pulses give displacements +3.0 cm and −5.0 cm at the same instant. Find the resulting displacement.', 'Choose one direction as positive. Superposition adds instantaneous signed displacements.', 'y = +3.0 + (−5.0) = −2.0 cm. The net displacement is 2.0 cm below equilibrium.', 'Each pulse continues after overlap in the ideal linear model.']],
'standing-waves': [
 ['Find a string harmonic', 'A string fixed at both ends is 0.75 m long and wave speed is 120 m/s. Find the first and third harmonic frequencies.', 'At fixed ends there are nodes. In harmonic n, n half-wavelengths fit into the string length.', 'λ₁ = 2L = 1.50 m, so f₁ = 120/1.50 = 80 Hz. λ₃ = 2L/3 = 0.500 m, so f₃ = 240 Hz.', 'The third harmonic has three antinodes and two internal nodes.'],
 ['Analyse a pipe open at one end', 'An air column of length 0.85 m is closed at one end. Take sound speed as 340 m/s and ignore end correction. Find the two lowest resonances.', 'The closed end is a displacement node and the open end an antinode. Fit one quarter-wavelength for the first mode and three quarters for the next.', 'λ₁ = 4L = 3.40 m, giving 100 Hz. λ₃ = 4L/3 = 1.133 m, giving 300 Hz.', 'Under this model 200 Hz is absent because it does not satisfy both boundary conditions.']],
'nuclear-structure': [
 ['Read nuclide notation', 'How many protons, neutrons and electrons are in ³⁷₁₇Cl⁻?', 'Atomic number Z counts protons. Mass number A counts protons plus neutrons. Ionic charge describes the electron count.', 'Protons = 17, neutrons = 37 − 17 = 20 and electrons = 17 + 1 = 18.', 'The chloride ion has the same nucleus as a neutral chlorine-37 atom.'],
 ['Compare two isotopes', 'Compare carbon-12 and carbon-14. Explain what changes across the pair and why both are carbon.', 'Use the common atomic number of carbon, Z = 6.', 'Carbon-12 has 6 protons and 12 − 6 = 6 neutrons. Carbon-14 has 6 protons and 14 − 6 = 8 neutrons.', 'Element identity depends on protons. Nuclear stability can change with neutron count.']],
'nuclear-equations-half-life': [
 ['Balance beta-minus decay', 'Write a beta-minus decay equation for carbon-14 and identify the daughter.', 'In beta-minus decay, one neutron becomes a proton. Mass number stays the same and the daughter’s atomic number rises by one.', '¹⁴₆C → ¹⁴₇N + ⁰₋₁e + antineutrino. On the right the mass numbers sum to 14 and the atomic numbers sum to 7 − 1 = 6.', 'The emitted electron comes from the decay process. It is separate from any orbital electrons.'],
 ['Subtract background before finding half-life', 'A detector reads 84 counts/min initially and 24 counts/min later. Background is 4 counts/min. If 12 minutes has elapsed, find the half-life.', 'Subtract background from each detector reading before testing for halvings.', 'Corrected rates are 80 and 20 counts/min. The sequence 80 → 40 → 20 is two half-lives. Half-life = 12/2 = 6 min.', 'Using the raw ratio 24/84 would hide the exact two-halving relationship.']],
'radiation-dose': [
 ['Compare equivalent doses', 'A tissue absorbs 0.50 mGy of alpha radiation and another absorbs 3.0 mGy of gamma radiation. Take weighting factors 20 and 1 respectively.', 'Equivalent dose is absorbed dose times the radiation weighting factor.', 'Alpha: 0.50 mGy × 20 = 10 mSv. Gamma: 3.0 mGy × 1 = 3.0 mSv.', 'The alpha example has higher equivalent dose even though the absorbed dose is lower. Use Gy for absorbed dose and Sv for equivalent dose.'],
 ['Compare exposure time and distance', 'Treat a source as a point and ignore shielding and background. Compare spending 10 minutes at 2 m with 5 minutes at 1 m.', 'Dose is proportional to time and inversely proportional to distance squared in this model.', 'Dose ratio = (10/2²)/(5/1²) = 2.5/5 = 0.50.', 'The first exposure gives half the dose of the second under the stated assumptions.']],
'nuclear-energy': [
 ['Convert a mass defect to energy', 'A nuclear process has a mass decrease of 0.0050 u per reaction. Use 1 u c² = 931.5 MeV. Find the energy released.', 'The positive mass decrease is the mass equivalent of the energy released.', 'E = 0.0050 × 931.5 = 4.6575 MeV ≈ 4.7 MeV per reaction. Using 1 MeV = 1.602 × 10⁻¹³ J gives about 7.5 × 10⁻¹³ J.', 'MeV is convenient at the nuclear scale. State whether a quoted energy is per reaction or per unit mass.'],
 ['Interpret binding energy per nucleon', 'Nucleus A has 56 nucleons and 492 MeV of binding energy. Nucleus B has 4 nucleons and 28.3 MeV. Compare binding energy per nucleon.', 'Divide total binding energy by the number of nucleons for a fair comparison.', 'A: 492/56 = 8.79 MeV per nucleon. B: 28.3/4 = 7.08 MeV per nucleon.', 'Nucleons in A are more tightly bound on average. Reaction energy still comes from comparing total initial and final energies.']],
'charge-current-voltage': [
 ['Find charge and energy', 'A device draws 0.30 A for 2.0 min at 12 V. Find the total charge and electrical energy transferred.', 'Current tells you charge per second. Potential difference tells you energy transferred per coulomb.', 't = 120 s, Q = It = 0.30 × 120 = 36 C, and E = VQ = 12 × 36 = 432 J ≈ 430 J.', 'The power check gives P = VI = 3.6 W and Pt = 432 J.'],
 ['Find mean current for a changing flow', 'A pump transfers 12 C in the first 4 s and then 18 C in the next 2 s. Find both interval currents and the whole-interval average.', 'Use ΔQ/Δt over each interval and again over the whole interval.', 'I₁ = 12/4 = 3 A. I₂ = 18/2 = 9 A. Whole-interval I = (12 + 18)/(4 + 2) = 5 A.', 'The intervals have different durations, so the mean of 3 A and 9 A would give the wrong average.']],
'resistance-energy-power': [
 ['Use a voltage–current graph', 'A resistor has points (I, V) of (0.20 A, 1.2 V) and (0.50 A, 3.0 V) on a straight line through the origin. Find resistance and power at 0.50 A.', 'Voltage is vertical. The slope ΔV/ΔI is resistance for an ohmic resistor.', 'R = (3.0 − 1.2)/(0.50 − 0.20) = 6.0 Ω. P = VI = 3.0 × 0.50 = 1.5 W.', 'Using P = I²R gives the same result. If the axes were interchanged, the slope would give 1/R.'],
 ['Find electricity use in two units', 'A 1.8 kW heater runs for 20 minutes. Find energy in kWh and joules.', 'Use hours with kilowatts for kWh, and seconds with watts for joules.', 'E = 1.8 × (20/60) = 0.60 kWh. E = 1800 × (20 × 60) = 2.16 × 10⁶ J ≈ 2.2 MJ.', 'A kWh measures energy. One kWh equals 3.6 MJ.']],
'series-parallel-circuits': [
 ['Solve a mixed network', 'A 2 Ω resistor is in series with a parallel combination of 6 Ω and 3 Ω. The supply is 12 V. Find total current and each branch current.', 'Simplify the parallel pair, then add the series resistor and work back through the circuit.', 'Rp = (1/6 + 1/3)⁻¹ = 2 Ω. Rt = 2 + 2 = 4 Ω and It = 12/4 = 3 A. Drop across series resistor = 3 × 2 = 6 V. The branches each have the remaining 6 V, so they carry 1 A and 2 A.', 'Branch currents sum to 3 A. The two voltage drops around either loop sum to 12 V.'],
 ['Find the current split', 'A 4 Ω and an 8 Ω resistor are connected across the same potential difference. The 8 Ω branch carries 0.30 A. Find supply voltage and total current.', 'Apply V = IR to the known branch, then use equal voltage across the two branches.', 'V = 0.30 × 8 = 2.4 V. The 4 Ω branch carries 2.4/4 = 0.60 A. Total current = 0.60 + 0.30 = 0.90 A.', 'The smaller resistance carries twice the current. Voltage is the same across both.']],
'components-ac-safety': [
 ['Predict how a sensor circuit changes', 'An LDR is the lower resistor of a 6 V divider, with a fixed 2 kΩ resistor above it. Find voltage across the LDR when its resistance changes from 4 kΩ to 1 kΩ.', 'Both resistors carry the same current. Use Vout = Vs × Rlower/(Rupper + Rlower).', 'At 4 kΩ, Vout = 6 × 4/(2 + 4) = 4 V. At 1 kΩ, Vout = 6 × 1/(2 + 1) = 2 V.', 'If illumination increases and the LDR resistance falls, voltage across the LDR falls in this arrangement.'],
 ['Read an AC trace', 'A low-voltage signal trace repeats every 20 ms. Its positive peak is +8.0 V and negative peak is −8.0 V. Find frequency and peak-to-peak voltage.', 'Convert milliseconds to seconds. Frequency is the reciprocal of period. Peak-to-peak voltage is the upper value minus the lower.', 'T = 0.020 s, f = 1/0.020 = 50 Hz, and Vpp = 8.0 − (−8.0) = 16 V.', 'The positive peak is 8.0 V. Peak-to-peak is a different measurement.']]
};

const teal = '#087b70';
const grey = '#637d92';
const ink = '#18374d';
const graphs = {
  'motion-graphs': {
    label: 'Velocity–time graph for the cyclist',
    x: 'Time (s)', y: 'Velocity (m/s)',
    ticksX: [[105,'0'],[285,'4'],[555,'10'],[645,'12']],
    ticksY: [[205,'0'],[60,'8']],
    data: [[105,205],[285,60],[555,60],[645,205]],
    fill: true, guides: [285,555],
    caption: 'The two triangles and the rectangle give displacement. The final descending line has a negative gradient.'
  },
  'wave-foundations': {
    label: 'Displacement plotted against position for a periodic wave',
    x: 'Position (m)', y: 'Displacement (m)',
    ticksX: [[105,'0'],[245,'0.8'],[385,'1.6'],[525,'2.4'],[665,'3.2']],
    ticksY: [[65,'+0.25'],[130,'0'],[195,'−0.25']],
    baseline: 130, data: Array.from({length: 81}, (_, i) => [105 + i * 7, 130 - 65 * Math.sin(i * Math.PI / 20)]),
    caption: 'Amplitude is the vertical distance from equilibrium to the crest. Wavelength is the horizontal distance between adjacent crests.'
  },
  'nuclear-equations-half-life': {
    label: 'Idealised decay curve with a six-minute half-life',
    x: 'Time (min)', y: 'Corrected count rate (counts/min)',
    ticksX: [[105,'0'],[285,'6'],[465,'12'],[645,'18']],
    ticksY: [[205,'0'],[169,'20'],[133,'40'],[61,'80']],
    data: Array.from({length: 61}, (_, i) => [105 + i * 9, 205 - 144 * 0.5 ** (i / 20)]),
    guides: [285,465,645],
    caption: 'After each six-minute interval, the expected count rate halves. Actual detector readings fluctuate and include background.'
  },
  'momentum-impulse': {
    label: 'Triangular force–time graph for the second worked example',
    x: 'Time (s)', y: 'Net force (N)',
    ticksX: [[105,'0'],[321,'0.08'],[645,'0.20']],
    ticksY: [[205,'0'],[60,'60']],
    data: [[105,205],[321,60],[645,205]],
    fill: true, guides: [321],
    caption: 'Impulse equals the shaded area. The full contact duration is the base of the triangle.'
  },
  'components-ac-safety': {
    label: 'Sinusoidal alternating voltage with a 20 ms period',
    x: 'Time (ms)', y: 'Voltage (V)',
    ticksX: [[105,'0'],[240,'5'],[375,'10'],[510,'15'],[645,'20']],
    ticksY: [[65,'+8'],[130,'0'],[195,'−8']],
    baseline: 130, data: Array.from({length: 61}, (_, i) => [105 + i * 9, 130 - 65 * Math.sin(i * Math.PI / 30)]),
    caption: 'One cycle takes 20 ms. The difference between the positive and negative peaks is 16 V.'
  }
};

function graphFigure(g) {
  const coords = g.data.map(p => p.map(n => Math.round(n * 100) / 100).join(',')).join(' ');
  const horizontal = g.baseline ? line(105, g.baseline, 699, g.baseline, grey, true) : '';
  const grid = g.ticksY.map(([y, label]) => line(105, y, 690, y, '#d1e1eb') + text(94, y + 5, label, ink, 'end')).join('');
  const guides = (g.guides || []).map(x => line(x, 205, x, 60, grey, true)).join('');
  const fill = g.fill ? '<polygon points="' + coords + '" fill="#b4e7de" />' : '';
  const curve = '<polyline points="' + coords + '" fill="none" stroke="' + teal + '" stroke-width="4" />';
  return svg(g.label, fill + grid + guides + horizontal + arrow(105, 205, 708, 205, ink) +
    arrow(105, 205, 105, 48, ink) + g.ticksX.map(([x, label]) => text(x, 234, label, ink, 'middle')).join('') +
    text(105, 31, g.y) + text(405, 264, g.x, ink, 'middle') + curve, 277);
}

const process = {
 'foundations': ['Choose variables', 'Measure and repeat', 'Plot with units', 'Evaluate uncertainty', 'Use the fitted trend and its uncertainty to support the conclusion.'],
 'kinematics': ['Choose positive', 'List u, v, a, t, s', 'Select an equation', 'Check sign and units', 'These constant-acceleration equations describe a single interval.'],
 'heat-temperature': ['Warmer object', 'Net heat transfer', 'Cooler object', 'Thermal equilibrium', 'The transfer rate generally changes as the temperature difference shrinks.'],
 'specific-latent': ['Warm the solid', 'Melt at fixed T', 'Warm the liquid', 'Boil at fixed T', 'Use Q = mcΔT on rising sections and Q = mL during a phase change of a pure substance.'],
 'transfer-calorimetry': ['Hot sample', 'Energy leaves sample', 'Cool sample gains', 'One final temperature', 'In an ideal insulated mixture the energy lost equals the energy gained.'],
 'collisions': ['Define the system', 'Add signed p before', 'Add signed p after', 'Compare kinetic energy', 'Conserve total momentum when external impulse is negligible.'],
 'work-energy-power': ['Initial energy', 'Work into system', 'Final energy', 'Energy transferred out', 'Choose the system and include any energy transfers across its boundary.'],
 'wave-behaviour': ['Incident wave', 'Boundary or gap', 'Direction may change', 'Check speed and λ', 'For refraction the source frequency is unchanged. For diffraction in one medium, speed and wavelength are also unchanged.'],
 'wave-interference': ['Find each path', 'Subtract the lengths', 'Compare with λ', 'Predict the overlap', 'Match whole or half wavelengths to the interference condition for in-phase sources.'],
 'nuclear-structure': ['Read atomic number', 'Count protons', 'Read mass number', 'Subtract for neutrons', 'Determine the number of electrons separately from the charge.'],
 'radiation-dose': ['Absorbed energy', 'Divide by tissue mass', 'Dose in gray', 'Weight for sievert', 'Use the applicable radiation weighting factor when estimating equivalent dose.'],
 'nuclear-energy': ['Initial nuclei', 'Compare total masses', 'Find mass decrease', 'Convert using E = mc²', 'For an energy-releasing process the final rest mass is smaller.'],
 'charge-current-voltage': ['Current × time', 'Charge moved', 'Charge × voltage', 'Energy transferred', 'A coulomb, ampere and volt are different quantities. Follow their units through the calculation.'],
 'resistance-energy-power': ['Read V and I', 'Find R = V/I', 'Find P = VI', 'Find E = Pt', 'Track whether time is in seconds or hours and express energy accordingly.']
};

function processFigure(items) {
  return svg('Calculation or explanation sequence: ' + items.slice(0, 4).join(', '),
    items.slice(0, 4).map((label, i) => {
      const x = 12 + i * 186;
      return '<rect x="' + x + '" y="34" width="170" height="46" rx="8" fill="#e7f6f3" stroke="#8ab9b6"/>' +
        '<text x="' + (x + 85) + '" y="62" fill="' + ink + '" text-anchor="middle" font-size="15" font-family="Arial,sans-serif">' + esc(label) + '</text>' +
        (i === 3 ? '' : arrow(x + 172, 57, x + 184, 57));
    }).join(''), 108);
}

function technicalFigure(id) {
  if (id === 'vectors') return [svg('Twelve metres east plus five metres north', 
    arrow(90,195,450,195) + arrow(450,195,450,45) + arrow(90,195,450,45,'#205497') +
    text(255,222,'12 m east') + text(475,125,'5 m north') + text(225,103,'13 m resultant') + text(95,179,'Start'), 245),
    'Place the start of the second displacement at the end of the first. The resultant joins the original start and the final position.'];
  if (id === 'newton' || id === 'friction-slopes') {
    const slope = id === 'friction-slopes';
    const body = slope ? line(90,215,500,81,grey) : line(130,215,630,215,grey);
    return [svg(slope ? 'Forces on a box sliding down a ramp' : 'Forces on a person in an accelerating lift',
      body + '<rect x="325" y="' + (slope ? '105' : '161') + '" width="50" height="53" fill="#d4ebe8" stroke="#557786"' +
      (slope ? ' transform="rotate(-18 350 132)"' : '') + '/>' +
      (slope ? arrow(350,132,315,25) + arrow(350,132,465,95) + arrow(350,132,350,246) + text(235,30,'Normal') +
       text(474,96,'Kinetic friction') + text(360,243,'Weight') :
       arrow(385,180,385,55) + arrow(385,180,385,260) + text(398,60,'Normal force') + text(398,259,'Weight')), 277),
      slope ? 'The normal force is perpendicular to the ramp. Kinetic friction acts up the slope when the box slides down.' :
        'The longer upward arrow represents a greater normal force than weight as the person accelerates upwards.'];
  }
  if (id === 'standing-waves') {
    const nodes = [105,285,465,645].map(x => '<circle cx="' + x + '" cy="130" r="5" fill="' + ink + '"/>').join('');
    return [svg('Third harmonic of a string fixed at both ends',
      line(105,130,645,130,grey,true) + line(105,55,105,206) + line(645,55,645,206) +
      '<path d="M105 130 Q195 20 285 130 Q375 240 465 130 Q555 20 645 130" fill="none" stroke="' + teal + '" stroke-width="4"/>' +
      '<path d="M105 130 Q195 240 285 130 Q375 20 465 130 Q555 240 645 130" fill="none" stroke="#7e9daa" stroke-width="2" stroke-dasharray="5 5"/>' +
      nodes + text(375,228,'Three antinodes between four nodes',ink,'middle'), 242),
      'The solid and dashed outlines show opposite extremes of the same standing wave. Nodes remain at equilibrium.'];
  }
  if (id === 'series-parallel-circuits') {
    return [svg('Two resistors in parallel with a supply',
      line(120,52,620,52) + line(120,205,620,205) + line(120,52,120,118) + line(120,141,120,205) +
      line(95,118,145,118) + line(105,141,135,141) + text(70,124,'+') + text(70,148,'−') + text(145,150,'6 V') +
      [370,620].map((x,i)=>line(x,52,x,103)+line(x,155,x,205)+
      '<rect x="' + (x - 15) + '" y="103" width="30" height="52" fill="#e7f6f3" stroke="#526d82" stroke-width="3"/>' +
      text(x - 65,136,i === 0 ? '6 Ω' : '3 Ω')).join(''), 224),
      'Each resistor connects across the same two supply nodes. The current through the 3 Ω branch is twice the current through the 6 Ω branch.'];
  }
}

function topicFigure(id) {
  if (graphs[id]) return [graphFigure(graphs[id]), graphs[id].caption];
  const technical = technicalFigure(id);
  if (technical) return technical;
  const flow = process[id];
  return [processFigure(flow), flow[4]];
}

function workedDiagram(id,index) {
  let figure='', caption='';
  if (id==='newton' && index===0) {
    [figure,caption]=technicalFigure('newton');
  }
  if (id==='newton' && index===1) {
    figure=svg('Free-body diagram for the 4.0 kg cart',line(174,203,562,203,grey)+
      '<rect x="303" y="102" width="100" height="65" rx="8" fill="#d4ebe8" stroke="#557786"/>'+
      text(320,160,'4.0 kg')+arrow(353,125,353,41)+arrow(353,125,353,198)+arrow(353,125,520,125)+
      text(365,41,'Normal force')+text(365,193,'Weight')+text(531,132,'Contact force'),225);
    caption='On the front cart only the contact force acts horizontally. The original 18 N push acts on the rear cart.';
  }
  if (id==='friction-slopes') {
    const angle=index===0?20:30,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const x=355,y=118;
    figure=svg('Free-body diagram on a '+angle+' degree ramp',
      line(x-155*c,y+32+155*s,x+155*c,y+32-155*s,grey)+
      '<circle cx="'+x+'" cy="'+y+'" r="7" fill="#18374d"/>'+
      arrow(x,y,x-83*s,y-83*c)+arrow(x,y,x+118*c,y-118*s)+arrow(x,y,x,y+98)+
      text(235,36,'Normal force')+text(482,68,index===0?'Static friction':'Kinetic friction')+
      text(366,214,'Weight mg')+text(190,222,angle+'° ramp'),245);
    caption=index===0?'Use the downhill component mg sin 20° to find the required static friction. Then compare it with μₛN.':
      'Choose downhill as positive. Subtract uphill kinetic friction from mg sin 30° and use the result in ΣF = ma.';
  }
  if (id==='momentum-impulse' && index===0) {
    figure=svg('Horizontal forces and motion in the rebound example',
      line(550,40,550,220,grey)+text(559,51,'Wall')+arrow(236,78,406,78,'#245e96')+
      text(212,65,'Before: +9.0 m/s')+arrow(422,126,286,126,'#245e96')+
      text(247,154,'After: −6.0 m/s')+arrow(422,197,281,197)+text(160,220,'Average horizontal force on the ball'),238);
    caption='The rebound velocity has the opposite sign to the approach velocity. During contact the wall exerts a force away from itself.';
  }
  return figure?'<div class="physics-chapter-art">'+figure+'<p class="physics-chapter-caption">'+esc(caption)+'</p></div>':'';
}

function forTopic(id) {
  id = id.replace(/^y11-/, "");
  const entry = entries[id];
  if (!entry) return null;
  const [idea, explanation, question, solution, mistake, reading] = entry;
  const [art, caption] = topicFigure(id);
  const readingURL = reading === 'circuits' ? 'https://openstax.org/books/physics/pages/19-1-ohms-law'
    : id === 'motion-graphs' ? 'https://openstax.org/books/physics/pages/2-4-velocity-vs-time-graphs'
    : 'https://openstax.org/details/books/physics';
  return '<section class="physics-textbook" aria-labelledby="physics-textbook-heading">' +
    '<h2 id="physics-textbook-heading" tabindex="-1">Topic textbook</h2><p class="physics-chapter-key">' + esc(idea) + '</p>' +
    '<h3>How it works</h3><p>' + esc(explanation) + '</p><div class="physics-chapter-art">' + art +
    '<p class="physics-chapter-caption">' + esc(caption) + '</p></div>' +
    '<h3>Worked examples</h3><div class="physics-worked"><h4>Example 1</h4><p>' + esc(question) +
    '</p><p><strong>Solution.</strong> ' + esc(solution) + '</p></div>' +
    examples[id].map(([name, problem, plan, working, check], i) =>
       '<div class="physics-worked"><h4>Example ' + (i + 2) + ' · ' + esc(name) + '</h4><p>' + esc(problem) +
       '</p>' + workedDiagram(id,i) + '<ol><li><strong>Choose a method.</strong> ' + esc(plan) +
       '</li><li><strong>Show the working.</strong> ' + esc(working) +
       '</li><li><strong>Check and interpret.</strong> ' + esc(check) + '</li></ol></div>').join('') +
    '<p class="physics-chapter-key"><strong>Common error.</strong> ' + esc(mistake) +
    '</p><p class="physics-chapter-sources"><a href="' + scsa + '">2027 SCSA syllabus</a> · <a href="' +
    readingURL + '">Further reading in OpenStax Physics</a></p></section>';
}

const style = document.createElement('style');
style.textContent = `
.physics-textbook { border-bottom: 2px solid #a6cfc9; margin: 0 0 2rem; padding: 0 0 1.25rem; line-height: 1.65; }
.physics-textbook h2, .physics-textbook h3, .physics-textbook h4 { line-height: 1.24; }
.physics-textbook h3 { margin: 1.4rem 0 .5rem; }
.physics-textbook h4 { margin: 0 0 .55rem; }
.physics-textbook p { margin: .55rem 0; }
.physics-chapter-key { background: #e7f6f3; color: #153648; border-inline-start: 4px solid #0c8979; padding: .7rem .9rem; border-radius: 4px; }
.physics-worked { border: 1px solid #b7d7d3; border-radius: 12px; margin: .85rem 0; padding: .95rem; }
.physics-worked ol { padding-inline-start: 1.4rem; }
.physics-worked li { margin-block: .5rem; }
.physics-chapter-caption { font-size: .92em; }
.physics-chapter-sources { font-size: .88em; }
.physics-textbook .pp-svg { display: block; width: 100%; height: auto; }
.physics-chapter-art .pp-diagram { margin: .75rem 0 .25rem; }
@media (max-width: 560px) {
  .physics-chapter-art .pp-diagram-viewport { overflow-x: auto; }
  .physics-textbook .pp-svg { min-width: 440px; }
}
@media print { .physics-worked, .physics-chapter-art { break-inside: avoid; } }`;
document.head.append(style);
window.Year11PhysicsChapters = Object.freeze({forTopic});
})();
