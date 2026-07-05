
(function () {
  const BTN_ID = "whs-save-btn";
  let saveBtn = null;

 
  function saveHighlight(text) {
    const highlight = {
      id: String(Date.now()),
      text: text,
    };

    chrome.storage.local.get({ highlights: [] }, (data) => {
      const highlights = data.highlights || [];
      highlights.push(highlight);
      chrome.storage.local.set({ highlights });
    });

  }

  function removeButton() {
    if (saveBtn) {
      saveBtn.remove();
      saveBtn = null;
    }
  }

  function showButton(rect, text) {
    removeButton();
    saveBtn = document.createElement("button");
    saveBtn.id = BTN_ID;
    saveBtn.className = "whs-save-btn";
    saveBtn.textContent = "Save Highlight?";

    // Position just above the selection
    const top = window.scrollY + rect.top - 40;
    const left = window.scrollX + rect.left;
    saveBtn.style.top = Math.max(window.scrollY + 4, top) + "px";
    saveBtn.style.left = left + "px";

    // use mousedown so the click fires before the selection is cleared.
    saveBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      saveHighlight(text);
      saveBtn.textContent = "Saved ✓";
      saveBtn.classList.add("whs-saved");
      setTimeout(removeButton, 800);
    });

    document.body.appendChild(saveBtn);
  }

  function handleSelection() {
    const selection = window.getSelection();
    const text = selection ? selection.toString().trim() : "";

    if (!text) {
      removeButton();
      return;
    }

    try {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect && (rect.width || rect.height)) {
        showButton(rect, text);
      }
    } catch (e) {
      removeButton();
    }
  }

  document.addEventListener("mouseup", () => {
    // Let the selection settle before reading it.
    setTimeout(handleSelection, 0);
  });

  // hide the button when clicking away (but not on the button itself).
  document.addEventListener("mousedown", (e) => {
    if (saveBtn && e.target !== saveBtn) {
      removeButton();
    }
  });

  // Clear on scroll so the button doesn't float in the wrong place.
  document.addEventListener("scroll", removeButton, { passive: true });
})();
