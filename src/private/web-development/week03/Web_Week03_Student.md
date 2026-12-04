# Week 03 — Semantic HTML, Images and Multimedia

MORE Education | Web Development: From First Principles to Full Stack

**Volume I · Understanding the Web and HTML**

Last week you built connected pages for a fictional business. This week you will make those pages meaningful to more than one kind of visitor. Some visitors read the screen, some navigate by keyboard, some use software that reads content aloud, and some have a slow connection. A website should communicate its information even when its appearance or media changes.

**Learning outcomes.** Choose elements by purpose; organize landmarks; write useful image alternatives; use local images and responsive sources; provide accessible sound and video; build data tables with explicit headers; inspect and repair semantic markup.

**Before you begin.** Recall elements, attributes, nesting, the head and body, and relative paths from Week 02. Keep your project folder. This week's website still uses browser defaults; custom visual design begins in Volume II. The controls and styling inside experiments are teaching aids, not required learner CSS.

## Lesson 01 — Give structure meaning

### L01-S01 — A page with meaning

#### Discover the problem

Imagine walking into a workshop. The signs show where to book a repair, where to wait and where to collect a bicycle. Without those signs, the building may still look attractive, but finding the right room is harder.

On a website, visitors also need a way to find parts of a page. In Week 02, we used headings and paragraphs. We can now describe larger regions too.

**Semantics** means the meaning or purpose of something. **Semantic HTML** uses elements whose meanings match the content they contain. A heading is a heading because of what it introduces, not because its letters are large. A navigation area is navigation because it contains links used to move around a site.

Consider two fragments. Both can contain exactly the same text and links.

```html
<div>
  <a href="index.html">Home</a>
  <a href="portfolio.html">Portfolio</a>
</div>
```

A `div` is a generic container. It groups content without giving that group a particular semantic meaning. It is useful when we need a group for styling or other purposes. It is not wrong to use a div.

```html
<nav aria-label="Primary">
  <a href="index.html">Home</a>
  <a href="portfolio.html">Portfolio</a>
</nav>
```

Here `nav` describes a major navigation area. `aria-label` supplies a name for it, particularly helpful when more than one navigation area exists. ARIA stands for Accessible Rich Internet Applications; it is a set of attributes that communicates extra accessibility information where native HTML alone is not enough. Prefer native elements first. A label does not turn a div into a working button or a link.

**Assistive technology** is software or hardware that helps someone interact with a computer. For example, a screen reader can announce text, headings, links and regions. A **landmark** is a meaningful page region that assistive technology can often use for navigation. A visitor may jump directly to main content rather than repeatedly listening to a long header.

![A page divided into header, navigation, main content, related information and footer.](diagrams/landmarks.png)

#### Choose the correct element

| Element | Purpose |
|---|---|
| `header` | Introductory material for a page or section |
| `nav` | Major navigation links |
| `main` | The dominant, unique content of the page |
| `section` | A thematic group of content, usually with a heading |
| `article` | A self-contained composition that could make sense independently |
| `aside` | Content indirectly related to the surrounding content |
| `footer` | Information at the end of a page or section |
| `div` | A generic group without a special meaning |

A page should normally have one visible `main`. Repeated site navigation and copyright information belong outside it. A section about brake checks might contain a heading and a description; a standalone repair story might be an article. Do not choose `article` simply because a piece of content looks like a rectangular card.

A header or footer nested inside an article is not necessarily the page-level banner or contentinfo landmark. A named section may be exposed as a region landmark; an unnamed section often is not. An article is meaningful without being a landmark. The precise accessibility tree depends on context and browser behavior.

[ASSESSMENT:C01]

### L01-S02 — Organize the workshop page

#### Build together

Start with the complete document structure from Week 02. Put this markup inside the body. The file `portfolio.html` will be created in our lab. The jump link uses the fragment syntax we learned last week.

