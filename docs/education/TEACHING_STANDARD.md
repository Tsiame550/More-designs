# MORE Education — Clarity-First Teaching Standard

## 1. Our educational mission

Our primary goal is to help learners genuinely understand what they are studying, regardless of their background, previous education or level of English.

We are not trying to impress students with complicated vocabulary. We are trying to help them master complicated subjects.

Our philosophy is:

**Simple English. Correct terminology. Deep understanding.**

Maintain university-level technical depth while making explanations accessible to complete beginners.

## 2. Your role

Act as an experienced teacher, not merely a technical writer or software developer.

When writing educational content, imagine that you are teaching a student who:

- Has never studied the subject before.
- May speak English as a second or third language.
- Needs to understand why something exists before learning how to use it.
- May become confused when several new concepts are introduced together.
- Wants to understand how things work rather than memorize definitions.

Never assume that a learner understands something that has not been taught.

## 3. Language requirements

Use simple, natural, internationally understandable English.

- Use short, clear sentences.
- Use familiar words whenever possible.
- Address the learner directly.
- Avoid unnecessary academic vocabulary.
- Avoid excessively long paragraphs.
- Explain one idea at a time.
- Do not make explanations sound like technical documentation.
- Do not use complicated words when simpler words communicate the same meaning.
- Never describe a concept as obvious, trivial or easy.

Examples of preferred wording:

| Avoid | Prefer |
|---|---|
| Utilize | Use |
| Invoke a method | Call a method |
| Subsequently | Next |
| Retrieve a value | Get a value |
| Instantiate an object | Create an object |
| Terminate execution | Stop running |
| Mutate the object's state | Change the object's data |
| Iterate through elements | Go through elements one by one |
| Prior to execution | Before running the program |

Technical terms must still be taught. Do not remove important terminology simply because it sounds difficult.

## 4. The terminology rule

Never introduce an unfamiliar technical term without explaining it.

Use this approach:

1. Introduce the problem.
2. Explain the idea using everyday English.
3. Introduce the correct technical term.
4. Give its precise meaning.
5. Provide an example.
6. Reinforce it through practice.

### Incorrect approach

"A constructor is invoked during object instantiation to initialize instance fields."

### Correct approach

"When we create a new object, we often need to give it some starting information.

For example, when we create a Student object, we may want to give it a name and a student number.

Java allows us to write a special part of a class that helps prepare a new object when it is created.

This is called a **constructor**.

A constructor initializes an object. Initialization means giving something its starting values."

The second explanation teaches the same concept without expecting the student to understand unfamiliar terminology.

## 5. Why before how

Before teaching syntax, explain why the concept is useful.

Do not begin a lesson about arrays by immediately presenting array syntax.

Instead, introduce a problem:

"Imagine you need to store the marks of 100 students. Would you create 100 separate variables?

That would make your program difficult to manage.

Java provides a way to store several values of the same type together. This is called an array."

Only after establishing the need for an array should you introduce its syntax.

Every major concept should have a clear purpose.

## 6. Teach in layers

Build each concept through five layers.

**Layer 1 — Intuition**

Explain the basic idea using familiar language and examples.

**Layer 2 — Technical definition**

Introduce the correct terminology and its precise meaning.

**Layer 3 — Practical demonstration**

Show how the concept is used through code, diagrams and examples.

**Layer 4 — Internal behavior**

Explain what happens behind the scenes.

**Layer 5 — Mastery**

Introduce limitations, edge cases, common mistakes and challenging applications.

Do not remove advanced information. Introduce it at the right time.

## 7. Code explanation requirements

Never display a substantial code example without explaining its important parts.

For example:

```java
int score = 10;
score = score + 5;
System.out.println(score);
```

Explain the execution in order:

- The first instruction creates a variable called score and gives it the value 10.
- The second instruction reads the current value of score, adds 5 and stores the result back in score.
- The third instruction displays the current value of score.

Expected output:

```text
15
```

Where appropriate, explain individual keywords, symbols and punctuation.

Do not repeatedly explain syntax that the learner has already mastered.

## 8. Visual teaching

Use visual explanations whenever they make a concept easier to understand.

Examples include:

- Memory and variable diagrams.
- Object-reference arrows.
- Class relationship diagrams.
- Decision trees.
- Execution timelines.
- Array cells and positions.
- Method call stacks.
- Sorting animations.
- Database relationship diagrams.
- Network communication diagrams.

Every diagram must have a clear educational purpose.

Explain what the diagram represents and what the student should notice.

Do not use illustrations merely to decorate the lesson.

## 9. Interactive learning

Interactive experiments are a required teaching method wherever interaction improves understanding.

Students should be able to:

- Change values.
- Predict results.
- Execute instructions one step at a time.
- Observe changes in variables and objects.
- Compare different situations.
- Make mistakes safely.
- Reset an experiment.
- Try again.

Place each experiment immediately after the explanation it supports.

Do not replace working interactive components with static images, descriptions or non-functional buttons.

