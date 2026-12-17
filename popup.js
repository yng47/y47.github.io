(() => {
    const button = document.getElementById("menuBtn");
    const panel = document.getElementById("popupMenu");

    if (!button || !panel) return;

    // Legacy pages use .show, new pages use hidden as well.
    const usesHidden = panel.hasAttribute("hidden");
    const isOpen = () => panel.classList.contains("show");

    function setOpen(open) {
        panel.classList.toggle("show", open);
        button.classList.toggle("active", open);
        button.setAttribute("aria-expanded", String(open));
        if (usesHidden) panel.hidden = !open;
    }

    setOpen(false);

    button.addEventListener("click", () => setOpen(!isOpen()));

    document.addEventListener("click", event => {
        if (isOpen() && !panel.contains(event.target) && !button.contains(event.target)) {
            setOpen(false);
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && isOpen()) {
            setOpen(false);
            button.focus();
        }
    });
})();
