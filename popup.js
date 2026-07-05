// popup.js , renders the saved-highlights list and handles deletion.

const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");

function getHighlights() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ highlights: [] }, (data) =>
      resolve(data.highlights || [])
    );
  });
}

function setHighlights(highlights) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ highlights }, resolve);
  });
}

async function deleteHighlight(id) {
  const highlights = await getHighlights();
  await setHighlights(highlights.filter((h) => h.id !== id));
  render();
}

function makeItem(h) {
  const li = document.createElement("li");
  li.className = "item";

  const text = document.createElement("p");
  text.className = "item-text";
  text.textContent = h.text;

  const del = document.createElement("button");
  del.className = "delete-btn";
  del.textContent = "Delete";
  del.addEventListener("click", () => deleteHighlight(h.id));

  li.append(text, del);
  return li;
}

async function render() {
  const highlights = await getHighlights();

  listEl.innerHTML = "";
  emptyEl.hidden = highlights.length > 0;

  for (const h of highlights) {
    listEl.appendChild(makeItem(h));
  }
}

render();
