/* engine.js - safe math engine (no eval). Tokenizer -> Shunting-yard -> Stack evaluation */
const Engine = (() => {
  const FUNCS = ["sqrt", "sin", "cos", "tan", "log", "ln", "abs"];
  const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "neg": 3, "^": 4 };

  function tokenize(text) {
    const s = text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/√/g, "sqrt").replace(/\s+/g, "");
    const tokens = [];
    let i = 0;
    const endsValue = () => {
      const t = tokens[tokens.length - 1];
      return t !== undefined && (typeof t === "number" || [")", "x", "!", "%"].includes(t));
    };
    const pushValue = v => { if (endsValue()) tokens.push("*"); tokens.push(v); }; // 2π, 3(4)
    while (i < s.length) {
      const c = s[i];
      if (/[\d.]/.test(c)) {
        let n = "";
        while (i < s.length && /[\d.]/.test(s[i])) n += s[i++];
        if (isNaN(Number(n))) throw new Error("Bad number: " + n);
        pushValue(Number(n));
        continue;
      }
      const f = FUNCS.find(name => s.startsWith(name, i));
      if (f) { pushValue(f); i += f.length; continue; }
      if (s.startsWith("pi", i)) { pushValue(Math.PI); i += 2; continue; }
      if (c === "π") pushValue(Math.PI);
      else if (c === "e") pushValue(Math.E);
      else if (c === "x" || c === "(") pushValue(c);
      else if (c === "-" && !endsValue()) tokens.push("neg");
      else if (c === "+" && !endsValue()) { /* unary plus: ignore */ }
      else if ("+-*/^)!%".includes(c)) tokens.push(c);
      else throw new Error("I don't know the symbol " + c);
      i++;
    }
    return tokens;
  }

  function toRPN(tokens) {
    const out = [], stack = [];
    for (const t of tokens) {
      if (typeof t === "number" || t === "x" || t === "!" || t === "%") out.push(t);
      else if (FUNCS.includes(t) || t === "(" || t === "neg") stack.push(t);
      else if (t === ")") {
        while (stack.length && stack[stack.length - 1] !== "(") out.push(stack.pop());
        if (!stack.length) throw new Error("Extra closing bracket");
        stack.pop();
        if (FUNCS.includes(stack[stack.length - 1])) out.push(stack.pop());
      } else {
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (!(top in PREC) || PREC[top] < PREC[t] || (PREC[top] === PREC[t] && t === "^")) break;
          out.push(stack.pop());
        }
        stack.push(t);
      }
    }
    while (stack.length) {
      const t = stack.pop();
      if (t !== "(") out.push(t); // missing ")" is closed automatically
    }
    return out;
  }

  const clean = n => Number(n.toPrecision(12));

  function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error("Factorial needs a whole number from 0 to 170");
    let r = 1;
    for (let k = 2; k <= n; k++) r *= k;
    return r;
  }

  function evaluate(text, { degrees = true, x = 0 } = {}) {
    const stack = [], steps = [];
    const rad = a => degrees ? a * Math.PI / 180 : a;
    const pop = () => { if (!stack.length) throw new Error("The sum is not complete"); return stack.pop(); };
    const record = (label, value) => {
      if (Number.isNaN(value)) throw new Error("That has no real answer");
      if (!Number.isFinite(value)) throw new Error("The answer is too big or undefined");
      steps.push(`${label} = ${clean(value)}`);
      stack.push(value);
    };
    for (const t of toRPN(tokenize(text))) {
      if (typeof t === "number") stack.push(t);
      else if (t === "x") stack.push(x);
      else if (t === "neg") stack.push(-pop());
      else if (t === "!") { const a = pop(); record(`${clean(a)}!`, factorial(a)); }
      else if (t === "%") { const a = pop(); record(`${clean(a)}%`, a / 100); }
      else if (FUNCS.includes(t)) {
        const a = pop();
        let v;
        if (t === "sqrt") v = Math.sqrt(a);
        else if (t === "sin") v = Math.sin(rad(a));
        else if (t === "cos") v = Math.cos(rad(a));
        else if (t === "tan") v = (Math.abs(Math.cos(rad(a))) < 1e-12) ? NaN : Math.tan(rad(a));
        else if (t === "log") v = Math.log10(a);
        else if (t === "ln") v = Math.log(a);
        else v = Math.abs(a);
        if (Math.abs(v) < 1e-12) v = 0;
        record(`${t}(${clean(a)})`, v);
      } else {
        const b = pop(), a = pop();
        let v;
        if (t === "+") v = a + b;
        else if (t === "-") v = a - b;
        else if (t === "*") v = a * b;
        else if (t === "/") { if (b === 0) throw new Error("Oops! You can't divide by zero"); v = a / b; }
        else v = a ** b;
        record(`${clean(a)} ${({ "*": "×", "/": "÷" })[t] || t} ${clean(b)}`, v);
      }
    }
    if (stack.length !== 1) throw new Error("The sum is not complete");
    return { value: clean(stack[0]), steps };
  }
  return { evaluate };
})();
if (typeof module !== "undefined") module.exports = Engine;
