# Week 09 — JavaScript Fundamentals
MORE Education · Volume III · JavaScript and Browser Programming

**Prerequisites:** Week 08, HTML and CSS. No previous programming experience assumed. **Suggested effort:** 8–12 hours. This week uses fictional inventory and task data. Keep your Volume II website; start a separate dashboard folder. We will connect the dashboard to HTML in Week 11. Today the console is our working area.

## Lesson 01 — Give a page behavior
### L01-S01 — From instructions to results
In the workshop website you built, HTML described the content and CSS described its presentation. Suppose the workshop has seven spare bicycle chains and uses two during a repair. We want the computer to calculate how many remain. HTML and CSS are not designed to express general calculations and decisions. JavaScript is a programming language that can describe these operations.

A **program** is a set of instructions that a computer can execute. A **statement** is an instruction in a program. An **expression** is code that produces a value. A **value** is a piece of information, such as the number 7 or the text "Available". In `7 - 2`, both numbers are values and the entire expression produces the value 5. An **operator** is a symbol that performs an operation, such as subtraction.

The **console** is a tool that displays messages and errors from a program. In a browser, open Developer Tools and choose Console. If you cannot access Developer Tools, use the trusted course example runner. Type the following example yourself; do not paste unfamiliar code into a console.

```js
console.log(7 - 2);
console.log("Repair complete");
```

`console.log` is a built-in operation that displays information in the console. Parentheses contain the information to display. Quotation marks identify text; they are not normally printed as part of the text. The semicolon marks the end of a statement. JavaScript can insert semicolons in many situations, but use explicit semicolons in this course to keep instructions clear.

Expected output:

```text
5
Repair complete
```

![Three responsibilities of the web technologies.](diagrams/responsibilities.png)

JavaScript can run in browsers and in other environments such as Node.js. A browser provides special operations for interacting with a page; Node.js provides different operations. Both understand core JavaScript. This week, we use core language features. Do not confuse JavaScript with Java: they are different languages.

JavaScript follows rules for deciding which operator is evaluated first. Multiplication and division have higher precedence than addition and subtraction. Parentheses let us explicitly group operations. For example, `2 + 3 * 4` produces 14, because 3 times 4 is 12, then 2 is added. `(2 + 3) * 4` produces 20. Predict first, then verify in the expression evaluator below.

[INTERACTION:I01]

Try the grouped and ungrouped expressions, then compare adding a number to text with converting the text into a number first. For every result, explain which operation occurred and why. The tool uses fixed, trusted expressions, not arbitrary code entered into the page.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Remember and change information
Suppose you need the number of spare chains several times. Repeating `7` in different places is not useful if the stock later changes. We need a name through which we can access a value. A **variable** is a named binding to a value. A binding is the association between a name and its current value. We can create a variable using `let`.

```js
let stock = 7;
const used = 2;
stock = stock - used;
console.log(stock);
```

The first statement declares the binding `stock` and initializes it with 7. Declaring means creating the name; initializing means providing its initial value. The second declares `used` with `const`. A `const` binding must be initialized and cannot be reassigned. A `let` binding can be reassigned. Do not confuse this with making every possible value immutable: when we learn objects in Week 10, a const binding can still refer to an object whose properties change.

The third statement is an **assignment**: `=` stores the value of the expression on its right into the binding on its left. JavaScript reads the old stock (7), subtracts used (2), then stores 5 in stock. It is not an algebraic equation claiming that stock equals stock minus two at the same time.

![Before and after assignment.](diagrams/assignment.png)

Names are case-sensitive: `stock` and `Stock` are different. Choose names that describe a responsibility, such as `remaining` instead of `x`. Use camelCase for names with multiple words, such as `spareChains`. Start with `const` when the binding will not be reassigned; use `let` when a later statement must change it.

[INTERACTION:I02]

Predict the value of stock after each statement. Step forward until the console prints the result. Reset and change the starting stock. Notice how the right-hand side reads existing values before assignment takes place. The trace is a conceptual stepper driven by real, fixed JavaScript operations; it does not reveal actual memory addresses.

Try this independently:

```js
let completed = 2;
completed = completed + 1;
completed += 2;
console.log(completed);
```

`+=` adds the right-hand value and assigns the result back. Explain the final value without using the console, then run the example to check. Incrementing by one can also be written as `completed++`; we will use this in loops. When a program reads a name before it has been declared and initialized with let or const, it can fail. Declare your variables before reading them.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

## Lesson 02 — Represent information
### L02-S01 — Choose a value type
A stock count and a customer-facing message represent different kinds of information. A **type** describes what kind of value something is and which operations make sense for it. JavaScript determines the type from the value, not from a permanently declared variable type. A variable declared with let may later hold a different kind of value, although unexpected changes often make programs harder to understand.

