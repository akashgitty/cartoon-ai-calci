# CalcToon: AI-Assisted Cartoon Calculator

## Run
Unzip and open `index.html` in Chrome or Edge. No installation is needed.
For voice input, serving locally is more reliable: `python -m http.server 8000`, then open http://localhost:8000

## Features
- Calculator built with CSS Grid, mouse and keyboard input
- Scientific mode, DEG/RAD, brackets, powers, factorial
- Animated robot helper (happy, sad, thinking, talking), clouds, confetti, sounds
- Ask AI: offline sentence parser, or online Gemini AI with your own key
- Voice input and spoken answers (browser support varies)
- Step-by-step solutions, graph plotter, quiz game, saved history, day/night theme

## Files
| File | Job |
|---|---|
| index.html | Page structure |
| style.css | Grid layout, cartoon design, animations |
| engine.js | Tokenizer, shunting-yard, stack evaluation |
| ai.js | Offline parser and Gemini API call |
| app.js | Event listeners and interface logic |

## How it works
1. `tokenize` loops over the text and splits it into numbers and operators.
2. `toRPN` reorders tokens by precedence (shunting-yard algorithm).
3. `evaluate` solves them with a stack and records each step.

## Online AI setup
Create a key in Google AI Studio (aistudio.google.com), then paste it under "Turn on online AI".
If the model name stops working, type a current one in the model box.
Do not write your key into the code or upload it to GitHub. A public version should call the API through a backend server.
The AI turns the question into an expression; engine.js does the arithmetic. The AI can still pick a wrong expression, so check it.

## Viva questions
- **Why not eval()?** It runs any code, which is unsafe.
- **Is offline mode real AI?** No. It is rule-based pattern matching. Online mode uses a language model.
- **Why CSS Grid?** It arranges rows and columns easily, and keys can span columns.
- **What does % mean here?** It divides the number by 100, so 200+10% gives 200.1. Use "10 percent of 200" for 20.

## Future scope
Backend for the API key, photo-to-maths input, equation solver, user accounts.
