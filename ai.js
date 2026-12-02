/* ai.js - offline language parser (rule based) + optional online Gemini AI */
const AI = (() => {
  const WORDS = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
  const N = "(-?\\d+(?:\\.\\d+)?)";
  const RULES = [
    [`area of (?:a )?circle.*?radius (?:of |is )?${N}`, m => `pi*(${m[1]})^2`],
    [`area of (?:a )?rectangle\\D*${N}\\D+?${N}`, m => `(${m[1]})*(${m[2]})`],
    [`area of (?:a )?triangle\\D*${N}\\D+?${N}`, m => `0.5*(${m[1]})*(${m[2]})`],
    [`${N} ?(?:%|percent) of ${N}`, m => `(${m[1]})/100*(${m[2]})`],
    [`square root of ${N}`, m => `sqrt(${m[1]})`],
    [`factorial of ${N}`, m => `(${m[1]})!`],
    [`subtract ${N} from ${N}`, m => `(${m[2]})-(${m[1]})`],
    [`add ${N} (?:and|to) ${N}`, m => `(${m[1]})+(${m[2]})`],
    [`multiply ${N} (?:and|by|with) ${N}`, m => `(${m[1]})*(${m[2]})`],
    [`divide ${N} by ${N}`, m => `(${m[1]})/(${m[2]})`],
    [`difference (?:between|of) ${N} and ${N}`, m => `abs((${m[1]})-(${m[2]}))`],
    [`product of ${N} and ${N}`, m => `(${m[1]})*(${m[2]})`],
  ];

  function offline(question) {
    let q = question.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/[?=]/g, "").trim();
    for (let i = 0; i < WORDS.length; i++) q = q.replace(new RegExp(`\\b${WORDS[i]}\\b`, "g"), i);
    for (const [pattern, build] of RULES) {
      const m = q.match(new RegExp(pattern));
      if (m) return build(m);
    }
    const list = q.match(/(average|mean|sum|total) of (.+)/);
    if (list) {
      const nums = list[2].match(/-?\d+(\.\d+)?/g);
      if (nums) {
        const sum = nums.map(n => `(${n})`).join("+");
        return /average|mean/.test(list[1]) ? `(${sum})/${nums.length}` : sum;
      }
    }
    const e = q.replace(/what is|what's|calculate|solve|find|please|can you/g, "")
      .replace(/multiplied by|times|into/g, "*").replace(/divided by|over/g, "/")
      .replace(/plus/g, "+").replace(/minus/g, "-")
      .replace(/to the power of|raised to/g, "^").replace(/squared/g, "^2").replace(/cubed/g, "^3")
      .replace(/(\d) ?x ?(?=\d)/g, "$1*").trim();
    if (!/\d|pi|π/.test(e)) throw new Error("Offline mode needs numbers. Try: average of 4, 8 and 12");
    return e;
  }

  async function online(question, key, model) {
    const prompt = 'You are Beep, a friendly cartoon maths tutor. Reply only with JSON: {"expression": string, "explanation": string}. ' +
      'expression uses only numbers, + - * / ^ ( ) ! %, sqrt, abs, log, ln, pi, e. Use an empty string if no calculation is needed. ' +
      'explanation is short and simple, and must not state the final number. Question: ' + question;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "AI request failed");
    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    return JSON.parse(text);
  }
  return { offline, online };
})();
if (typeof module !== "undefined") module.exports = AI;
