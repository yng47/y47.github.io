const art = document.querySelector(".ascii-character__art");

if (art) {
    const folder = "./ascii/cat/";
    const directions = ["downleft"];
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let busy = false;

    async function loadFrame(filename) {
        const response = await fetch(folder + filename);
        if (!response.ok) throw new Error("Could not load " + filename);
        return (await response.text()).replace(/\r\n?/g, "\n");
    }

    async function init() {
        const front = await loadFrame("open.txt");
        art.textContent = front;
        const widths = front.split("\n").map(row => row.length);

        async function checked(filename) {
            const frame = await loadFrame(filename);
            const rows = frame.split("\n");
            if (rows.length !== widths.length ||
                !rows.every((row, i) => row.length === widths[i])) {
                throw new Error("Frame dimensions do not match: " + filename);
            }
            return frame;
        }

        function animate(steps) {
            if (busy || document.hidden || reducedMotion.matches) return;
            busy = true;
            return (async () => {
                try {
                    for (const [frame, duration] of steps) {
                        art.textContent = frame;
                        await delay(duration);
                    }
                } finally {
                    art.textContent = front;
                    busy = false;
                }
            })();
        }

        // Blink frames retain the last requested faster timing.
        try {
            const [half, closed] = await Promise.all([
                checked("half.txt"), checked("closed.txt")
            ]);
            setInterval(() => animate([
                [half, 35], [closed, 70], [half, 40]
            ]), 3500);
        } catch (error) {
            console.error(error);
        }

        // Each direction has two authored poses.
        const turns = [];
        await Promise.all(directions.map(async direction => {
            try {
                const [half, full] = await Promise.all([
                    checked("turns/" + direction + "/half.txt"),
                    checked("turns/" + direction + "/full.txt")
                ]);
                turns.push({ half, full });
            } catch (error) {
                console.error(error);
            }
        }));

        if (turns.length) {
            setInterval(() => {
                const turn = turns[Math.floor(Math.random() * turns.length)];
                animate([
                    [turn.half, 110],
                    [turn.full, 500],
                    [turn.half, 110]
                ]);
            }, 10000);
        }
    }

    init().catch(console.error);
}
