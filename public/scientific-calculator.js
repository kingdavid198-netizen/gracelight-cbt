// Scientific calculator engine for the Conversions & Formulas page.
// Reads what students type (no eval): numbers and E-notation, + − × ÷ ^, brackets, implied multiplication (2π, 3(4)),
// x², x³, √, ∛, !, %, nPr/nCr, sin cos tan and their inverses (degrees or radians), sinh cosh tanh,
// log (base 10), ln, abs, 10^x, e^x, constants π and e, and Ans (the last answer).
// Also: quadratic and 2 × 2 simultaneous equation solvers and number-base conversion.
(function (root) {
    const FUNCTIONS = ["asinh", "acosh", "atanh", "asin", "acos", "atan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "log", "ln", "abs", "sqrt", "cbrt", "exp"];
    const SYMBOLS = { "×": "*", "÷": "/", "−": "-", "–": "-", "π": "pi", "√": "sqrt", "∛": "cbrt", "²": "^2", "³": "^3", "⁻¹": "^(-1)" };

    function normalize(text) {
        let s = String(text == null ? "" : text)
            .replace(/sin⁻¹/g, "asin").replace(/cos⁻¹/g, "acos").replace(/tan⁻¹/g, "atan");
        for (const [from, to] of Object.entries(SYMBOLS)) s = s.split(from).join(to);
        return s;
    }

    function tokenize(text) {
        const s = normalize(text);
        const tokens = [];
        let i = 0;
        while (i < s.length) {
            const ch = s[i];
            if (/\s/.test(ch)) { i++; continue; }
            if (/[0-9.]/.test(ch)) {
                let num = "";
                while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
                // E-notation: 3.2E-5 (capital E only, so the constant e stays separate)
                if (s[i] === "E" && /[-+]?[0-9]/.test(s.slice(i + 1, i + 3))) {
                    num += "e";
                    i++;
                    if (s[i] === "-" || s[i] === "+") num += s[i++];
                    while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
                }
                if ((num.split("e")[0].match(/\./g) || []).length > 1 || num === ".") throw new Error("Syntax error");
                tokens.push({ type: "num", value: parseFloat(num) });
                continue;
            }
            if (/[a-zA-Z]/.test(ch)) {
                let word = "";
                while (i < s.length && /[a-zA-Z]/.test(s[i])) word += s[i++];
                // split runs like "pie" or "2pisin" into known names
                let rest = word;
                while (rest) {
                    const name = ["Ans", "pi", ...FUNCTIONS, "P", "C", "e"].find(n => rest.startsWith(n));
                    if (!name) throw new Error("Syntax error");
                    if (name === "P" || name === "C") tokens.push({ type: "op", value: name });
                    else if (FUNCTIONS.includes(name)) tokens.push({ type: "fn", value: name });
                    else tokens.push({ type: "const", value: name });
                    rest = rest.slice(name.length);
                }
                continue;
            }
            if ("+-*/^!%(),".includes(ch)) {
                tokens.push({ type: ch === "(" || ch === ")" ? ch : ch === "," ? "," : "op", value: ch });
                i++;
                continue;
            }
            throw new Error("Syntax error");
        }
        return tokens;
    }

    function factorial(n) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Math error");
        if (n > 170) return Infinity;
        let r = 1;
        for (let k = 2; k <= n; k++) r *= k;
        return r;
    }

    function permutations(n, r) {
        if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) throw new Error("Math error");
        let v = 1;
        for (let k = 0; k < r; k++) v *= n - k;
        return v;
    }

    function combinations(n, r) {
        if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) throw new Error("Math error");
        r = Math.min(r, n - r);
        let v = 1;
        for (let k = 1; k <= r; k++) v = (v * (n - r + k)) / k;
        return Math.round(v);
    }

    // Clean up floating-point noise: 0.1 + 0.2 → 0.3 (keeps tiny values such as 1.6 × 10^-19).
    function tidy(x) {
        if (!Number.isFinite(x)) return x;
        return parseFloat(x.toPrecision(14));
    }

    // For trig results only: sin(180°) gives 1.2e-16 in binary, which is really 0.
    function trig(x) {
        return Math.abs(x) < 1e-13 ? 0 : tidy(x);
    }

    function evaluate(text, options = {}) {
        const degrees = options.angle !== "rad";
        const ans = Number.isFinite(options.ans) ? options.ans : 0;
        const tokens = tokenize(text);
        if (!tokens.length) throw new Error("Empty");
        let pos = 0;
        const peek = () => tokens[pos];
        const take = () => tokens[pos++];
        const toRad = x => (degrees ? (x * Math.PI) / 180 : x);
        const fromRad = x => (degrees ? (x * 180) / Math.PI : x);

        function apply(fn, x) {
            switch (fn) {
                case "sin": return trig(Math.sin(toRad(x)));
                case "cos": return trig(Math.cos(toRad(x)));
                case "tan": {
                    if (trig(Math.cos(toRad(x))) === 0) throw new Error("Math error");
                    return trig(Math.tan(toRad(x)));
                }
                case "asin": if (x < -1 || x > 1) throw new Error("Math error"); return fromRad(Math.asin(x));
                case "acos": if (x < -1 || x > 1) throw new Error("Math error"); return fromRad(Math.acos(x));
                case "atan": return fromRad(Math.atan(x));
                case "sinh": return Math.sinh(x);
                case "cosh": return Math.cosh(x);
                case "tanh": return Math.tanh(x);
                case "asinh": return Math.asinh(x);
                case "acosh": if (x < 1) throw new Error("Math error"); return Math.acosh(x);
                case "atanh": if (x <= -1 || x >= 1) throw new Error("Math error"); return Math.atanh(x);
                case "log": if (x <= 0) throw new Error("Math error"); return Math.log10(x);
                case "ln": if (x <= 0) throw new Error("Math error"); return Math.log(x);
                case "abs": return Math.abs(x);
                case "sqrt": if (x < 0) throw new Error("Math error"); return Math.sqrt(x);
                case "cbrt": return Math.cbrt(x);
                case "exp": return Math.exp(x);
            }
            throw new Error("Syntax error");
        }

        function startsOperand(t) {
            return t && (t.type === "num" || t.type === "const" || t.type === "fn" || t.type === "(");
        }

        // expr := term (('+'|'-') term)*
        function expr() {
            let v = term();
            while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
                const op = take().value;
                const r = term();
                v = op === "+" ? v + r : v - r;
            }
            return v;
        }

        // term := unary (('*'|'/'|'P'|'C'|implied ×) unary)*
        function term() {
            let v = unary();
            for (;;) {
                const t = peek();
                if (t && t.type === "op" && "*/PC".includes(t.value)) {
                    take();
                    const r = unary();
                    if (t.value === "*") v *= r;
                    else if (t.value === "/") { if (r === 0) throw new Error("Math error"); v /= r; }
                    else if (t.value === "P") v = permutations(v, r);
                    else v = combinations(v, r);
                } else if (startsOperand(t)) {
                    v *= unary();
                } else {
                    return v;
                }
            }
        }

        // unary := ('-'|'+') unary | power   (so −2² = −4, as on a calculator)
        function unary() {
            const t = peek();
            if (t && t.type === "op" && (t.value === "-" || t.value === "+")) {
                take();
                const v = unary();
                return t.value === "-" ? -v : v;
            }
            return power();
        }

        // power := postfix ('^' unary)?   (right-associative: 2^3^2 = 2^9)
        function power() {
            const base = postfix();
            if (peek() && peek().type === "op" && peek().value === "^") {
                take();
                const exponent = unary();
                if (base < 0 && !Number.isInteger(exponent)) {
                    // allow odd roots of negatives, e.g. (−8)^(1/3) = −2
                    const inv = 1 / exponent;
                    if (Number.isInteger(Math.round(inv)) && Math.abs(inv - Math.round(inv)) < 1e-9 && Math.round(inv) % 2 !== 0) {
                        return -Math.pow(-base, exponent);
                    }
                    throw new Error("Math error");
                }
                return Math.pow(base, exponent);
            }
            return base;
        }

        // postfix := primary ('!' | '%')*
        function postfix() {
            let v = primary();
            while (peek() && peek().type === "op" && (peek().value === "!" || peek().value === "%")) {
                v = take().value === "!" ? factorial(v) : v / 100;
            }
            return v;
        }

        function primary() {
            const t = take();
            if (!t) throw new Error("Syntax error");
            if (t.type === "num") return t.value;
            if (t.type === "const") return t.value === "pi" ? Math.PI : t.value === "e" ? Math.E : ans;
            if (t.type === "(") {
                const v = expr();
                if (peek() && peek().type === ")") take(); // a missing ")" at the end is allowed
                else if (peek()) throw new Error("Syntax error");
                return v;
            }
            if (t.type === "fn") {
                // sin(30) or sin 30; √9 and √(9) both work
                const arg = peek() && peek().type === "(" ? primary() : power();
                return apply(t.value, arg);
            }
            throw new Error("Syntax error");
        }

        const value = expr();
        if (pos < tokens.length) throw new Error("Syntax error");
        if (Number.isNaN(value)) throw new Error("Math error");
        if (!Number.isFinite(value)) throw new Error("Math error");
        return tidy(value);
    }

    // Display a result: up to 10 significant figures; very large or small numbers in standard form.
    function format(x) {
        if (!Number.isFinite(x)) return "Math error";
        if (x === 0) return "0";
        const a = Math.abs(x);
        if (a >= 1e10 || a < 1e-6) {
            const [m, e] = x.toExponential(9).split("e");
            const mant = m.replace(/\.?0+$/, "");
            const exp = parseInt(e, 10);
            return `${mant} × 10^${exp}`;
        }
        return String(parseFloat(x.toPrecision(10)));
    }

    function solveQuadratic(a, b, c) {
        if (![a, b, c].every(Number.isFinite)) throw new Error("Enter numbers for a, b and c.");
        if (a === 0) {
            if (b === 0) throw new Error("a and b cannot both be 0.");
            return { linear: true, roots: [tidy(-c / b)], discriminant: null };
        }
        const d = tidy(b * b - 4 * a * c);
        // d is compared with 0 below; tidy() keeps e.g. 1 − 1 exactly 0
        if (d > 0) {
            const s = Math.sqrt(d);
            return { discriminant: d, kind: "two real roots", roots: [tidy((-b + s) / (2 * a)), tidy((-b - s) / (2 * a))] };
        }
        if (d === 0) return { discriminant: 0, kind: "equal roots", roots: [tidy(-b / (2 * a))] };
        const re = tidy(-b / (2 * a));
        const im = tidy(Math.sqrt(-d) / (2 * Math.abs(a)));
        return { discriminant: d, kind: "no real roots (complex roots)", complex: { re, im } };
    }

    function solveSimultaneous(a1, b1, c1, a2, b2, c2) {
        if (![a1, b1, c1, a2, b2, c2].every(Number.isFinite)) throw new Error("Fill in all six boxes with numbers.");
        const det = a1 * b2 - a2 * b1;
        if (tidy(det) === 0) throw new Error("No single solution: the lines are parallel or the same line.");
        return { x: tidy((c1 * b2 - c2 * b1) / det), y: tidy((a1 * c2 - a2 * c1) / det), determinant: tidy(det) };
    }

    const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    function convertBase(text, from, to) {
        from = Number(from); to = Number(to);
        if (![from, to].every(b => Number.isInteger(b) && b >= 2 && b <= 16)) throw new Error("Bases must be from 2 to 16.");
        let s = String(text || "").trim().toUpperCase();
        if (!s) throw new Error("Enter a number.");
        const negative = s.startsWith("-");
        if (negative) s = s.slice(1);
        const [whole, frac = ""] = s.split(".");
        if (s.split(".").length > 2 || !whole && !frac) throw new Error("That is not a valid number.");
        let value = 0;
        for (const d of whole) {
            const v = DIGITS.indexOf(d);
            if (v < 0 || v >= from) throw new Error(`"${d}" is not a digit in base ${from}.`);
            value = value * from + v;
        }
        let fracValue = 0;
        let place = 1 / from;
        for (const d of frac) {
            const v = DIGITS.indexOf(d);
            if (v < 0 || v >= from) throw new Error(`"${d}" is not a digit in base ${from}.`);
            fracValue += v * place;
            place /= from;
        }
        if (!Number.isSafeInteger(value)) throw new Error("That number is too large.");
        let out = value.toString(to).toUpperCase();
        if (fracValue > 0) {
            let f = fracValue;
            let digits = "";
            for (let k = 0; k < 8 && f > 1e-12; k++) {
                f *= to;
                const d = Math.floor(f + 1e-12);
                digits += DIGITS[d];
                f -= d;
            }
            out += "." + digits;
        }
        return (negative ? "-" : "") + out;
    }

    const api = { evaluate, format, tokenize, solveQuadratic, solveSimultaneous, convertBase, factorial, permutations, combinations };
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    else root.GraceCalc = api;
})(typeof window !== "undefined" ? window : globalThis);
