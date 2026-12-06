if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('./sw.js')
            .catch((error) => console.warn('Service worker registration failed:', error));
    });
}

const theme_color = document.querySelector('meta[name="theme-color"]');

/** Keep browser chrome and the page background aligned with the active theme. */
function observeTheme(root) {
    const update = () => {
        const styles = getComputedStyle(root);
        const background = styles.getPropertyValue('--background-color').trim();
        const global_background = styles.getPropertyValue('--global-background-color').trim();
        if (theme_color && background) theme_color.setAttribute('content', background);
        if (global_background) document.documentElement.style.setProperty('--pwa-background', global_background);
    };
    new MutationObserver(update).observe(root, {
        attributes: true,
        attributeFilter: ['data-converse-theme', 'data-bs-theme'],
    });
    update();
}

const root = document.querySelector('converse-root');
if (root) {
    observeTheme(root);
} else {
    const observer = new MutationObserver(() => {
        const root = document.querySelector('converse-root');
        if (root) {
            observer.disconnect();
            observeTheme(root);
        }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
}