```js
const stock = 7;
const label = "Brake pads";
const available = true;
const selectedItem = null;
let note;
console.log(typeof stock);
console.log(typeof label);
console.log(typeof available);
console.log(typeof note);
```

A **number** represents numeric values. A **string** represents text. A **Boolean** has exactly two values, `true` and `false`. These are not strings. `null` can express an intentional absence of a value; `undefined` often means that a value has not been provided. The variable note was declared but not given a value. The `typeof` operator produces a string describing a value's type. The output is `number`, `string`, `boolean`, `undefined`, each on its own line. A historical JavaScript quirk is that `typeof null` produces `"object"`; null is still its own primitive value. A primitive is a basic value that is not an object. Other primitive types exist, but they are outside this week's focus.

![Same visible characters, different values.](diagrams/types.png)

Strings may use single or double quotation marks. A **template literal** is a string written with backticks; it can insert an expression using `${...}`.

```js
const item = "Chains";
const count = 5;
console.log(`${item}: ${count} remaining`);
```

Output: `Chains: 5 remaining`. The expressions inside the placeholders are evaluated and inserted into the text. Notice that `count` remains a number, even though the resulting message is a string.

JavaScript numbers use floating-point representation. This is a way of representing numbers with limited precision. Some decimal fractions cannot be represented exactly; `0.1 + 0.2` is approximately 0.3, but not exactly equal to the stored value of 0.3. For our integer inventory examples, keep values small and whole. For calculations involving money, professional software needs a deliberate representation and rounding policy; we will not calculate prices in this lab.

[ASSESSMENT:P01]
[ASSESSMENT:P02]

### L02-S02 — Conversion and comparison
A value typed into an ordinary HTML input is normally read as a string. You already saw form data in Week 04. If a user enters 7 and we add 2 without conversion, JavaScript may combine the characters instead of adding numbers.

```js
console.log("7" + 2);         // "72" (string)
console.log(Number("7") + 2); // 9 (number)
```

**Conversion** changes a value into another type. `Number(...)` attempts to produce a number. `String(...)` produces a string. Joining strings together is called **concatenation**. The `+` operator can perform numerical addition or string concatenation, depending on its operands. An operand is a value an operator acts on.

```js
console.log(Number("bicycle")); // NaN
console.log(Number(""));        // 0
console.log(8 / 0);             // Infinity
console.log(Number.isFinite(8 / 0)); // false
```

`NaN` means Not-a-Number and is a special number value representing an invalid numeric result. `Infinity` is also a number value, but is not finite. `Number.isFinite` checks that a value is a number and is finite without converting it. `Number.isInteger` checks that it is a number representing a whole integer. Empty and whitespace-only text convert to zero; do not accidentally treat an empty input as a meaningful zero. We can check this before conversion. `trim()` removes whitespace from the beginning and end of a string. Methods and functions will be explained deeply in Week 10.

```js
const raw = " 7 ";
const quantity = Number(raw);
const valid = raw.trim() !== "" &&
  Number.isInteger(quantity) && quantity >= 0;
console.log(valid); // true
```

Here `!==` means not strictly equal, `&&` means AND, and `>=` means greater than or equal to. We will examine each in the next lesson. We only accept nonempty text that converts to a nonnegative integer; this simple classroom check accepts scientific notation such as `1e2`. If requirements demand decimal digits only, add a separate format rule later. Limit quantities to the inventory range before using them to control work.

Strict equality, `===`, compares values without performing type conversion. `7 === "7"` is false. Loose equality, `==`, can convert operands before comparing them. Use strict equality by default; do not rely on surprising implicit conversions. `NaN === NaN` is false; use `Number.isNaN` to check NaN. The expression evaluator includes these examples. Return to it, select a case, and predict both value and type.

[ASSESSMENT:C05]
[ASSESSMENT:C06]
[ASSESSMENT:P03]
[ASSESSMENT:P04]

## Lesson 03 — Make decisions
### L03-S01 — Choose a path
A workshop needs to tell visitors whether an item is available. A **condition** is an expression that is evaluated to decide which action to take. Comparison operators such as `>`, `<`, `>=`, `<=`, `===` and `!==` produce Boolean values. `5 > 0` is true. `0 > 0` is false.

```js
const stock = 5;
if (stock > 0) {
  console.log("Available");
} else {
  console.log("Unavailable");
}
```

An `if` statement executes its block when the condition is truthy. A **block** is a group of statements enclosed in curly braces. `else` runs when the condition is falsy. Truthy and falsy describe how values behave when used as conditions. For example, 0, an empty string, null, undefined, NaN and false are falsy; the string `"false"` is truthy because it is nonempty. Use explicit comparisons when the intended meaning matters.

A **branch** is one path the program can follow. An `else if` chain tests conditions from top to bottom and executes only the first matching branch. Order matters.

