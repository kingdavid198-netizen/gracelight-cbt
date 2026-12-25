const test = require("node:test");
const assert = require("node:assert/strict");
const calc = require("../public/scientific-calculator.js");
const ev = (s, o) => calc.evaluate(s, o);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("arithmetic, order of operations and brackets", () => {
    assert.equal(ev("2+3×4"), 14);
    assert.equal(ev("(2+3)×4"), 20);
    assert.equal(ev("10÷4"), 2.5);
    assert.equal(ev("0.1+0.2"), 0.3);
    assert.equal(ev("2^3^2"), 512);
    assert.equal(ev("−2^2"), -4);
    assert.equal(ev("(−2)^2"), 4);
    assert.equal(ev("2(3+4)"), 14);
    assert.equal(ev("(1+2)(3+4)"), 21);
    assert.equal(ev("(2+3"), 5);              // missing ")" at the end is fine
    assert.equal(ev("3.2E3"), 3200);
    assert.equal(ev("6.02E23÷2"), 3.01e23);
    assert.equal(ev("1.6E-19×2"), 3.2e-19);
    assert.equal(ev("50%×200"), 100);
});

test("powers, roots, factorial, nPr and nCr", () => {
    assert.equal(ev("5²"), 25);
    assert.equal(ev("2³"), 8);
    assert.equal(ev("√16"), 4);
    assert.equal(ev("√(9+16)"), 5);
    assert.equal(ev("∛27"), 3);
    assert.equal(ev("(−8)^(1÷3)"), -2);
    assert.equal(ev("4⁻¹"), 0.25);
    assert.equal(ev("5!"), 120);
    assert.equal(ev("0!"), 1);
    assert.equal(ev("5P2"), 20);
    assert.equal(ev("5C2"), 10);
    assert.equal(ev("10C3"), 120);
    assert.equal(ev("2π"), parseFloat((2 * Math.PI).toPrecision(14)));
    near(ev("e"), Math.E);
    near(ev("exp(1)"), Math.E);
});

test("trigonometry in degrees and radians", () => {
    assert.equal(ev("sin(30)"), 0.5);
    assert.equal(ev("sin30"), 0.5);
    assert.equal(ev("cos(60)"), 0.5);
    assert.equal(ev("tan(45)"), 1);
    assert.equal(ev("sin(180)"), 0);
    assert.equal(ev("cos(90)"), 0);
    assert.equal(ev("sin⁻¹(0.5)"), 30);
    assert.equal(ev("asin(1)"), 90);
    assert.equal(ev("atan(1)"), 45);
    assert.equal(ev("2sin(30)cos(30)"), ev("sin(60)"));
    near(ev("sin(π÷2)", { angle: "rad" }), 1);
    near(ev("acos(0)", { angle: "rad" }), Math.PI / 2);
    assert.throws(() => ev("tan(90)"), /Math error/);
    assert.throws(() => ev("asin(2)"), /Math error/);
});

test("logs, Ans and hyperbolic functions", () => {
    assert.equal(ev("log(1000)"), 3);
    assert.equal(ev("log100"), 2);
    assert.equal(ev("ln(e)"), 1);
    assert.equal(ev("10^(log(7))"), 7);
    assert.equal(ev("Ans×2", { ans: 21 }), 42);
    assert.equal(ev("Ans+1"), 1);
    near(ev("cosh(0)"), 1);
    assert.equal(ev("abs(−3.5)"), 3.5);
});

test("errors are clear", () => {
    assert.throws(() => ev("5÷0"), /Math error/);
    assert.throws(() => ev("√(−4)"), /Math error/);
    assert.throws(() => ev("log(0)"), /Math error/);
    assert.throws(() => ev("(−2)!"), /Math error/);
    assert.throws(() => ev("3P5"), /Math error/);
    assert.throws(() => ev("2+"), /Syntax error/);
    assert.throws(() => ev("2)"), /Syntax error/);
    assert.throws(() => ev("alert(1)"), /Syntax error/);
    assert.throws(() => ev("1..2"), /Syntax error/);
    assert.throws(() => ev(""), /Empty/);
});

test("display format", () => {
    assert.equal(calc.format(14), "14");
    assert.equal(calc.format(1 / 3), "0.3333333333");
    assert.equal(calc.format(6.02e23), "6.02 × 10^23");
    assert.equal(calc.format(1.6e-19), "1.6 × 10^-19");
    assert.equal(calc.format(123456789), "123456789");
    assert.equal(calc.format(0), "0");
});

test("quadratic and simultaneous equation solvers", () => {
    assert.deepEqual(calc.solveQuadratic(1, -5, 6).roots, [3, 2]);
    assert.equal(calc.solveQuadratic(1, -5, 6).discriminant, 1);
    assert.deepEqual(calc.solveQuadratic(1, 2, 1).roots, [-1]);
    assert.deepEqual(calc.solveQuadratic(1, 2, 5).complex, { re: -1, im: 2 });
    assert.deepEqual(calc.solveQuadratic(0, 2, -4).roots, [2]);
    assert.throws(() => calc.solveQuadratic(0, 0, 3), /cannot both be 0/);
    const s = calc.solveSimultaneous(2, 3, 13, 1, -1, -1); // 2x+3y=13, x−y=−1 → x=2, y=3
    assert.equal(s.x, 2); assert.equal(s.y, 3);
    assert.throws(() => calc.solveSimultaneous(1, 2, 3, 2, 4, 6), /No single solution/);
});

test("number bases", () => {
    assert.equal(calc.convertBase("1011", 2, 10), "11");
    assert.equal(calc.convertBase("13", 10, 2), "1101");
    assert.equal(calc.convertBase("255", 10, 16), "FF");
    assert.equal(calc.convertBase("ff", 16, 2), "11111111");
    assert.equal(calc.convertBase("124", 5, 10), "39");
    assert.equal(calc.convertBase("101.1", 2, 10), "5.5");
    assert.equal(calc.convertBase("0.75", 10, 2), "0.11");
    assert.throws(() => calc.convertBase("129", 2, 10), /not a digit in base 2/);
    assert.throws(() => calc.convertBase("12", 1, 10), /2 to 16/);
});