```html
<a href="#content">Skip to main content</a>
<header>
  <h1>Metsi Bicycle Workshop</h1>
  <nav aria-label="Primary">
    <a href="index.html">Home</a>
    <a href="portfolio.html">Portfolio</a>
  </nav>
</header>
<main id="content">
  <section aria-labelledby="services-title">
    <h2 id="services-title">Our services</h2>
    <article>
      <h3>Brake check</h3>
      <p>We inspect the braking system.</p>
    </article>
  </section>
  <aside aria-labelledby="tip-title">
    <h2 id="tip-title">Related tip</h2>
    <p>Ask for a safety check before a long ride.</p>
  </aside>
</main>
<footer><p>Classroom example only.</p></footer>
```

`aria-labelledby` points to the ID of existing text that names a region. IDs must be unique within the document. The named services section refers to its visible heading, so the two names remain consistent. The first link lets a keyboard visitor skip the repeated site navigation. In this simple page the target is the main element. In more complex pages, verify actual focus behavior in the supported browsers; a fragment scroll alone does not prove keyboard focus moved correctly.

A **heading hierarchy** is the organized sequence of heading levels. Our h1 introduces the page, the h2 introduces a major topic, and the h3 introduces a smaller topic inside it. Don't select a level simply because of its default size. Do not rely on section elements to automatically change heading ranks.

[INTERACTION:I01]

#### Investigate what changed

Switch between the generic and semantic versions of the same page. Both contain the same visible information. Select a region and compare its element name with its purpose. The tool lists expected native roles for these fixed examples, while the browser renders the actual markup. The list is a teaching explanation, not an actual screen-reader transcript. In developer tools, inspect the Accessibility pane and compare the computed role of main and div. If your browser does not expose that pane, record the element names and use the provided instructor demonstration rather than inventing a result.

Use Tab to reach the navigation links and Enter to follow them in your own local site. A link with a real href has keyboard behavior supplied by the browser. Later we will learn to design keyboard focus indicators without removing them.

[ASSESSMENT:C02]

## Lesson 02 — Use images responsibly

### L02-S01 — Images that still communicate when unseen

#### Discover the problem

A portfolio shows a photograph or illustration of a repaired bicycle. If the image cannot be loaded, or the visitor cannot see it, what information is missing? The answer depends on why the image is there.

```html
<img src="assets/workshop-wide.png"
     alt="A bicycle beside the workshop repair bench"
     width="800" height="450">
```

`img` is a void element, so it does not have a closing tag. `src` identifies the resource to load. **Alternative text**, written in the `alt` attribute, is a text replacement that communicates an image's essential purpose. The path is relative to the HTML document, not to the folder you happen to have open in your editor.

An informative image needs an alternative appropriate to its context. If a bicycle image is used to show a repair bench, the text should communicate that information, not merely say “image” or repeat the filename. An image that acts as the only content of a link should communicate the link's destination or function. For example, an icon-only link back to the home page could use `alt="Home"`.

A **decorative image** exists only to improve appearance and adds no information. Give it an empty alternative: `alt=""`. That tells many assistive technologies to ignore it when it has no other accessible purpose. Omitting the attribute is not equivalent to deliberately marking the image decorative. Browsers and assistive technologies can handle missing alternatives differently; sometimes a filename or other unwanted information is announced. Never use an empty alternative to hide information a visitor needs.

![Three image purposes: informative, decorative and functional.](diagrams/alt.png)

[INTERACTION:I02]

#### Figure and caption

A **figure** groups self-contained content, such as an illustration, with an optional description. A `figcaption` is a visible caption for that figure.

```html
<figure>
  <img src="assets/workshop-wide.png"
       alt="A bicycle beside the workshop repair bench"
       width="800" height="450">
  <figcaption>Example: our repair area.</figcaption>
</figure>
```

A caption is visible to everyone; alt text provides an alternative to the image itself. They can work together without repeating the same sentence unnecessarily. If the surrounding text already explains the important information, choose an appropriate concise alternative based on the full context. A graph with substantial data may require a nearby textual explanation as well.

Try temporarily renaming the image file in a copy of your project. Reload the page, observe the failed request in the Network panel, then restore the file. Do not assume every browser displays a broken image the same way.

