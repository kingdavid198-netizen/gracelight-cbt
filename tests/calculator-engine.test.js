const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluate, formatResult } = require("../public/calculator-engine");

test("follows the order of operations", () => {
    assert.equal(evaluate("2+3*4"), 14);
    assert.equal(evaluate("20-6/2"), 17);
    assert.equal(evaluate("10/4*2"), 5);
    assert.equal(evaluate("8-3-2"), 3);
});

test("handles decimals and negative numbers", () => {
    assert.equal(formatResult(evaluate("0.1+0.2")), "0.3");
    assert.equal(evaluate("-5+3"), -2);
    assert.equal(evaluate("6*-2"), -12);
    assert.equal(evaluate("3--2"), 5);
    assert.equal(formatResult(evaluate("1/3")), "0.333333333333");
});

test("works through the friction examples", () => {
    assert.equal(evaluate("0.3*2*10"), 6);
    assert.equal(evaluate("(20-6)/2".replace(/[()]/g, "")), 17);
    assert.equal(formatResult(evaluate("6*3.14159*0.8*0.001*0.02")), "0.00030159264");
});

test("rejects anything that is not plain arithmetic", () => {
    for (const bad of ["", "2+", "*3", "1..2", "5/0", "alert(1)", "2**3", "Math.PI", "1e5", "(1+2)"]) {
        assert.throws(() => evaluate(bad), bad);
    }
});

test("formats very large and very small results readably", () => {
    assert.equal(formatResult(-0), "0");
    assert.equal(formatResult(evaluate("123456789*1000000")), "1.234568e+14");
    assert.equal(formatResult(evaluate("0.0000000001*0.5")), "5e-11");
});
