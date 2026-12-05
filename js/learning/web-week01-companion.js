const terms = {
  Network: ['A group of connected devices that can send information to each other.', 'A phone and a laptop can share a local network through the same router.'],
  Internet: ['The worldwide system that connects many networks.', 'A web request can cross several networks to reach a server.'],
  Web: ['A system of linked pages and resources that browsers can request.', 'The Web uses the Internet to get pages to your browser.'],
  Packet: ['A small piece of data sent across a network.', 'A large message can travel in pieces that the receiving device puts back together.'],
  Router: ['A device that forwards data toward its destination.', 'Routers help the pieces of a message move between networks.'],
  URL: ['The address of a specific resource.', 'The host tells the browser where to ask. The path tells it what to ask for.'],
  Host: ['The part of a web address that names the computer or service you are asking.', 'In https://example.com/help, the host is example.com.'],
  Path: ['The part of a web address that identifies a resource on the host.', 'In https://example.com/help, /help is the path.'],
  DNS: ['The system that looks up information about names, including their IP addresses.', 'The browser can use the address it gets back to reach the server.'],
  'IP address': ['A number used to address a device on a network.', 'The browser needs a network address to reach the server named in a URL.'],
  HTTP: ['The rules a browser and server use to send requests and responses.', 'These rules let the browser ask for a resource and understand the reply.'],
  Request: ['A message asking a server to do something or send a resource.', 'When you open a page, the browser asks for the page and may ask for more files.'],
  Response: ['The server’s reply to a request.', 'It can contain a status code and the requested content.'],
  'Status code': ['A number in an HTTP reply that describes the result.', '200 means the request succeeded. 404 means the requested resource was not found.'],
  HTTPS: ['HTTP sent over an encrypted connection.', 'Encryption protects the messages traveling between the browser and server.'],
  HTML: ['The language that gives a web page its structure and meaning.', 'Headings, links, and images are identified in the HTML.'],
  CSS: ['The language that controls how a web page looks.', 'The browser can load a stylesheet separately from the HTML.'],
  JavaScript: ['A programming language that can make a page respond to actions.', 'A script can change what happens when a student presses a button.'],
  'Network panel': ['A browser tool that lists resource requests and their results.', 'Use it to find the exact file that failed to load.'],
  Resource: ['A file or other piece of content a browser can request.', 'A missing image can fail to load even when the HTML page works.'],
};

const screens = {
  'l01-s01': ['Devices communicate when they can reach one another on a network. The Internet connects networks, and the Web uses that connection to share pages.', ['Network', 'Internet', 'Web']],
  'l01-s02': ['A message can be split into smaller pieces. Addresses help routers send each piece toward the right device, where the message can be put back together.', ['Packet', 'Router', 'IP address']],
  'l02-s01': ['A web address tells the browser how to ask, where to ask, and what to ask for. Start by finding the host and the path.', ['URL', 'Host', 'Path']],
  'l02-s02': ['You type a name that is easy to remember. DNS can look up an IP address so the browser knows where to connect.', ['DNS', 'Host', 'IP address']],
  'l03-s01': ['The browser asks for something with an HTTP request. The server sends back a response that tells the browser what happened.', ['HTTP', 'Request', 'Response']],
  'l03-s02': ['A status code tells you how a request turned out. Use it to tell a missing file from a successful request. HTTPS protects those messages while they travel.', ['Status code', 'Response', 'HTTPS']],
  'l04-s01': ['HTML gives the page structure. CSS styles it. JavaScript adds behavior. The browser brings these parts together as it loads the page.', ['HTML', 'CSS', 'JavaScript']],
  'l04-s02': ['Open the Network panel and reload the local page. Find the main document and the files it requests, then use the failed request to guide your repair.', ['Network panel', 'Resource', 'Status code']],
  practice: ['Practice following a page from its address to what you see on screen. Use the evidence from each step to explain what happened.', ['URL', 'DNS', 'Response']],
  quiz: ['Think through the journey from typing a web address to seeing the page. Ask yourself what each part of that journey does.', ['URL', 'DNS', 'HTTP']],
  mastery: ['Explain the browser’s journey in your own words. Then plan what your fictional site should help visitors find or do.', ['Request', 'Resource', 'HTML']],
};

export function week01Companion(screenId) {
  const key = /^webdev-w01-(.+)$/.exec(screenId)?.[1];
  if (!key || !Object.hasOwn(screens, key)) return null;
  const [summary, names] = screens[key];
  return { summary, terms: names.map(name => [name, ...terms[name]]) };
}
