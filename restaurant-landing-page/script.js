document.addEventListener('DOMContentLoaded', () => {
    // We can add simple parallax or entrance animations if needed
    const card = document.querySelector('.glass-card');
    
    // Add a slight tilt effect to the card
    document.addEventListener('mousemove', (e) => {
        const xAxis = (window.innerWidth / 2 - e.pageX) / 50;
        const yAxis = (window.innerHeight / 2 - e.pageY) / 50;
        card.style.transform = `perspective(1000px) rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
    });

    // Reset tilt on mouse leave
    document.addEventListener('mouseleave', () => {
        card.style.transform = `perspective(1000px) rotateY(0deg) rotateX(0deg)`;
        card.style.transition = 'transform 0.5s ease';
    });

    document.addEventListener('mouseenter', () => {
        card.style.transition = 'none';
    });

    // If Dograh injects an iframe, we hide the placeholder
    // This watches for the widget injection (if it's added dynamically)
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length) {
                mutation.addedNodes.forEach(node => {
                    if (node.tagName === 'IFRAME' || node.tagName === 'DOGRAH-WIDGET') {
                        const placeholder = document.querySelector('.placeholder-content');
                        if (placeholder) {
                            placeholder.style.display = 'none';
                        }
                    }
                });
            }
        });
    });

    const widgetWrapper = document.getElementById('dograh-inline-widget-wrapper');
    if (widgetWrapper) {
        observer.observe(widgetWrapper, { childList: true });
    }
});
