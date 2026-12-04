# Week 01 — How the Internet and Web Work

MORE Education | Web Development: From First Principles to Full Stack

**Volume I · Understanding the Web and HTML**

You open a website. Within seconds a page appears. Where did it come from? Why does it have an address? How does the browser know which computer to contact? This week we will follow the journey behind that familiar experience. You do not need to write a program yet.

**Learning outcomes.** Explain the difference between a network, the Internet and the Web; identify the parts of a web address; explain DNS and caching; read a simple HTTP conversation; distinguish HTML, CSS and JavaScript; investigate a missing resource using a real browser.

**Before you begin:** Know how to open a browser and locate files in a folder. Use the supplied classroom examples. All diagrams use fictional devices and reserved example addresses. No public scanning, external testing or account credentials are required.

## Lesson 01 — The connected world

### L01-S01 — When two computers need to communicate

#### Discover the problem

Imagine a small school library. A librarian has a computer containing the list of books. Another computer at the front desk needs to read that list. The two computers cannot simply read each other's memory. They need a connection and agreed rules for exchanging information.

A **network** is a group of connected devices that can exchange information. The connection might use a cable or wireless signals. A local network connects devices within a limited area, such as a home or classroom. Devices may include computers, phones and equipment that forwards information between networks.

A **router** is a device that forwards information toward another network. Think of a junction where a delivery can be sent in the right direction. It does not need to understand the meaning of a library book list to forward its data.

The **Internet** is a worldwide system of interconnected networks. A school can have a working local network even when its Internet connection is unavailable. A phone connected to a home Wi-Fi network is not necessarily connected to the Internet: the local wireless connection and the connection to other networks are different things.

The **Web**, or World Wide Web, is a system of linked resources that programs can request using agreed web communication rules. A web page is one kind of resource. The Web normally uses the Internet, but the Internet also carries other services. Email, for example, can use communication rules other than those used to load a web page. A web page can also be served inside a local network without access to the public Internet.

![A school network and a home network connected through other networks.](diagrams/network.png)

#### A useful distinction

| Idea | What it describes | Example |
|---|---|---|
| Local network | Connected devices in a limited area | A laptop and a library computer |
| Internet | Many interconnected networks | A home network reaching another country |
| Web | Linked resources and their request/response system | A library catalogue page |
| Browser | A program that requests and presents web resources | The program displaying this lesson |

A browser is not the Internet. It is one application that uses networks to obtain web resources. A search engine is a service that helps people discover pages; it is not the network itself. If you already know the address of a page, you can usually enter it directly without searching for it.

[ASSESSMENT:C01]

### L01-S02 — Follow a message across a network

#### Why addresses and smaller pieces matter

Imagine sending a long message through several delivery junctions. Each delivery needs information about where it should go. On an Internet Protocol network, an **IP address** is a numeric address used to identify a network interface for communication. It is not necessarily a permanent identifier for a person, a device or a website. Many websites can share an IP address, and an address can change over time.

An IP address may be written like `192.0.2.10` (IPv4) or `2001:db8::10` (IPv6). These examples are reserved for documentation. You do not need to memorize address calculations this week.

A **packet** is a unit of data carried across a network, with control information used to deliver it. Information can be divided into multiple units. Routers forward packets toward destinations; individual packets need not always take the same path. Other communication mechanisms may reorder data or recover missing data. Not every protocol promises reliable delivery. A diagram with one message and three junctions is a simplified model, not a recording of Internet traffic.

[INTERACTION:I01]

Predict what changes when the fictional destination moves to another network. Run the model. Notice that the source and destination remain the meaningful endpoints while the intermediate route changes. An interrupted connection is different from a server responding that a page does not exist; we will see this difference in Lesson 03.

#### Think like a developer

A developer building a website needs to understand that the browser, network and server can fail independently. A page that fails to load is not automatically evidence of broken HTML. We first identify which part of the journey failed.

