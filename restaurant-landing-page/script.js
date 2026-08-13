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

    // If Dograh injects an iframe or loads its script, we hide the placeholder
    // We use a robust polling mechanism to check if it has loaded
    const checkWidget = setInterval(() => {
        const dograhWidget = document.querySelector('dograh-widget');
        const hasWidgetLoaded = 
            document.querySelector('iframe') || 
            window.DograhWidget || 
            (dograhWidget && dograhWidget.shadowRoot) ||
            (dograhWidget && dograhWidget.children.length > 0);

        if (hasWidgetLoaded) {
            const placeholder = document.querySelector('.placeholder-content');
            if (placeholder) {
                placeholder.style.display = 'none';
            }
            clearInterval(checkWidget);
        }
    }, 500);
    
    // Fallback: hide the placeholder after 5 seconds anyway so it doesn't block UI
    setTimeout(() => {
        const placeholder = document.querySelector('.placeholder-content');
        if (placeholder) {
            placeholder.style.display = 'none';
        }
        clearInterval(checkWidget);
    }, 5000);
});