[ASSESSMENT:C03]

### L02-S02 — Choose the right image for the device

#### Why size matters

An image has an **intrinsic size**, its natural dimensions in pixels. The supplied wide workshop image is 800 pixels wide and 450 pixels tall. The smaller version is 400 by 225. Both have the same aspect ratio, the relationship between width and height (16:9).

The `width` and `height` attributes provide dimensions and help browsers reserve the image's space before it loads. They do not guarantee that the displayed image always uses that size when CSS is applied. We will control fluid sizing in Volume II. Reserving space reduces unexpected movement while images load.

A **responsive image** can use different resources depending on the viewing conditions. Downloading a huge image for a small screen can waste data. HTML gives the browser options; it can choose an appropriate resource rather than always downloading one large file.

```html
<img src="assets/workshop-small.png"
     srcset="assets/workshop-small.png 400w,
             assets/workshop-wide.png 800w"
     sizes="(max-width: 500px) 400px, 800px"
     alt="A bicycle beside the workshop repair bench"
     width="800" height="450">
```

`srcset` lists candidate files with descriptors. Here `400w` describes the actual pixel width of the first candidate. `sizes` tells the browser the intended display width under different conditions; it is not itself a CSS layout rule. The browser considers the intended slot width, device pixel ratio and other factors, including resources it already has. It may choose a larger candidate than you expect. Do not assume that viewport width alone uniquely determines the selected file.

A **source** is a possible media resource. The `picture` element can provide different sources under specified conditions. Its final `img` supplies the fallback image and the alternative text. The browser examines the sources in order and chooses a matching supported one. Here the small and wide pictures show the same essential content.

```html
<picture>
  <source media="(max-width: 500px)"
          srcset="assets/workshop-small.png">
  <img src="assets/workshop-wide.png"
       alt="A bicycle beside the workshop repair bench"
       width="800" height="450">
</picture>
```

This example selects a different file for a viewport up to 500 CSS pixels wide. It does not by itself make the image fit the viewport. The experiment adds a trusted instructional `max-width: 100%` style so we can concentrate on source selection. We'll learn to write this CSS in Week 07.

![Browser viewport conditions selecting a small or wide image source.](diagrams/source.png)

[INTERACTION:I03]

Change the simulated device width. The preview is a real browser frame whose internal viewport is resized; the selected source is reported by its `currentSrc` property. Compare 400px and 700px. Then try 500px and 501px to discover the exact boundary. A CSS pixel is a logical browser layout unit, not always one physical screen pixel. The experiment uses fixed local candidate images; it does not measure network speed or guarantee a general srcset choice.

#### Formats and permissions

PNG works well for lossless drawings and transparency. JPEG is often useful for photographs. WebP and AVIF can provide efficient compression where supported. SVG represents shapes using vector markup, rather than a grid of pixels; we will study SVG drawing in Week 08. Choose a format based on content, size, quality and compatibility. Check the actual file size instead of assuming one format always wins. Use your own assets, assets licensed for your purpose, or material you have permission to use. A picture being visible on the internet does not automatically give permission to republish it.

[ASSESSMENT:C04]

## Lesson 03 — Sound and moving images

### L03-S01 — Give visitors control over media

#### Discover the problem

Suppose the workshop has a short recording explaining how to request a service. We want visitors to decide when it plays, and we want people who cannot hear it to receive the same information.

The `audio` element embeds sound. The `video` element embeds moving images, possibly with sound. `controls` is a boolean attribute: its presence enables the browser's built-in media controls. Writing `controls="false"` still makes the attribute present. Remove it to disable the built-in controls, but do not remove accessible controls without supplying an equally usable alternative.

```html
<audio controls preload="metadata">
  <source src="assets/welcome.wav" type="audio/wav">
  Your browser does not support embedded audio.
</audio>
<p><a href="assets/welcome.wav">Download the audio</a></p>
```

The `source` element identifies a possible file and its format. A browser can try alternatives in order, if supplied. `preload="metadata"` is a hint to load information such as duration rather than necessarily the full media. The browser may make its own loading decisions. A fallback link outside the media element remains available even when the player supports the element but cannot play a particular resource.

