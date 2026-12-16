const art = document.querySelector(".ascii-character__art");

if (art) {
    const folder = "./ascii/cat/";

    async function loadFrame(filename) {
        const response = await fetch(folder + filename);
        if (!response.ok) {
            throw new Error("Could not load " + filename);
        }
        return (await response.text()).replace(/\r\n?/g, "\n");
    }

    const open = loadFrame("open.txt").then(frame => {
        art.textContent = frame;
        return frame;
    });

    Promise.all([open, loadFrame("half.txt"), loadFrame("closed.txt")])
        .then(([openFrame, halfFrame, closedFrame]) => {
            const dimensions = openFrame.split("\n").map(row => row.length);
            const sameSize = frame => {
                const rows = frame.split("\n");
                return rows.length === dimensions.length &&
                    rows.every((row, i) => row.length === dimensions[i]);
            };

            if (!sameSize(halfFrame) || !sameSize(closedFrame)) {
                throw new Error("ASCII blink frame dimensions do not match");
            }

            const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
            let blinking = false;

            async function blink() {
                if (blinking || document.hidden || reducedMotion.matches) return;
                blinking = true;
                try {
                    art.textContent = halfFrame;
                    await delay(35);

                    art.textContent = closedFrame;
                    await delay(70);

                    art.textContent = halfFrame;
                    await delay(40);
                } finally {
                    art.textContent = openFrame;
                    blinking = false;
                }
            }

            setInterval(blink, 3500);
        })
        .catch(console.error);
}
