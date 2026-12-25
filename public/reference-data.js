// Conversions and essential formulas shown on Notes & Assignments → Conversions & Formulas.
// Generated from the GraceLight reference notes. Text is Markdown with LaTeX maths ($...$).
window.GRACELIGHT_REFERENCE = [
 {
  "subject": "Mathematics",
  "also": [],
  "conversions": [
   {
    "title": "Number bases",
    "body": "- **To base ten:** multiply each digit by its place value and add.\n  Example: $1011_2 = 1 \\times 2^3 + 0 \\times 2^2 + 1 \\times 2 + 1 = 11_{10}$\n- **From base ten:** divide repeatedly by the new base and read the remainders from bottom to top.\n  Example: $13_{10} \\div 2$ gives remainders 1, 0, 1, 1, so $13_{10} = 1101_2$\n- **Between two other bases:** change to base ten first, then to the new base.\n- Place values in base $b$: $\\dots,\\ b^3,\\ b^2,\\ b^1,\\ b^0$"
   },
   {
    "title": "Length, area, volume and capacity",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 km | m | 1000 m |\n| 1 m | cm | 100 cm |\n| 1 cm | mm | 10 mm |\n| 1 m² | cm² | 10 000 cm² |\n| 1 hectare | m² | 10 000 m² |\n| 1 km² | hectares | 100 ha |\n| 1 m³ | cm³ | 1 000 000 cm³ |\n| 1 litre | cm³ | 1000 cm³ |\n| 1 m³ | litres | 1000 L |\n| 1 kg | g | 1000 g |\n| 1 tonne | kg | 1000 kg |"
   },
   {
    "title": "Time",
    "body": "- 1 minute = 60 seconds; 1 hour = 60 minutes = 3600 seconds\n- 1 day = 24 hours; 1 week = 7 days; 1 year = 12 months = 52 weeks = 365 days (366 in a leap year)\n- 12-hour to 24-hour clock: add 12 to p.m. hours (3:45 p.m. = 15:45); 12 midnight = 00:00\n- Decimal hours: $2.25 \\text{ h} = 2 \\text{ h } 15 \\text{ min}$ (multiply the decimal part by 60)"
   },
   {
    "title": "Fractions, decimals and percentages",
    "body": "| Fraction | Decimal | Percentage |\n|---|---|---|\n| $\\frac{1}{2}$ | 0.5 | 50% |\n| $\\frac{1}{3}$ | 0.333… | 33⅓% |\n| $\\frac{1}{4}$ | 0.25 | 25% |\n| $\\frac{3}{4}$ | 0.75 | 75% |\n| $\\frac{1}{5}$ | 0.2 | 20% |\n| $\\frac{1}{8}$ | 0.125 | 12.5% |\n| $\\frac{1}{10}$ | 0.1 | 10% |\n| $\\frac{1}{20}$ | 0.05 | 5% |\n\n- Fraction to percentage: multiply by 100\n- Percentage to decimal: divide by 100\n- Standard form: $A \\times 10^n$ with $1 \\le A < 10$. Example: $45\\,000 = 4.5 \\times 10^4$; $0.0032 = 3.2 \\times 10^{-3}$"
   },
   {
    "title": "Angles",
    "body": "- $180^\\circ = \\pi$ radians; $360^\\circ = 2\\pi$ radians\n- Degrees to radians: $\\times \\dfrac{\\pi}{180}$; radians to degrees: $\\times \\dfrac{180}{\\pi}$\n- $1^\\circ = 60$ minutes ($60'$); $1' = 60$ seconds ($60''$)\n- Bearings are measured clockwise from north, written with three digits (for example $045^\\circ$)"
   }
  ],
  "formulas": [
   {
    "title": "Indices, surds and logarithms",
    "body": "- $a^m \\times a^n = a^{m+n}$; $a^m \\div a^n = a^{m-n}$; $(a^m)^n = a^{mn}$\n- $a^0 = 1$; $a^{-n} = \\dfrac{1}{a^n}$; $a^{\\frac{m}{n}} = \\left(\\sqrt[n]{a}\\right)^m$\n- $\\sqrt{ab} = \\sqrt{a}\\sqrt{b}$; $\\sqrt{\\dfrac{a}{b}} = \\dfrac{\\sqrt{a}}{\\sqrt{b}}$\n- Rationalising: $\\dfrac{1}{\\sqrt{a}} = \\dfrac{\\sqrt{a}}{a}$; $\\dfrac{1}{a + \\sqrt{b}} = \\dfrac{a - \\sqrt{b}}{a^2 - b}$\n- $\\log_a x = y \\iff a^y = x$\n- $\\log(xy) = \\log x + \\log y$; $\\log\\dfrac{x}{y} = \\log x - \\log y$; $\\log x^n = n\\log x$\n- $\\log_a a = 1$; $\\log_a 1 = 0$\n- Change of base: $\\log_a x = \\dfrac{\\log_b x}{\\log_b a}$"
   },
   {
    "title": "Algebra and quadratics",
    "body": "- $(a + b)^2 = a^2 + 2ab + b^2$\n- $(a - b)^2 = a^2 - 2ab + b^2$\n- $a^2 - b^2 = (a + b)(a - b)$\n- Quadratic formula for $ax^2 + bx + c = 0$: $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$\n- Sum of roots $= -\\dfrac{b}{a}$; product of roots $= \\dfrac{c}{a}$\n- Equation from roots $\\alpha$, $\\beta$: $x^2 - (\\alpha + \\beta)x + \\alpha\\beta = 0$\n- Discriminant $b^2 - 4ac$: $> 0$ two real roots; $= 0$ equal roots; $< 0$ no real roots\n- Variation: direct $y = kx$; inverse $y = \\dfrac{k}{x}$; joint $y = kxz$; partial $y = a + kx$"
   },
   {
    "title": "Sequences and series",
    "body": "**Arithmetic progression (AP)**\n- $n$th term: $T_n = a + (n - 1)d$\n- Sum: $S_n = \\dfrac{n}{2}[2a + (n - 1)d] = \\dfrac{n}{2}(a + l)$\n\n**Geometric progression (GP)**\n- $n$th term: $T_n = ar^{n-1}$\n- Sum: $S_n = \\dfrac{a(r^n - 1)}{r - 1}$ (for $r > 1$) or $\\dfrac{a(1 - r^n)}{1 - r}$ (for $r < 1$)\n- Sum to infinity ($-1 < r < 1$): $S_\\infty = \\dfrac{a}{1 - r}$\n\n$a$ = first term, $d$ = common difference, $r$ = common ratio, $l$ = last term."
   },
   {
    "title": "Plane shapes (perimeter and area)",
    "body": "| Shape | Perimeter | Area |\n|---|---|---|\n| Square (side $l$) | $4l$ | $l^2$ |\n| Rectangle | $2(l + b)$ | $lb$ |\n| Triangle | sum of sides | $\\frac{1}{2}bh$ or $\\frac{1}{2}ab\\sin C$ |\n| Triangle (Hero's formula) | $2s = a + b + c$ | $\\sqrt{s(s-a)(s-b)(s-c)}$ |\n| Parallelogram | $2(a + b)$ | $bh$ |\n| Trapezium | sum of sides | $\\frac{1}{2}(a + b)h$ |\n| Rhombus | $4l$ | $\\frac{1}{2}d_1d_2$ |\n| Kite | $2(a + b)$ | $\\frac{1}{2}d_1d_2$ |\n| Circle | $2\\pi r$ or $\\pi d$ | $\\pi r^2$ |\n\n- Sum of interior angles of an $n$-sided polygon $= (n - 2) \\times 180^\\circ$\n- Each exterior angle of a regular polygon $= \\dfrac{360^\\circ}{n}$"
   },
   {
    "title": "Circles",
    "body": "- Circumference $= 2\\pi r$; area $= \\pi r^2$\n- Length of an arc $= \\dfrac{\\theta}{360} \\times 2\\pi r$\n- Area of a sector $= \\dfrac{\\theta}{360} \\times \\pi r^2$\n- Area of a segment = area of sector − area of triangle $= \\dfrac{\\theta}{360}\\pi r^2 - \\frac{1}{2}r^2\\sin\\theta$\n- Perimeter of a sector $= 2r + \\text{arc length}$\n- Angle at the centre = 2 × angle at the circumference\n- Angles in the same segment are equal; angle in a semicircle = $90^\\circ$\n- Opposite angles of a cyclic quadrilateral add up to $180^\\circ$"
   },
   {
    "title": "Solid shapes (volume and surface area)",
    "body": "| Solid | Volume | Surface area |\n|---|---|---|\n| Cube (side $l$) | $l^3$ | $6l^2$ |\n| Cuboid | $lbh$ | $2(lb + bh + lh)$ |\n| Cylinder | $\\pi r^2h$ | curved $2\\pi rh$; total $2\\pi r(r + h)$ |\n| Cone | $\\frac{1}{3}\\pi r^2h$ | curved $\\pi rl$; total $\\pi r(r + l)$ |\n| Sphere | $\\frac{4}{3}\\pi r^3$ | $4\\pi r^2$ |\n| Hemisphere | $\\frac{2}{3}\\pi r^3$ | curved $2\\pi r^2$; total $3\\pi r^2$ |\n| Pyramid | $\\frac{1}{3} \\times \\text{base area} \\times h$ | base + triangular faces |\n| Prism | cross-section area × length | sum of all faces |\n| Frustum of a cone | $\\frac{1}{3}\\pi h(R^2 + Rr + r^2)$ | curved $\\pi l(R + r)$ |\n\nFor a cone, slant height $l = \\sqrt{r^2 + h^2}$."
   },
   {
    "title": "Trigonometry",
    "body": "- $\\sin\\theta = \\dfrac{\\text{opposite}}{\\text{hypotenuse}}$ (SOH)\n- $\\cos\\theta = \\dfrac{\\text{adjacent}}{\\text{hypotenuse}}$ (CAH)\n- $\\tan\\theta = \\dfrac{\\text{opposite}}{\\text{adjacent}}$ (TOA)\n- Pythagoras: $c^2 = a^2 + b^2$\n- $\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}$; $\\sin^2\\theta + \\cos^2\\theta = 1$\n- $1 + \\tan^2\\theta = \\sec^2\\theta$; $1 + \\cot^2\\theta = \\csc^2\\theta$\n- $\\sin(90^\\circ - \\theta) = \\cos\\theta$\n- Sine rule: $\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$\n- Cosine rule: $a^2 = b^2 + c^2 - 2bc\\cos A$\n- Area of a triangle $= \\frac{1}{2}ab\\sin C$\n- $\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B$\n- $\\cos(A \\pm B) = \\cos A\\cos B \\mp \\sin A\\sin B$\n- $\\sin 2A = 2\\sin A\\cos A$; $\\cos 2A = \\cos^2 A - \\sin^2 A = 1 - 2\\sin^2 A$\n\n| | $0^\\circ$ | $30^\\circ$ | $45^\\circ$ | $60^\\circ$ | $90^\\circ$ |\n|---|---|---|---|---|---|\n| sin | 0 | $\\frac{1}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{\\sqrt{3}}{2}$ | 1 |\n| cos | 1 | $\\frac{\\sqrt{3}}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{1}{2}$ | 0 |\n| tan | 0 | $\\frac{\\sqrt{3}}{3}$ | 1 | $\\sqrt{3}$ | undefined |\n\nSigns in the four quadrants: All (0–90°), Sine (90–180°), Tan (180–270°), Cos (270–360°)."
   },
   {
    "title": "Coordinate geometry",
    "body": "- Distance between two points: $d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$\n- Midpoint: $\\left(\\dfrac{x_1 + x_2}{2},\\ \\dfrac{y_1 + y_2}{2}\\right)$\n- Gradient: $m = \\dfrac{y_2 - y_1}{x_2 - x_1}$\n- Equation of a line: $y = mx + c$; or $y - y_1 = m(x - x_1)$\n- Parallel lines: $m_1 = m_2$; perpendicular lines: $m_1m_2 = -1$\n- Angle with the $x$-axis: $\\tan\\theta = m$"
   },
   {
    "title": "Calculus",
    "body": "**Differentiation**\n- $\\dfrac{d}{dx}(x^n) = nx^{n-1}$; $\\dfrac{d}{dx}(c) = 0$\n- $\\dfrac{d}{dx}(\\sin x) = \\cos x$; $\\dfrac{d}{dx}(\\cos x) = -\\sin x$\n- $\\dfrac{d}{dx}(e^x) = e^x$; $\\dfrac{d}{dx}(\\ln x) = \\dfrac{1}{x}$\n- Product rule: $\\dfrac{d}{dx}(uv) = u\\dfrac{dv}{dx} + v\\dfrac{du}{dx}$\n- Quotient rule: $\\dfrac{d}{dx}\\left(\\dfrac{u}{v}\\right) = \\dfrac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$\n- Chain rule: $\\dfrac{dy}{dx} = \\dfrac{dy}{du} \\times \\dfrac{du}{dx}$\n- Stationary points: $\\dfrac{dy}{dx} = 0$; maximum if $\\dfrac{d^2y}{dx^2} < 0$, minimum if $> 0$\n- Gradient of a curve at a point = value of $\\dfrac{dy}{dx}$ there\n\n**Integration**\n- $\\int x^n\\,dx = \\dfrac{x^{n+1}}{n + 1} + c$ ($n \\ne -1$)\n- $\\int \\dfrac{1}{x}\\,dx = \\ln x + c$; $\\int e^x\\,dx = e^x + c$\n- $\\int \\sin x\\,dx = -\\cos x + c$; $\\int \\cos x\\,dx = \\sin x + c$\n- Area under a curve: $A = \\int_a^b y\\,dx$\n- Volume of revolution about the $x$-axis: $V = \\pi\\int_a^b y^2\\,dx$"
   },
   {
    "title": "Statistics and probability",
    "body": "- Mean: $\\bar{x} = \\dfrac{\\sum x}{n}$; grouped data: $\\bar{x} = \\dfrac{\\sum fx}{\\sum f}$\n- Assumed mean: $\\bar{x} = A + \\dfrac{\\sum fd}{\\sum f}$ ($d = x - A$)\n- Median position (ungrouped): the $\\left(\\dfrac{n + 1}{2}\\right)$th value\n- Grouped median: $L + \\left(\\dfrac{\\frac{N}{2} - F}{f}\\right)c$\n- Range = highest − lowest\n- Variance: $\\sigma^2 = \\dfrac{\\sum f(x - \\bar{x})^2}{\\sum f}$; standard deviation $\\sigma = \\sqrt{\\text{variance}}$\n- Pie chart angle $= \\dfrac{\\text{frequency}}{\\text{total}} \\times 360^\\circ$\n- Probability: $P(E) = \\dfrac{\\text{number of favourable outcomes}}{\\text{total outcomes}}$\n- $P(\\text{not } E) = 1 - P(E)$\n- Either/or (mutually exclusive): $P(A \\text{ or } B) = P(A) + P(B)$\n- Both (independent): $P(A \\text{ and } B) = P(A) \\times P(B)$\n- Sets: $n(A \\cup B) = n(A) + n(B) - n(A \\cap B)$"
   },
   {
    "title": "Money: interest, profit and depreciation",
    "body": "- Simple interest: $I = \\dfrac{PRT}{100}$; amount $A = P + I$\n- Compound interest: $A = P\\left(1 + \\dfrac{R}{100}\\right)^n$; interest $= A - P$\n- Depreciation (reducing balance): $V = P\\left(1 - \\dfrac{R}{100}\\right)^n$\n- Profit = selling price − cost price\n- Percentage profit $= \\dfrac{\\text{profit}}{\\text{cost price}} \\times 100\\%$\n- Percentage change $= \\dfrac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%$\n- Percentage error $= \\dfrac{\\text{error}}{\\text{actual value}} \\times 100\\%$"
   },
   {
    "title": "Latitude and longitude",
    "body": "Take the radius of the earth as $R \\approx 6400$ km.\n- Distance along a meridian (same longitude): $d = \\dfrac{\\theta}{360} \\times 2\\pi R$\n- Distance along a parallel of latitude $\\alpha$: $d = \\dfrac{\\theta}{360} \\times 2\\pi R\\cos\\alpha$\n- Radius of the parallel of latitude $\\alpha$: $r = R\\cos\\alpha$\n- Time: $15^\\circ$ of longitude $= 1$ hour; $1^\\circ = 4$ minutes (places east are ahead)"
   }
  ]
 },
 {
  "subject": "Physics",
  "also": [],
  "conversions": [
   {
    "title": "SI base units and prefixes",
    "body": "| Quantity | SI unit | Symbol |\n|---|---|---|\n| Length | metre | m |\n| Mass | kilogram | kg |\n| Time | second | s |\n| Electric current | ampere | A |\n| Temperature | kelvin | K |\n| Amount of substance | mole | mol |\n| Luminous intensity | candela | cd |\n\n| Prefix | Symbol | Multiply by |\n|---|---|---|\n| tera | T | $10^{12}$ |\n| giga | G | $10^{9}$ |\n| mega | M | $10^{6}$ |\n| kilo | k | $10^{3}$ |\n| hecto | h | $10^{2}$ |\n| deca | da | $10^{1}$ |\n| deci | d | $10^{-1}$ |\n| centi | c | $10^{-2}$ |\n| milli | m | $10^{-3}$ |\n| micro | µ | $10^{-6}$ |\n| nano | n | $10^{-9}$ |\n| pico | p | $10^{-12}$ |\n\n**Tip:** going to a smaller unit, multiply; going to a bigger unit, divide. Example: $2.5\\text{ km} = 2.5 \\times 10^{3}\\text{ m} = 2500\\text{ m}$."
   },
   {
    "title": "Length",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 km | m | 1000 m |\n| 1 m | cm | 100 cm |\n| 1 m | mm | 1000 mm |\n| 1 cm | mm | 10 mm |\n| 1 µm | m | $10^{-6}$ m |\n| 1 nm | m | $10^{-9}$ m |\n| 1 inch | cm | 2.54 cm |\n| 1 foot (12 in) | cm | 30.48 cm |\n| 1 yard (3 ft) | m | 0.9144 m |\n| 1 mile | km | 1.609 km |\n| 1 nautical mile | km | 1.852 km |\n| 1 light-year | m | $9.46 \\times 10^{15}$ m |"
   },
   {
    "title": "Area and volume",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 m² | cm² | 10 000 cm² ($10^4$) |\n| 1 cm² | mm² | 100 mm² |\n| 1 km² | m² | $10^{6}$ m² |\n| 1 hectare (ha) | m² | 10 000 m² |\n| 1 m³ | cm³ | $10^{6}$ cm³ |\n| 1 m³ | litres | 1000 L |\n| 1 litre (L) = 1 dm³ | cm³ | 1000 cm³ |\n| 1 cm³ | mL | 1 mL |\n\n**Remember:** for area, square the length factor ($1\\text{ m} = 100\\text{ cm}$, so $1\\text{ m}^2 = 100^2\\text{ cm}^2$). For volume, cube it."
   },
   {
    "title": "Mass",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 tonne | kg | 1000 kg |\n| 1 kg | g | 1000 g |\n| 1 g | mg | 1000 mg |\n| 1 mg | µg | 1000 µg |\n| 1 kg | pounds (lb) | 2.205 lb |\n| 1 lb | g | 453.6 g |\n| 1 ounce (oz) | g | 28.35 g |\n| 1 atomic mass unit (u) | kg | $1.66 \\times 10^{-27}$ kg |"
   },
   {
    "title": "Time",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 minute | s | 60 s |\n| 1 hour | s | 3600 s |\n| 1 day | s | 86 400 s |\n| 1 week | days | 7 days |\n| 1 year | days | 365 days (366 in a leap year) |\n| 1 year | s | about $3.15 \\times 10^{7}$ s |\n| 1 ms | s | $10^{-3}$ s |\n| 1 µs | s | $10^{-6}$ s |"
   },
   {
    "title": "Temperature",
    "body": "- Celsius to kelvin: $T(\\text{K}) = \\theta(^\\circ\\text{C}) + 273$ (exactly 273.15)\n- Kelvin to Celsius: $\\theta(^\\circ\\text{C}) = T(\\text{K}) - 273$\n- Celsius to Fahrenheit: $F = \\frac{9}{5}C + 32$\n- Fahrenheit to Celsius: $C = \\frac{5}{9}(F - 32)$\n- A **temperature change** of 1 °C is the same as 1 K.\n\n| | °C | K | °F |\n|---|---|---|---|\n| Absolute zero | −273 | 0 | −459.7 |\n| Ice melts | 0 | 273 | 32 |\n| Body temperature | 37 | 310 | 98.6 |\n| Water boils (1 atm) | 100 | 373 | 212 |"
   },
   {
    "title": "Speed, pressure, energy and power",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 km/h | m/s | $\\frac{5}{18}$ m/s (divide by 3.6) |\n| 1 m/s | km/h | 3.6 km/h |\n| 1 knot | km/h | 1.852 km/h |\n| 1 atmosphere (atm) | Pa | $1.013 \\times 10^{5}$ Pa |\n| 1 atm | mmHg | 760 mmHg (76 cmHg) |\n| 1 bar | Pa | $10^{5}$ Pa |\n| 1 Pa | N/m² | 1 N/m² |\n| 1 kWh | J | $3.6 \\times 10^{6}$ J |\n| 1 calorie | J | 4.2 J (4.184 J) |\n| 1 electronvolt (eV) | J | $1.6 \\times 10^{-19}$ J |\n| 1 horsepower (hp) | W | 746 W |\n| 1 kW | W | 1000 W |"
   },
   {
    "title": "Angles",
    "body": "- $\\pi \\text{ rad} = 180^\\circ$\n- Degrees to radians: multiply by $\\frac{\\pi}{180}$\n- Radians to degrees: multiply by $\\frac{180}{\\pi}$\n- $1 \\text{ rad} \\approx 57.3^\\circ$\n- 1 revolution $= 360^\\circ = 2\\pi$ rad\n- 1 rev/s $= 2\\pi$ rad/s; 1 rev/min $= \\frac{2\\pi}{60}$ rad/s"
   },
   {
    "title": "Derived units",
    "body": "| Quantity | Unit | Symbol | In base units |\n|---|---|---|---|\n| Force | newton | N | kg m s⁻² |\n| Work, energy | joule | J | N m = kg m² s⁻² |\n| Power | watt | W | J s⁻¹ |\n| Pressure | pascal | Pa | N m⁻² |\n| Frequency | hertz | Hz | s⁻¹ |\n| Charge | coulomb | C | A s |\n| Potential difference | volt | V | J C⁻¹ = W A⁻¹ |\n| Resistance | ohm | Ω | V A⁻¹ |\n| Capacitance | farad | F | C V⁻¹ |\n| Magnetic flux density | tesla | T | N A⁻¹ m⁻¹ |\n| Magnetic flux | weber | Wb | T m² |\n| Inductance | henry | H | Wb A⁻¹ |\n| Density | — | — | kg m⁻³ |\n| Momentum | — | — | kg m s⁻¹ |\n| Acceleration | — | — | m s⁻² |"
   },
   {
    "title": "Useful constants",
    "body": "| Constant | Value |\n|---|---|\n| Acceleration due to gravity, $g$ | 9.8 m s⁻² (often 10 m s⁻²) |\n| Speed of light, $c$ | $3.0 \\times 10^{8}$ m s⁻¹ |\n| Planck's constant, $h$ | $6.63 \\times 10^{-34}$ J s |\n| Electron charge, $e$ | $1.6 \\times 10^{-19}$ C |\n| Electron mass, $m_e$ | $9.1 \\times 10^{-31}$ kg |\n| Gravitational constant, $G$ | $6.67 \\times 10^{-11}$ N m² kg⁻² |\n| Avogadro's number, $N_A$ | $6.02 \\times 10^{23}$ mol⁻¹ |\n| Gas constant, $R$ | 8.31 J mol⁻¹ K⁻¹ |\n| Coulomb constant, $k = \\frac{1}{4\\pi\\varepsilon_0}$ | $9.0 \\times 10^{9}$ N m² C⁻² |\n| Permittivity of free space, $\\varepsilon_0$ | $8.85 \\times 10^{-12}$ F m⁻¹ |\n| Density of water | 1000 kg m⁻³ (1 g cm⁻³) |\n| Specific heat capacity of water | 4200 J kg⁻¹ K⁻¹ |\n| Speed of sound in air | about 330–340 m s⁻¹ |\n| Radius of the Earth | about $6.4 \\times 10^{6}$ m |"
   }
  ],
  "formulas": [
   {
    "title": "Motion in a straight line",
    "body": "- Speed $= \\dfrac{\\text{distance}}{\\text{time}}$; velocity $= \\dfrac{\\text{displacement}}{\\text{time}}$\n- Acceleration: $a = \\dfrac{v - u}{t}$\n- $v = u + at$\n- $s = ut + \\frac{1}{2}at^2$\n- $v^2 = u^2 + 2as$\n- $s = \\dfrac{(u + v)}{2}\\,t$\n- Free fall: use $a = g$ (falling) or $a = -g$ (thrown upward)\n- Area under a velocity–time graph = distance; gradient = acceleration\n\n$u$ = initial velocity, $v$ = final velocity, $a$ = acceleration, $t$ = time, $s$ = displacement."
   },
   {
    "title": "Projectiles",
    "body": "For a projectile fired at speed $u$ at angle $\\theta$ to the horizontal:\n- Time to maximum height: $t = \\dfrac{u\\sin\\theta}{g}$\n- Time of flight: $T = \\dfrac{2u\\sin\\theta}{g}$\n- Maximum height: $H = \\dfrac{u^2\\sin^2\\theta}{2g}$\n- Range: $R = \\dfrac{u^2\\sin 2\\theta}{g}$\n- Maximum range (at $45^\\circ$): $R_{max} = \\dfrac{u^2}{g}$\n- Horizontal velocity stays $u\\cos\\theta$ throughout."
   },
   {
    "title": "Force, momentum and Newton's laws",
    "body": "- $F = ma$\n- Weight: $W = mg$\n- Momentum: $p = mv$\n- Impulse: $Ft = mv - mu$ (change in momentum)\n- Conservation of momentum: $m_1u_1 + m_2u_2 = m_1v_1 + m_2v_2$\n- After collision, if bodies stick together: $m_1u_1 + m_2u_2 = (m_1 + m_2)v$\n- Friction: $F = \\mu R$ ($\\mu$ = coefficient of friction, $R$ = normal reaction)\n- Moment of a force $= F \\times d$ (perpendicular distance from the pivot)\n- Principle of moments: sum of clockwise moments = sum of anticlockwise moments\n- Hooke's law: $F = ke$\n- Energy stored in a spring: $E = \\frac{1}{2}ke^2 = \\frac{1}{2}Fe$\n- Young's modulus: $E = \\dfrac{\\text{stress}}{\\text{strain}} = \\dfrac{F/A}{e/L} = \\dfrac{FL}{Ae}$"
   },
   {
    "title": "Work, energy, power and machines",
    "body": "- Work: $W = Fs$ (or $W = Fs\\cos\\theta$)\n- Kinetic energy: $KE = \\frac{1}{2}mv^2$\n- Potential energy: $PE = mgh$\n- Power: $P = \\dfrac{W}{t} = Fv$\n- Efficiency $= \\dfrac{\\text{useful output}}{\\text{input}} \\times 100\\%$\n\n**Machines**\n- Mechanical advantage: $MA = \\dfrac{\\text{load}}{\\text{effort}}$\n- Velocity ratio: $VR = \\dfrac{\\text{distance moved by effort}}{\\text{distance moved by load}}$\n- Efficiency $= \\dfrac{MA}{VR} \\times 100\\%$\n- Pulley system: $VR$ = number of rope sections supporting the load\n- Inclined plane: $VR = \\dfrac{1}{\\sin\\theta}$\n- Wheel and axle: $VR = \\dfrac{R}{r}$\n- Screw jack: $VR = \\dfrac{2\\pi r}{p}$ ($r$ = arm length, $p$ = pitch)\n- Gears: $VR = \\dfrac{\\text{teeth on driven gear}}{\\text{teeth on driving gear}}$"
   },
   {
    "title": "Circular motion, gravitation and SHM",
    "body": "- Linear and angular speed: $v = \\omega r$\n- $\\omega = \\dfrac{2\\pi}{T} = 2\\pi f$\n- Centripetal acceleration: $a = \\dfrac{v^2}{r} = \\omega^2 r$\n- Centripetal force: $F = \\dfrac{mv^2}{r} = m\\omega^2 r$\n- Newton's law of gravitation: $F = \\dfrac{Gm_1m_2}{r^2}$\n- $g = \\dfrac{GM}{R^2}$\n- Escape velocity: $v = \\sqrt{2gR}$\n- Orbital speed: $v = \\sqrt{\\dfrac{GM}{r}}$\n- Simple pendulum: $T = 2\\pi\\sqrt{\\dfrac{l}{g}}$\n- Mass on a spring: $T = 2\\pi\\sqrt{\\dfrac{m}{k}}$\n- SHM: $x = A\\sin\\omega t$; maximum speed $v_{max} = \\omega A$; maximum acceleration $= \\omega^2 A$"
   },
   {
    "title": "Density, pressure and fluids",
    "body": "- Density: $\\rho = \\dfrac{m}{V}$\n- Relative density $= \\dfrac{\\text{density of substance}}{\\text{density of water}} = \\dfrac{\\text{weight in air}}{\\text{loss of weight in water}}$\n- Pressure: $P = \\dfrac{F}{A}$\n- Pressure in a liquid: $P = h\\rho g$\n- Total pressure at depth $h$: $P = P_{atm} + h\\rho g$\n- Upthrust = weight of fluid displaced (Archimedes' principle)\n- A floating body displaces its own weight of fluid (law of flotation)\n- Hydraulic press: $\\dfrac{F_1}{A_1} = \\dfrac{F_2}{A_2}$"
   },
   {
    "title": "Heat and gases",
    "body": "- Heat: $Q = mc\\Delta\\theta$\n- Heat capacity: $C = mc$\n- Latent heat: $Q = mL$\n- Linear expansivity: $\\alpha = \\dfrac{L_2 - L_1}{L_1(\\theta_2 - \\theta_1)}$\n- Area expansivity $\\beta = 2\\alpha$; cubic expansivity $\\gamma = 3\\alpha$\n- Boyle's law: $P_1V_1 = P_2V_2$ (constant temperature)\n- Charles's law: $\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}$ (constant pressure)\n- Pressure law: $\\dfrac{P_1}{T_1} = \\dfrac{P_2}{T_2}$ (constant volume)\n- General gas law: $\\dfrac{P_1V_1}{T_1} = \\dfrac{P_2V_2}{T_2}$\n- Ideal gas equation: $PV = nRT$\n\n**Always use kelvin** for $T$ in the gas laws."
   },
   {
    "title": "Waves and sound",
    "body": "- Wave equation: $v = f\\lambda$\n- Period: $T = \\dfrac{1}{f}$\n- Echo: $v = \\dfrac{2d}{t}$\n- Closed pipe (fundamental): $\\lambda = 4l$, so $f = \\dfrac{v}{4l}$\n- Open pipe (fundamental): $\\lambda = 2l$, so $f = \\dfrac{v}{2l}$\n- Resonance tube with end correction $c$: $\\dfrac{\\lambda}{4} = l + c$\n- Stretched string (fundamental): $f = \\dfrac{1}{2l}\\sqrt{\\dfrac{T}{\\mu}}$ ($T$ = tension, $\\mu$ = mass per unit length)\n- Beats: beat frequency $= f_1 - f_2$"
   },
   {
    "title": "Light",
    "body": "- Law of reflection: angle of incidence = angle of reflection\n- Images in two plane mirrors at angle $\\theta$: $n = \\dfrac{360}{\\theta} - 1$\n- Mirror and lens formula: $\\dfrac{1}{f} = \\dfrac{1}{u} + \\dfrac{1}{v}$ (real is positive)\n- Focal length of a curved mirror: $f = \\dfrac{r}{2}$\n- Magnification: $m = \\dfrac{v}{u} = \\dfrac{\\text{image height}}{\\text{object height}}$\n- Refractive index: $n = \\dfrac{\\sin i}{\\sin r} = \\dfrac{c}{v} = \\dfrac{\\text{real depth}}{\\text{apparent depth}}$\n- Critical angle: $\\sin C = \\dfrac{1}{n}$\n- Power of a lens: $P = \\dfrac{1}{f}$ ($f$ in metres; unit = dioptre)"
   },
   {
    "title": "Electricity",
    "body": "- Charge: $Q = It$\n- Ohm's law: $V = IR$\n- Resistors in series: $R = R_1 + R_2 + R_3 + \\dots$\n- Resistors in parallel: $\\dfrac{1}{R} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2} + \\dots$\n- Two resistors in parallel: $R = \\dfrac{R_1R_2}{R_1 + R_2}$\n- E.m.f. and internal resistance: $E = I(R + r)$; terminal p.d. $V = E - Ir$\n- Power: $P = IV = I^2R = \\dfrac{V^2}{R}$\n- Electrical energy: $W = IVt = I^2Rt$\n- Cost of electricity = energy (kWh) × price per kWh\n- Resistivity: $R = \\dfrac{\\rho L}{A}$\n- Coulomb's law: $F = \\dfrac{kq_1q_2}{r^2}$\n- Electric field: $E = \\dfrac{F}{q} = \\dfrac{V}{d}$\n\n**Capacitors**\n- $C = \\dfrac{Q}{V}$\n- Parallel-plate capacitor: $C = \\dfrac{\\varepsilon A}{d}$\n- In parallel: $C = C_1 + C_2 + \\dots$\n- In series: $\\dfrac{1}{C} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2} + \\dots$\n- Energy stored: $E = \\frac{1}{2}CV^2 = \\frac{1}{2}QV$"
   },
   {
    "title": "Magnetism, induction and a.c.",
    "body": "- Force on a current-carrying conductor: $F = BIL\\sin\\theta$\n- Force on a moving charge: $F = qvB\\sin\\theta$\n- Faraday's law: induced e.m.f. $E = -N\\dfrac{\\Delta\\Phi}{\\Delta t}$\n- Transformer: $\\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p} = \\dfrac{I_p}{I_s}$ (ideal)\n- Transformer efficiency $= \\dfrac{V_sI_s}{V_pI_p} \\times 100\\%$\n- r.m.s. values: $V_{rms} = \\dfrac{V_0}{\\sqrt{2}}$; $I_{rms} = \\dfrac{I_0}{\\sqrt{2}}$\n- Inductive reactance: $X_L = 2\\pi fL$\n- Capacitive reactance: $X_C = \\dfrac{1}{2\\pi fC}$\n- Impedance: $Z = \\sqrt{R^2 + (X_L - X_C)^2}$\n- Resonant frequency: $f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}$"
   },
   {
    "title": "Modern physics",
    "body": "- Photon energy: $E = hf = \\dfrac{hc}{\\lambda}$\n- Photoelectric equation: $hf = W_0 + \\frac{1}{2}mv_{max}^2$; work function $W_0 = hf_0$\n- Stopping potential: $eV_s = \\frac{1}{2}mv_{max}^2$\n- Energy levels: $E_2 - E_1 = hf$\n- de Broglie wavelength: $\\lambda = \\dfrac{h}{mv}$\n- Mass–energy: $E = mc^2$\n- Radioactive decay: $N = N_0\\left(\\frac{1}{2}\\right)^{t/T_{1/2}}$\n- Decay constant: $\\lambda = \\dfrac{0.693}{T_{1/2}}$\n- Mass number $A$ = protons $Z$ + neutrons $N$"
   }
  ]
 },
 {
  "subject": "Chemistry",
  "also": [],
  "conversions": [
   {
    "title": "Volume, mass and temperature",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 dm³ | litre | 1 L |\n| 1 dm³ | cm³ | 1000 cm³ |\n| 1 cm³ | mL | 1 mL |\n| 1 m³ | dm³ | 1000 dm³ |\n| 1 kg | g | 1000 g |\n| 1 g | mg | 1000 mg |\n| 1 tonne | g | $10^{6}$ g |\n\n- cm³ to dm³: divide by 1000. Example: $250\\text{ cm}^3 = 0.25\\text{ dm}^3$\n- Temperature: $T(\\text{K}) = \\theta(^\\circ\\text{C}) + 273$"
   },
   {
    "title": "Pressure",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 atm | mmHg | 760 mmHg |\n| 1 atm | Pa (N/m²) | $1.01 \\times 10^{5}$ Pa (101 325 Pa) |\n| 1 atm | kPa | 101.3 kPa |\n| 1 atm | bar | 1.013 bar |\n| 1 mmHg | Pa | 133.3 Pa |"
   },
   {
    "title": "Moles, molar volume and Avogadro's number",
    "body": "| Quantity | Value |\n|---|---|\n| Avogadro's number, $N_A$ | $6.02 \\times 10^{23}$ particles per mole |\n| Molar volume of a gas at s.t.p. (0 °C, 1 atm) | 22.4 dm³ mol⁻¹ |\n| Molar volume at r.t.p. (about 25 °C, 1 atm) | 24 dm³ mol⁻¹ |\n| s.t.p. | 273 K and 760 mmHg (1 atm) |\n| Faraday constant, $F$ | 96 500 C mol⁻¹ |\n| Gas constant, $R$ | 8.314 J mol⁻¹ K⁻¹ (0.082 atm dm³ mol⁻¹ K⁻¹) |"
   },
   {
    "title": "Concentration units",
    "body": "- **Molar concentration** (mol/dm³, written M) ↔ **mass concentration** (g/dm³):\n  - g/dm³ $=$ mol/dm³ $\\times$ molar mass\n  - mol/dm³ $= \\dfrac{\\text{g/dm}^3}{\\text{molar mass}}$\n- Example: 0.1 mol/dm³ NaOH ($M = 40$ g/mol) $= 0.1 \\times 40 = 4$ g/dm³\n- From cm³ to dm³ in calculations: $n = \\dfrac{C \\times V(\\text{cm}^3)}{1000}$\n- Parts per million: 1 ppm = 1 mg per kg (about 1 mg per dm³ for dilute water solutions)\n- Percentage by mass $= \\dfrac{\\text{mass of solute}}{\\text{mass of solution}} \\times 100\\%$"
   },
   {
    "title": "Energy units",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 kJ | J | 1000 J |\n| 1 calorie | J | 4.184 J |\n| 1 kcal | kJ | 4.184 kJ |\n| 1 eV | J | $1.6 \\times 10^{-19}$ J |"
   }
  ],
  "formulas": [
   {
    "title": "The mole",
    "body": "- From mass: $n = \\dfrac{m}{M}$ ($m$ = mass in g, $M$ = molar mass in g/mol)\n- From particles: $n = \\dfrac{N}{N_A}$\n- From gas volume at s.t.p.: $n = \\dfrac{V}{22.4}$ ($V$ in dm³)\n- From a solution: $n = C \\times V$ ($C$ in mol/dm³, $V$ in dm³)\n- Relative molecular mass = sum of relative atomic masses in the formula\n- Relative atomic mass from isotopes: $A_r = \\dfrac{\\sum(\\text{isotope mass} \\times \\text{abundance})}{100}$"
   },
   {
    "title": "Concentration, dilution and titration",
    "body": "- Concentration: $C = \\dfrac{n}{V}$\n- Dilution: $C_1V_1 = C_2V_2$\n- Titration: $\\dfrac{C_AV_A}{C_BV_B} = \\dfrac{n_A}{n_B}$ ($n_A$, $n_B$ = mole ratio from the balanced equation)\n- Percentage purity $= \\dfrac{\\text{mass of pure substance}}{\\text{mass of impure sample}} \\times 100\\%$\n- Water of crystallisation: find $x$ in $\\text{Na}_2\\text{CO}_3\\cdot x\\text{H}_2\\text{O}$ from $M$ of the hydrated salt\n- Solubility (mol/dm³) $= \\dfrac{\\text{solubility (g/dm}^3)}{\\text{molar mass}}$"
   },
   {
    "title": "Gas laws",
    "body": "- Boyle's law: $P_1V_1 = P_2V_2$\n- Charles's law: $\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}$\n- General gas equation: $\\dfrac{P_1V_1}{T_1} = \\dfrac{P_2V_2}{T_2}$\n- Ideal gas equation: $PV = nRT$\n- Graham's law of diffusion: $\\dfrac{r_1}{r_2} = \\sqrt{\\dfrac{M_2}{M_1}} = \\dfrac{t_2}{t_1}$\n- Dalton's law of partial pressures: $P_{total} = P_1 + P_2 + P_3 + \\dots$\n- Gay-Lussac's law: gases react in simple whole-number ratios by volume\n- Vapour density $= \\dfrac{\\text{relative molecular mass}}{2}$\n\n**Use kelvin** for temperature."
   },
   {
    "title": "Composition, formulas and yield",
    "body": "- Percentage of an element $= \\dfrac{\\text{number of atoms} \\times A_r}{M_r} \\times 100\\%$\n- Empirical formula: divide each mass (or %) by $A_r$, then divide by the smallest answer\n- Molecular formula $= (\\text{empirical formula})_n$, where $n = \\dfrac{M_r}{\\text{empirical formula mass}}$\n- Percentage yield $= \\dfrac{\\text{actual yield}}{\\text{theoretical yield}} \\times 100\\%$"
   },
   {
    "title": "Electrolysis",
    "body": "- Quantity of electricity: $Q = It$ ($I$ in A, $t$ in s)\n- 1 faraday (1 F) = 96 500 C = charge on 1 mole of electrons\n- Mass deposited: $m = \\dfrac{MIt}{zF}$ ($z$ = charge on the ion)\n- Faraday's second law: for the same charge, $\\dfrac{m_1}{m_2} = \\dfrac{M_1/z_1}{M_2/z_2}$"
   },
   {
    "title": "Energy changes and rates",
    "body": "- Heat change: $Q = mc\\Delta T$\n- Molar enthalpy: $\\Delta H = -\\dfrac{mc\\Delta T}{n}$ (negative for exothermic)\n- From bond energies: $\\Delta H = \\sum(\\text{bonds broken}) - \\sum(\\text{bonds formed})$\n- Hess's law: total enthalpy change is the same whatever the route\n- Rate of reaction $= \\dfrac{\\text{change in amount (or concentration)}}{\\text{time taken}}$\n- Equilibrium constant for $a\\text{A} + b\\text{B} \\rightleftharpoons c\\text{C} + d\\text{D}$: $K_c = \\dfrac{[\\text{C}]^c[\\text{D}]^d}{[\\text{A}]^a[\\text{B}]^b}$"
   },
   {
    "title": "Acids, bases and pH",
    "body": "- $\\text{pH} = -\\log_{10}[\\text{H}^+]$\n- $\\text{pOH} = -\\log_{10}[\\text{OH}^-]$\n- $[\\text{H}^+][\\text{OH}^-] = 1.0 \\times 10^{-14}$ at 25 °C ($K_w$)\n- $\\text{pH} + \\text{pOH} = 14$\n- $[\\text{H}^+] = 10^{-\\text{pH}}$\n- pH 7 neutral; below 7 acidic; above 7 alkaline"
   },
   {
    "title": "Atomic structure and radioactivity",
    "body": "- Mass number: $A = Z + N$ (protons + neutrons)\n- Number of electrons in a neutral atom = proton number $Z$\n- Maximum electrons in a shell: $2n^2$\n- Half-life: mass left $= m_0\\left(\\frac{1}{2}\\right)^{t/T_{1/2}}$\n- Alpha decay: $A$ falls by 4, $Z$ falls by 2; beta decay: $A$ same, $Z$ rises by 1"
   }
  ]
 },
 {
  "subject": "Further Mathematics",
  "also": [],
  "conversions": [],
  "formulas": [
   {
    "title": "Permutations, combinations and the binomial theorem",
    "body": "- $n! = n \\times (n - 1) \\times \\dots \\times 2 \\times 1$; $0! = 1$\n- Permutations: ${}^nP_r = \\dfrac{n!}{(n - r)!}$\n- Combinations: ${}^nC_r = \\dfrac{n!}{r!(n - r)!}$\n- Arrangements of $n$ objects with $p$ alike and $q$ alike: $\\dfrac{n!}{p!\\,q!}$\n- Binomial theorem: $(a + b)^n = \\sum_{r=0}^{n} {}^nC_r\\, a^{n-r}b^r$\n- General term: $T_{r+1} = {}^nC_r\\, a^{n-r}b^r$\n- For small $x$: $(1 + x)^n \\approx 1 + nx + \\dfrac{n(n - 1)}{2!}x^2$\n- Binomial probability: $P(X = r) = {}^nC_r\\, p^r q^{n-r}$, with $q = 1 - p$; mean $= np$; variance $= npq$"
   },
   {
    "title": "Matrices and determinants",
    "body": "- For $A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$: $\\det A = ad - bc$\n- Inverse: $A^{-1} = \\dfrac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$ (only if $\\det A \\ne 0$)\n- $AA^{-1} = I$; $(AB)^{-1} = B^{-1}A^{-1}$\n- 3 × 3 determinant: $a_1(b_2c_3 - b_3c_2) - b_1(a_2c_3 - a_3c_2) + c_1(a_2b_3 - a_3b_2)$\n- Cramer's rule (2 × 2): $x = \\dfrac{\\det A_x}{\\det A}$, $y = \\dfrac{\\det A_y}{\\det A}$"
   },
   {
    "title": "Vectors",
    "body": "- Magnitude: $|\\mathbf{a}| = \\sqrt{x^2 + y^2}$ (or $\\sqrt{x^2 + y^2 + z^2}$ in 3D)\n- Unit vector: $\\hat{\\mathbf{a}} = \\dfrac{\\mathbf{a}}{|\\mathbf{a}|}$\n- Direction (2D): $\\tan\\theta = \\dfrac{y}{x}$\n- Dot product: $\\mathbf{a}\\cdot\\mathbf{b} = |\\mathbf{a}||\\mathbf{b}|\\cos\\theta = x_1x_2 + y_1y_2 + z_1z_2$\n- Perpendicular vectors: $\\mathbf{a}\\cdot\\mathbf{b} = 0$\n- Position vector of the point dividing AB in ratio $m:n$: $\\dfrac{n\\mathbf{a} + m\\mathbf{b}}{m + n}$"
   },
   {
    "title": "Polynomials, functions and statistics",
    "body": "- Remainder theorem: when $f(x)$ is divided by $(x - a)$, the remainder is $f(a)$\n- Factor theorem: $(x - a)$ is a factor if $f(a) = 0$\n- Cubic $ax^3 + bx^2 + cx + d = 0$: $\\alpha + \\beta + \\gamma = -\\dfrac{b}{a}$; $\\alpha\\beta + \\beta\\gamma + \\gamma\\alpha = \\dfrac{c}{a}$; $\\alpha\\beta\\gamma = -\\dfrac{d}{a}$\n- Composite function: $(f \\circ g)(x) = f(g(x))$\n- Inverse: if $y = f(x)$, make $x$ the subject, then swap $x$ and $y$\n- Spearman's rank correlation: $\\rho = 1 - \\dfrac{6\\sum d^2}{n(n^2 - 1)}$\n- Equation of a circle with centre $(a, b)$ and radius $r$: $(x - a)^2 + (y - b)^2 = r^2$"
   }
  ]
 },
 {
  "subject": "Biology",
  "also": [],
  "conversions": [
   {
    "title": "Microscope and size units",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 m | mm | 1000 mm |\n| 1 mm | µm (micrometre) | 1000 µm |\n| 1 µm | nm (nanometre) | 1000 nm |\n| 1 mm | nm | $10^{6}$ nm |\n\n- Most cells are measured in micrometres (µm); viruses and organelles in nanometres (nm).\n- Example: a cell 0.02 mm across $= 0.02 \\times 1000 = 20$ µm."
   }
  ],
  "formulas": [
   {
    "title": "Microscopy and growth",
    "body": "- Magnification $= \\dfrac{\\text{image size}}{\\text{actual size}}$\n- Actual size $= \\dfrac{\\text{image size}}{\\text{magnification}}$\n- Total magnification = eyepiece magnification × objective magnification\n- Percentage change in mass $= \\dfrac{\\text{final mass} - \\text{initial mass}}{\\text{initial mass}} \\times 100\\%$\n- Growth rate $= \\dfrac{\\text{change in size}}{\\text{time taken}}$"
   },
   {
    "title": "Ecology",
    "body": "- Population density $= \\dfrac{\\text{number of organisms}}{\\text{area}}$\n- Lincoln index (capture–recapture): $N = \\dfrac{n_1 \\times n_2}{m}$\n  ($n_1$ = number first caught and marked, $n_2$ = number in the second catch, $m$ = marked ones recaptured)\n- Estimated population from quadrats $= \\dfrac{\\text{total counted}}{\\text{number of quadrats}} \\times \\dfrac{\\text{total area}}{\\text{area of one quadrat}}$\n- Frequency (%) $= \\dfrac{\\text{quadrats containing the species}}{\\text{total quadrats}} \\times 100\\%$\n- Only about 10% of energy passes from one trophic level to the next"
   },
   {
    "title": "Genetics ratios",
    "body": "- Monohybrid cross of two heterozygotes ($Tt \\times Tt$): phenotype ratio **3 : 1**; genotype ratio **1 : 2 : 1**\n- Test cross of a heterozygote ($Tt \\times tt$): **1 : 1**\n- Dihybrid cross of two double heterozygotes: **9 : 3 : 3 : 1**\n- Sex determination ($XX \\times XY$): **1 male : 1 female**\n- Probability of each child = probability from the cross (each birth is independent)"
   },
   {
    "title": "Physiology",
    "body": "- Respiratory quotient: $RQ = \\dfrac{\\text{volume of CO}_2\\text{ produced}}{\\text{volume of O}_2\\text{ used}}$ (carbohydrate ≈ 1.0, protein ≈ 0.9, fat ≈ 0.7)\n- Cardiac output = stroke volume × heart rate\n- Body mass index: $BMI = \\dfrac{\\text{mass (kg)}}{\\text{height (m)}^2}$\n- Breathing rate = breaths per minute; pulse rate = beats per minute"
   }
  ]
 },
 {
  "subject": "Geography",
  "also": [],
  "conversions": [
   {
    "title": "Map scales",
    "body": "- Three ways to write a scale: **statement** (1 cm represents 1 km), **representative fraction** (1 : 100 000), and **linear scale** (a drawn line).\n- Statement to RF: change both sides to the same unit. $1\\text{ cm to }1\\text{ km} = 1 : 100\\,000$ (because 1 km = 100 000 cm)\n- RF to statement: divide the second number by 100 000 to get km. $1 : 50\\,000$ means 1 cm represents 0.5 km\n\n| RF | 1 cm on the map represents |\n|---|---|\n| 1 : 25 000 | 0.25 km (250 m) |\n| 1 : 50 000 | 0.5 km |\n| 1 : 100 000 | 1 km |\n| 1 : 250 000 | 2.5 km |\n| 1 : 1 000 000 | 10 km |"
   },
   {
    "title": "Distance, area, time and temperature",
    "body": "- 1 km = 1000 m = 100 000 cm; 1 km² = 100 hectares; 1 hectare = 10 000 m²\n- Time: $15^\\circ$ of longitude = 1 hour; $1^\\circ$ = 4 minutes\n- Places east of Greenwich are ahead (gain time); places west are behind\n- Temperature: $^\\circ\\text{F} = \\frac{9}{5}(^\\circ\\text{C}) + 32$\n- Rainfall: 1 mm of rain on 1 m² = 1 litre of water"
   }
  ],
  "formulas": [
   {
    "title": "Map work",
    "body": "- Ground distance = map distance × scale\n- Map distance $= \\dfrac{\\text{ground distance}}{\\text{scale}}$\n- Ground area = map area × (scale)². Example: at 1 : 50 000, 1 cm² represents $0.5 \\times 0.5 = 0.25$ km²\n- Gradient $= \\dfrac{\\text{vertical interval (difference in height)}}{\\text{horizontal equivalent (ground distance)}}$, written as 1 in $n$ (use the same units)\n- Bearing: measured clockwise from north in three figures"
   },
   {
    "title": "Climate",
    "body": "- Mean daily temperature $= \\dfrac{\\text{maximum} + \\text{minimum}}{2}$\n- Daily (or annual) range = highest temperature − lowest temperature\n- Mean monthly rainfall $= \\dfrac{\\text{total annual rainfall}}{12}$\n- Normal lapse rate: temperature falls by about 6.5 °C for every 1000 m rise in height\n- Relative humidity $= \\dfrac{\\text{actual water vapour}}{\\text{maximum the air can hold}} \\times 100\\%$"
   },
   {
    "title": "Population",
    "body": "- Population density $= \\dfrac{\\text{total population}}{\\text{land area}}$\n- Birth rate (per 1000) $= \\dfrac{\\text{number of live births}}{\\text{total population}} \\times 1000$\n- Death rate (per 1000) $= \\dfrac{\\text{number of deaths}}{\\text{total population}} \\times 1000$\n- Natural increase rate (%) $= \\dfrac{\\text{birth rate} - \\text{death rate}}{10}$\n- Dependency ratio $= \\dfrac{\\text{people aged 0–14 and 65+}}{\\text{people aged 15–64}} \\times 100$"
   }
  ]
 },
 {
  "subject": "Economics",
  "also": [],
  "conversions": [],
  "formulas": [
   {
    "title": "Elasticity",
    "body": "- Price elasticity of demand: $PED = \\dfrac{\\%\\text{ change in quantity demanded}}{\\%\\text{ change in price}}$\n- Using figures: $PED = \\dfrac{\\Delta Q}{\\Delta P} \\times \\dfrac{P}{Q}$\n- Income elasticity $= \\dfrac{\\%\\text{ change in quantity demanded}}{\\%\\text{ change in income}}$\n- Cross elasticity $= \\dfrac{\\%\\text{ change in quantity of good A}}{\\%\\text{ change in price of good B}}$\n- Price elasticity of supply $= \\dfrac{\\%\\text{ change in quantity supplied}}{\\%\\text{ change in price}}$\n- PED > 1 elastic; = 1 unitary; < 1 inelastic (ignore the minus sign)"
   },
   {
    "title": "Costs, revenue and profit",
    "body": "- Total revenue: $TR = P \\times Q$\n- Average revenue: $AR = \\dfrac{TR}{Q}$ (= price)\n- Marginal revenue: $MR = \\dfrac{\\Delta TR}{\\Delta Q}$\n- Total cost: $TC = TFC + TVC$\n- Average cost: $AC = \\dfrac{TC}{Q}$; $AFC = \\dfrac{TFC}{Q}$; $AVC = \\dfrac{TVC}{Q}$\n- Marginal cost: $MC = \\dfrac{\\Delta TC}{\\Delta Q}$\n- Profit = TR − TC; profit is greatest where MC = MR\n- Break-even: TR = TC\n- Average product $= \\dfrac{\\text{total product}}{\\text{units of labour}}$; marginal product = change in total product"
   },
   {
    "title": "National income",
    "body": "- GDP (expenditure method) $= C + I + G + (X - M)$\n- GNP = GDP + net factor income from abroad\n- NNP = GNP − depreciation (capital consumption)\n- National income at factor cost = NNP at market prices − indirect taxes + subsidies\n- Per capita income $= \\dfrac{\\text{national income}}{\\text{population}}$\n- Multiplier: $k = \\dfrac{1}{1 - MPC} = \\dfrac{1}{MPS}$; $MPC + MPS = 1$\n- Change in income = multiplier × change in investment"
   },
   {
    "title": "Prices, money and trade",
    "body": "- Price index $= \\dfrac{\\text{current year price}}{\\text{base year price}} \\times 100$\n- Weighted index $= \\dfrac{\\sum(\\text{index} \\times \\text{weight})}{\\sum \\text{weights}}$\n- Rate of inflation $= \\dfrac{\\text{this year's index} - \\text{last year's index}}{\\text{last year's index}} \\times 100\\%$\n- Unemployment rate $= \\dfrac{\\text{number unemployed}}{\\text{labour force}} \\times 100\\%$\n- Quantity theory of money: $MV = PT$\n- Terms of trade $= \\dfrac{\\text{index of export prices}}{\\text{index of import prices}} \\times 100$\n- Balance of trade = value of visible exports − value of visible imports"
   }
  ]
 },
 {
  "subject": "Financial Accounting",
  "also": [
   "Account",
   "Commerce",
   "Book Keeping"
  ],
  "conversions": [],
  "formulas": [
   {
    "title": "Accounting equation and final accounts",
    "body": "- Assets = Capital + Liabilities; Capital = Assets − Liabilities\n- Cost of sales = opening inventory + purchases + carriage inwards − returns outwards − closing inventory\n- Net sales = sales − returns inwards\n- Gross profit = net sales − cost of sales\n- Net profit = gross profit + other income − expenses\n- Closing capital = opening capital + net profit + capital introduced − drawings\n- Working capital = current assets − current liabilities"
   },
   {
    "title": "Mark-up, margin and discounts",
    "body": "- Mark-up $= \\dfrac{\\text{gross profit}}{\\text{cost of sales}} \\times 100\\%$\n- Margin $= \\dfrac{\\text{gross profit}}{\\text{sales}} \\times 100\\%$\n- Converting: margin $= \\dfrac{\\text{mark-up}}{100 + \\text{mark-up}}$; mark-up $= \\dfrac{\\text{margin}}{100 - \\text{margin}}$ (as fractions). Example: mark-up 25% = margin 20%\n- Trade discount is taken off the list price; cash discount is for paying early"
   },
   {
    "title": "Depreciation",
    "body": "- Straight line: annual depreciation $= \\dfrac{\\text{cost} - \\text{residual value}}{\\text{useful life (years)}}$\n- Reducing balance: depreciation = rate × net book value at the start of the year\n- Net book value = cost − accumulated depreciation\n- Profit or loss on disposal = sale proceeds − net book value"
   },
   {
    "title": "Ratios",
    "body": "- Current ratio $= \\dfrac{\\text{current assets}}{\\text{current liabilities}}$\n- Acid test (quick) ratio $= \\dfrac{\\text{current assets} - \\text{inventory}}{\\text{current liabilities}}$\n- Average inventory $= \\dfrac{\\text{opening inventory} + \\text{closing inventory}}{2}$\n- Rate of inventory turnover $= \\dfrac{\\text{cost of sales}}{\\text{average inventory}}$\n- Return on capital employed $= \\dfrac{\\text{net profit}}{\\text{capital employed}} \\times 100\\%$\n- Net profit percentage $= \\dfrac{\\text{net profit}}{\\text{sales}} \\times 100\\%$"
   },
   {
    "title": "Commerce: interest, commission and insurance",
    "body": "- Simple interest $= \\dfrac{P \\times R \\times T}{100}$\n- Commission = rate × value of sales\n- Insurance premium = rate × sum insured (rates are often given per ₦100 or per ₦1000)\n- Average clause (under-insurance): claim $= \\dfrac{\\text{sum insured}}{\\text{value of property}} \\times \\text{loss}$\n- Turnover = average inventory × rate of turnover"
   }
  ]
 },
 {
  "subject": "Agricultural Science",
  "also": [],
  "conversions": [
   {
    "title": "Land and farm units",
    "body": "| From | To | Value |\n|---|---|---|\n| 1 hectare (ha) | m² | 10 000 m² |\n| 1 acre | m² | about 4047 m² |\n| 1 hectare | acres | about 2.47 acres |\n| 1 km² | hectares | 100 ha |\n| 1 tonne | kg | 1000 kg |\n| 1 bag of fertilizer | kg | usually 50 kg |"
   }
  ],
  "formulas": [
   {
    "title": "Planting and fertilizer",
    "body": "- Plant population $= \\dfrac{\\text{area of land}}{\\text{inter-row spacing} \\times \\text{intra-row spacing}} \\times \\text{seeds per hole}$ (same units throughout)\n- Percentage germination $= \\dfrac{\\text{seeds that germinated}}{\\text{seeds sown}} \\times 100\\%$\n- Quantity of fertilizer $= \\dfrac{\\text{recommended nutrient rate} \\times 100}{\\%\\text{ of the nutrient in the fertilizer}}$ (per hectare)\n- Example: 60 kg N/ha using urea (46% N) $= \\dfrac{60 \\times 100}{46} \\approx 130$ kg of urea per hectare"
   },
   {
    "title": "Animal production and farm business",
    "body": "- Feed conversion ratio $= \\dfrac{\\text{feed eaten}}{\\text{weight gained}}$ (lower is better)\n- Stocking rate $= \\dfrac{\\text{number of animals}}{\\text{area of pasture}}$\n- Gestation: cow about 283 days, goat and sheep about 150 days, pig about 114 days, rabbit about 31 days\n- Gross margin = total revenue − total variable costs\n- Profit = total revenue − total cost"
   }
  ]
 }
];