```html
<video controls preload="metadata" width="480" height="270"
       poster="assets/workshop-wide.png">
  <source src="assets/welcome.mp4" type="video/mp4">
  <track kind="captions" src="assets/welcome.vtt"
         srclang="en" label="English" default>
  Your browser does not support embedded video.
</video>
```

`poster` identifies a still image shown before playback when supported. `track` supplies timed text. `srclang` identifies the language; `label` supplies the displayed name. The `default` attribute indicates a default track preference. The browser may respect the user's own caption settings instead.

Avoid autoplay for ordinary content. It can surprise users, use unnecessary data and interfere with other audio. The supplied fixture is short, original and uses a generated spoken voice. The drawing is static while the voice speaks; no essential visual information changes during playback. It demonstrates the media controls, not cinematic production.

[ASSESSMENT:C05]

### L03-S02 — Make media understandable without sound

#### Captions versus transcripts

A **caption** is text synchronized with a video that conveys spoken words and relevant non-speech sounds. Subtitles often focus on dialogue or translation; captions include important sound information when needed. A **transcript** is a readable text record of media content, independent of playback. If essential visual events are not explained by the audio, provide appropriate description too.

WebVTT is a text format for timed cues. A cue specifies the start and end time and the text displayed during that interval. The actual `welcome.vtt` supplied with the lab uses the measured audio duration. Here is a small illustrative example of the format:

```text
WEBVTT

00:00:00.000 --> 00:00:03.000
Welcome to the workshop.

00:00:03.000 --> 00:00:06.000
Choose a service before booking.
```

![Timed caption cues aligned to a short video timeline.](diagrams/captions.png)

The lab's full transcript appears next to the player: “Welcome to the workshop. Choose a service before booking.” That information remains readable without downloading the media or enabling captions. No real business or personal information is required.

Open `media-demo.html` through the supplied local server rather than relying on opening files directly. Some browsers restrict local caption track loading. Start playback, pause it, seek near the middle and enable captions. Compare the caption timing and the transcript. If the browser cannot decode the MP4, try the downloadable WAV audio and read the transcript; record the codec limitation rather than claiming video playback passed. The server must provide the correct content type for the VTT file. Media format (container) and codec (method used to encode audio/video) are different. MP4 does not guarantee that every browser supports its encoded streams.

Use keyboard Tab and native controls where supported; confirm whether you can pause and adjust volume. Never depend solely on spoken instructions for a graded task. Use small assets to respect data costs, and check permission to publish sound, footage and illustrations. All assets in the lab were created for this course.

[ASSESSMENT:C06]

## Lesson 04 — Present structured data

### L04-S01 — When information belongs in a table

#### Discover the problem

The workshop opens at different times on different days. If we write all the times in a single paragraph, comparing days becomes difficult. A **data table** organizes related values in rows and columns. A **table header** identifies what a row or column represents.

```html
<table>
  <caption>Workshop opening hours</caption>
  <thead>
    <tr>
      <th scope="col">Day</th>
      <th scope="col">Opens</th>
      <th scope="col">Closes</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Monday</th>
      <td>08:00</td>
      <td>17:00</td>
    </tr>
    <tr>
      <th scope="row">Saturday</th>
      <td>09:00</td>
      <td>13:00</td>
    </tr>
  </tbody>
</table>
```

The table contains a caption naming its purpose. `thead` groups header rows and `tbody` groups body rows. `tr` is a row, `th` is a header cell and `td` is a data cell. `scope="col"` identifies a column header. `scope="row"` identifies a row header. The text 09:00 becomes meaningful through both Saturday and Opens. Bold text in a td is not a substitute for a header cell.

![A table with the Saturday row header and Opens column header connected to the cell 09:00.](diagrams/table.png)

[INTERACTION:I04]

