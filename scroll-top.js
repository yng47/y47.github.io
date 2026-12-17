(() => {
    const button = document.getElementById("scrollTopBtn");
    if (!button) return;

    function update() {
        button.hidden = window.scrollY <= 0;
    }

    window.addEventListener("scroll", update, { passive: true });

    button.addEventListener("click", () => {
        const start = window.scrollY;
        const duration = 180;
        const begin = performance.now();

        function animate(now) {
            const t = Math.min((now - begin) / duration, 1);
            window.scrollTo({
                top: start * Math.pow(1 - t, 3),
                behavior: "instant"
            });

            if (t < 1) requestAnimationFrame(animate);
        }

        requestAnimationFrame(animate);
    });

    update();
})();