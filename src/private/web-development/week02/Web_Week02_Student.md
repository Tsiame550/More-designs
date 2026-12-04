# Week 02 — HTML from First Principles

MORE Education | Web Development: From First Principles to Full Stack

**Volume I · Understanding the Web and HTML**

Last week we discovered how a browser receives a document. Now we become the person who creates that document. By the end of this week you will build two connected pages for a fictional business, without relying on a design framework or copying a finished template.

**Learning outcomes.** Create and open an HTML file; explain tags, elements and attributes; build a complete document; organize text and links; explain nesting and relative paths; inspect and repair markup; demonstrate a new page from an unfamiliar content outline.

**Before you begin.** Recall the browser, file and resource from Week 01. Use a plain-text code editor, a browser and a local project folder. We will study images in detail next week, styling in Volume II and programmable behavior in Volume III. This week's websites are intentionally unstyled.

## Lesson 01 — A document computers can understand

### L01-S01 — Give ordinary text a structure

#### Discover the problem

Suppose a visitor opens a page about a small bicycle repair workshop. The page contains the words “Metsi Bicycle Workshop”, “Services” and “We repair bicycles.” A person may guess which words introduce the business and which words describe it. But a program needs explicit information about the role of each piece of text.

**Markup** is notation that describes the structure or meaning of content. **HTML** stands for HyperText Markup Language. It lets us identify headings, paragraphs, links and many other kinds of content. Hypertext means text or documents connected through links. HTML is a markup language, not a general-purpose programming language: the example below describes content rather than giving instructions to repeat calculations or make decisions. Later, JavaScript will provide programmable behavior.

Create a folder named `workshop`, then create a plain-text file called `index.html`. The file extension `.html` helps identify the file as HTML. On Windows, show file extensions in File Explorer so that you do not accidentally create `index.html.txt`. If using Notepad, choose All files when saving and use UTF-8 encoding. Type the following and save it.

```html
<h1>Metsi Bicycle Workshop</h1>
<p>We repair bicycles.</p>
```

Open the file in your browser. One line appears as a large heading and the other as a paragraph. This is the browser's default appearance; HTML communicates the meaning, while CSS will eventually give us control over presentation. Save a change in the editor and refresh the browser to observe the new content. This is a fragment, a piece of markup rather than a complete document. We will build the complete document in Lesson 02.

#### What did we actually write?

A **tag** is a piece of markup surrounded by angle brackets. An opening tag such as `<p>` begins a paragraph. A closing tag such as `</p>` ends it; the slash distinguishes the closing tag. An **element** is the structural unit described by the markup. A typical paragraph element includes an opening tag, its content and a closing tag. The text content is what the visitor reads.

![A paragraph element split into its opening tag, text content and closing tag.](diagrams/element.png)

The browser does not usually display the tags as text. It interprets them to construct the page. If you want to display the literal characters `<` and `>` as text, HTML supports character references: `&lt;` and `&gt;`. For example, `<p>Use &lt;p&gt; for a paragraph.</p>` displays the tag name as ordinary text.

Some elements have no content and must not have a closing tag. These are called **void elements**. `<br>` creates a line break; `<meta>` provides information about a document. A paragraph is not a void element. Do not use repeated `<br>` elements just to create visual spacing; that will be a CSS responsibility.

[ASSESSMENT:C01]

### L01-S02 — Put elements inside other elements

#### Nesting and attributes

Sometimes only part of a paragraph is important. We do not need a new paragraph to express this. We can place another element inside the existing paragraph.

```html
<p>We repair <strong>bicycles</strong> carefully.</p>
```

`strong` marks content of strong importance. Browsers commonly show it in bold, but its meaning is more important than the appearance. **Nesting** means placing one element inside another. The paragraph is the parent of the strong element, and the strong element is a child of the paragraph. Close the inner element before closing the outer element. Text before and after the strong element remains inside the paragraph.

An **attribute** provides additional information in an opening tag. In `<p lang="en">Hello.</p>`, `lang` is the attribute name and `en` is its value, identifying English. Use quotes around attribute values in this course. Attributes belong to elements; they are not additional child elements.