Select a time cell and identify its row and column headers. The laboratory uses real HTML tables and inspects header elements and scope attributes. It shows explicit associations for its simple rectangular fixture; it is not a complete algorithm for complex tables with spans or a screen-reader transcript. Toggle the deliberately ambiguous version and compare the available header information. Use your browser's accessibility tools to inspect columnheader, rowheader and cell roles where supported.

Do not use tables to arrange the overall website layout. Tables communicate relationships between data, while CSS provides tools to lay out unrelated elements. We will learn Flexbox and Grid in Week 06. Complex tables may require additional explicit header associations, but a simple table with clear row and column headers is usually easier to use.

[ASSESSMENT:C07]

### L04-S02 — Bring the ideas together

#### Guided lab: create a service portfolio

Use the downloadable `lab/` folder. Start the included Python server from that folder using `python serve.py` (or `py serve.py` on Windows). It binds to your own computer at port 8765; open `http://127.0.0.1:8765/`. Stop it with Ctrl+C when finished. Do not expose the classroom server to other devices. The server serves only the lab folder. Keep answer keys outside it. You can also open the HTML documents directly for non-media exercises. The project is intentionally unstyled; use no custom JavaScript.

1. Examine `index.html`, `portfolio.html`, `information.html` and the supplied local assets. Add a descriptive title, page header, navigation, main content and footer to each page. Use a skip link and logical heading order. Give different navigation regions meaningful names if needed.
2. On the portfolio page, write two meaningful service descriptions. Use a figure containing a local image and visible caption. Write appropriate alternative text. Add a decorative image with an empty alt only if it adds no information. Use the supplied small and wide files in a picture element; retain the fallback img with width, height and alt.
3. On the information page, add the supplied audio and video with native controls, a captions track and the full transcript. Provide a download link. Add a simple opening-hours table with caption, header row, row headers, and data cells. Use fictional data only.
4. Open all pages and follow the navigation using the keyboard. Inspect the accessibility tree if available. Inspect the image resources and currentSrc in developer tools. Try playback, pause, captions and the transcript; record any unsupported codec or accessibility-tool limitation. Confirm the table header associations. Submit the HTML files and a short evidence note describing actual observations, not just screenshots.

[ASSESSMENT:LAB01]

#### Break and repair

Open `lab/repair.html`. Its navigation and dominant content are generic divs with no clear landmarks; an informative image lacks alt text; and its table uses ordinary data cells as headings. Copy it to `repaired.html`, keep the original unchanged, and repair these problems. Add appropriate heading levels, caption and explicit table scopes. The content describes the supplied workshop illustration. Verify the actual rendered content and explain why the changes improve meaning even if the appearance barely changes. No custom ARIA roles are needed to replace native HTML elements.

[ASSESSMENT:R01]

[ASSESSMENT:C08]

## Independent practice

Attempt these eight questions before checking feedback. Use a local browser and the supplied assets as needed. Explain your reasoning in addition to choosing the syntax.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz

Ten questions, one point each. The proposed mastery target is 8/10, subject to approval. Review feedback and retry when needed; a quiz pass alone does not demonstrate practical ability.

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

#### Build from unfamiliar content

A fictional community garden needs a page describing its weekly activities, a gallery with one informative and one decorative image, a list of navigation links and a schedule of opening hours. Choose the appropriate elements yourself. Explain which regions are landmarks, why each image alternative was selected, and how the header cells describe a selected schedule value. Demonstrate keyboard navigation and a functioning link. Use original or permitted local assets and no personal information. The instructor will accept alternative valid implementations.

[ASSESSMENT:T01]

#### Project 01 — Portfolio and structured information

Continue your own Week 02 fictional business. Add a portfolio or gallery page and a structured information page. Use meaningful landmarks, working relative navigation, a figure, an informative image with suitable alt, a responsive image example, and a data table with headers. Include a captioned media fixture or a local audio recording with a transcript; if recording is unavailable, reuse the supplied media as a clearly labelled learning example. Keep your previous pages and save the whole folder for Week 04. Explain your choices. Do not publish the site yet.

[ASSESSMENT:M01]

**Next week:** Forms, accessibility and website structure. We will learn how to collect information, label controls and complete the first volume project.