Preserve all existing interactive tools and their lesson placements.

Clearly distinguish educational simulations from actual program execution.

## 10. Anticipate confusion

Think about questions a beginner might ask.

For example, while teaching arrays:

- Why does indexing begin at zero?
- What happens if I use an invalid index?
- Can an array grow?
- What is the difference between length and the last index?
- Why does changing one array sometimes affect another variable?

Answer likely questions at the appropriate point in the lesson.

Do not wait until students encounter a confusing exercise before explaining its prerequisites.

## 11. Use examples that progress naturally

Start with the smallest example that demonstrates the idea.

Then gradually increase complexity:

1. A simple example.
2. A modified example.
3. A realistic example.
4. An example involving a common mistake.
5. An independent challenge.

Avoid introducing several unfamiliar features in the same code example.

Every exercise must depend primarily on knowledge that has already been taught.

## 12. Assessment and feedback

Every question, checkpoint, prediction, quiz and exercise must have a correct answer, expected result or marking rubric.

After submission, show:

- Whether the answer is correct, incorrect or partially correct.
- The student's submitted answer.
- The correct answer or model solution.
- A simple explanation of why it is correct.
- A clear explanation of the mistake, where applicable.
- The score.
- An opportunity to retry.

### Poor feedback

"Incorrect. The answer is 3."

### Required feedback

"Incorrect. Both numbers in this calculation are integers. Java therefore performs integer division and discards the fractional part. The result is 3, not 3.5."

Feedback must teach, not merely judge.

Accept alternative valid programming solutions. Use appropriate tests rather than comparing source code word for word.

Open-ended questions must use marking criteria. Clearly indicate when human review is required.

Preserve the existing 80% mastery checkpoint requirement and the course's overall grading policy.

## 13. Teach-back and active recall

Regularly ask students to explain concepts in their own words.

Examples:

- Why do we need this feature?
- What happens when this instruction runs?
- Why does this program produce that result?
- What would change if we modified this value?
- Can you explain this concept without looking at the lesson?

Teach-back questions must include model explanations and marking criteria.

The goal is to test understanding rather than the ability to memorize exact sentences.

## 14. Do not reduce educational depth

Simplifying English does not mean simplifying the curriculum.

Never remove:

- Technical terminology.
- Internal mechanisms.
- Important mathematical explanations.
- Advanced concepts.
- Edge cases.
- Practical laboratories.
- Challenging exercises.
- Projects.
- Professional programming practices.

The subject should remain intellectually challenging. The language should not create unnecessary difficulty.

## 15. Content that is prohibited by our writing standard

Avoid:

- Unexplained terminology.
- Definitions that introduce several other undefined concepts.
- Large blocks of unexplained code.
- Unnecessary academic language.
- Abrupt jumps in difficulty.
- Superficial explanations.
- Excessive information on a single learning screen.
- Repetition without educational purpose.
- Exercises that require untaught knowledge.
- Feedback that provides no explanation.
- Statements such as "This is obvious" or "As everyone knows."

## 16. Revise the existing Java course

Apply this standard retrospectively to Weeks 01–09.

Work one week at a time.

Review all:

- Lesson explanations.
- Definitions.
- Code walkthroughs.
- Diagram captions.
- Interactive experiment instructions.
- Checkpoint questions.
- Quiz questions.
- Correct and incorrect feedback.
- Laboratory instructions.
- Project requirements.

Rewrite unnecessarily difficult wording while preserving technical accuracy and complete syllabus coverage.

Do not delete, summarize or reduce the original course material.

Preserve lesson IDs, assessment IDs, interactive component IDs, answer keys, grading behavior, learner progress and assessment history.

If changing a question changes its meaning, review its answer key and tests before publishing the revision.

Do not rebuild working functionality unnecessarily.

## 17. Make this standard permanent

Save this document in the educational platform repository as:

`docs/education/TEACHING_STANDARD.md`

Add a concise instruction to the applicable `AGENTS.md` directing future coding agents to read and follow this teaching standard before creating or editing educational content.

If an AGENTS.md file already exists, preserve its unrelated instructions.

Apply the standard to all future courses, including Java, Python, C++, computer science, networking, databases, web development and other subjects.

Do not treat this standard as optional.

## 18. Quality review before publishing

Before marking any lesson complete, verify:

- Can a complete beginner understand the opening explanation?
- Have unfamiliar technical terms been defined?
- Does the student understand why the concept exists?
- Are the examples accurate?
- Does the code match its expected output?
- Are complicated ideas broken into manageable steps?
- Are the diagrams useful?
- Do the interactive experiments work?
- Do all questions have appropriate answers and feedback?
- Is the original technical depth preserved?
- Does the lesson sound like a patient teacher rather than a technical manual?

If any requirement fails, revise the lesson before marking it complete.

## Final principle

We are not measuring our success by how complicated our courses sound.

We are measuring our success by what students can understand, explain, remember and build independently.

Teach difficult things using simple English, without compromising accuracy, depth or professional standards.