```js
const remaining = 2;
if (remaining === 0) {
  console.log("Unavailable");
} else if (remaining <= 2) {
  console.log("Low stock");
} else {
  console.log("Available");
}
```

The zero test must come before the low-stock test. Otherwise zero would satisfy `remaining <= 2` and incorrectly be called low stock. The example assumes a nonnegative integer. Validate first when the input is not trusted.

![Decision paths for stock.](diagrams/decision.png)

[INTERACTION:I03]

Select a stock amount and requested quantity. Predict which condition is reached first. Test zero stock, exact available quantity, and an invalid negative quantity. Explain why the validation branch must come first. The tool evaluates the actual trusted JavaScript conditions and reveals only the executed path.

[ASSESSMENT:C07]
[ASSESSMENT:P05]

### L03-S02 — Combine decisions
Sometimes several conditions must be true together. **Logical operators** combine or negate conditions. AND (`&&`) requires both conditions to be truthy; OR (`||`) requires at least one; NOT (`!`) reverses truthiness. JavaScript's `&&` and `||` return an operand rather than necessarily a Boolean, so when learning, combine explicit comparisons to obtain clear Boolean results.

```js
const stock = 5;
const requested = 3;
const allowed = Number.isInteger(requested) &&
  requested > 0 && requested <= stock;
console.log(allowed); // true
```

JavaScript evaluates AND from left to right, stopping when it encounters a falsy operand. This is called **short-circuit evaluation**. OR stops at the first truthy operand. Parentheses help clarify how conditions are grouped. For example `(stock === 0 || stock === 1) && requested > 0` tests the stock condition as a group before checking the request. Prefer readable expressions over clever shortcuts.

![AND and OR for Boolean operands.](diagrams/logic.png)

When checking one value against several exact alternatives, a `switch` can be useful. A `case` describes a possible matching value. JavaScript matches cases using strict equality. `break` exits the switch; without it execution can continue into the next case. `default` handles no match.

```js
const category = "brakes";
switch (category) {
  case "brakes":
    console.log("Brake inspection");
    break;
  case "tyres":
    console.log("Tyre inspection");
    break;
  default:
    console.log("Unknown category");
}
```

Use if/else for ranges and compound conditions. Use switch when it makes several exact choices clearer. Do not use assignment (`=`) where you mean comparison (`===`). The expression `if (stock = 0)` changes stock and tests the assigned value 0, which is falsy. That is a valid statement in JavaScript but a logic error in this scenario. For the repair exercise, identify the unintended state change as well as the wrong output.

[ASSESSMENT:P06]
[ASSESSMENT:P07]

## Lesson 04 — Repeat work
### L04-S01 — Follow a bounded loop
Imagine checking five fictional task slots. Writing five nearly identical statements is possible, but what if there are twenty? A **loop** repeats a block while its conditions allow it. An **iteration** is one execution of that block. We will keep all examples small and bounded so they finish quickly.

```js
for (let i = 1; i <= 4; i++) {
  console.log(`Slot ${i}`);
}
```

A `for` loop has three main parts inside its parentheses. The initialization runs once (`let i = 1`). The condition (`i <= 4`) is checked before each iteration. If true, the body runs. The update (`i++`) then increases i by one. The program returns to check the condition again. The output is Slot 1, Slot 2, Slot 3, Slot 4, each on a new line. When i becomes 5 the condition is false, so no Slot 5 is printed.

![The execution cycle of a for loop.](diagrams/loop.png)

A **counter** is a variable that keeps track of repetitions. An **accumulator** is a variable that combines results over repeated steps. Start it with an appropriate initial value, usually zero for a sum.

```js
let total = 0;
for (let i = 1; i <= 4; i++) {
  total += i;
}
console.log(total); // 10
```

Write down a trace table with columns i, total before, total after. For i=1, total changes from 0 to 1. For i=2 it changes from 1 to 3. Continue until termination. The loop condition is checked one final time when i=5, but the body does not run.

[INTERACTION:I04]

Use the bounded loop stepper to follow initialization, test, body and update separately. Compare `i < limit` with `i <= limit`. Predict how many times each runs from i=0. Observe an empty loop when the limit is zero and the comparison is exclusive. The tool has fixed bounds and cannot execute arbitrary text.

[ASSESSMENT:C08]
[ASSESSMENT:P08]

### L04-S02 — Termination and debugging
A `while` loop repeats a block while a condition remains truthy. It is useful when the stopping condition is more natural than a fixed iteration count. Our examples still have predictable limits.

```js
let remaining = 3;
while (remaining > 0) {
  console.log(remaining);
  remaining--;
}
console.log("Done");
```

Output: 3, 2, 1, Done, each on its own line. The decrement `--` reduces the number by one. Without it, remaining would never change and the loop would not terminate. Do not run deliberately non-terminating programs. For unfamiliar loops, first trace on paper and use a bounded test. An **off-by-one error** occurs when a boundary causes one too many or one too few iterations. For four zero-based slots the valid indexes are 0, 1, 2, 3, not 4. Zero-based means numbering begins at zero; arrays will use this in Week 10.

