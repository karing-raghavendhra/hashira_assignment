Project: Polynomial constant c via Lagrange interpolation (BigInt, Node.js)

Overview
- Reads test JSON describing points (x, y) where x is the JSON key and y is an encoded string in the specified base.
- Decodes y using arbitrary base to BigInt, then computes c = f(0) for a degree-(k-1) polynomial via Lagrange interpolation modulo arbitrary big integers using exact rational arithmetic with BigInt.

Prerequisites
- Node.js v16+ (BigInt support)

Install
```bash
npm install
```

Run
```bash
node src/index.js tests/sample.json
node src/index.js tests/test2.json
```

Files
- src/index.js: main implementation
- tests/sample.json: sample from prompt
- tests/test2.json: second test from prompt

Notes
- Outputs the constant term c = f(0) as a base-10 integer.
- Works entirely with BigInt; no floating point.

Sample outputs
```bash
$ node src/index.js tests/sample.json
3

$ node src/index.js tests/test2.json
-6290016743746469796
```