[INTERACTION:I01]

In the construction lab, start with one heading and paragraph. Add a list, edit the text, and then create a paragraph containing strong importance. Predict what will happen before selecting Render. The lab intentionally accepts only a small set of text elements and no attributes, links, scripts or external resources. This restriction protects the classroom preview; full HTML has many more elements and attributes.

#### Read the structure, not just the appearance

Compare `<p>A <strong>small</strong> workshop.</p>` with `<strong>A small workshop.</strong>`. The first expresses a paragraph containing one important word; the second expresses importance for the whole phrase. Both may appear on screen, but their document structures differ. Choose the element that expresses the intended meaning.

[ASSESSMENT:C02]

## Lesson 02 — The anatomy of a page

### L02-S01 — Build a complete document

#### Why the browser needs information beyond the visible page

A browser needs to know which language the document uses, how to interpret its text and what to show in the tab. A **document** is the complete HTML resource, including information about the page and its visible content. Replace the fragment in `index.html` with this document.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Metsi Bicycle Workshop</title>
</head>
<body>
  <h1>Metsi Bicycle Workshop</h1>
  <p>We repair bicycles.</p>
</body>
</html>
```

Read it from the outside inward. `<!doctype html>` is a declaration that requests modern standards-mode rendering. It is not an HTML element and has no closing tag. The `html` element is the root element containing the document's `head` and `body`. The `lang="en"` attribute identifies the document language and helps software such as screen readers choose appropriate language rules.

The `head` contains information about the document, not its normal visible page content. `<meta charset="utf-8">` declares UTF-8, a character encoding: a system for representing characters as bytes. Save the file using that encoding so that the declaration agrees with the file's actual bytes. `meta` is a void element. The `title` element provides a document title that is normally shown in the browser tab and used in bookmarks. The `body` contains the content the browser presents to the visitor.

![Complete document structure: doctype, html, head with metadata, and body with content.](diagrams/document.png)

Indentation means placing spaces at the beginning of lines to make nesting easier to read. It is a convention for humans, not what creates the parent-child relationship. The tags create the structure. Use consistent indentation, for example two spaces for each nesting level. The browser can collapse ordinary whitespace in text, so adding spaces in the source is not a reliable layout method.

[ASSESSMENT:C03]

### L02-S02 — Connect the source to the page

#### Two titles with different jobs

Change the title inside `head` to `Home | Metsi Workshop`, then save and refresh. The visible heading remains `Metsi Bicycle Workshop`. The browser tab changes. The two elements are not interchangeable: a document title helps identify the page among other documents, while a heading introduces the content within the page.

[INTERACTION:I02]

Use the source-to-preview mapper. Change the tab title, heading and paragraph separately. Select each part of the source to see where it belongs. The miniature tab label outside the preview represents the document title; the actual document in the embedded preview has its own `title` element. A real embedded page does not create a second browser tab. Change the language and inspect the generated `lang` attribute. Do not expect it to translate the text.

#### Read the tree

The browser parses markup, meaning it interprets text according to HTML rules, and builds a structured representation of the document. The **Document Object Model (DOM)** is the browser's model of the document as objects arranged in a tree. We will use the DOM through JavaScript later; for now, think of it as the browser's representation of which elements contain which other elements.

![A DOM tree: body contains h1 and p; p contains strong and text.](diagrams/tree.png)

[INTERACTION:I03]

Choose the paragraph example and select `strong` in the tree. Observe the highlighted element in the real preview. Choose the list example and find the list item that contains an important word. The tree distinguishes elements from text. Siblings are children of the same parent. The heading and paragraph are siblings when both are direct children of the body; a strong element inside the paragraph is not their sibling.

[ASSESSMENT:C04]

## Lesson 03 — Organize and connect information

### L03-S01 — Help a reader understand the page

#### Choose headings by meaning

Imagine a long page listing repairs, opening hours and contact information. One paragraph containing all the information is difficult to read. HTML provides heading levels `h1` through `h6`. Use the levels to reflect the content's hierarchy, not the desired font size. For our simple pages, use one main `h1`, `h2` for its major sections and `h3` for subsections inside those sections. If you need smaller text, change styling in a later lesson instead of jumping from `h1` to `h4`.

```html
<h1>Metsi Bicycle Workshop</h1>
<p>Affordable bicycle repairs.</p>
<h2>Services</h2>
<h3>Basic repairs</h3>
<p>We check brakes and tyres.</p>
<h2>Opening hours</h2>
<p>Monday to Friday.</p>
```

A paragraph groups related sentences. `strong` communicates importance, while `em` communicates stress emphasis. Browsers typically show `strong` in bold and `em` in italics. Do not use headings as a shortcut to bold text. Use meaningful markup first.

#### Lists give repeated items a structure

A list groups related items. Use an unordered list (`ul`) when order is not important, and an ordered list (`ol`) when the order matters. Each list item is an `li` element, nested directly inside its list.

```html
<h2>Services</h2>
<ul>
  <li>Brake checks</li>
  <li>Tyre repairs</li>
  <li>Chain adjustments</li>
