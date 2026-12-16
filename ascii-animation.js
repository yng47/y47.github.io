const art = document.querySelector(".ascii-character__art");

if (art) {
    const character = art.closest(".ascii-character");

    const characters = [
        {
            folder: "./ascii/cat/",
            blink: true,
            directions: ["downleft"]
        },
        {
            folder: "./ascii/cat2/",
            blink: false,
            directions: []
        }
    ];

    const BLINK_INTERVAL = 3500;
    const TURN_INTERVAL = 10000;
    const SWISH_DURATION = 50;

    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const faces = [];

    let current = 0;
    let busy = false;
    let switching = false;
    let animationId = 0;

    let width = 0;
    let height = 0;

    async function loadFrame(folder, filename) {
        const response = await fetch(folder + filename);

        if (!response.ok)
            throw new Error("Could not load " + folder + filename);

        return (await response.text())
            .replace(/^\uFEFF/, "")
            .replace(/\r\n?/g, "\n")
            .replace(/\n$/, "");
    }

    function normalize(frame) {
        const rows = frame.split("\n");

        if (
            rows.length > height ||
            rows.some(row => row.length > width)
        ) {
            throw new Error("ASCII frame exceeds original dimensions");
        }

        return Array.from({ length: height }, (_, i) =>
            (rows[i] || "").padEnd(width, " ")
        ).join("\n");
    }

    async function loadCharacter(config, front) {
        const face = {
            front: normalize(front),
            blink: null,
            turns: []
        };

        async function checked(filename) {
            return normalize(
                await loadFrame(config.folder, filename)
            );
        }

        if (config.blink) {
            const [half, closed] = await Promise.all([
                checked("half.txt"),
                checked("closed.txt")
            ]);

            face.blink = { half, closed };
        }

        for (const direction of config.directions) {
            const [half, full] = await Promise.all([
                checked("turns/" + direction + "/half.txt"),
                checked("turns/" + direction + "/full.txt")
            ]);

            face.turns.push({ half, full });
        }

        return face;
    }

    // Universal procedural wind transition.

    function generateSwish() {
        const rows = [];

        for (let y = 0; y < height; y++) {
            const row = Array(width).fill(" ");

            const position = y / Math.max(1, height - 1);
            const envelope = Math.sin(position * Math.PI);
            const density = Math.pow(envelope, 0.8);

            const streaks = Math.floor(
                Math.random() * 3 * density
            ) + 1;

            for (let i = 0; i < streaks; i++) {
                const length = Math.max(
                    1,
                    Math.floor(
                        width * (0.03 + density * 0.65)
                        * (0.3 + Math.random() * 0.7)
                    )
                );

                const start = Math.floor(
                    Math.random() * (width - length + 1)
                );

                for (let x = start; x < start + length; x++) {
                    row[x] = "-";
                }
            }

            rows.push(row.join(""));
        }

        return rows.join("\n");
    }

    async function animate(steps) {
        if (
            busy ||
            switching ||
            document.hidden ||
            reducedMotion.matches
        ) return;

        busy = true;
        const id = ++animationId;

        try {
            for (const [frame, duration] of steps) {
                if (id !== animationId) return;

                art.textContent = frame;
                await delay(duration);
            }
        } finally {
            if (id === animationId) {
                art.textContent = faces[current].front;
                busy = false;
            }
        }
    }

    async function switchCharacter() {
        if (switching || faces.length < 2) return;

        switching = true;

        // Interrupt an active blink or head rotation.
        animationId++;
        busy = false;

        current = (current + 1) % faces.length;

        try {
            if (!reducedMotion.matches) {
                art.textContent = generateSwish();
                await delay(SWISH_DURATION);
            }
        } finally {
            art.textContent = faces[current].front;
            switching = false;
        }
    }

    async function init() {
        const firstFront = await loadFrame(
            characters[0].folder,
            "open.txt"
        );

        const rows = firstFront.split("\n");

        height = rows.length;
        width = Math.max(...rows.map(row => row.length));

        art.textContent = normalize(firstFront);

        for (let i = 0; i < characters.length; i++) {
            const config = characters[i];

            try {
                const front = i === 0
                    ? firstFront
                    : await loadFrame(config.folder, "open.txt");

                faces.push(await loadCharacter(config, front));
            } catch (error) {
                if (i === 0) throw error;
                console.error(error);
            }
        }

        // Blink animation.

        setInterval(() => {
            const blink = faces[current].blink;

            if (!blink) return;

            animate([
                [blink.half, 35],
                [blink.closed, 70],
                [blink.half, 40]
            ]);
        }, BLINK_INTERVAL);

        // Head rotation animation.

        setInterval(() => {
            const turns = faces[current].turns;

            if (!turns.length) return;

            const turn = turns[
                Math.floor(Math.random() * turns.length)
            ];

            animate([
                [turn.half, 110],
                [turn.full, 500],
                [turn.half, 110]
            ]);
        }, TURN_INTERVAL);

        // Character interaction.

        character.addEventListener("click", switchCharacter);

        character.setAttribute("role", "button");
        character.setAttribute("tabindex", "0");
        character.setAttribute("aria-label", "Switch ASCII character");

        character.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                switchCharacter();
            }
        });
    }

    init().catch(console.error);
}