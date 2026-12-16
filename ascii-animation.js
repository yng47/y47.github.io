const art = document.querySelector(".ascii-character__art");

if (art) {
    fetch("./ascii-art-2026-12-16-08-03-12.txt")
        .then(response => {
            if (!response.ok) {
                throw new Error("ASCII art failed to load");
            }

            return response.text();
        })
        .then(text => {
            art.textContent = text;
        })
        .catch(console.error);
}