[ASSESSMENT:C02]

## Lesson 02 — From a name to an address

### L02-S01 — Read a web address

Imagine the school library has hundreds of documents. Knowing the library's building address is not enough to identify the opening-hours notice. We also need to identify the particular document.

A **URL** (Uniform Resource Locator) is an address identifying a resource and how it can be accessed. A resource can be a document, picture or other information. Consider this fictional URL:

`https://library.example:8443/books?topic=web#hours`

The **scheme** (`https`) identifies the access scheme. A **host** (`library.example`) identifies the destination by name in this example. A **domain name** is a human-readable name within the domain name system. A host can also be an IP address. A **port** is a number that identifies a communication endpoint on the destination system; `8443` is explicit here. When an HTTPS URL does not specify a port, the usual default is 443. The **path** (`/books`) identifies a resource within the service. It need not correspond to a real file on disk. A **query** (`topic=web`) supplies additional information to the resource. A **fragment** (`hours`) identifies a part or location within the resource for client-side use; it is normally not sent in the HTTP request.

![An annotated example URL, showing scheme, host, port, path, query and fragment.](diagrams/url.png)

A domain is only one part of a URL. If two URLs have the same host and different paths, they can request different resources from the same service. A query can affect which information the server returns, while changing only a fragment can move the browser within an already loaded document.

[INTERACTION:I02]

#### Try a prediction

Select the opening-hours fragment and then select a different query. Observe which part belongs to the request and which part remains on the client. A browser may avoid another network request when only the fragment changes.

[ASSESSMENT:C03]

### L02-S02 — How a name becomes an IP address

A name is easier to remember than a numeric address. But the network needs an address to deliver information. The **Domain Name System (DNS)** is a distributed naming system that allows programs to look up records associated with names. A record may contain an IPv4 address (an A record) or an IPv6 address (an AAAA record), among other information.

A **DNS resolver** is a service that helps find the requested records. In a typical lookup, a browser or operating system first checks whether it already has a usable answer. If not, it asks a resolver. The resolver may already have an answer, or it can consult other DNS servers. A root server can refer it toward the appropriate top-level domain servers, which can refer it toward the authoritative servers responsible for the domain. An **authoritative DNS server** provides records for the names it is responsible for. The resolver returns the relevant answer. Real DNS can involve aliases, several addresses, errors and additional steps.

A **cache** is stored information used again to avoid repeating work. DNS records have a time-to-live (TTL), which helps determine how long a cached answer can be reused. If a record expires, a resolver may need to look it up again. DNS does not download the web page. It helps locate the destination before a web request can be made. A name lookup can fail even when the network works.

![A simplified DNS lookup, with cache check and authoritative answer.](diagrams/dns.png)

[INTERACTION:I03]

The tool uses fictional records and a simulated clock. Try a first visit, a repeated visit and an unknown name. The cache changes the number of lookup steps, not the meaning of the URL. A DNS failure produces no successful address lookup; it is not an HTTP 404 response.

[ASSESSMENT:C04]

## Lesson 03 — A conversation between programs

### L03-S01 — Ask and answer using HTTP

Imagine a student asks the librarian for the opening-hours notice. The student is the requester and the librarian provides the information. Programs also need a shared way to express requests and responses.

A **client** is a program requesting a service. A **server** is a program providing a service to clients. The terms describe roles, not necessarily separate physical machines. In this course your browser will often be the client and a web application will be the server. A server may obtain information from a file, a database or another program.

**HTTP** (Hypertext Transfer Protocol) defines the semantics of web requests and responses. A protocol is an agreed set of rules for communication. **HTTPS** uses HTTP over a protected connection (commonly TLS; HTTP/3 uses QUIC with TLS). TLS helps protect information in transit from reading or alteration and helps authenticate the server to the client. It does not prove the site's claims are truthful or that its application is free of mistakes.

