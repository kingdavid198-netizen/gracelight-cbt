// Conversions and essential formulas shown on the Conversions & Formulas page.
// One section per syllabus topic (WAEC, NECO, NABTEB, JAMB). Text is Markdown with LaTeX maths ($...$).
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
    "title": "Number and numeration: ratio, percentages and approximation",
    "body": "- Sharing $P$ in the ratio $a : b$: shares are $\\dfrac{a}{a + b} \\times P$ and $\\dfrac{b}{a + b} \\times P$\n- Direct proportion: $\\dfrac{y_1}{x_1} = \\dfrac{y_2}{x_2}$; inverse proportion: $x_1y_1 = x_2y_2$\n- Percentage change $= \\dfrac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%$\n- Increase by $r\\%$: $\\text{old} \\times \\left(1 + \\dfrac{r}{100}\\right)$; decrease: $\\text{old} \\times \\left(1 - \\dfrac{r}{100}\\right)$\n- Percentage error $= \\dfrac{\\text{error}}{\\text{actual value}} \\times 100\\%$\n- Significant figures: count from the first non-zero digit; decimal places count digits after the point\n- Limits of accuracy: a value given to the nearest unit lies within ±0.5 of that unit\n- Average speed $= \\dfrac{\\text{total distance}}{\\text{total time}}$\n- Modular arithmetic: $a \\equiv b \\pmod{m}$ means $a$ and $b$ leave the same remainder when divided by $m$"
   },
   {
    "title": "Indices, surds and logarithms",
    "body": "**Indices**\n- $a^m \\times a^n = a^{m+n}$; $a^m \\div a^n = a^{m-n}$; $(a^m)^n = a^{mn}$\n- $a^0 = 1$; $a^{-n} = \\dfrac{1}{a^n}$; $a^{\\frac{m}{n}} = \\left(\\sqrt[n]{a}\\right)^m$\n- Equations like $2^{2x} - 5(2^x) + 4 = 0$: put $y = 2^x$ to get a quadratic\n\n**Surds**\n- $\\sqrt{ab} = \\sqrt{a}\\sqrt{b}$; $\\sqrt{\\dfrac{a}{b}} = \\dfrac{\\sqrt{a}}{\\sqrt{b}}$\n- Rationalising: $\\dfrac{1}{\\sqrt{a}} = \\dfrac{\\sqrt{a}}{a}$; $\\dfrac{1}{a + \\sqrt{b}} = \\dfrac{a - \\sqrt{b}}{a^2 - b}$\n\n**Logarithms**\n- $\\log_a x = y \\iff a^y = x$\n- $\\log(xy) = \\log x + \\log y$; $\\log\\dfrac{x}{y} = \\log x - \\log y$; $\\log x^n = n\\log x$\n- $\\log_a a = 1$; $\\log_a 1 = 0$; $a^{\\log_a x} = x$\n- Change of base: $\\log_a x = \\dfrac{\\log_b x}{\\log_b a}$; $\\log_a b = \\dfrac{1}{\\log_b a}$\n- To solve $a^x = b$: $x = \\dfrac{\\log b}{\\log a}$\n- Characteristic: $\\log 345 = 2.5378$ (characteristic 2 because $345 = 3.45 \\times 10^2$)"
   },
   {
    "title": "Algebra: expansions, quadratics, polynomials and variation",
    "body": "**Expansions and factors**\n- $(a + b)^2 = a^2 + 2ab + b^2$; $(a - b)^2 = a^2 - 2ab + b^2$\n- $a^2 - b^2 = (a + b)(a - b)$\n- Remainder theorem: the remainder when $f(x)$ is divided by $(x - a)$ is $f(a)$\n- Factor theorem: $(x - a)$ is a factor of $f(x)$ if $f(a) = 0$\n\n**Quadratic equations and functions**\n- Quadratic formula for $ax^2 + bx + c = 0$: $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$\n- Sum of roots $= -\\dfrac{b}{a}$; product of roots $= \\dfrac{c}{a}$\n- Equation from roots $\\alpha$, $\\beta$: $x^2 - (\\alpha + \\beta)x + \\alpha\\beta = 0$\n- Discriminant $b^2 - 4ac$: $> 0$ two real roots; $= 0$ equal roots; $< 0$ no real roots\n- Completing the square: $ax^2 + bx + c = a\\left(x + \\dfrac{b}{2a}\\right)^2 + c - \\dfrac{b^2}{4a}$\n- Turning point and line of symmetry: $x = -\\dfrac{b}{2a}$; minimum if $a > 0$, maximum if $a < 0$; the value there is $c - \\dfrac{b^2}{4a}$\n\n**Variation**\n- Direct $y = kx$; inverse $y = \\dfrac{k}{x}$; joint $y = kxz$; partial $y = a + kx$"
   },
   {
    "title": "Inequalities and linear programming",
    "body": "- Multiplying or dividing an inequality by a negative number reverses the sign\n- $|x| < a \\iff -a < x < a$; $|x| > a \\iff x < -a$ or $x > a$\n- Quadratic inequality $(x - a)(x - b) < 0$ (with $a < b$): $a < x < b$; $> 0$: $x < a$ or $x > b$\n- On a graph, draw a broken line for $<$ or $>$ and a solid line for $\\le$ or $\\ge$, then shade the region the question asks for\n- Linear programming: the maximum or minimum of the objective function is at a corner (vertex) of the feasible region"
   },
   {
    "title": "Sets and binary operations",
    "body": "- Two sets: $n(A \\cup B) = n(A) + n(B) - n(A \\cap B)$\n- Three sets: $n(A \\cup B \\cup C) = n(A) + n(B) + n(C) - n(A \\cap B) - n(A \\cap C) - n(B \\cap C) + n(A \\cap B \\cap C)$\n- A set with $n$ elements has $2^n$ subsets\n- $n(A') = n(U) - n(A)$\n- Binary operation $*$: identity $e$ satisfies $a * e = e * a = a$; inverse $a^{-1}$ satisfies $a * a^{-1} = e$\n- Commutative: $a * b = b * a$; associative: $(a * b) * c = a * (b * c)$"
   },
   {
    "title": "Sequences and series",
    "body": "**Arithmetic progression (AP)**\n- $n$th term: $T_n = a + (n - 1)d$\n- Sum: $S_n = \\dfrac{n}{2}[2a + (n - 1)d] = \\dfrac{n}{2}(a + l)$\n- Arithmetic mean of $a$ and $b$: $\\dfrac{a + b}{2}$\n\n**Geometric progression (GP)**\n- $n$th term: $T_n = ar^{n-1}$\n- Sum: $S_n = \\dfrac{a(r^n - 1)}{r - 1}$ (for $r > 1$) or $\\dfrac{a(1 - r^n)}{1 - r}$ (for $r < 1$)\n- Sum to infinity ($-1 < r < 1$): $S_\\infty = \\dfrac{a}{1 - r}$\n- Geometric mean of $a$ and $b$: $\\sqrt{ab}$\n\n$a$ = first term, $d$ = common difference, $r$ = common ratio, $l$ = last term."
   },
   {
    "title": "Matrices and determinants",
    "body": "- For $A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$: $|A| = ad - bc$\n- Inverse: $A^{-1} = \\dfrac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$ (a matrix with determinant 0 has no inverse)\n- Multiplying: (row of the first) × (column of the second); $m \\times n$ times $n \\times p$ gives $m \\times p$\n- Solving $AX = B$: $X = A^{-1}B$\n- 3 × 3: $\\begin{vmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{vmatrix} = a(ei - fh) - b(di - fg) + c(dh - eg)$"
   },
   {
    "title": "Plane shapes, polygons and similar figures",
    "body": "| Shape | Perimeter | Area |\n|---|---|---|\n| Square (side $l$) | $4l$ | $l^2$ |\n| Rectangle | $2(l + b)$ | $lb$ |\n| Triangle | sum of sides | $\\frac{1}{2}bh$ or $\\frac{1}{2}ab\\sin C$ |\n| Triangle (Hero's formula) | $2s = a + b + c$ | $\\sqrt{s(s-a)(s-b)(s-c)}$ |\n| Parallelogram | $2(a + b)$ | $bh$ |\n| Trapezium | sum of sides | $\\frac{1}{2}(a + b)h$ |\n| Rhombus | $4l$ | $\\frac{1}{2}d_1d_2$ |\n| Kite | $2(a + b)$ | $\\frac{1}{2}d_1d_2$ |\n\n- Pythagoras: $c^2 = a^2 + b^2$; triples 3, 4, 5; 5, 12, 13; 8, 15, 17; 7, 24, 25\n- Sum of interior angles of an $n$-sided polygon $= (n - 2) \\times 180^\\circ$\n- Each interior angle of a regular polygon $= \\dfrac{(n - 2) \\times 180^\\circ}{n}$; each exterior angle $= \\dfrac{360^\\circ}{n}$\n- Area of a regular polygon inscribed in a circle of radius $r$: $\\frac{1}{2}nr^2\\sin\\left(\\dfrac{360^\\circ}{n}\\right)$\n- Exterior angle of a triangle = sum of the two opposite interior angles\n- Similar figures with length ratio $k$: area ratio $k^2$, volume ratio $k^3$"
   },
   {
    "title": "Circles: mensuration and theorems",
    "body": "**Mensuration**\n- Circumference $= 2\\pi r$; area $= \\pi r^2$\n- Arc length $= \\dfrac{\\theta}{360} \\times 2\\pi r$ (or $s = r\\theta$ with $\\theta$ in radians)\n- Sector area $= \\dfrac{\\theta}{360} \\times \\pi r^2$ (or $\\frac{1}{2}r^2\\theta$ in radians)\n- Segment area = sector − triangle $= \\dfrac{\\theta}{360}\\pi r^2 - \\frac{1}{2}r^2\\sin\\theta$\n- Perimeter of a sector $= 2r + \\text{arc length}$\n- Length of a chord $= 2r\\sin\\left(\\dfrac{\\theta}{2}\\right)$\n- A sector folded into a cone: $\\dfrac{\\theta}{360} \\times 2\\pi R = 2\\pi r$ (slant height $= R$)\n\n**Theorems**\n- Angle at the centre = 2 × angle at the circumference\n- Angles in the same segment are equal; angle in a semicircle $= 90^\\circ$\n- Opposite angles of a cyclic quadrilateral add up to $180^\\circ$\n- A tangent is perpendicular to the radius at the point of contact; two tangents from a point are equal\n- Alternate segment theorem: the angle between a tangent and a chord equals the angle in the alternate segment\n- The perpendicular from the centre to a chord bisects the chord\n- Intersecting chords: $AP \\times PB = CP \\times PD$; tangent and secant: $PT^2 = PA \\times PB$"
   },
   {
    "title": "Solid shapes: volume and surface area",
    "body": "| Solid | Volume | Surface area |\n|---|---|---|\n| Cube (side $l$) | $l^3$ | $6l^2$ |\n| Cuboid | $lbh$ | $2(lb + bh + lh)$ |\n| Cylinder | $\\pi r^2h$ | curved $2\\pi rh$; total $2\\pi r(r + h)$ |\n| Cone | $\\frac{1}{3}\\pi r^2h$ | curved $\\pi rl$; total $\\pi r(r + l)$ |\n| Sphere | $\\frac{4}{3}\\pi r^3$ | $4\\pi r^2$ |\n| Hemisphere | $\\frac{2}{3}\\pi r^3$ | curved $2\\pi r^2$; total $3\\pi r^2$ |\n| Pyramid | $\\frac{1}{3} \\times \\text{base area} \\times h$ | base + triangular faces |\n| Prism | cross-section area × length | sum of all faces |\n| Frustum of a cone | $\\frac{1}{3}\\pi h(R^2 + Rr + r^2)$ | curved $\\pi l(R + r)$ |\n\n- Cone slant height: $l = \\sqrt{r^2 + h^2}$\n- Diagonal of a cuboid: $\\sqrt{l^2 + b^2 + h^2}$"
   },
   {
    "title": "Trigonometry",
    "body": "**Ratios and identities**\n- $\\sin\\theta = \\dfrac{\\text{opposite}}{\\text{hypotenuse}}$ (SOH); $\\cos\\theta = \\dfrac{\\text{adjacent}}{\\text{hypotenuse}}$ (CAH); $\\tan\\theta = \\dfrac{\\text{opposite}}{\\text{adjacent}}$ (TOA)\n- $\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}$; $\\sin^2\\theta + \\cos^2\\theta = 1$\n- $1 + \\tan^2\\theta = \\sec^2\\theta$; $1 + \\cot^2\\theta = \\csc^2\\theta$\n- $\\sin(90^\\circ - \\theta) = \\cos\\theta$\n- $\\sin(A \\pm B) = \\sin A\\cos B \\pm \\cos A\\sin B$; $\\cos(A \\pm B) = \\cos A\\cos B \\mp \\sin A\\sin B$\n- $\\sin 2A = 2\\sin A\\cos A$; $\\cos 2A = \\cos^2 A - \\sin^2 A = 1 - 2\\sin^2 A$\n\n**Triangles**\n- Sine rule: $\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$\n- Cosine rule: $a^2 = b^2 + c^2 - 2bc\\cos A$\n- Area of a triangle $= \\frac{1}{2}ab\\sin C$\n\n**Special angles**\n\n| | $0^\\circ$ | $30^\\circ$ | $45^\\circ$ | $60^\\circ$ | $90^\\circ$ |\n|---|---|---|---|---|---|\n| sin | 0 | $\\frac{1}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{\\sqrt{3}}{2}$ | 1 |\n| cos | 1 | $\\frac{\\sqrt{3}}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{1}{2}$ | 0 |\n| tan | 0 | $\\frac{\\sqrt{3}}{3}$ | 1 | $\\sqrt{3}$ | undefined |\n\n**Angles of any size and graphs**\n- Signs in the quadrants: All (0–90°), Sine (90–180°), Tan (180–270°), Cos (270–360°)\n- $\\sin(180^\\circ - \\theta) = \\sin\\theta$; $\\cos(180^\\circ - \\theta) = -\\cos\\theta$; $\\tan(180^\\circ - \\theta) = -\\tan\\theta$\n- $\\sin(180^\\circ + \\theta) = -\\sin\\theta$; $\\cos(360^\\circ - \\theta) = \\cos\\theta$\n- $y = \\sin x$ and $y = \\cos x$: period 360°, range −1 to 1; $y = \\tan x$: period 180°\n- $y = a\\sin bx$: amplitude $|a|$, period $\\dfrac{360^\\circ}{b}$\n- Solving $\\sin x = k$ (0°–360°): $x$ from the calculator and $180^\\circ - x$"
   },
   {
    "title": "Angles of elevation, depression and bearings",
    "body": "- Height of an object: $h = d\\tan\\theta$ ($d$ = horizontal distance, $\\theta$ = angle of elevation)\n- The angle of elevation from A to B equals the angle of depression from B to A\n- Bearings are measured clockwise from north in three figures (e.g. 045°); back bearing = bearing ± 180°\n- Distance between two points on bearings: draw a triangle and use Pythagoras, or the sine or cosine rule"
   },
   {
    "title": "Coordinate geometry",
    "body": "**Points and lines**\n- Distance: $d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$\n- Midpoint: $\\left(\\dfrac{x_1 + x_2}{2},\\ \\dfrac{y_1 + y_2}{2}\\right)$\n- Point dividing AB in the ratio $m : n$: $\\left(\\dfrac{nx_1 + mx_2}{m + n},\\ \\dfrac{ny_1 + my_2}{m + n}\\right)$\n- Gradient: $m = \\dfrac{y_2 - y_1}{x_2 - x_1}$; angle with the $x$-axis: $\\tan\\theta = m$\n- Equation of a line: $y = mx + c$; $y - y_1 = m(x - x_1)$; intercept form $\\dfrac{x}{a} + \\dfrac{y}{b} = 1$\n- Parallel lines: $m_1 = m_2$; perpendicular lines: $m_1m_2 = -1$\n- Angle between two lines: $\\tan\\theta = \\left|\\dfrac{m_1 - m_2}{1 + m_1m_2}\\right|$\n- Perpendicular distance from $(x_0, y_0)$ to $ax + by + c = 0$: $d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$\n- Area of a triangle from coordinates: $\\frac{1}{2}\\left|x_1(y_2 - y_3) + x_2(y_3 - y_1) + x_3(y_1 - y_2)\\right|$\n\n**Circles**\n- Centre $(a, b)$, radius $r$: $(x - a)^2 + (y - b)^2 = r^2$\n- General form $x^2 + y^2 + 2gx + 2fy + c = 0$: centre $(-g, -f)$, radius $\\sqrt{g^2 + f^2 - c}$"
   },
   {
    "title": "Vectors",
    "body": "- Column vector $\\begin{pmatrix} x \\\\ y \\end{pmatrix}$ has magnitude $\\sqrt{x^2 + y^2}$\n- $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$ (position vectors); midpoint of AB: $\\dfrac{\\mathbf{a} + \\mathbf{b}}{2}$\n- Unit vector in the direction of $\\mathbf{a}$: $\\dfrac{\\mathbf{a}}{|\\mathbf{a}|}$\n- Parallel vectors: $\\mathbf{a} = k\\mathbf{b}$\n- In $\\mathbf{i}$, $\\mathbf{j}$ form: $x\\mathbf{i} + y\\mathbf{j}$ has magnitude $\\sqrt{x^2 + y^2}$ and direction $\\tan\\theta = \\dfrac{y}{x}$\n- Dot product: $\\mathbf{a}\\cdot\\mathbf{b} = x_1x_2 + y_1y_2 = |\\mathbf{a}||\\mathbf{b}|\\cos\\theta$"
   },
   {
    "title": "Differentiation",
    "body": "- $\\dfrac{d}{dx}(x^n) = nx^{n-1}$; $\\dfrac{d}{dx}(c) = 0$\n- $\\dfrac{d}{dx}(\\sin x) = \\cos x$; $\\dfrac{d}{dx}(\\cos x) = -\\sin x$; $\\dfrac{d}{dx}(\\tan x) = \\sec^2 x$\n- $\\dfrac{d}{dx}(\\sin ax) = a\\cos ax$; $\\dfrac{d}{dx}(\\cos ax) = -a\\sin ax$\n- $\\dfrac{d}{dx}(e^x) = e^x$; $\\dfrac{d}{dx}(e^{ax}) = ae^{ax}$; $\\dfrac{d}{dx}(a^x) = a^x\\ln a$\n- $\\dfrac{d}{dx}(\\ln x) = \\dfrac{1}{x}$; $\\dfrac{d}{dx}(\\ln f(x)) = \\dfrac{f'(x)}{f(x)}$\n- Product rule: $\\dfrac{d}{dx}(uv) = u\\dfrac{dv}{dx} + v\\dfrac{du}{dx}$\n- Quotient rule: $\\dfrac{d}{dx}\\left(\\dfrac{u}{v}\\right) = \\dfrac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$\n- Chain rule: $\\dfrac{dy}{dx} = \\dfrac{dy}{du} \\times \\dfrac{du}{dx}$\n\n**Uses**\n- Gradient of a curve at a point = value of $\\dfrac{dy}{dx}$ there\n- Tangent at $(x_1, y_1)$: $y - y_1 = m(x - x_1)$; normal: gradient $-\\dfrac{1}{m}$\n- Stationary points: $\\dfrac{dy}{dx} = 0$; maximum if $\\dfrac{d^2y}{dx^2} < 0$, minimum if $> 0$\n- Rates of change: $\\dfrac{dy}{dt} = \\dfrac{dy}{dx} \\times \\dfrac{dx}{dt}$\n- Motion: $v = \\dfrac{ds}{dt}$, $a = \\dfrac{dv}{dt} = \\dfrac{d^2s}{dt^2}$"
   },
   {
    "title": "Integration",
    "body": "- $\\int x^n\\,dx = \\dfrac{x^{n+1}}{n + 1} + c$ ($n \\ne -1$)\n- $\\int (ax + b)^n\\,dx = \\dfrac{(ax + b)^{n+1}}{a(n + 1)} + c$\n- $\\int \\dfrac{1}{x}\\,dx = \\ln x + c$; $\\int e^x\\,dx = e^x + c$; $\\int e^{ax}\\,dx = \\dfrac{1}{a}e^{ax} + c$\n- $\\int \\sin x\\,dx = -\\cos x + c$; $\\int \\cos x\\,dx = \\sin x + c$; $\\int \\sec^2 x\\,dx = \\tan x + c$\n- Definite integral: $\\int_a^b f(x)\\,dx = F(b) - F(a)$; $\\int_a^b f(x)\\,dx = -\\int_b^a f(x)\\,dx$\n- Area under a curve: $A = \\int_a^b y\\,dx$\n- Area between two curves: $\\int_a^b (y_{upper} - y_{lower})\\,dx$\n- Volume of revolution about the $x$-axis: $V = \\pi\\int_a^b y^2\\,dx$\n- Motion: $s = \\int v\\,dt$; $v = \\int a\\,dt$"
   },
   {
    "title": "Statistics",
    "body": "**Averages**\n- Mean: $\\bar{x} = \\dfrac{\\sum x}{n}$; grouped data: $\\bar{x} = \\dfrac{\\sum fx}{\\sum f}$\n- Assumed mean: $\\bar{x} = A + \\dfrac{\\sum fd}{\\sum f}$ ($d = x - A$)\n- Median position (ungrouped): the $\\left(\\dfrac{n + 1}{2}\\right)$th value\n- Grouped median: $L + \\left(\\dfrac{\\frac{N}{2} - F}{f}\\right)c$\n- Grouped mode: $L_1 + \\left(\\dfrac{\\Delta_1}{\\Delta_1 + \\Delta_2}\\right)c$ ($\\Delta_1$, $\\Delta_2$ = differences from the classes before and after)\n\n**Spread**\n- Range = highest − lowest\n- Quartiles from a cumulative frequency curve: $Q_1$ at $\\dfrac{N}{4}$, median at $\\dfrac{N}{2}$, $Q_3$ at $\\dfrac{3N}{4}$; $k$th percentile at $\\dfrac{kN}{100}$\n- Interquartile range $= Q_3 - Q_1$; semi-interquartile range $= \\dfrac{Q_3 - Q_1}{2}$\n- Mean deviation $= \\dfrac{\\sum f|x - \\bar{x}|}{\\sum f}$\n- Variance: $\\sigma^2 = \\dfrac{\\sum f(x - \\bar{x})^2}{\\sum f} = \\dfrac{\\sum fx^2}{\\sum f} - \\bar{x}^2$; standard deviation $\\sigma = \\sqrt{\\text{variance}}$\n- Coefficient of variation $= \\dfrac{\\sigma}{\\bar{x}} \\times 100\\%$\n\n**Charts**\n- Pie chart angle $= \\dfrac{\\text{frequency}}{\\text{total}} \\times 360^\\circ$\n- Histogram with unequal widths: frequency density $= \\dfrac{\\text{frequency}}{\\text{class width}}$"
   },
   {
    "title": "Probability",
    "body": "- $P(E) = \\dfrac{\\text{number of favourable outcomes}}{\\text{total outcomes}}$; $0 \\le P(E) \\le 1$\n- $P(\\text{not } E) = 1 - P(E)$\n- $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$; mutually exclusive: $P(A \\text{ or } B) = P(A) + P(B)$\n- Independent events: $P(A \\text{ and } B) = P(A) \\times P(B)$\n- Conditional probability: $P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)}$\n- Expected frequency $= P(E) \\times$ number of trials\n- Two dice: 36 outcomes; three coins: 8 outcomes; a pack of cards: 52 cards (4 suits of 13)"
   },
   {
    "title": "Permutations and combinations",
    "body": "- $n! = n \\times (n - 1) \\times \\dots \\times 1$; $0! = 1$\n- Permutations (order matters): ${}^nP_r = \\dfrac{n!}{(n - r)!}$\n- Combinations (order does not matter): ${}^nC_r = \\dfrac{n!}{r!(n - r)!}$\n- ${}^nC_r = {}^nC_{n-r}$\n- Arrangements of letters with repeats, e.g. ALABAMA: $\\dfrac{7!}{4!}$\n- Arranging $n$ objects in a circle: $(n - 1)!$"
   },
   {
    "title": "Commercial arithmetic: interest, profit, depreciation and taxes",
    "body": "**Interest and depreciation**\n- Simple interest: $I = \\dfrac{PRT}{100}$; amount $A = P + I$\n- Compound interest: $A = P\\left(1 + \\dfrac{R}{100}\\right)^n$; interest $= A - P$\n- Depreciation (reducing balance): $V = P\\left(1 - \\dfrac{R}{100}\\right)^n$\n- Straight-line depreciation per year $= \\dfrac{\\text{cost} - \\text{scrap value}}{\\text{years}}$\n\n**Buying and selling**\n- Profit = selling price − cost price; percentage profit $= \\dfrac{\\text{profit}}{\\text{cost price}} \\times 100\\%$\n- Discount = marked price × discount rate; selling price = marked price − discount\n- Commission = rate × value of goods sold\n- Hire purchase: total cost = deposit + (number of instalments × instalment)\n\n**Taxes, shares and exchange**\n- VAT = rate × price; income tax = rate × taxable income (gross income − allowances)\n- Rates (property tax) = rateable value × rate in the naira\n- Shares: dividend = number of shares × nominal value × rate; yield $= \\dfrac{\\text{dividend}}{\\text{amount invested}} \\times 100\\%$\n- Foreign exchange: amount in new currency = amount × exchange rate (check which way the rate is quoted)"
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
    "title": "Measurement, units and errors",
    "body": "- Absolute error = measured value − true value\n- Percentage error $= \\dfrac{\\text{absolute error}}{\\text{true value}} \\times 100\\%$\n- For a product or quotient, add percentage errors: if $Q = \\dfrac{ab}{c}$, % error in $Q$ = % in $a$ + % in $b$ + % in $c$\n- For a power, multiply: % error in $a^n$ = $n$ × % error in $a$\n- Vernier calipers reading = main scale + (vernier division that lines up × 0.01 cm)\n- Micrometer screw gauge reading = sleeve + (thimble division × 0.01 mm)\n- Density $= \\dfrac{\\text{mass}}{\\text{volume}}$; volume of an irregular solid = rise in water level in a measuring cylinder\n- Dimensions: [M] mass, [L] length, [T] time; both sides of a correct equation have the same dimensions"
   },
   {
    "title": "Scalars, vectors and equilibrium of forces",
    "body": "**Vectors**\n- Scalars have size only (mass, speed, energy); vectors have size and direction (force, velocity, acceleration)\n- Resultant of two perpendicular vectors: $R = \\sqrt{F_1^2 + F_2^2}$, direction $\\tan\\theta = \\dfrac{F_2}{F_1}$\n- Resultant of two vectors at angle $\\theta$: $R = \\sqrt{F_1^2 + F_2^2 + 2F_1F_2\\cos\\theta}$\n- Components: $F_x = F\\cos\\theta$, $F_y = F\\sin\\theta$\n- Relative velocity of A with respect to B: $\\mathbf{v}_{AB} = \\mathbf{v}_A - \\mathbf{v}_B$\n\n**Equilibrium**\n- Conditions: the sum of forces = 0 and the sum of moments about any point = 0\n- Moment of a force $= F \\times d$ (perpendicular distance from the pivot)\n- Principle of moments: sum of clockwise moments = sum of anticlockwise moments\n- Couple (torque) = one force × perpendicular distance between the two forces\n- Three forces in equilibrium (Lami's theorem): $\\dfrac{F_1}{\\sin\\alpha} = \\dfrac{F_2}{\\sin\\beta} = \\dfrac{F_3}{\\sin\\gamma}$\n- Centre of gravity: the point where the whole weight seems to act (stable, unstable and neutral equilibrium)\n\n**Friction and inclined planes**\n- Friction: $F = \\mu R$ ($\\mu$ = coefficient of friction, $R$ = normal reaction)\n- On a smooth slope at angle $\\theta$: force down the slope $= mg\\sin\\theta$; normal reaction $R = mg\\cos\\theta$\n- Acceleration down a smooth slope: $a = g\\sin\\theta$; with friction: $a = g(\\sin\\theta - \\mu\\cos\\theta)$\n- At the point of slipping (limiting friction): $\\mu = \\tan\\theta$"
   },
   {
    "title": "Motion: speed, acceleration and projectiles",
    "body": "**Linear motion**\n- Speed $= \\dfrac{\\text{distance}}{\\text{time}}$; velocity $= \\dfrac{\\text{displacement}}{\\text{time}}$\n- Acceleration: $a = \\dfrac{v - u}{t}$\n- $v = u + at$\n- $s = ut + \\frac{1}{2}at^2$\n- $v^2 = u^2 + 2as$\n- $s = \\dfrac{(u + v)}{2}\\,t$\n- Free fall: use $a = g$ (falling) or $a = -g$ (thrown upward)\n- Velocity–time graph: area under it = distance; gradient = acceleration\n\n**Projectiles** (fired at speed $u$, angle $\\theta$ to the horizontal)\n- Time to maximum height: $t = \\dfrac{u\\sin\\theta}{g}$\n- Time of flight: $T = \\dfrac{2u\\sin\\theta}{g}$\n- Maximum height: $H = \\dfrac{u^2\\sin^2\\theta}{2g}$\n- Range: $R = \\dfrac{u^2\\sin 2\\theta}{g}$; maximum range (at $45^\\circ$): $R_{max} = \\dfrac{u^2}{g}$\n- Horizontal velocity stays $u\\cos\\theta$ throughout\n\n$u$ = initial velocity, $v$ = final velocity, $a$ = acceleration, $t$ = time, $s$ = displacement."
   },
   {
    "title": "Newton's laws, momentum and impulse",
    "body": "- Newton's second law: $F = ma$\n- Weight: $W = mg$\n- Momentum: $p = mv$\n- Impulse: $Ft = mv - mu$ (change in momentum)\n- Conservation of momentum: $m_1u_1 + m_2u_2 = m_1v_1 + m_2v_2$\n- Bodies that stick together after collision: $m_1u_1 + m_2u_2 = (m_1 + m_2)v$\n- Recoil of a gun: $MV = mv$\n- Elastic collision: kinetic energy is conserved; inelastic: kinetic energy is lost\n- Apparent weight in a lift: $R = m(g + a)$ going up with acceleration $a$; $R = m(g - a)$ going down"
   },
   {
    "title": "Elasticity",
    "body": "- Hooke's law: $F = ke$ (up to the elastic limit)\n- Energy stored in a stretched spring or wire: $E = \\frac{1}{2}ke^2 = \\frac{1}{2}Fe$\n- Stress $= \\dfrac{F}{A}$; strain $= \\dfrac{e}{L}$\n- Young's modulus: $E = \\dfrac{\\text{stress}}{\\text{strain}} = \\dfrac{FL}{Ae}$\n- Springs in series: $\\dfrac{1}{k} = \\dfrac{1}{k_1} + \\dfrac{1}{k_2}$; in parallel: $k = k_1 + k_2$"
   },
   {
    "title": "Work, energy, power and machines",
    "body": "- Work: $W = Fs$ (or $W = Fs\\cos\\theta$)\n- Kinetic energy: $KE = \\frac{1}{2}mv^2$\n- Potential energy: $PE = mgh$\n- Power: $P = \\dfrac{W}{t} = Fv$\n- Efficiency $= \\dfrac{\\text{useful output}}{\\text{input}} \\times 100\\%$\n\n**Machines**\n- Mechanical advantage: $MA = \\dfrac{\\text{load}}{\\text{effort}}$\n- Velocity ratio: $VR = \\dfrac{\\text{distance moved by effort}}{\\text{distance moved by load}}$\n- Efficiency $= \\dfrac{MA}{VR} \\times 100\\%$\n- Pulley system: $VR$ = number of rope sections supporting the load\n- Inclined plane: $VR = \\dfrac{1}{\\sin\\theta}$\n- Wheel and axle: $VR = \\dfrac{R}{r}$\n- Screw jack: $VR = \\dfrac{2\\pi r}{p}$ ($r$ = arm length, $p$ = pitch)\n- Gears: $VR = \\dfrac{\\text{teeth on driven gear}}{\\text{teeth on driving gear}}$"
   },
   {
    "title": "Circular motion and rotation",
    "body": "- Linear and angular speed: $v = \\omega r$\n- $\\omega = \\dfrac{2\\pi}{T} = 2\\pi f$\n- Centripetal acceleration: $a = \\dfrac{v^2}{r} = \\omega^2 r$\n- Centripetal force: $F = \\dfrac{mv^2}{r} = m\\omega^2 r$\n- Torque: $\\tau = I\\alpha$\n- Angular momentum: $L = I\\omega$ (conserved when no external torque acts)\n- Rotational kinetic energy: $KE = \\frac{1}{2}I\\omega^2$\n- Angular equations: $\\omega = \\omega_0 + \\alpha t$; $\\theta = \\omega_0t + \\frac{1}{2}\\alpha t^2$; $\\omega^2 = \\omega_0^2 + 2\\alpha\\theta$"
   },
   {
    "title": "Simple harmonic motion",
    "body": "- Displacement: $x = A\\sin\\omega t$\n- Acceleration: $a = -\\omega^2x$ (always towards the centre)\n- Maximum speed $v_{max} = \\omega A$; maximum acceleration $= \\omega^2 A$\n- Speed at displacement $x$: $v = \\omega\\sqrt{A^2 - x^2}$\n- Simple pendulum: $T = 2\\pi\\sqrt{\\dfrac{l}{g}}$\n- Mass on a spring: $T = 2\\pi\\sqrt{\\dfrac{m}{k}}$\n- $f = \\dfrac{1}{T}$; $\\omega = 2\\pi f$\n- Total energy $= \\frac{1}{2}m\\omega^2A^2$ (shared between kinetic and potential energy)"
   },
   {
    "title": "Gravitational field",
    "body": "- Newton's law of gravitation: $F = \\dfrac{Gm_1m_2}{r^2}$\n- Gravitational field strength: $g = \\dfrac{F}{m} = \\dfrac{GM}{r^2}$ (N kg⁻¹)\n- On the surface: $g = \\dfrac{GM}{R^2}$, so $GM = gR^2$\n- Gravitational potential: $V = -\\dfrac{GM}{r}$ (J kg⁻¹; zero at infinity)\n- Gravitational potential energy: $U = -\\dfrac{GMm}{r}$; work done moving mass $m$: $W = m\\Delta V$\n- Escape velocity: $v_e = \\sqrt{\\dfrac{2GM}{R}} = \\sqrt{2gR}$\n- Orbital speed: $v = \\sqrt{\\dfrac{GM}{r}}$; period of a satellite: $T = 2\\pi\\sqrt{\\dfrac{r^3}{GM}}$\n- Kepler's third law: $T^2 \\propto r^3$"
   },
   {
    "title": "Density, pressure and fluids",
    "body": "**Density and pressure**\n- Density: $\\rho = \\dfrac{m}{V}$\n- Relative density $= \\dfrac{\\text{density of substance}}{\\text{density of water}} = \\dfrac{\\text{weight in air}}{\\text{loss of weight in water}}$\n- Pressure: $P = \\dfrac{F}{A}$\n- Pressure in a liquid: $P = h\\rho g$; total pressure at depth $h$: $P = P_{atm} + h\\rho g$\n- Hydraulic press: $\\dfrac{F_1}{A_1} = \\dfrac{F_2}{A_2}$\n- Atmospheric pressure ≈ 760 mmHg ≈ $1.01 \\times 10^{5}$ Pa (a barometer measures it)\n\n**Upthrust and flotation**\n- Upthrust = weight of fluid displaced (Archimedes' principle)\n- A floating body displaces its own weight of fluid (law of flotation)\n\n**Moving fluids and surface tension**\n- Continuity (flow in a pipe): $A_1v_1 = A_2v_2$\n- Stokes' law (viscous drag on a sphere): $F = 6\\pi\\eta rv$\n- Terminal velocity of a falling sphere: $v = \\dfrac{2r^2g(\\rho - \\sigma)}{9\\eta}$ ($\\rho$ = density of sphere, $\\sigma$ = density of fluid)\n- Surface tension: $\\gamma = \\dfrac{F}{L}$ (N m⁻¹)\n- Capillary rise: $h = \\dfrac{2\\gamma\\cos\\theta}{\\rho gr}$"
   },
   {
    "title": "Temperature and thermometers",
    "body": "- Temperature from a thermometric property $X$: $\\theta = \\dfrac{X_\\theta - X_0}{X_{100} - X_0} \\times 100^\\circ\\text{C}$\n- $X$ can be the length of a mercury thread, the resistance of a wire, the pressure of a gas, or a thermocouple e.m.f.\n- Liquid-in-glass: $\\theta = \\dfrac{l_\\theta - l_0}{l_{100} - l_0} \\times 100$\n- Resistance thermometer: $\\theta = \\dfrac{R_\\theta - R_0}{R_{100} - R_0} \\times 100$\n- Constant-volume gas thermometer: $\\theta = \\dfrac{P_\\theta - P_0}{P_{100} - P_0} \\times 100$\n- Fixed points: ice point 0 °C (lower), steam point 100 °C (upper) at 1 atm\n- Kelvin: $T = \\theta + 273$\n- Clinical thermometer range 35–43 °C, with a constriction so the reading stays"
   },
   {
    "title": "Heat capacity, latent heat and heat transfer",
    "body": "- Heat: $Q = mc\\Delta\\theta$\n- Heat capacity: $C = mc$\n- Method of mixtures: heat lost by hot bodies = heat gained by cold bodies\n- Electrical heating: $IVt = mc\\Delta\\theta$ or $IVt = mL$\n- Latent heat: $Q = mL$\n- Latent heat of fusion of ice ≈ $3.36 \\times 10^{5}$ J kg⁻¹; of vaporisation of water ≈ $2.26 \\times 10^{6}$ J kg⁻¹\n- Cooling curve: temperature stays constant while the state changes\n- Heat conduction: $\\dfrac{Q}{t} = \\dfrac{kA(\\theta_1 - \\theta_2)}{l}$\n- Heat travels by conduction (solids), convection (fluids) and radiation (no medium needed)"
   },
   {
    "title": "Thermal expansion",
    "body": "- Linear expansivity: $\\alpha = \\dfrac{L_2 - L_1}{L_1(\\theta_2 - \\theta_1)}$\n- New length: $L_2 = L_1(1 + \\alpha\\Delta\\theta)$\n- Area expansivity $\\beta = 2\\alpha$; cubic expansivity $\\gamma = 3\\alpha$\n- New volume: $V_2 = V_1(1 + \\gamma\\Delta\\theta)$\n- Density falls as temperature rises: $\\rho_2 = \\dfrac{\\rho_1}{1 + \\gamma\\Delta\\theta}$\n- Real (absolute) expansivity of a liquid = apparent expansivity + cubic expansivity of the container: $\\gamma_r = \\gamma_a + \\gamma_g$\n- Apparent expansivity $= \\dfrac{\\text{mass expelled}}{\\text{mass remaining} \\times \\text{temperature rise}}$ (density bottle method)\n- Anomalous expansion of water: water contracts from 0 °C to 4 °C and is densest at 4 °C\n- Gap to leave in rails or bridges = $L\\alpha\\Delta\\theta$"
   },
   {
    "title": "Gas laws and kinetic theory",
    "body": "- Boyle's law: $P_1V_1 = P_2V_2$ (constant temperature)\n- Charles's law: $\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}$ (constant pressure)\n- Pressure law: $\\dfrac{P_1}{T_1} = \\dfrac{P_2}{T_2}$ (constant volume)\n- General gas law: $\\dfrac{P_1V_1}{T_1} = \\dfrac{P_2V_2}{T_2}$\n- Ideal gas equation: $PV = nRT$\n- Kinetic theory: $P = \\frac{1}{3}\\rho\\overline{c^2}$; $PV = \\frac{1}{3}Nm\\overline{c^2}$\n- Mean kinetic energy of a molecule: $\\frac{1}{2}m\\overline{c^2} = \\frac{3}{2}kT$ ($k = 1.38 \\times 10^{-23}$ J K⁻¹)\n- r.m.s. speed: $c_{rms} = \\sqrt{\\dfrac{3RT}{M}}$\n\n**Always use kelvin** for $T$ in the gas laws."
   },
   {
    "title": "Vapours, boiling and humidity",
    "body": "- A liquid boils when its saturated vapour pressure (s.v.p.) equals the external pressure\n- Higher pressure → higher boiling point (pressure cooker); lower pressure → lower boiling point (mountains)\n- Impurities raise the boiling point and lower the melting point\n- Saturated vapour does not obey Boyle's or Charles's law; unsaturated vapour does (roughly)\n- Evaporation happens at all temperatures, at the surface, and causes cooling\n- Relative humidity $= \\dfrac{\\text{s.v.p. at the dew point}}{\\text{s.v.p. at room temperature}} \\times 100\\%$"
   },
   {
    "title": "Waves",
    "body": "- Wave equation: $v = f\\lambda$\n- Period: $T = \\dfrac{1}{f}$\n- Progressive wave: $y = A\\sin(\\omega t - kx)$, with $k = \\dfrac{2\\pi}{\\lambda}$ and $\\omega = 2\\pi f$\n- Phase difference $= \\dfrac{2\\pi x}{\\lambda}$ for path difference $x$\n- Intensity: $I = \\dfrac{P}{A}$; from a point source $I = \\dfrac{P}{4\\pi r^2}$, so $I \\propto \\dfrac{1}{r^2}$\n- Speed of a wave on a string: $v = \\sqrt{\\dfrac{T}{\\mu}}$\n- Young's double slit: fringe spacing $y = \\dfrac{\\lambda D}{d}$\n- Diffraction grating: $d\\sin\\theta = n\\lambda$\n- Constructive interference: path difference $= n\\lambda$; destructive: $(n + \\frac{1}{2})\\lambda$\n- Transverse waves vibrate at right angles to the direction of travel (light, water); longitudinal waves vibrate along it (sound)"
   },
   {
    "title": "Sound and vibrations in strings and pipes",
    "body": "**Sound**\n- Echo: $v = \\dfrac{2d}{t}$\n- Speed of sound in air rises with temperature: $\\dfrac{v_1}{v_2} = \\sqrt{\\dfrac{T_1}{T_2}}$ ($T$ in kelvin); it does not depend on pressure\n- Sound is fastest in solids, then liquids, then gases; it cannot travel through a vacuum\n- Pitch depends on frequency; loudness on amplitude; quality (timbre) on overtones\n- Beats: beat frequency $= f_1 - f_2$\n- Doppler effect: $f' = f\\left(\\dfrac{v \\pm v_o}{v \\mp v_s}\\right)$ (top signs when source and observer move towards each other)\n\n**Strings and pipes**\n- Stretched string: $f = \\dfrac{1}{2l}\\sqrt{\\dfrac{T}{\\mu}}$; harmonics $f_n = \\dfrac{nv}{2L}$ (all harmonics)\n- Laws of strings: $f \\propto \\dfrac{1}{L}$, $f \\propto \\sqrt{T}$, $f \\propto \\dfrac{1}{\\sqrt{\\mu}}$\n- Closed pipe: fundamental $f = \\dfrac{v}{4l}$; overtones $f = \\dfrac{(2n - 1)v}{4L}$ (odd harmonics only)\n- Open pipe: fundamental $f = \\dfrac{v}{2l}$; harmonics $f_n = \\dfrac{nv}{2L}$ (all harmonics)\n- Resonance tube with end correction $c$: $\\dfrac{\\lambda}{4} = l + c$; for two resonances $\\dfrac{\\lambda}{2} = l_2 - l_1$"
   },
   {
    "title": "Light: propagation, reflection and plane mirrors",
    "body": "- Light travels in straight lines, which explains shadows (umbra and penumbra) and eclipses\n- Pinhole camera magnification: $m = \\dfrac{\\text{image height}}{\\text{object height}} = \\dfrac{\\text{image distance}}{\\text{object distance}}$\n- Laws of reflection: angle of incidence = angle of reflection; incident ray, reflected ray and normal lie in one plane\n- Plane mirror image: virtual, upright, same size, laterally inverted, as far behind the mirror as the object is in front\n- Images in two plane mirrors at angle $\\theta$: $n = \\dfrac{360}{\\theta} - 1$\n- Rotating a mirror through angle $\\theta$ turns the reflected ray through $2\\theta$\n- Speed of light: $c = 3.0 \\times 10^{8}$ m s⁻¹"
   },
   {
    "title": "Refraction, dispersion and the electromagnetic spectrum",
    "body": "**Refraction**\n- Snell's law: $n = \\dfrac{\\sin i}{\\sin r}$\n- $n = \\dfrac{c}{v} = \\dfrac{\\text{real depth}}{\\text{apparent depth}}$\n- Critical angle: $\\sin C = \\dfrac{1}{n}$ (total internal reflection when the angle in the denser medium is greater than $C$)\n- Between two media: $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$\n- Prism (minimum deviation $D$, angle $A$): $n = \\dfrac{\\sin\\left(\\frac{A + D}{2}\\right)}{\\sin\\left(\\frac{A}{2}\\right)}$\n\n**Dispersion and colour**\n- White light splits into colours in a prism because each colour has a different refractive index (violet bends most)\n- Order: red, orange, yellow, green, blue, indigo, violet (ROYGBIV)\n- Primary colours of light: red, green, blue; red + green = yellow; red + blue = magenta; green + blue = cyan\n\n**Electromagnetic spectrum**\n- All electromagnetic waves travel at $c$ in a vacuum and obey $c = f\\lambda$\n- Increasing frequency (decreasing wavelength): radio, microwaves, infrared, visible, ultraviolet, X-rays, gamma rays"
   },
   {
    "title": "Curved mirrors, lenses and optical instruments",
    "body": "**Mirrors and lenses**\n- Mirror and lens formula: $\\dfrac{1}{f} = \\dfrac{1}{u} + \\dfrac{1}{v}$ (real is positive)\n- Focal length of a curved mirror: $f = \\dfrac{r}{2}$\n- Magnification: $m = \\dfrac{v}{u} = \\dfrac{\\text{image height}}{\\text{object height}}$\n- Power of a lens: $P = \\dfrac{1}{f}$ ($f$ in metres; unit = dioptre); converging lens positive, diverging negative\n- Lenses in contact: $\\dfrac{1}{f} = \\dfrac{1}{f_1} + \\dfrac{1}{f_2}$; $P = P_1 + P_2$\n\n**Instruments and the eye**\n- Simple microscope (magnifying glass): $M = 1 + \\dfrac{D}{f}$ ($D$ = 25 cm, the near point)\n- Compound microscope: $M = m_{objective} \\times m_{eyepiece}$\n- Astronomical telescope (normal adjustment): $M = \\dfrac{f_o}{f_e}$; length $= f_o + f_e$\n- Short sight (myopia) is corrected with a diverging lens; long sight (hypermetropia) with a converging lens"
   },
   {
    "title": "Electrostatics and electric fields",
    "body": "- Coulomb's law: $F = \\dfrac{kQ_1Q_2}{r^2} = \\dfrac{Q_1Q_2}{4\\pi\\varepsilon_0 r^2}$\n- Electric field strength: $E = \\dfrac{F}{q}$ (N C⁻¹ or V m⁻¹)\n- Field of a point charge: $E = \\dfrac{kQ}{r^2}$\n- Uniform field between parallel plates: $E = \\dfrac{V}{d}$\n- Electric potential of a point charge: $V = \\dfrac{kQ}{r}$\n- Electric potential energy: $U = \\dfrac{kQq}{r}$\n- Work done moving a charge: $W = qV$\n- Charge accelerated through p.d. $V$: $\\frac{1}{2}mv^2 = qV$\n- Acceleration of a charge in a uniform field: $a = \\dfrac{qE}{m}$\n- Field lines go from positive to negative; equipotentials are at right angles to field lines\n- Charge on an electron $e = 1.6 \\times 10^{-19}$ C; number of electrons $= \\dfrac{Q}{e}$"
   },
   {
    "title": "Capacitors",
    "body": "- Capacitance: $C = \\dfrac{Q}{V}$\n- Parallel-plate capacitor: $C = \\dfrac{\\varepsilon A}{d}$ ($\\varepsilon = \\varepsilon_r\\varepsilon_0$)\n- In parallel: $C = C_1 + C_2 + \\dots$\n- In series: $\\dfrac{1}{C} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2} + \\dots$\n- Energy stored: $E = \\frac{1}{2}CV^2 = \\frac{1}{2}QV = \\dfrac{Q^2}{2C}$\n- Charging: $Q = Q_0(1 - e^{-t/RC})$; discharging: $Q = Q_0e^{-t/RC}$; time constant $\\tau = RC$"
   },
   {
    "title": "Current electricity",
    "body": "**Basics**\n- Charge: $Q = It$\n- Ohm's law: $V = IR$\n- Resistivity: $R = \\dfrac{\\rho L}{A}$\n- Resistance and temperature: $R_\\theta = R_0(1 + \\alpha\\theta)$\n- Resistors in series: $R = R_1 + R_2 + R_3 + \\dots$\n- Resistors in parallel: $\\dfrac{1}{R} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2} + \\dots$; for two: $R = \\dfrac{R_1R_2}{R_1 + R_2}$\n\n**Cells and e.m.f.**\n- $E = I(R + r)$; terminal p.d. $V = E - Ir$\n- $n$ identical cells in series: e.m.f. $= nE$, internal resistance $= nr$; in parallel: e.m.f. $= E$, internal resistance $= \\dfrac{r}{n}$\n- Maximum power is delivered to the load when $R = r$\n\n**Circuits and measuring instruments**\n- Kirchhoff's first law: current into a junction = current out\n- Kirchhoff's second law: around any loop, sum of e.m.f.s = sum of $IR$ drops\n- Potential divider: $V_{out} = \\dfrac{R_2}{R_1 + R_2} \\times V_{in}$\n- Wheatstone bridge (balanced): $\\dfrac{R_1}{R_2} = \\dfrac{R_3}{R_4}$\n- Metre bridge: $\\dfrac{R_1}{R_2} = \\dfrac{l_1}{100 - l_1}$ ($l$ in cm)\n- Potentiometer: $\\dfrac{E_1}{E_2} = \\dfrac{l_1}{l_2}$; internal resistance $r = R\\left(\\dfrac{l_1}{l_2} - 1\\right)$\n- Shunt to make an ammeter: $R_s = \\dfrac{I_gR_g}{I - I_g}$\n- Multiplier to make a voltmeter: $R_m = \\dfrac{V}{I_g} - R_g$"
   },
   {
    "title": "Electrical energy and power",
    "body": "- Power: $P = IV = I^2R = \\dfrac{V^2}{R}$\n- Electrical energy: $W = IVt = I^2Rt = \\dfrac{V^2t}{R}$\n- 1 kWh = $3.6 \\times 10^{6}$ J (the \"unit\" on electricity bills)\n- Cost of electricity = power (kW) × time (h) × price per kWh\n- Fuse rating: choose just above the normal current $I = \\dfrac{P}{V}$\n- Power loss in transmission cables $= I^2R$ (so power is sent at high voltage, low current)"
   },
   {
    "title": "Magnetic fields and forces",
    "body": "- Magnetic flux: $\\Phi = BA\\cos\\theta$ (weber, Wb)\n- Field around a long straight wire: $B = \\dfrac{\\mu_0 I}{2\\pi r}$\n- Field at the centre of a circular coil of $N$ turns: $B = \\dfrac{\\mu_0 NI}{2r}$\n- Field inside a solenoid: $B = \\mu_0 nI$ ($n$ = turns per metre)\n- Force on a current-carrying wire: $F = BIL\\sin\\theta$ (Fleming's left-hand rule)\n- Force on a moving charge: $F = qvB\\sin\\theta$\n- Radius of a charged particle's circular path: $r = \\dfrac{mv}{qB}$\n- Force per metre between two parallel wires: $\\dfrac{F}{L} = \\dfrac{\\mu_0 I_1I_2}{2\\pi d}$ (attract if currents are in the same direction)\n- Torque on a coil in a field: $\\tau = BANI\\cos\\theta$\n- Permeability of free space: $\\mu_0 = 4\\pi \\times 10^{-7}$ H m⁻¹"
   },
   {
    "title": "Electromagnetic induction and transformers",
    "body": "- Faraday's law: $E = -N\\dfrac{\\Delta\\Phi}{\\Delta t}$ (Lenz's law gives the minus sign: the induced current opposes the change)\n- E.m.f. in a straight conductor moving through a field: $E = BLv$ (Fleming's right-hand rule)\n- Peak e.m.f. of an a.c. generator: $E_0 = NBA\\omega$\n- Self-induced e.m.f.: $E = -L\\dfrac{\\Delta I}{\\Delta t}$\n- Energy stored in an inductor: $W = \\frac{1}{2}LI^2$\n- Transformer: $\\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p} = \\dfrac{I_p}{I_s}$ (ideal)\n- Transformer efficiency $= \\dfrac{V_sI_s}{V_pI_p} \\times 100\\%$\n- Step-up: $N_s > N_p$; step-down: $N_s < N_p$"
   },
   {
    "title": "Alternating current",
    "body": "- r.m.s. values: $V_{rms} = \\dfrac{V_0}{\\sqrt{2}}$; $I_{rms} = \\dfrac{I_0}{\\sqrt{2}}$\n- Inductive reactance: $X_L = 2\\pi fL$\n- Capacitive reactance: $X_C = \\dfrac{1}{2\\pi fC}$\n- Impedance: $Z = \\sqrt{R^2 + (X_L - X_C)^2}$; $V = IZ$\n- Phase angle: $\\tan\\phi = \\dfrac{X_L - X_C}{R}$\n- Power: $P = V_{rms}I_{rms}\\cos\\phi$ ($\\cos\\phi$ = power factor)\n- Resonant frequency: $f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}$ (at resonance $X_L = X_C$ and $Z = R$)\n- Pure resistor: $V$ and $I$ in phase; pure inductor: $V$ leads $I$ by 90°; pure capacitor: $I$ leads $V$ by 90°"
   },
   {
    "title": "Conduction through liquids and gases",
    "body": "- Faraday's first law of electrolysis: $m = zIt$ ($z$ = electrochemical equivalent, kg C⁻¹)\n- Faraday's second law: for the same charge, $m \\propto \\dfrac{M}{n}$ (1 F = 96 500 C)\n- Mass deposited: $m = \\dfrac{MIt}{nF}$\n- Electrolytes conduct by movement of ions; metals by movement of electrons\n- Conduction in gases happens at low pressure and high voltage (discharge tubes, fluorescent lamps)"
   },
   {
    "title": "Photoelectric effect, X-rays and energy levels",
    "body": "- Photon energy: $E = hf = \\dfrac{hc}{\\lambda}$\n- Photoelectric equation: $hf = W_0 + \\frac{1}{2}mv_{max}^2$; work function $W_0 = hf_0$ ($f_0$ = threshold frequency)\n- Stopping potential: $eV_s = \\frac{1}{2}mv_{max}^2$\n- Electrons accelerated through p.d. $V$ gain energy $eV$\n- Shortest X-ray wavelength: $eV = hf_{max} = \\dfrac{hc}{\\lambda_{min}}$\n- Photon from a jump between levels: $hf = E_{upper} - E_{lower}$\n- Energy of an electron in level $n$ of hydrogen: $E_n = -\\dfrac{13.6}{n^2}$ eV (ionisation energy 13.6 eV)\n- de Broglie wavelength: $\\lambda = \\dfrac{h}{mv}$ (wave–particle duality)\n- Rutherford model: tiny dense positive nucleus (from alpha scattering); Bohr model: electrons in fixed energy levels"
   },
   {
    "title": "Radioactivity",
    "body": "| | Alpha (α) | Beta (β⁻) | Gamma (γ) |\n|---|---|---|---|\n| What it is | helium nucleus ${}^{4}_{2}\\text{He}$ | fast electron ${}^{\\;\\,0}_{-1}e$ | electromagnetic wave |\n| Charge | +2 | −1 | 0 |\n| Penetration | stopped by paper or a few cm of air | stopped by a few mm of aluminium | reduced by thick lead or concrete |\n| Ionising power | highest | medium | lowest |\n| In a magnetic/electric field | bent slightly | bent strongly, opposite way to α | not bent |\n\n**Decay equations** (mass number $A$ and proton number $Z$ must balance on both sides)\n- Alpha decay: ${}^{A}_{Z}\\text{X} \\rightarrow {}^{A-4}_{Z-2}\\text{Y} + {}^{4}_{2}\\text{He}$\n- Beta-minus decay: ${}^{A}_{Z}\\text{X} \\rightarrow {}^{\\;\\;A}_{Z+1}\\text{Y} + {}^{\\;\\,0}_{-1}e$ (a neutron changes into a proton)\n- Beta-plus (positron) decay: ${}^{A}_{Z}\\text{X} \\rightarrow {}^{\\;\\;A}_{Z-1}\\text{Y} + {}^{0}_{+1}e$\n- Gamma emission: no change in $A$ or $Z$ (the nucleus loses energy)\n- After $a$ alpha and $b$ beta decays: new $A = A - 4a$; new $Z = Z - 2a + b$\n\n**Half-life and activity**\n- Amount left: $N = N_0\\left(\\frac{1}{2}\\right)^{n}$, where $n = \\dfrac{t}{T_{1/2}}$ (number of half-lives)\n- Exponential form: $N = N_0e^{-\\lambda t}$\n- Decay constant: $\\lambda = \\dfrac{\\ln 2}{T_{1/2}} = \\dfrac{0.693}{T_{1/2}}$\n- Activity: $A = \\lambda N$; also $A = A_0\\left(\\frac{1}{2}\\right)^{t/T_{1/2}}$ (unit: becquerel, 1 Bq = 1 decay per second)\n- Age from activity (e.g. carbon-14 dating, $T_{1/2} \\approx 5730$ years): $t = \\dfrac{T_{1/2}}{0.693}\\ln\\dfrac{A_0}{A}$\n- Fraction decayed $= 1 - \\left(\\frac{1}{2}\\right)^{n}$\n- Count rate measured = source count rate + background count (subtract the background first)\n\n**Uses and safety:** tracers, radiotherapy, sterilising, thickness gauges, carbon dating. Keep a distance, use tongs, store in lead boxes, limit exposure time."
   },
   {
    "title": "Nuclear energy: binding energy, fission and fusion",
    "body": "- Mass number: $A = Z + N$ (protons + neutrons)\n- Mass–energy: $E = mc^2$\n- Mass defect: $\\Delta m = (Zm_p + Nm_n) - M_{nucleus}$\n- Binding energy: $E = \\Delta mc^2$; 1 u ≈ 931.5 MeV\n- Binding energy per nucleon $= \\dfrac{E}{A}$ (higher means more stable; iron-56 is near the top)\n- Energy released in fission or fusion = (mass before − mass after) × $c^2$\n- Fission: a heavy nucleus splits when hit by a neutron (chain reaction in reactors); fusion: light nuclei join (the sun)"
   },
   {
    "title": "Electronics",
    "body": "- Semiconductors: intrinsic (pure); n-type (extra electrons, doped with group 5); p-type (holes, doped with group 3)\n- Diode: conducts in forward bias (about 0.7 V for silicon); blocks in reverse bias; used for rectification\n- Transistor currents: $I_E = I_B + I_C$; current gain $\\beta = \\dfrac{I_C}{I_B}$\n- Logic gates: AND (output 1 only if both inputs are 1), OR (1 if either is 1), NOT (inverts), NAND = NOT AND, NOR = NOT OR"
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
    "title": "Separation techniques and purity",
    "body": "- Chromatography: $R_f = \\dfrac{\\text{distance moved by the spot}}{\\text{distance moved by the solvent front}}$ (always less than 1)\n- Pure substances have sharp, fixed melting and boiling points\n- Fractional distillation separates miscible liquids with different boiling points (e.g. crude oil, liquid air)\n- Other methods: filtration, evaporation, crystallisation, sublimation, separating funnel, magnetism, centrifugation"
   },
   {
    "title": "Laws of chemical combination",
    "body": "- Law of conservation of mass: total mass of reactants = total mass of products\n- Law of definite (constant) proportions: a compound always contains the same elements in the same ratio by mass\n- Law of multiple proportions: when two elements form more than one compound, the masses of one that combine with a fixed mass of the other are in a simple whole-number ratio\n- Gay-Lussac's law: gases react in simple whole-number volume ratios (same temperature and pressure)\n- Avogadro's law: equal volumes of gases at the same temperature and pressure contain equal numbers of molecules ($V \\propto n$)"
   },
   {
    "title": "The mole and stoichiometry",
    "body": "**The mole**\n- From mass: $n = \\dfrac{m}{M}$ ($m$ in g, $M$ = molar mass in g/mol)\n- From particles: $n = \\dfrac{N}{N_A}$ ($N_A = 6.02 \\times 10^{23}$)\n- From gas volume at s.t.p.: $n = \\dfrac{V}{22.4}$ ($V$ in dm³; use 24 dm³ at r.t.p.)\n- From a solution: $n = C \\times V$ ($C$ in mol/dm³, $V$ in dm³)\n- Relative molecular mass = sum of relative atomic masses in the formula\n\n**Formulas and composition**\n- Percentage of an element $= \\dfrac{\\text{number of atoms} \\times A_r}{M_r} \\times 100\\%$\n- Empirical formula: divide each mass (or %) by $A_r$, then divide by the smallest answer\n- Molecular formula $= (\\text{empirical formula})_n$, where $n = \\dfrac{M_r}{\\text{empirical formula mass}}$\n\n**Reacting quantities**\n- Steps: balanced equation → moles of the known substance → mole ratio → moles of the unknown → mass or volume\n- Limiting reagent: the reactant used up first (compare moles available with the mole ratio); it fixes the amount of product\n- Excess left = moles available − moles that react\n- Percentage yield $= \\dfrac{\\text{actual yield}}{\\text{theoretical yield}} \\times 100\\%$\n- Percentage purity $= \\dfrac{\\text{mass of pure substance}}{\\text{mass of impure sample}} \\times 100\\%$"
   },
   {
    "title": "Solutions: concentration, titration and solubility",
    "body": "**Concentration and titration**\n- Concentration: $C = \\dfrac{n}{V}$; mass concentration (g/dm³) = molar concentration × molar mass\n- Dilution: $C_1V_1 = C_2V_2$\n- Titration: $\\dfrac{C_AV_A}{C_BV_B} = \\dfrac{n_A}{n_B}$ ($n_A$, $n_B$ = mole ratio from the balanced equation)\n- Water of crystallisation: find $x$ in $\\text{Na}_2\\text{CO}_3\\cdot x\\text{H}_2\\text{O}$ from $M$ of the hydrated salt; % water $= \\dfrac{18x}{M_r} \\times 100\\%$\n\n**Solubility**\n- Solubility = maximum mass of solute that dissolves in 100 g of water at a given temperature (or in mol/dm³)\n- Solubility in mol/dm³ $= \\dfrac{\\text{mass dissolved per dm}^3}{\\text{molar mass}}$\n- Mass of crystals formed on cooling = solubility at the higher temperature − solubility at the lower temperature (per 100 g water); scale by $\\dfrac{W}{100}$ for $W$ g of water\n- Most solids are more soluble in hot water; gases are less soluble as temperature rises\n- Saturated: no more solute dissolves; supersaturated: holds more than it normally can"
   },
   {
    "title": "Gas laws and kinetic theory",
    "body": "- Boyle's law: $P_1V_1 = P_2V_2$\n- Charles's law: $\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}$\n- General gas equation: $\\dfrac{P_1V_1}{T_1} = \\dfrac{P_2V_2}{T_2}$\n- Ideal gas equation: $PV = nRT$\n- Graham's law of diffusion: $\\dfrac{r_1}{r_2} = \\sqrt{\\dfrac{M_2}{M_1}} = \\dfrac{t_2}{t_1}$\n- Dalton's law of partial pressures: $P_{total} = P_1 + P_2 + P_3 + \\dots$\n- Mole fraction: $x_\\text{A} = \\dfrac{n_\\text{A}}{n_{total}}$; partial pressure $p_\\text{A} = x_\\text{A}P_{total}$\n- Molar mass from gas density: $M = \\dfrac{\\rho RT}{P}$\n- Molar mass $= 2 \\times$ vapour density\n- Average kinetic energy of gas molecules is proportional to the kelvin temperature\n- Real gases behave most like ideal gases at high temperature and low pressure\n\n**Use kelvin** for temperature."
   },
   {
    "title": "Atomic structure, isotopes and the periodic table",
    "body": "- Mass number: $A = Z + N$ (protons + neutrons); a neutral atom has $Z$ electrons\n- Isotopes: same $Z$, different $A$ (different numbers of neutrons)\n- Relative atomic mass from isotopes: $A_r = \\dfrac{\\sum(\\text{isotope mass} \\times \\text{abundance})}{100}$\n- Electrons in shell $n$: at most $2n^2$; orbitals in shell $n$: $n^2$\n- Sub-shells: s holds 2, p holds 6, d holds 10, f holds 14 electrons\n- Filling order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p …\n- Energy of a photon emitted between levels: $\\Delta E = hf$\n- Group number (main groups) = number of outer electrons; period number = number of shells\n- Across a period: atomic radius decreases; ionisation energy and electronegativity increase\n- Down a group: atomic radius increases; ionisation energy and electronegativity decrease"
   },
   {
    "title": "Radioactivity and nuclear chemistry",
    "body": "| | Alpha (α) | Beta (β⁻) | Gamma (γ) |\n|---|---|---|---|\n| What it is | helium nucleus ${}^{4}_{2}\\text{He}$ | fast electron ${}^{\\;\\,0}_{-1}e$ | electromagnetic wave |\n| Charge | +2 | −1 | 0 |\n| Penetration | stopped by paper or a few cm of air | stopped by a few mm of aluminium | reduced by thick lead or concrete |\n| Ionising power | highest | medium | lowest |\n| In a magnetic/electric field | bent slightly | bent strongly, opposite way to α | not bent |\n\n**Nuclear equations** (balance mass numbers on top and proton numbers below)\n- Alpha: ${}^{238}_{\\;\\,92}\\text{U} \\rightarrow {}^{234}_{\\;\\,90}\\text{Th} + {}^{4}_{2}\\text{He}$ ($A$ falls by 4, $Z$ by 2)\n- Beta: ${}^{14}_{\\;\\,6}\\text{C} \\rightarrow {}^{14}_{\\;\\,7}\\text{N} + {}^{\\;\\,0}_{-1}e$ ($A$ same, $Z$ rises by 1)\n- Artificial transmutation: ${}^{14}_{\\;\\,7}\\text{N} + {}^{4}_{2}\\text{He} \\rightarrow {}^{17}_{\\;\\,8}\\text{O} + {}^{1}_{1}\\text{H}$\n- Fission: a heavy nucleus (e.g. U-235) splits when hit by a neutron, releasing energy and more neutrons (chain reaction)\n- Fusion: light nuclei join, e.g. ${}^{2}_{1}\\text{H} + {}^{3}_{1}\\text{H} \\rightarrow {}^{4}_{2}\\text{He} + {}^{1}_{0}n$ (the sun's energy)\n\n**Half-life**\n- Mass left $= m_0\\left(\\frac{1}{2}\\right)^{t/T_{1/2}}$\n- Number of half-lives $= \\dfrac{t}{T_{1/2}}$; e.g. after 3 half-lives, $\\frac{1}{8}$ remains\n- Decay constant $\\lambda = \\dfrac{0.693}{T_{1/2}}$; $N = N_0e^{-\\lambda t}$\n- Energy released: $E = \\Delta mc^2$ (1 u ≈ 931 MeV)"
   },
   {
    "title": "Acids, bases, salts and pH",
    "body": "**pH**\n- $\\text{pH} = -\\log_{10}[\\text{H}^+]$; $[\\text{H}^+] = 10^{-\\text{pH}}$\n- $\\text{pOH} = -\\log_{10}[\\text{OH}^-]$\n- $[\\text{H}^+][\\text{OH}^-] = 1.0 \\times 10^{-14}$ at 25 °C ($K_w$); $\\text{pH} + \\text{pOH} = 14$\n- pH 7 neutral; below 7 acidic; above 7 alkaline\n\n**Weak acids, bases and buffers**\n- Acid dissociation constant: $K_a = \\dfrac{[\\text{H}^+][\\text{A}^-]}{[\\text{HA}]}$; $pK_a = -\\log K_a$\n- pH of a weak acid: $[\\text{H}^+] = \\sqrt{K_a \\times C}$; degree of dissociation $\\alpha = \\sqrt{\\dfrac{K_a}{C}}$\n- Base: $K_b = \\dfrac{[\\text{BH}^+][\\text{OH}^-]}{[\\text{B}]}$; $K_a \\times K_b = K_w$\n- Buffer (Henderson–Hasselbalch): $\\text{pH} = pK_a + \\log\\dfrac{[\\text{salt}]}{[\\text{acid}]}$\n- Basicity of an acid = number of replaceable hydrogen ions per molecule"
   },
   {
    "title": "Redox and electrochemical cells",
    "body": "- Oxidation = loss of electrons / increase in oxidation number; reduction = gain of electrons / decrease (OIL RIG)\n- Oxidation number rules: element = 0; simple ion = its charge; O = −2 (−1 in peroxides); H = +1 (−1 in metal hydrides); the numbers in a compound add up to 0 (or to the charge of an ion)\n- Cell e.m.f.: $E^\\circ_{cell} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}$ (reduction potentials; right − left)\n- The reaction is feasible when $E^\\circ_{cell} > 0$\n- Nernst equation: $E = E^\\circ - \\dfrac{RT}{nF}\\ln Q$; at 25 °C: $E = E^\\circ - \\dfrac{0.059}{n}\\log Q$\n- Standard hydrogen electrode: $E^\\circ = 0.00$ V\n- Link to energy: $\\Delta G^\\circ = -nFE^\\circ_{cell}$"
   },
   {
    "title": "Electrolysis",
    "body": "- Quantity of electricity: $Q = It$ ($I$ in A, $t$ in s)\n- 1 faraday (1 F) = 96 500 C = charge on 1 mole of electrons\n- Mass deposited: $m = \\dfrac{MIt}{zF}$ ($z$ = charge on the ion)\n- Moles of electrons $= \\dfrac{It}{96\\,500}$\n- Faraday's second law: for the same charge, $\\dfrac{m_1}{m_2} = \\dfrac{M_1/z_1}{M_2/z_2}$\n- Volume of gas at s.t.p. = moles × 22.4 dm³ (e.g. 2 F release 1 mol of $\\text{H}_2$)\n- Cations go to the cathode (reduction); anions go to the anode (oxidation)"
   },
   {
    "title": "Energy changes: enthalpy, entropy and Gibbs free energy",
    "body": "**Types of enthalpy change** (standard: 298 K, 1 atm; kJ mol⁻¹)\n- $\\Delta H_f^\\circ$, **formation**: 1 mole of a compound from its elements in their standard states ($\\Delta H_f^\\circ$ of an element = 0)\n- $\\Delta H_c^\\circ$, **combustion**: 1 mole burnt completely in oxygen (always negative)\n- $\\Delta H_{neut}$, **neutralisation**: 1 mole of water formed from an acid and a base (strong acid + strong base ≈ −57.3 kJ mol⁻¹)\n- $\\Delta H_{sol}$, **solution**; $\\Delta H_{at}$, **atomisation** (1 mole of gaseous atoms)\n- Exothermic: $\\Delta H < 0$ (heat given out); endothermic: $\\Delta H > 0$ (heat taken in)\n\n**Calculating ΔH**\n- Calorimetry: $Q = mc\\Delta T$ (add $C\\Delta T$ for the calorimeter); $\\Delta H = -\\dfrac{Q}{n}$\n- From formation: $\\Delta H_r = \\sum\\Delta H_f(\\text{products}) - \\sum\\Delta H_f(\\text{reactants})$\n- From combustion: $\\Delta H_r = \\sum\\Delta H_c(\\text{reactants}) - \\sum\\Delta H_c(\\text{products})$\n- From bond energies: $\\Delta H = \\sum(\\text{bonds broken}) - \\sum(\\text{bonds formed})$\n- Hess's law: the total enthalpy change is the same whatever route is taken\n- Born–Haber cycle: $\\Delta H_f = \\Delta H_{at}(\\text{metal}) + IE + \\Delta H_{at}(\\text{non-metal}) + EA + \\text{lattice energy}$\n\n**Entropy and Gibbs free energy**\n- $\\Delta S = \\sum S(\\text{products}) - \\sum S(\\text{reactants})$ (J K⁻¹ mol⁻¹); entropy rises from solid → liquid → gas\n- **Gibbs free energy:** $\\Delta G = \\Delta H - T\\Delta S$ (divide $\\Delta S$ by 1000 to use kJ)\n- Spontaneous (feasible) when $\\Delta G < 0$; at equilibrium $\\Delta G = 0$\n- Temperature at which a reaction becomes feasible: $T = \\dfrac{\\Delta H}{\\Delta S}$\n- $\\Delta G^\\circ = -RT\\ln K$; $\\Delta G^\\circ = -nFE^\\circ_{cell}$\n\n| $\\Delta H$ | $\\Delta S$ | Feasible? |\n|---|---|---|\n| − | + | always |\n| + | − | never |\n| − | − | at low temperature |\n| + | + | at high temperature |"
   },
   {
    "title": "Rates of reaction",
    "body": "- Average rate $= \\dfrac{\\text{change in concentration (or amount)}}{\\text{time taken}}$; rate $\\propto \\dfrac{1}{\\text{time}}$\n- Rate equation: $\\text{rate} = k[\\text{A}]^m[\\text{B}]^n$; overall order $= m + n$\n- Zero order: rate does not depend on [A]; first order: rate doubles when [A] doubles; second order: rate × 4 when [A] doubles\n- First-order half-life: $t_{1/2} = \\dfrac{0.693}{k}$\n- Arrhenius equation: $k = Ae^{-E_a/RT}$; $\\ln\\dfrac{k_2}{k_1} = \\dfrac{E_a}{R}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)$\n- Rule of thumb: rate roughly doubles for every 10 °C rise\n- Factors: concentration, pressure (gases), temperature, surface area, catalyst, light"
   },
   {
    "title": "Chemical equilibrium",
    "body": "For $a\\text{A} + b\\text{B} \\rightleftharpoons c\\text{C} + d\\text{D}$:\n- $K_c = \\dfrac{[\\text{C}]^c[\\text{D}]^d}{[\\text{A}]^a[\\text{B}]^b}$ (pure solids and liquids are left out)\n- $K_p = \\dfrac{p_\\text{C}^c\\,p_\\text{D}^d}{p_\\text{A}^a\\,p_\\text{B}^b}$, with partial pressure $p_\\text{A} = \\text{mole fraction} \\times P_{total}$\n- $K_p = K_c(RT)^{\\Delta n}$, where $\\Delta n$ = moles of gaseous products − moles of gaseous reactants\n- Reaction quotient $Q$: if $Q < K$ the reaction moves forward; if $Q > K$ it moves backward\n- Le Chatelier: a system at equilibrium shifts to oppose any change in concentration, pressure or temperature\n- Only temperature changes the value of $K$; a catalyst changes neither $K$ nor the position of equilibrium\n\n**Solubility product**\n- For $\\text{A}_x\\text{B}_y$: $K_{sp} = [\\text{A}^{y+}]^x[\\text{B}^{x-}]^y$\n- For AB with solubility $s$: $K_{sp} = s^2$; for $\\text{AB}_2$: $K_{sp} = 4s^3$\n- A precipitate forms when the ionic product is greater than $K_{sp}$; a common ion lowers solubility"
   },
   {
    "title": "Organic chemistry",
    "body": "| Homologous series | General formula | Functional group | First member |\n|---|---|---|---|\n| Alkanes | $\\text{C}_n\\text{H}_{2n+2}$ | C–C single bonds | methane, $\\text{CH}_4$ |\n| Alkenes | $\\text{C}_n\\text{H}_{2n}$ | C=C | ethene, $\\text{C}_2\\text{H}_4$ |\n| Alkynes | $\\text{C}_n\\text{H}_{2n-2}$ | C≡C | ethyne, $\\text{C}_2\\text{H}_2$ |\n| Alkanols | $\\text{C}_n\\text{H}_{2n+1}\\text{OH}$ | –OH | methanol, $\\text{CH}_3\\text{OH}$ |\n| Alkanoic acids | $\\text{C}_n\\text{H}_{2n+1}\\text{COOH}$ | –COOH | methanoic acid, HCOOH |\n| Esters | $\\text{C}_n\\text{H}_{2n}\\text{O}_2$ | –COO– | methyl methanoate |\n| Alkanals | $\\text{C}_n\\text{H}_{2n+1}\\text{CHO}$ | –CHO | methanal, HCHO |\n| Alkanones | $\\text{C}_n\\text{H}_{2n}\\text{O}$ ($n \\ge 3$) | C=O | propanone |\n| Amines | $\\text{C}_n\\text{H}_{2n+1}\\text{NH}_2$ | –NH₂ | methylamine |\n\n- Successive members differ by $\\text{CH}_2$ (14 g mol⁻¹)\n- Degree of unsaturation (rings + double bonds) for $\\text{C}_c\\text{H}_h$: $\\dfrac{2c + 2 - h}{2}$\n- Combustion of a hydrocarbon: $\\text{C}_x\\text{H}_y + \\left(x + \\dfrac{y}{4}\\right)\\text{O}_2 \\rightarrow x\\text{CO}_2 + \\dfrac{y}{2}\\text{H}_2\\text{O}$\n- Esterification: acid + alkanol ⇌ ester + water"
   },
   {
    "title": "Air and water",
    "body": "- Composition of air by volume: nitrogen ≈ 78%, oxygen ≈ 21%, argon ≈ 0.93%, carbon(IV) oxide ≈ 0.04%, plus water vapour and other noble gases\n- Percentage of oxygen from an experiment $= \\dfrac{\\text{decrease in volume}}{\\text{original volume}} \\times 100\\%$\n- Temporary hardness (calcium/magnesium hydrogencarbonate) is removed by boiling: $\\text{Ca(HCO}_3)_2 \\rightarrow \\text{CaCO}_3 + \\text{H}_2\\text{O} + \\text{CO}_2$\n- Permanent hardness (sulfates and chlorides) is removed by washing soda or ion exchange\n- Efflorescent substances lose water of crystallisation to the air; deliquescent substances absorb water and dissolve; hygroscopic substances absorb water without dissolving"
   }
  ]
 },
 {
  "subject": "Further Mathematics",
  "also": [],
  "conversions": [],
  "formulas": [
   {
    "title": "Functions, polynomials and rational functions",
    "body": "- Domain: the input values allowed; range: the output values produced\n- Composite function: $(f \\circ g)(x) = f(g(x))$\n- Inverse: if $y = f(x)$, make $x$ the subject, then swap $x$ and $y$; $f^{-1}(f(x)) = x$ (only one-to-one functions have inverses)\n- Remainder theorem: dividing $f(x)$ by $(x - a)$ leaves remainder $f(a)$; factor theorem: $(x - a)$ is a factor if $f(a) = 0$\n- Cubic $ax^3 + bx^2 + cx + d = 0$: $\\alpha + \\beta + \\gamma = -\\dfrac{b}{a}$; $\\alpha\\beta + \\beta\\gamma + \\gamma\\alpha = \\dfrac{c}{a}$; $\\alpha\\beta\\gamma = -\\dfrac{d}{a}$\n- Rational function $\\dfrac{P(x)}{Q(x)}$: undefined where $Q(x) = 0$ (vertical asymptotes)\n- Partial fractions: $\\dfrac{px + q}{(x - a)(x - b)} = \\dfrac{A}{x - a} + \\dfrac{B}{x - b}$; repeated factor $(x - a)^2$ gives $\\dfrac{A}{x - a} + \\dfrac{B}{(x - a)^2}$\n- Surds: the conjugate of $a + \\sqrt{b}$ is $a - \\sqrt{b}$; $\\sqrt{a + \\sqrt{b}} = \\sqrt{x} + \\sqrt{y}$ with $x + y = a$ and $4xy = b$"
   },
   {
    "title": "Permutations, combinations and the binomial theorem",
    "body": "- Permutations: ${}^nP_r = \\dfrac{n!}{(n - r)!}$; combinations: ${}^nC_r = \\dfrac{n!}{r!(n - r)!}$\n- Arrangements of $n$ objects with $p$ alike and $q$ alike: $\\dfrac{n!}{p!\\,q!}$\n- Binomial theorem: $(a + b)^n = \\sum_{r=0}^{n} {}^nC_r\\, a^{n-r}b^r$\n- General term: $T_{r+1} = {}^nC_r\\, a^{n-r}b^r$\n- For small $x$: $(1 + x)^n \\approx 1 + nx + \\dfrac{n(n - 1)}{2!}x^2$"
   },
   {
    "title": "Sequences, series and approximations",
    "body": "- $\\sum_{r=1}^{n} r = \\dfrac{n(n + 1)}{2}$; $\\sum_{r=1}^{n} r^2 = \\dfrac{n(n + 1)(2n + 1)}{6}$; $\\sum_{r=1}^{n} r^3 = \\left[\\dfrac{n(n + 1)}{2}\\right]^2$\n- AP: $T_n = a + (n - 1)d$, $S_n = \\dfrac{n}{2}[2a + (n - 1)d]$; GP: $T_n = ar^{n-1}$, $S_\\infty = \\dfrac{a}{1 - r}$\n- $e^x = 1 + x + \\dfrac{x^2}{2!} + \\dfrac{x^3}{3!} + \\dots$\n- $\\ln(1 + x) = x - \\dfrac{x^2}{2} + \\dfrac{x^3}{3} - \\dots$ ($-1 < x \\le 1$)\n- Trapezium rule: $\\int_a^b y\\,dx \\approx \\dfrac{h}{2}\\left[y_0 + y_n + 2(y_1 + y_2 + \\dots + y_{n-1})\\right]$, with $h = \\dfrac{b - a}{n}$\n- Newton–Raphson: $x_{n+1} = x_n - \\dfrac{f(x_n)}{f'(x_n)}$"
   },
   {
    "title": "Matrices and determinants",
    "body": "- For $A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$: $\\det A = ad - bc$\n- Inverse: $A^{-1} = \\dfrac{1}{ad - bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$ (only if $\\det A \\ne 0$)\n- $AA^{-1} = I$; $(AB)^{-1} = B^{-1}A^{-1}$\n- 3 × 3 determinant: $a_1(b_2c_3 - b_3c_2) - b_1(a_2c_3 - a_3c_2) + c_1(a_2b_3 - a_3b_2)$\n- Cramer's rule (2 × 2): $x = \\dfrac{\\det A_x}{\\det A}$, $y = \\dfrac{\\det A_y}{\\det A}$\n- Linear transformation: the image of $\\begin{pmatrix} x \\\\ y \\end{pmatrix}$ is $M\\begin{pmatrix} x \\\\ y \\end{pmatrix}$; area scale factor $= |\\det M|$"
   },
   {
    "title": "Vectors",
    "body": "- Magnitude: $|\\mathbf{a}| = \\sqrt{x^2 + y^2}$ (or $\\sqrt{x^2 + y^2 + z^2}$ in 3D)\n- Unit vector: $\\hat{\\mathbf{a}} = \\dfrac{\\mathbf{a}}{|\\mathbf{a}|}$; direction (2D): $\\tan\\theta = \\dfrac{y}{x}$\n- Dot product: $\\mathbf{a}\\cdot\\mathbf{b} = |\\mathbf{a}||\\mathbf{b}|\\cos\\theta = x_1x_2 + y_1y_2 + z_1z_2$\n- Perpendicular vectors: $\\mathbf{a}\\cdot\\mathbf{b} = 0$\n- Position vector of the point dividing AB in ratio $m:n$: $\\dfrac{n\\mathbf{a} + m\\mathbf{b}}{m + n}$"
   },
   {
    "title": "Trigonometry",
    "body": "- $\\tan(A \\pm B) = \\dfrac{\\tan A \\pm \\tan B}{1 \\mp \\tan A\\tan B}$\n- $\\sin 2A = 2\\sin A\\cos A$; $\\cos 2A = 2\\cos^2 A - 1 = 1 - 2\\sin^2 A$; $\\tan 2A = \\dfrac{2\\tan A}{1 - \\tan^2 A}$\n- $\\sin 3A = 3\\sin A - 4\\sin^3 A$; $\\cos 3A = 4\\cos^3 A - 3\\cos A$\n- R-form: $a\\cos\\theta + b\\sin\\theta = R\\cos(\\theta - \\alpha)$, with $R = \\sqrt{a^2 + b^2}$ and $\\tan\\alpha = \\dfrac{b}{a}$; maximum $R$, minimum $-R$\n- $t$-formulae with $t = \\tan\\dfrac{\\theta}{2}$: $\\sin\\theta = \\dfrac{2t}{1 + t^2}$, $\\cos\\theta = \\dfrac{1 - t^2}{1 + t^2}$\n- Sum to product: $\\sin A + \\sin B = 2\\sin\\dfrac{A + B}{2}\\cos\\dfrac{A - B}{2}$; $\\cos A + \\cos B = 2\\cos\\dfrac{A + B}{2}\\cos\\dfrac{A - B}{2}$\n- General solutions: $\\sin\\theta = \\sin\\alpha \\Rightarrow \\theta = 180^\\circ n + (-1)^n\\alpha$; $\\cos\\theta = \\cos\\alpha \\Rightarrow \\theta = 360^\\circ n \\pm \\alpha$; $\\tan\\theta = \\tan\\alpha \\Rightarrow \\theta = 180^\\circ n + \\alpha$"
   },
   {
    "title": "Coordinate geometry and conic sections",
    "body": "- Circle: $(x - a)^2 + (y - b)^2 = r^2$; general form centre $(-g, -f)$, radius $\\sqrt{g^2 + f^2 - c}$\n- Tangent to a circle is perpendicular to the radius at the point of contact\n- Parabola $y^2 = 4ax$: focus $(a, 0)$, directrix $x = -a$\n- Ellipse $\\dfrac{x^2}{a^2} + \\dfrac{y^2}{b^2} = 1$; hyperbola $\\dfrac{x^2}{a^2} - \\dfrac{y^2}{b^2} = 1$\n- Perpendicular distance from a point to a line: $\\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$"
   },
   {
    "title": "Differentiation",
    "body": "- Product, quotient and chain rules as in Mathematics\n- $\\dfrac{d}{dx}(\\sin^{-1}x) = \\dfrac{1}{\\sqrt{1 - x^2}}$; $\\dfrac{d}{dx}(\\tan^{-1}x) = \\dfrac{1}{1 + x^2}$\n- Implicit differentiation: differentiate both sides with respect to $x$, using $\\dfrac{d}{dx}(y^n) = ny^{n-1}\\dfrac{dy}{dx}$\n- Parametric: $\\dfrac{dy}{dx} = \\dfrac{dy/dt}{dx/dt}$\n- Small changes: $\\delta y \\approx \\dfrac{dy}{dx}\\,\\delta x$"
   },
   {
    "title": "Integration",
    "body": "- Integration by parts: $\\int u\\,\\dfrac{dv}{dx}\\,dx = uv - \\int v\\,\\dfrac{du}{dx}\\,dx$\n- Substitution: replace $x$ with a new variable $u$ and change $dx$ to $\\dfrac{dx}{du}\\,du$\n- $\\int \\dfrac{f'(x)}{f(x)}\\,dx = \\ln|f(x)| + c$\n- Mean value of $f$ on $[a, b]$: $\\dfrac{1}{b - a}\\int_a^b f(x)\\,dx$\n- Volume of revolution about the $x$-axis: $V = \\pi\\int_a^b y^2\\,dx$"
   },
   {
    "title": "Complex numbers",
    "body": "- $i^2 = -1$; $z = a + bi$; conjugate $\\bar{z} = a - bi$; $z\\bar{z} = |z|^2$\n- Modulus: $|z| = \\sqrt{a^2 + b^2}$; argument: $\\tan\\theta = \\dfrac{b}{a}$ (check the quadrant)\n- Polar form: $z = r(\\cos\\theta + i\\sin\\theta)$\n- Multiply: multiply the moduli and add the arguments; divide: divide the moduli and subtract the arguments\n- De Moivre's theorem: $(\\cos\\theta + i\\sin\\theta)^n = \\cos n\\theta + i\\sin n\\theta$"
   },
   {
    "title": "Logic",
    "body": "- $p \\land q$ (and) is true only when both are true; $p \\lor q$ (or) is false only when both are false\n- $p \\Rightarrow q$ is false only when $p$ is true and $q$ is false\n- Contrapositive of $p \\Rightarrow q$ is $\\neg q \\Rightarrow \\neg p$ (always equivalent)\n- Converse: $q \\Rightarrow p$; inverse: $\\neg p \\Rightarrow \\neg q$ (not always equivalent to the original)"
   },
   {
    "title": "Statistics and probability distributions",
    "body": "- Binomial: $P(X = r) = {}^nC_r\\,p^r(1 - p)^{n-r}$; mean $np$; variance $np(1 - p)$\n- Poisson: $P(X = r) = \\dfrac{e^{-\\lambda}\\lambda^r}{r!}$; mean = variance = $\\lambda$\n- Normal distribution: standardise with $z = \\dfrac{x - \\mu}{\\sigma}$\n- Expectation: $E(X) = \\sum xP(x)$; variance $= E(X^2) - [E(X)]^2$\n- Spearman's rank correlation: $\\rho = 1 - \\dfrac{6\\sum d^2}{n(n^2 - 1)}$\n- Pearson's correlation: $r = \\dfrac{\\sum(x - \\bar{x})(y - \\bar{y})}{\\sqrt{\\sum(x - \\bar{x})^2\\sum(y - \\bar{y})^2}}$\n- Regression line of $y$ on $x$: $y - \\bar{y} = b(x - \\bar{x})$, with $b = \\dfrac{\\sum(x - \\bar{x})(y - \\bar{y})}{\\sum(x - \\bar{x})^2}$"
   },
   {
    "title": "Mechanics: statics and dynamics",
    "body": "**Statics**\n- Resolving forces: components $F\\cos\\theta$ and $F\\sin\\theta$; in equilibrium, the components in each direction add up to 0\n- Resultant of two forces: $R^2 = P^2 + Q^2 + 2PQ\\cos\\theta$\n- Friction: $F \\le \\mu R$; limiting friction $F = \\mu R$\n- Moments: sum of clockwise moments = sum of anticlockwise moments\n- Centre of mass: $\\bar{x} = \\dfrac{\\sum mx}{\\sum m}$\n\n**Dynamics**\n- Equations of motion: $v = u + at$, $s = ut + \\frac{1}{2}at^2$, $v^2 = u^2 + 2as$\n- Projectile: range $= \\dfrac{u^2\\sin 2\\theta}{g}$; maximum height $= \\dfrac{u^2\\sin^2\\theta}{2g}$; time of flight $= \\dfrac{2u\\sin\\theta}{g}$\n- Newton's second law: $F = ma$; impulse $= Ft = mv - mu$\n- Conservation of momentum: $m_1u_1 + m_2u_2 = m_1v_1 + m_2v_2$\n- Coefficient of restitution: $e = \\dfrac{v_2 - v_1}{u_1 - u_2}$ (0 ≤ e ≤ 1)\n- Work $= Fs\\cos\\theta$; power $= Fv$; kinetic energy $\\frac{1}{2}mv^2$"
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
