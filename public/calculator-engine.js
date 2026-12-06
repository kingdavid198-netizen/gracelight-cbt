// Safe arithmetic for the exam calculator: numbers, + - × ÷ and decimals, with the usual
// order of operations. Replaces eval(), which would run any text typed into the screen.
(function (root) {
    function tokenize(expression) {
        const tokens = [];
        let index = 0;
        while (index < expression.length) {
            const char = expression[index];
            if (char === " ") { index++; continue; }
            if (/[0-9.]/.test(char)) {
                let number = "";
                while (index < expression.length && /[0-9.]/.test(expression[index])) number += expression[index++];
                if ((number.match(/\./g) || []).length > 1 || number === ".") throw new Error("Bad number");
                tokens.push({ type: "number", value: parseFloat(number) });
                continue;
            }
            if ("+-*/".includes(char)) {
                const previous = tokens[tokens.length - 1];
                const unary = char === "-" && (!previous || previous.type === "operator");
                tokens.push(unary ? { type: "negate" } : { type: "operator", value: char });
                index++;
                continue;
            }
            throw new Error("Bad character");
        }
        return tokens;
    }

    function evaluate(expression) {
        const tokens = tokenize(String(expression || ""));
        if (!tokens.length) throw new Error("Empty");
        const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };
        const output = [];
        const operators = [];
        let expectNumber = true;
        let negate = false;
        for (const token of tokens) {
            if (token.type === "negate") {
                if (!expectNumber) throw new Error("Bad expression");
                negate = !negate;
            } else if (token.type === "number") {
                if (!expectNumber) throw new Error("Bad expression");
                output.push(negate ? -token.value : token.value);
                negate = false;
                expectNumber = false;
            } else {
                if (expectNumber) throw new Error("Bad expression");
                while (operators.length && precedence[operators[operators.length - 1]] >= precedence[token.value]) {
                    output.push(operators.pop());
                }
                operators.push(token.value);
                expectNumber = true;
            }
        }
        if (expectNumber) throw new Error("Bad expression");
        while (operators.length) output.push(operators.pop());

        const stack = [];
        for (const item of output) {
            if (typeof item === "number") { stack.push(item); continue; }
            const right = stack.pop();
            const left = stack.pop();
            if (item === "/" && right === 0) throw new Error("Division by zero");
            stack.push(item === "+" ? left + right : item === "-" ? left - right : item === "*" ? left * right : left / right);
        }
        const result = stack[0];
        if (!Number.isFinite(result)) throw new Error("Out of range");
        return result;
    }

    function formatResult(value) {
        if (Object.is(value, -0)) value = 0;
        const rounded = parseFloat(value.toPrecision(12));
        if (Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-9)) {
            return rounded.toExponential(6).replace(/\.?0+e/, "e");
        }
        return String(rounded);
    }

    const api = { evaluate, formatResult };
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    else root.CalculatorEngine = api;
})(typeof window !== "undefined" ? window : this);