Here is an illustrative HTTP/1.1 request. We use readable text to understand its parts; newer HTTP versions may encode the same ideas differently.

```http
GET /hours HTTP/1.1
Host: library.example
Accept: text/html
```

A **method** describes the intended operation. `GET` requests a representation of a resource. The request target identifies what the client wants. A **header** is named information describing the request or response, such as `Host` or `Accept`. A request can also carry a **body**, its content, when appropriate. This GET example has no body.

A response might look like this (illustrative; actual framing headers omitted):

```http
HTTP/1.1 200 OK
Content-Type: text/html

<h1>Library hours</h1>
```

The **status code** is a number indicating the outcome of the HTTP request. `Content-Type` describes the type of content. The response body contains the representation returned to the browser. The client and server exchange information, not a screenshot of the server's screen.

![An HTTP request and response between a browser and a server.](diagrams/http.png)

[INTERACTION:I04]

[ASSESSMENT:C05]

### L03-S02 — Understand successful and failed requests

#### Three outcomes you will meet repeatedly

| Status | Meaning | Example |
|---|---|---|
| 200 OK | Request succeeded | The hours document was returned |
| 404 Not Found | The server did not find the requested resource, or is unwilling to reveal it | An incorrect local page address |
| 500 Internal Server Error | The server encountered an unexpected problem | A fictional catalogue service failed while processing a request |

Notice that 404 and 500 are actual HTTP responses. They mean that some server responded. A failed DNS lookup or an unreachable server can prevent an HTTP response altogether. A 200 response is not a guarantee that the content is accurate or that every linked image will load.

A page is not one indivisible object. The initial document can return 200 while a requested image returns 404. The browser can still show text from the document. You will reproduce exactly this case in the guided lab.

#### Hosting and HTTPS

**Hosting** means providing a place and service where a website's resources or application can be made available. In this course we begin on your own computer. `localhost` commonly refers to the same computer, not a public website. A local web server can listen for browser requests on a chosen port. A public host normally needs a suitable domain configuration, secure transport and correctly configured application services. We will learn deployment much later, after learning to build and test applications.

Never conclude that a website is safe only because its address begins with HTTPS. Protected transport and trustworthy content are different questions.

[ASSESSMENT:C06]

## Lesson 04 — From response to visible page

### L04-S01 — Structure, appearance and behavior

Suppose our library wants a welcome page with a heading, a picture, a short paragraph and a button. There are three different jobs to do.

**HTML** (HyperText Markup Language) describes the structure and meaning of web content. It can describe a heading, paragraph, image or button. HTML is a markup language: it marks content so that the browser can understand its role. We learn its syntax next week.

**CSS** (Cascading Style Sheets) describes presentation, including colors, spacing, text size and layout. The browser can apply default presentation even when a page provides no custom CSS.

**JavaScript** is a programming language that can add behavior to a page. For example, a program can respond to a button press by updating a message. Browsers already provide some behavior, such as following a link or typing into a text field, without JavaScript.

Here is a small example. Do not memorize its syntax yet. Focus on which file has which responsibility.

```html
<h1>Welcome to the library</h1>
<link rel="stylesheet" href="style.css">
<button type="button" id="welcome">Say hello</button>
<script src="app.js" defer></script>
```

```css
h1 { color: teal; }
```

```javascript
document.querySelector('#welcome').addEventListener('click', () => {
  document.querySelector('h1').textContent = 'Hello, reader!';
});
```

![HTML supplies content and structure; CSS supplies custom presentation; JavaScript can update behavior and content.](diagrams/layers.png)

#### How a browser assembles the page

The browser reads HTML and constructs an internal representation of the document. As it encounters references to other resources, it may request CSS, scripts, images and fonts. It uses the document and styles to calculate how things should look and where to place them, then displays the result. JavaScript can change the document and cause updates. Real browsers often overlap these operations, use caches and make requests in parallel. They do not always wait for every resource before displaying something.

