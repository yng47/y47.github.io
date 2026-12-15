
(() => {
    "use strict";

    // Character animation definitions.
    // New characters can be added here later.
    const CHARACTERS = {
        cat: {
            duration: 5000,

            blink: {
                line: 5,

                // Exact positions of both eyes.
                columns: [2, 3, 4, 5, 8, 9, 10, 11],

                // Horizontal closed-eye Braille pattern.
                glyph: "⠒",

                // Two blinks per 5-second cycle.
                times: [1250, 3750],

                duration: 150
            }
        }
    };

    function initializeCharacter(element) {
        const name = element.dataset.asciiCharacter;
        const config = CHARACTERS[name];

        if (!config) return;

        const art = element.querySelector(
            ".ascii-character__art"
        );

        if (!art) return;

        // Preserve the original artwork exactly.
        const originalText = art.textContent
            .replace(/\r\n?/g, "\n")
            .replace(/\n+$/, "");

        const idleLines = originalText.split("\n");

        // Create the blink frame without changing spacing.
        const blinkLines = [...idleLines];

        if (config.blink) {
            const blink = config.blink;

            if (!blinkLines[blink.line]) return;

            const eyeLine = Array.from(
                blinkLines[blink.line]
            );

            const originalLength = eyeLine.length;

            blink.columns.forEach(index => {
                if (index >= 0 && index < eyeLine.length) {
                    eyeLine[index] = blink.glyph;
                }
            });

            // Safety check: never allow a frame
            // with a different character count.
            if (eyeLine.length !== originalLength) return;

            blinkLines[blink.line] = eyeLine.join("");
        }

        const idleFrame = idleLines.join("\n");
        const blinkFrame = blinkLines.join("\n");

        // Respect reduced motion.
        if (window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches) {
            return;
        }

        const startTime = performance.now();

        let previousFrame = idleFrame;

        function animate(now) {
            const elapsed =
                (now - startTime) % config.duration;

            let blinking = false;

            if (config.blink) {
                blinking = config.blink.times.some(
                    time =>
                        elapsed >= time &&
                        elapsed < time + config.blink.duration
                );
            }

            const nextFrame = blinking
                ? blinkFrame
                : idleFrame;

            // Update only when the frame changes.
            if (nextFrame !== previousFrame) {
                art.textContent = nextFrame;
                previousFrame = nextFrame;
            }

            requestAnimationFrame(animate);
        }

        requestAnimationFrame(animate);
    }

    document
        .querySelectorAll("[data-ascii-character]")
        .forEach(initializeCharacter);

})();
