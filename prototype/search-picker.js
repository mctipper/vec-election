/* PROTOTYPE: a dropdown that can be searched. Hand-built as browsers' own datalists behave differently on phones. */
(function () {
  "use strict";

  /**
   * Turns an input and an empty list into a searchable dropdown.
   * Invariant: when closed, the input shows the current choice; an unfinished search is dropped.
   * onPick runs only when the choice changes. Side effects: fills the list and listens on both elements.
   */
  function mountSearchPicker({ input, list, options, value, onPick }) {
    let current = options.find((option) => option.value === value);
    let shown = [];
    let active = -1;

    /** Highlights one result and keeps it in view. */
    const highlight = (index) => {
      active = index;
      [...list.children].forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
      const item = shown.length ? list.children[index] : undefined;
      if (item) {
        input.setAttribute("aria-activedescendant", item.id);
        item.scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    };

    /** Shows the options containing the search text anywhere in their name. */
    const open = (query) => {
      const text = query.trim().toLowerCase();
      shown = options.filter((option) => option.label.toLowerCase().includes(text));
      list.replaceChildren(...(shown.length ? shown : [{ label: "No matches" }]).map((option, i) => {
        const item = document.createElement("li");
        item.id = `${list.id}-${i}`;
        item.role = "option";
        item.textContent = option.label;
        if (!shown.length) item.className = "empty";
        return item;
      }));
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      highlight(text ? 0 : shown.indexOf(current));
    };

    const close = () => {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      input.value = current.label;
    };

    const pick = (option) => {
      const changed = option && option !== current;
      if (option) current = option;
      close();
      input.blur(); // also puts a phone's keyboard away
      if (changed) onPick(option.value);
    };

    // Selecting the text means typing replaces the current name straight away.
    input.addEventListener("focus", () => { open(""); input.select(); });
    input.addEventListener("click", () => { if (list.hidden) { open(""); input.select(); } });
    input.addEventListener("input", () => open(input.value));
    input.addEventListener("blur", close);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { close(); input.blur(); return; }
      if (event.key === "Enter") { if (!list.hidden) pick(shown[active]); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      if (list.hidden) open("");
      else if (shown.length) highlight(Math.min(shown.length - 1, Math.max(0, active + step)));
    });
    // Without this, pressing an option blurs the input and closes the list before the click lands.
    list.addEventListener("mousedown", (event) => event.preventDefault());
    list.addEventListener("click", (event) => {
      const index = [...list.children].indexOf(event.target.closest("li"));
      if (shown[index]) pick(shown[index]);
    });
    close();
  }

  window.mountSearchPicker = mountSearchPicker;
})();