</ul>
<h2>How to book</h2>
<ol>
  <li>Choose a service.</li>
  <li>Ask for an available time.</li>
</ol>
```

Try changing `ul` to `ol` and its closing tag too. Observe the difference. Do not use a numbered list just because numbers look attractive. Choose the element that expresses the relationship between the items. The browser provides default markers; you do not need to type a bullet before each `li`.

[ASSESSMENT:C05]

### L03-S02 — Make pages connect

#### A link has a destination

A hyperlink, often called a link, is a reference that a visitor can follow to another resource or a location within a resource. HTML uses an anchor element, `a`, for a link. Its `href` attribute specifies the destination, and the text inside the element gives the visitor a meaningful label.

```html
<a href="services/index.html">View our services</a>
```

A **relative path** describes a destination relative to the current document's location (unless the document explicitly changes its base URL, which we will not do here). It allows a collection of pages to move together without changing every internal link. `services/index.html` means enter the `services` folder and find `index.html`. `../index.html` means move up one folder and find `index.html`. `./` means the current folder. A path beginning `/` refers to the root of the current site, not the current folder; avoid it in this week's portable local project. An absolute URL includes a scheme and host, for example `https://example.com/`.

![File tree with a home page, a services folder and arrows showing the forward and return relative paths.](diagrams/paths.png)

[INTERACTION:I04]

Select the home page, then predict which path reaches the services page. Inspect the resolved address. Repeat from the services page: why does `../index.html` lead home while `index.html` refers to the services page itself? Follow the links in the actual classroom preview to see the pages change. The example uses only local fictional pages. The path calculation uses a fictional web address, not an outgoing network request.

A link such as `<a href="#hours">Opening hours</a>` can lead to an element on the same page whose `id` is `hours`, for example `<h2 id="hours">Opening hours</h2>`. An `id` identifies one element within a document; keep it unique. The fragment is handled by the browser, as we learned in Week 01. Link text should describe the destination; “View our services” gives more information than “Click here.” Test links using the Tab key and Enter as well as a mouse.

[ASSESSMENT:C06]

## Lesson 04 — Read and repair markup

### L04-S01 — A browser can show a broken document

#### Inspect what the browser understood

The browser is designed to recover from many markup mistakes. A visible page is therefore not proof that its source is valid. Compare this incorrect fragment:

```html
<p>We repair <strong>bicycles</p>
```

The strong element has not been closed before the paragraph. A browser may still display the words and apply bold styling by recovering from the error. A correct version is:

```html
<p>We repair <strong>bicycles</strong>.</p>
```

HTML also allows certain closing tags to be omitted under specific rules. For this beginner course, explicitly close non-void elements in our examples, even where omission would be legal. Do not invent closing tags for void elements. A browser may insert missing document structure or reorganize invalid nesting, so the DOM can differ from the source text. This does not mean the browser has rewritten your saved file.

