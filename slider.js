/**
 * Hero Slider Script
 * Works as a global function initHeroSlider(), called by the main script
 */

window.initHeroSlider = function () {
    const slider = document.querySelector('.hero-slider');
    if (!slider) return;

    const slides = slider.querySelectorAll('.slide');
    const dotsContainer = slider.querySelector('.slider-dots');
    let currentSlide = 0;
    let interval;

    // Initialize navigation dots
    function createDots() {
        dotsContainer.innerHTML = '';
        slides.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            if (index === 0) dot.classList.add('active');
            dot.addEventListener('click', () => goToSlide(index));
            dotsContainer.appendChild(dot);
        });
    }

    // Update dots state
    function updateDots() {
        const dots = dotsContainer.querySelectorAll('.dot');
        dots.forEach((dot, index) => {
            if (index === currentSlide) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }

    // Switch slide
    function goToSlide(index) {
        // Remove active class from current slide
        slides[currentSlide].classList.remove('active');

        // Update index (with loop back)
        currentSlide = (index + slides.length) % slides.length;

        // Add active class to new slide
        slides[currentSlide].classList.add('active');

        updateDots();
        resetTimer();
    }

    // Go to next slide
    function nextSlide() {
        goToSlide(currentSlide + 1);
    }

    // Reset and restart auto-play timer
    function resetTimer() {
        clearInterval(interval);
        interval = setInterval(nextSlide, 5000); // 5 seconds
    }

    // Запуск
    if (slides.length > 0) {
        createDots();
        // Активируем первый слайд явно
        slides[0].classList.add('active');
        resetTimer();
    }
};
