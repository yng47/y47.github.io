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
            const openFrame = text.replace(/\r\n?/g, "\n");
            const rows = openFrame.split("\n");

            art.textContent = openFrame;

            // Eye regions in the original ASCII drawing
            const eyeRegions = [
                [18, 69],
                [98, 150]
            ];

            function createFrame(mode) {
                const frame = rows.map(row => row.split(""));

                // Clear or compress the original eyes
                for (let y = 45; y <= 66; y++) {
                    for (const [left, right] of eyeRegions) {

                        for (let x = left; x < right; x++) {
                            frame[y][x] = " ";
                        }

                        if (mode === "half" && y >= 51 && y <= 60) {
                            const sourceY = Math.round(
                                45 + (y - 51) * 21 / 9
                            );

                            for (let x = left; x < right; x++) {
                                frame[y][x] = rows[sourceY][x];
                            }
                        }
                    }
                }

                // Draw curved closed eyelids
                if (mode === "closed") {
                    const eyelids = [
                        [21, 67],
                        [101, 148]
                    ];

                    for (const [left, right] of eyelids) {
                        for (let x = left; x < right; x++) {
                            const t = (x - left) / (right - left - 1);

                            const y = Math.round(
                                54 + 4 * Math.sin(Math.PI * t)
                            );

                            frame[y][x] = "4";
                            frame[y + 1][x] = "4";
                        }
                    }
                }

                // Reject any frame that changes the original layout
                const valid = frame.every(
                    (row, i) => row.length === rows[i].length
                );

                if (!valid) {
                    return openFrame;
                }

                return frame.map(row => row.join("")).join("\n");
            }

            const halfFrame = createFrame("half");
            const closedFrame = createFrame("closed");

            const delay = ms => new Promise(
                resolve => setTimeout(resolve, ms)
            );

            let blinking = false;

            async function blink() {
                if (blinking || document.hidden) return;

                if (window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches) return;

                blinking = true;

                art.textContent = halfFrame;
                await delay(55);

                art.textContent = closedFrame;
                await delay(110);

                art.textContent = halfFrame;
                await delay(65);

                art.textContent = openFrame;

                blinking = false;
            }

            setInterval(blink, 5000);
        })
        .catch(console.error);
}