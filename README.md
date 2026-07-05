# website highlight saver

a lil chrome extension that lets u highlight text on any webpage n save it locally. select some text, click "save highlight?", n it gets saved. click the extension icon in the toolbar to see all ur saved highlights n delete the ones u dont want.

## what it does

- u select text on any page
- a small "save highlight?" button pops up near ur selection
- u click it n the text gets saved
- clicking the extension icon opens a popup w a scrollable list of everything u saved
- u can delete any highlight from that list

## how to load it in chrome

1. open chrome n go to `chrome://extensions`
2. turn on **developer mode** (toggle in the top right)
3. click **load unpacked**
4. pick this `highlight-saver` folder
5. done, pin it from the puzzle piece icon so u can see it

if u change any file later, come back here n hit the reload ↻ icon on the extension card.

heads up: it wont work on `chrome://` pages, the chrome web store, or pdfs. thats a browser rule, not a bug. test it on a normal website.

## files

- `manifest.json` , the config. tells chrome the name, permissions, what scripts to run
- `content.js` , runs on every website. watches for text selection n shows the save button
- `content.css` , styles that save button
- `popup.html` / `popup.css` / `popup.js` , the lil window that opens when u click the toolbar icon
- `icons/` , the extension icons

## why content.js is wrapped in an iife

if u open `content.js` youll see everything is inside this weird shape:

```js
(function () {
  // ... all the code ...
})();
```

thats an **iife** (immediately invoked function expression) , a function that runs itself right away. u might ask: why not just write a normal function n call it, or just dump the code with plain `var`s? heres why.

### the trap

remember content.js runs INSIDE the webpage (wikipedia, twitter, whatever). anything u put at the top level becomes a **global on that page**, sitting right next to the sites own code.

so if u wrote:

```js
function initHighlightSaver() { ... }
initHighlightSaver();
```

the name `initHighlightSaver` is now a global on the page. n if u used plain `var saveBtn` at the top level, `saveBtn` is global too. two problems:

- **collisions** , if the site already has a var with that name (super common w short names like `save`, `init`, `app`), one clobbers the other n stuff breaks
- **double injection** , chrome sometimes runs the content script twice (some navigations, or when u reload the extension). the second run redeclares the same names. with `let`/`const` at the top level thats a `SyntaxError: already declared` that kills the whole script

### how the iife fixes it

the iife has **no name** n everything inside it is private. nothing gets added to the pages global scope , not the variables, not even the wrapper function. so:

- nothing to collide with
- safe to run twice, cuz theres nothing to redeclare
- the site cant see or touch our `saveBtn`, `BTN_ID`, etc

### the short version

| | normal function + var | iife |
|---|---|---|
| vars inside stay private | nope, theyre global | yep |
| runs once on load | yep | yep |
| leaves a global name behind | yep (the function name + any `var`s) | nope, zero footprint |
| safe if chrome injects it twice | nope, can throw | yep |

so the iife is just the classic "run this once n touch NOTHING outside" wrapper. exactly what u want when ur code is a guest inside someone elses page.

(modern alt: content scripts as es modules get their own scope automatically so u wouldnt need the wrapper , but that needs extra manifest setup. for one small file, the iife is the simplest zero-setup way.)

## localStorage vs chrome.storage.local

this is the main thing worth understanding. both r ways to save data on the users computer, but they r NOT the same n u cant just swap one for the other here. heres the diff.

### the short version

think of it like this: `localStorage` is a box that belongs to a **website**. `chrome.storage.local` is a box that belongs to ur **extension**.

### why that matters for us

our extension has 2 parts that both need the same data:

- `content.js` runs inside the webpage n WRITES highlights when u click save
- `popup.js` runs in the toolbar popup n READS them to show the list

if we used `localStorage`, content.js would write into *wikipedia's* box, n the popup would look in its *own separate* box. different boxes = nothing shared = the popup shows nothing. thats the trap.

`chrome.storage.local` fixes this cuz theres only ONE box for the whole extension. everything in the extension sees the same box. so content.js writes n popup.js reads the exact same data. thats why we use it.

```
content.js  --writes-->  +----------------------+
(on the page)            | chrome.storage.local |  <- one shared box
                         |   { highlights: [] } |
popup.js    --reads--->  +----------------------+
(the popup) --deletes->
```

### the differences side by side

| thing | localStorage | chrome.storage.local |
|---|---|---|
| who owns the box | a website | ur extension (shared everywhere in it) |
| can content script + popup share it | nope, separate boxes | yep, one box |
| what u can store | only strings (u gotta JSON.stringify urself) | objects n arrays directly, chrome does the json for u |
| timing | synchronous, instant | asynchronous, u use a callback or promise |
| size limit | around 5 mb | around 10 mb |
| needs a permission | no | yes, u add `"storage"` in manifest.json |

### examples

**localStorage** (the plain website way):

```js
// save , gotta turn it into a string first
localStorage.setItem("highlights", JSON.stringify(["hello", "world"]));

// read , gotta parse it back
const saved = JSON.parse(localStorage.getItem("highlights") || "[]");
```

**chrome.storage.local** (the extension way, what we actually use):

```js
// save , pass the object/array straight in, no stringify needed
chrome.storage.local.set({ highlights: ["hello", "world"] });

// read , its async so u use a callback. the { highlights: [] } is the default if nothing saved yet
chrome.storage.local.get({ highlights: [] }, (data) => {
  console.log(data.highlights); // ["hello", "world"]
});
```

### when to use which

- use **localStorage** when its just one webpage saving stuff for itself. like a normal website remembering ur dark mode setting. no extension involved.
- use **chrome.storage.local** when ur building an extension n different parts of it (content script, popup, background) all need the same data. thats exactly our situation.

so basically: chrome.storage.local is "localStorage but for the extension" , same idea, just owned by the extension instead of a website, stores real objects, n its async.
