const art = document.querySelector(".ascii-character__art");

if (art) {
    const character = art.closest(".ascii-character");

    const WIDTH = 168;
    const HEIGHT = 98;

    const BLINK_INTERVAL = 3500;
    const TURN_MIN_DURATION = 550;
    const TURN_MAX_DURATION = 850;

    const FRONT_MIN_DURATION = 1000;
    const FRONT_MAX_DURATION = 1500;

    const FRONT_MIN_STEPS = 5;
    const FRONT_CHANCE = 0.18;
    const REVERSE_CHANCE = 0.20;
    const SWISH_DURATION = 50;
    const MOUSE_INTERVAL = 50;
    const DEAD_ZONE = 0.18;

    const directions = [
        "up",
        "up-upright",
        "upright",
        "right-upright",
        "right",
        "right-downright",
        "downright",
        "down-downright",
        "down",
        "down-downleft",
        "downleft",
        "left-downleft",
        "left",
        "left-upleft",
        "upleft",
        "up-upleft"
    ];

    const configs = [
        { folder: "./ascii/cat/", blink: false },
        { folder: "./ascii/cat2/", blink: false },
		{ folder: "./ascii/cat3/", blink: false }
    ];

    const desktop = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const delay = ms => new Promise(resolve =>
        setTimeout(resolve, ms)
    );

    const faces = [];

    let current = 0;
    let direction = null;
    let switching = false;
    let blinking = false;
    let animationId = 0;

    let mouse = null;
    let mouseTimer = null;
    let cachedRect = null;

    // FRAME LOADING

    async function loadFrame(folder, filename) {
        const response = await fetch(folder + filename);

        if (!response.ok)
            throw new Error("Could not load " + folder + filename);

        const frame = (await response.text())
            .replace(/^\uFEFF/, "")
            .replace(/\r\n?/g, "\n")
            .replace(/\n$/, "");

        return normalize(frame);
    }

    function normalize(frame) {
        const rows = frame.split("\n");

        if (
            rows.length > HEIGHT ||
            rows.some(row => row.length > WIDTH)
        ) {
            throw new Error("ASCII frame exceeds grid dimensions");
        }

        const top = Math.floor((HEIGHT - rows.length) / 2);

        return Array.from({ length: HEIGHT }, (_, i) =>
            (rows[i - top] || "").padEnd(WIDTH, " ")
        ).join("\n");
    }

    async function loadCharacter(config) {
        return {
            config,
            front: await loadFrame(config.folder, "open.txt"),
            blink: null,
            turns: new Map()
        };
    }

    // BACKGROUND PRELOADING

    async function preloadCharacter(face) {
        const folder = face.config.folder;

        if (face.config.blink) {
            try {
                const [half, closed] = await Promise.all([
                    loadFrame(folder, "half.txt"),
                    loadFrame(folder, "closed.txt")
                ]);

                face.blink = { half, closed };
            } catch (error) {
                console.error(error);
            }
        }

        // Load four rotation frames at a time.

        for (let i = 0; i < directions.length; i += 4) {
            await Promise.all(
                directions.slice(i, i + 4).map(async name => {
                    try {
                        const frame = await loadFrame(
                            folder,
                            "turns/" + name + ".txt"
                        );

                        face.turns.set(name, frame);
                    } catch (error) {
                        console.error(error);
                    }
                })
            );

            if (desktop.matches && mouse)
                scheduleMouseUpdate();
        }
    }

    // POSE CONTROL

    function renderPose() {
        const face = faces[current];

        art.textContent =
            face.turns.get(direction) || face.front;
    }

    function setDirection(next) {
        if (switching) return;

        if (!faces[current].turns.has(next))
            next = null;

        if (direction === next) return;

        animationId++;
        blinking = false;
        direction = next;

        renderPose();
    }

    // MOUSE TRACKING

    function updateMouse() {
        if (
            !desktop.matches ||
            reducedMotion.matches ||
            document.hidden ||
            switching
        ) return;

        if (!mouse) {
            setDirection(null);
            return;
        }

        if (!cachedRect)
            cachedRect = art.getBoundingClientRect();

        const centerX = cachedRect.left + cachedRect.width / 2;
        const centerY = cachedRect.top + cachedRect.height / 2;

        const dx = mouse.x - centerX;
        const dy = mouse.y - centerY;

        const deadZone =
            Math.min(cachedRect.width, cachedRect.height)
            * DEAD_ZONE;

        if (Math.hypot(dx, dy) < deadZone) {
            setDirection(null);
            return;
        }

        const angle =
            Math.atan2(dx, -dy) * 180 / Math.PI;

        const index =
            Math.round((angle + 360) / 22.5) % 16;

        setDirection(directions[index]);
    }

    function scheduleMouseUpdate() {
        if (mouseTimer !== null) return;

        mouseTimer = setTimeout(() => {
            mouseTimer = null;
            updateMouse();
        }, MOUSE_INTERVAL);
    }

    function trackMouse(event) {
        if (
            !desktop.matches ||
            reducedMotion.matches ||
            event.pointerType !== "mouse"
        ) return;

        mouse = {
            x: event.clientX,
            y: event.clientY
        };

        scheduleMouseUpdate();
    }

    function invalidatePosition() {
        cachedRect = null;

        if (mouse)
            scheduleMouseUpdate();
    }

    function resetMouse() {
        mouse = null;
        setDirection(null);
    }

    // BLINK ANIMATION

    async function blink() {
        const frames = faces[current].blink;

        if (
            !frames ||
            direction !== null ||
            blinking ||
            switching ||
            document.hidden ||
            reducedMotion.matches
        ) return;

        blinking = true;

        const id = ++animationId;

        try {
            for (const [frame, duration] of [
                [frames.half, 35],
                [frames.closed, 70],
                [frames.half, 40]
            ]) {
                if (id !== animationId) return;

                art.textContent = frame;
                await delay(duration);
            }
        } finally {
            if (id === animationId) {
                blinking = false;
                renderPose();
            }
        }
    }

    // AUTOMATIC MOBILE ROTATION

    let mobileTimer = null;
    let mobileHeading = 1;
    let mobileSteps = 0;

    function randomRange(min, max) {
        return Math.floor(min + Math.random() * (max - min));
    }

    function scheduleMobileTurn(wait = 800) {
        clearTimeout(mobileTimer);

        if (
            desktop.matches ||
            reducedMotion.matches ||
            document.hidden
        ) return;

        mobileTimer = setTimeout(mobileTurn, wait);
    }

    function mobileTurn() {
        if (
            desktop.matches ||
            reducedMotion.matches ||
            document.hidden
        ) return;

        if (switching || blinking) {
            scheduleMobileTurn(150);
            return;
        }

        const turns = faces[current].turns;

        if (!turns.size) {
            scheduleMobileTurn(300);
            return;
        }

        // Leave the frontal position.

        if (direction === null) {
            const available = [...turns.keys()];

            mobileHeading = Math.random() < 0.5 ? -1 : 1;
            mobileSteps = 0;

            setDirection(
                available[Math.floor(Math.random() * available.length)]
            );

            scheduleMobileTurn(
                randomRange(TURN_MIN_DURATION, TURN_MAX_DURATION)
            );

            return;
        }

        // Occasionally return to the frontal position.

        mobileSteps++;

        if (
            mobileSteps >= FRONT_MIN_STEPS &&
            Math.random() < FRONT_CHANCE
        ) {
            setDirection(null);
            mobileSteps = 0;

            blink();

            scheduleMobileTurn(
                randomRange(FRONT_MIN_DURATION, FRONT_MAX_DURATION)
            );

            return;
        }

        // Occasionally reverse rotation direction.

        if (Math.random() < REVERSE_CHANCE)
            mobileHeading *= -1;

        const index = directions.indexOf(direction);

        const next = directions[
            (index + mobileHeading + 16) % 16
        ];

        const alternative = directions[
            (index - mobileHeading + 16) % 16
        ];

        // Move only to a neighbouring position.

        if (turns.has(next)) {
            setDirection(next);
        } else if (turns.has(alternative)) {
            mobileHeading *= -1;
            setDirection(alternative);
        }

        scheduleMobileTurn(
            randomRange(TURN_MIN_DURATION, TURN_MAX_DURATION)
        );
    }

    // PROCEDURAL WIND TRANSITION

    function generateSwish() {
        return Array.from({ length: HEIGHT }, (_, y) => {
            const row = Array(WIDTH).fill(" ");

            const position = y / (HEIGHT - 1);
            const envelope = Math.sin(position * Math.PI);
            const density = Math.pow(envelope, 0.8);

            const streaks =
                Math.floor(Math.random() * 3 * density) + 1;

            for (let i = 0; i < streaks; i++) {
                const length = Math.max(
                    1,
                    Math.floor(
                        WIDTH * (0.03 + density * 0.65)
                        * (0.3 + Math.random() * 0.7)
                    )
                );

                const start = Math.floor(
                    Math.random() * (WIDTH - length + 1)
                );

                for (let x = start; x < start + length; x++)
                    row[x] = "-";
            }

            return row.join("");
        }).join("\n");
    }

    // CHARACTER SWITCHING

    async function switchCharacter() {
        if (switching || faces.length < 2) return;

        switching = true;
        animationId++;
        blinking = false;

        try {
            if (!reducedMotion.matches) {
                art.textContent = generateSwish();
                await delay(SWISH_DURATION);
            }
        } finally {
            current = (current + 1) % faces.length;
            direction = null;
            switching = false;

            renderPose();

            if (desktop.matches)
                scheduleMouseUpdate();
        }
    }

    // INITIALIZATION

    async function init() {
        const first = await loadCharacter(configs[0]);

        faces.push(first);
        renderPose();

        for (const config of configs.slice(1)) {
            try {
                faces.push(await loadCharacter(config));
            } catch (error) {
                console.error(error);
            }
        }

        character.setAttribute("role", "button");
        character.setAttribute("tabindex", "0");
        character.setAttribute(
            "aria-label",
            "Switch ASCII character"
        );

        character.addEventListener("click", switchCharacter);

        character.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                switchCharacter();
            }
        });

        document.addEventListener(
            "pointermove",
            trackMouse,
            { passive: true }
        );

        document.documentElement.addEventListener(
            "pointerleave",
            resetMouse
        );

        window.addEventListener("blur", resetMouse);
        window.addEventListener("resize", invalidatePosition);

        window.addEventListener(
            "scroll",
            invalidatePosition,
            { passive: true, capture: true }
        );

        desktop.addEventListener("change", resetMouse);
        reducedMotion.addEventListener("change", resetMouse);

        new ResizeObserver(invalidatePosition).observe(art);

        document.addEventListener("visibilitychange", () => {
            if (document.hidden && !switching) {
                animationId++;
                blinking = false;
                direction = null;
                mouse = null;
                renderPose();
            }
        });

        setInterval(blink, BLINK_INTERVAL);
        scheduleMobileTurn();

        desktop.addEventListener("change", () => scheduleMobileTurn());
        reducedMotion.addEventListener("change", () => scheduleMobileTurn());
        document.addEventListener("visibilitychange", () => scheduleMobileTurn());

        // Preload rotations after the rest of the page loads.

        const preload = async () => {
            for (const face of faces)
                await preloadCharacter(face);
        };

        if (document.readyState === "complete") {
            preload();
        } else {
            window.addEventListener("load", preload, { once: true });
        }
    }

    init().catch(console.error);
}