A **bug** is a defect in a program. Debugging means investigating and fixing it. A **syntax error** occurs when the source does not follow the language grammar, such as a missing closing brace. A **runtime error** occurs while execution is taking place, such as reading an unknown variable (ReferenceError) or assigning again to a const binding (TypeError). A **logic error** occurs when the program runs but produces unintended behavior. A browser debugger is a tool that lets you pause execution and inspect values. A breakpoint is a chosen location where execution pauses. Open Developer Tools, find Sources, and set a breakpoint on the body of the bounded loop in a local trusted file. Step over each statement and compare the observed values with your trace table. You can also insert a `debugger;` statement in a local example; it pauses when a debugger is available and configured to stop. Remove temporary debugging statements when done.

![Three kinds of problems and a repair sequence.](diagrams/debugging.png)

When debugging, first reproduce the problem with a small input. Write the expected result before inspecting actual results. Locate the first difference in the trace. Change one thing, run again and verify boundary cases. A program that prints the expected result for only one input is not necessarily correct.

[ASSESSMENT:Q01]
[ASSESSMENT:Q02]
[ASSESSMENT:Q03]
[ASSESSMENT:Q04]
[ASSESSMENT:Q05]
[ASSESSMENT:Q06]
[ASSESSMENT:Q07]
[ASSESSMENT:Q08]
[ASSESSMENT:Q09]
[ASSESSMENT:Q10]

## Guided laboratory — Fictional inventory summary
Create a local `inventory.js` file. The supplied starter has hard-coded counts: 7 chains, 2 requested, low-stock threshold 2, and 4 numbered inspection slots. Run using `node inventory.js` if Node.js is already installed, or inspect and run the trusted example in the course studio. If using a browser, load your own reviewed local script and inspect the console. Do not enter real customer information. The starter contains TODO comments rather than an official solution. Implement validation before subtracting. If the request is invalid or exceeds stock, do not change stock. Otherwise calculate remaining, classify zero as Unavailable, 1–2 as Low stock, and 3 or more as Available. Print a template-literal summary, and use a bounded loop to print slots 1–4. Compare expected outputs: for 7 and 2, `Chains: 5 remaining (Available)`; for 2 and 2, `Chains: 0 remaining (Unavailable)`; for 1 and 2, `Request rejected`. Test negative and fractional requests too. Submit your source, a trace for one accepted and one rejected request, and output evidence. The provided data are counts only, not prices.

[ASSESSMENT:L01]

## Break and repair — Three defects
Open `repair.js`. It deliberately contains an assignment used as a condition, text concatenation where arithmetic is needed, and an off-by-one loop. Before running, predict the incorrect outputs. Repair each independently, explain its cause, and record expected vs actual outputs. Use at least one zero-boundary case. Do not introduce a non-terminating loop.

[ASSESSMENT:R01]

## Independent mastery demonstration — Reading club
Without copying the inventory solution, write a small script for a fictional reading club. Use a nonnegative integer `bookCount` and a requested positive integer. Reject invalid or unavailable requests. Otherwise report the remaining books, using `Empty` for zero, `Few` for one or two, and `Ready` for more than two. Print exactly three reading session labels (1 through 3) with a bounded loop. Demonstrate an exact-stock request, a rejected request and a low-stock case. Explain the type of each value and how the loop terminates. Submit source and evidence; a different correct implementation is acceptable.

[ASSESSMENT:T01]

## Project milestone — Start a task dashboard
Create a separate folder for your future task dashboard. Keep the Volume II website unchanged. Use hard-coded data `totalTasks = 8`, `completedTasks = 3`, `dailySlots = 4` and `title = "Study dashboard"`. Validate that total and completed are nonnegative integers and completed does not exceed total. For this milestone cap total and daily slots at 100. Calculate remaining tasks, classify the state as `Complete` when remaining is zero or `In progress` otherwise, and display a clear text summary with a template literal. Print numbered daily slots using a bounded loop. Demonstrate empty, complete, partial and invalid counts. Do not introduce arrays, functions, DOM updates, storage or network calls yet; those belong in later weeks. Keep your source and notes for Week 10. Explain how these values could later be displayed in a web interface.

[ASSESSMENT:M01]

## Review and mastery gate
Explain these ideas aloud without looking at the notes: statement versus expression; let versus const; assignment versus strict equality; number versus string; validation and condition order; initialization, condition, body and update; termination and error categories. Review mistakes before retaking the quiz. The proposed mastery threshold is 8/10 plus practical evidence, not an approved final grading rule. Preserve work and attempt history. In Week 10 we will organize repeated logic into functions and model collections using arrays and objects.
