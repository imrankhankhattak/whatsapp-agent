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

    // Wait for the Dograh script to load and expose window.DograhWidget
    const initWidget = setInterval(() => {
        if (window.DograhWidget) {
            clearInterval(initWidget);
            
            // Explicitly force Dograh to render inline inside our container
            const container = document.getElementById('dograh-inline-widget-wrapper');
            if (window.DograhWidget.initInline && container) {
                window.DograhWidget.initInline({ container: container });
            }

            // Hide the placeholder now that we've initialized it
            const placeholder = document.querySelector('.placeholder-content');
            if (placeholder) {
                placeholder.style.display = 'none';
            }
        }
    }, 200);

    // Fallback: hide the placeholder after 5 seconds anyway so it doesn't block UI
    setTimeout(() => {
        const placeholder = document.querySelector('.placeholder-content');
        if (placeholder) {
            placeholder.style.display = 'none';
        }
        clearInterval(initWidget);
    }, 5000);
});