[INTERACTION:I05]

[ASSESSMENT:C07]

### L04-S02 — Investigate a real local page

#### Meet your browser's developer tools

Developer tools are features built into browsers that help developers inspect and investigate web pages. The **Network panel** displays resource requests observed by the browser and information such as their status codes and content types. The **Elements panel** displays the browser's document structure. The **Console** displays messages and errors, among other information. You do not need to type commands into the Console this week.

[INTERACTION:I06]

The previous experiment uses the real bundled local HTML, CSS, SVG image and JavaScript. Only predefined classroom files are loaded. Try the normal page, the plain page and the broken image page. Observe what still works when a resource is missing.

#### Guided laboratory — Trace the library website

1. Extract the package. From its root folder, run `python lab/serve.py`. If Windows uses the Python launcher, run `py lab/serve.py`. The script binds only to your own computer and serves the bundled lab folder. Stop it with Ctrl+C when finished. If Python is unavailable, use the instructor-provided local fixture or the course's restricted preview; ask for assistance.
2. Open `http://127.0.0.1:8765/` in your browser. This address refers to your own computer. Do not publish this simple classroom server to the Internet.
3. Open Developer Tools using the browser menu (typically More tools > Developer tools). Select Network. Reload the page with the panel open. The exact UI can vary by browser.
4. Find `index.html` or the root request, `style.css`, `assets/library.svg` and `app.js`. Record their status codes and classify each resource by its job. Extra browser requests, cached responses and timing differences are normal.
5. Click the Say hello button. Record what changes. Inspect the heading in the Elements panel.
6. Visit `http://127.0.0.1:8765/plain.html`. Compare appearance and button behavior. Explain which references have been omitted.
7. Visit `http://127.0.0.1:8765/broken.html`, reload with Network open, and find the missing image request. Compare its status with the document's status. Then visit `/missing-page.html` on the same local server and record the document status.
8. Stop the server and revisit the local address. Observe that a connection failure differs from a 404 response. Restart only if you need to continue. Do not test unrelated systems.

#### Break and repair

Make a copy of `broken.html` named `repaired.html` in the lab folder. In the copy, change the image reference from `assets/missing.svg` to `assets/library.svg`. Reload your copy using the local server. Verify that the image appears and its request succeeds. Do not change the original fixture: it is needed for other learners and tests.

[ASSESSMENT:LAB01]

[ASSESSMENT:R01]

[ASSESSMENT:C08]

## Independent practice

Complete the following tasks before opening the quiz. Explain your reasoning aloud or in writing. A correct guess is not the same as understanding.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

[ASSESSMENT:P03]

[ASSESSMENT:P04]

[ASSESSMENT:P05]

[ASSESSMENT:P06]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly quiz

Ten questions, one point each. Your instructor will confirm mastery policy; the proposed target is eight correct answers. Retry after reviewing the explanations. These questions do not by themselves prove the practical outcomes.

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

#### Teach back the website journey

Without copying the diagrams, explain the journey from a fictional website URL to the visible page. Include the browser, DNS, address, connection, HTTP request and response, additional resources and the separate jobs of HTML, CSS and JavaScript. Include a case where the document is successful but an image is missing. It is acceptable to show parallel resource loading rather than a strictly linear sequence. A later lesson will revisit this model in more detail.

[ASSESSMENT:T01]

#### Project 01 — Plan a fictional business

Your first major project will become a multi-page website by the end of Week 04. Today you only need to plan it. Invent a business, community service or fictional organization. Write a one-page brief naming its audience, the information visitors need, at least three proposed pages, and a useful action a visitor should be able to take. Include a rough content outline. No real personal information, accounts or published website are necessary. Save the brief for Week 02.

[ASSESSMENT:M01]

**Next week:** Create your first HTML document and organize information using meaningful elements. You will use the browser and local files that you investigated today.