![Source is parsed into a DOM, which is rendered; source and recovered tree can differ.](diagrams/parse.png)

Open the supplied `lab/repair/index.html` in a browser, right-click a heading and choose Inspect. The Elements panel (called Inspector in some browsers) shows the DOM. Expand the paragraph and find its strong child. Compare the DOM with the original file in your editor or View Page Source. Inspect the second list item and observe where the browser placed it. Fix the original source, save, refresh and inspect again. Browser recovery is standardized, but you should not rely on it to correct your intended document structure.

A **validator** checks whether markup conforms to HTML rules. Developer tools reveal the resulting DOM, while source validation identifies markup problems. They complement each other. The instructor's structural fixture checker looks for selected required features, not every HTML rule; when available use a standards-based HTML validator for a full check. Do not upload private documents to an external validator.

[ASSESSMENT:C07]

### L04-S02 — Build and test a two-page website

#### Guided laboratory: Metsi Bicycle Workshop

Use the Week 01 file skills. Copy the supplied `lab/` folder to a working folder, or create a fresh `workshop` folder with this structure. The supplied starter documents provide titles and a small content outline; you must add the missing content and navigation yourself.

```text
workshop/
  index.html
  services/
    index.html
```

1. Create the complete document structure in both files. Use `lang="en"`, UTF-8, and a different descriptive title for each page.
2. On the home page, write one main heading introducing the workshop, a paragraph explaining what it does, and an `h2` section with opening hours. Give that heading `id="hours"` and add a link near the top that jumps to it.
3. Add a link labelled `View our services` leading to `services/index.html`.
4. On the services page, write a main heading and two major sections. Use an unordered list of three services and an ordered list of booking steps. Add emphasis where it has a meaningful purpose.
5. Add a link labelled `Return home` leading to `../index.html`.
6. Save both files and open the home page in a browser. Follow the services link and the return link. Test the opening-hours fragment. Inspect the heading levels, list structure, and title of each document. Test keyboard navigation. Confirm that links still work after copying the entire folder elsewhere.
7. Submit both HTML files, a short explanation of relative paths and a record of your manual checks. Use no personal information or real business contact details. Do not add CSS or JavaScript yet.

[ASSESSMENT:LAB01]

#### Break and repair

Copy `lab/repair/index.html` to `lab/repair/repaired.html` in your own working copy. This file intentionally has a mismatched nested strong element, an unclosed heading, incorrectly nested list tags and an incorrect relative link. Read the source before testing. Correct the tags and point the link to the existing services page one folder above the repair folder. Check that the title and visible main heading still have their separate jobs. Open the repaired file and verify the link. Explain at least one difference between the initial source and the browser's recovered DOM. Keep the original fixture unchanged.

[ASSESSMENT:R01]

[ASSESSMENT:C08]

## Independent practice

Attempt the eight exercises independently. Test your answers using your local browser where appropriate. Explain why your markup is correct, not only how it looks.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz

Ten questions, one point each. The proposed mastery target is 8/10, subject to approval of the assessment policy. Review the explanations and retry if needed. Do not treat a quiz score as a substitute for demonstrating a working site.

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

## Mastery demonstration and project milestone

#### Build a new page from a content outline

Create an independent page for a fictional community reading club. It needs a document title, main heading, a description, a section describing three activities, a section listing steps to join and a link to another existing local page. Choose heading levels, paragraph structure and list types yourself. Explain how the path is resolved and why the title differs from the main heading. The instructor will verify the actual structure and behavior rather than compare your code character for character.

[ASSESSMENT:T01]

#### Project 01 — Create the first two pages

Return to your fictional business brief from Week 01. Create home and services pages containing original text for your planned audience. Use complete HTML documents, descriptive titles, logical headings, lists and relative navigation. Save a copy of the project folder for Week 03. No custom CSS, JavaScript, login forms or public deployment is needed. If your business requires a different page name, that is acceptable as long as the links resolve and the content meets the objectives.

[ASSESSMENT:M01]

**Next week:** Give content richer meaning with semantic HTML, images, multimedia and data tables.
