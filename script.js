 (function() {
        'use strict';

        // ---------- Элементы ----------
        const track = document.getElementById('sliderTrack');
        const slides = track.querySelectorAll('.slide');
        const totalSlides = slides.length;

        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const dotsContainer = document.getElementById('dotsContainer');

        let currentIndex = 0;

        // ---------- Создание точек (по количеству ПАР, а не слайдов) ----------
        function getPairsCount() {
            const pairs = new Set();
            slides.forEach(slide => {
                const pair = slide.dataset.pair;
                if (pair) pairs.add(pair);
            });
            return pairs.size;
        }

        function getSlideIndexByPair(pairNumber, type = 'image') {
            for (let i = 0; i < slides.length; i++) {
                const slide = slides[i];
                if (slide.dataset.pair == pairNumber && slide.dataset.type === type) {
                    return i;
                }
            }
            return -1;
        }

        function getCurrentPair() {
            return parseInt(slides[currentIndex].dataset.pair);
        }

        function getPairSlides(pairNumber) {
            const result = [];
            slides.forEach((slide, idx) => {
                if (parseInt(slide.dataset.pair) === pairNumber) {
                    result.push({ element: slide, index: idx, type: slide.dataset.type });
                }
            });
            // Сортируем: сначала image, потом video
            result.sort((a, b) => (a.type === 'image' ? 0 : 1) - (b.type === 'image' ? 0 : 1));
            return result;
        }

        // ---------- Переключение на слайд по индексу ----------
        function goToSlide(index) {
            if (index === currentIndex) return;
            if (index < 0 || index >= totalSlides) return;

            // Останавливаем видео на текущем слайде
            const currentSlide = slides[currentIndex];
            const currentVideo = currentSlide.querySelector('video');
            if (currentVideo) {
                currentVideo.pause();
                currentVideo.currentTime = 0;
            }

            // Переключаем классы
            slides.forEach(s => s.classList.remove('active'));
            slides[index].classList.add('active');

            currentIndex = index;
            updateDots();

            // Если новое видео — даём возможность загрузиться
            const newVideo = slides[index].querySelector('video');
            if (newVideo) {
                newVideo.load();
            }
        }

        // ---------- Переключение на следующую ПАРУ (или предыдущую) ----------
        function nextPair() {
            const currentPair = getCurrentPair();
            const totalPairs = getPairsCount();
            let nextPairNumber = currentPair + 1;
            if (nextPairNumber > totalPairs) nextPairNumber = 1;

            // Ищем первый слайд (image) в следующей паре
            const targetIndex = getSlideIndexByPair(nextPairNumber, 'image');
            if (targetIndex !== -1) {
                goToSlide(targetIndex);
            }
        }

        function prevPair() {
            const currentPair = getCurrentPair();
            const totalPairs = getPairsCount();
            let prevPairNumber = currentPair - 1;
            if (prevPairNumber < 1) prevPairNumber = totalPairs;

            const targetIndex = getSlideIndexByPair(prevPairNumber, 'image');
            if (targetIndex !== -1) {
                goToSlide(targetIndex);
            }
        }

        // ---------- Переключение внутри пары (image ↔ video) ----------
        function toggleInPair() {
            const currentPair = getCurrentPair();
            const pairSlides = getPairSlides(currentPair);

            if (pairSlides.length < 2) return;

            // Текущий тип
            const currentType = slides[currentIndex].dataset.type;

            // Находим другой слайд в паре
            let targetIndex = -1;
            for (const item of pairSlides) {
                if (item.type !== currentType) {
                    targetIndex = item.index;
                    break;
                }
            }

            if (targetIndex !== -1) {
                goToSlide(targetIndex);
            }
        }

        // ---------- Обновление точек (отображаем пары) ----------
        function updateDots() {
            const dots = dotsContainer.querySelectorAll('.dot');
            const currentPair = getCurrentPair();
            dots.forEach((dot, i) => {
                const pairNum = i + 1;
                dot.classList.toggle('active-dot', pairNum === currentPair);
            });
        }

        function createDots() {
            const totalPairs = getPairsCount();
            dotsContainer.innerHTML = '';
            for (let i = 1; i <= totalPairs; i++) {
                const dot = document.createElement('button');
                dot.className = 'dot' + (i === 1 ? ' active-dot' : '');
                dot.setAttribute('aria-label', `Пара ${i}`);
                dot.dataset.pair = i;
                dot.addEventListener('click', () => {
                    const targetIndex = getSlideIndexByPair(i, 'image');
                    if (targetIndex !== -1) goToSlide(targetIndex);
                });
                dotsContainer.appendChild(dot);
            }
        }

        // ---------- Обработчики кнопок ----------
        prevBtn.addEventListener('click', prevPair);
        nextBtn.addEventListener('click', nextPair);

        // ---------- Клик по слайду: переключение внутри пары ----------
        track.addEventListener('click', (e) => {
            // Игнорируем клики по кнопкам управления видео
            if (e.target.closest('video') || e.target.closest('button')) return;
            toggleInPair();
        });

        // ---------- Клавиатура ----------
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                prevPair();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                nextPair();
            } else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                toggleInPair();
            }
        });

        // ---------- Свайп ----------
        let startX = 0;
        let startY = 0;
        const container = document.querySelector('.slider-container');

        container.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
        }, { passive: true });

        container.addEventListener('touchend', (e) => {
            if (startX === 0) return;
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            const diffX = startX - endX;
            const diffY = startY - endY;

            if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 30) {
                if (diffX > 0) {
                    nextPair();
                } else {
                    prevPair();
                }
            } else if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 30) {
                // Вертикальный свайп — переключение внутри пары
                toggleInPair();
            }
            startX = 0;
        }, { passive: true });

        // ---------- Инициализация ----------
        function init() {
            createDots();
            // Убеждаемся, что первый слайд (image из пары 1) активен
            const firstImageIndex = getSlideIndexByPair(1, 'image');
            if (firstImageIndex !== -1) {
                slides.forEach(s => s.classList.remove('active'));
                slides[firstImageIndex].classList.add('active');
                currentIndex = firstImageIndex;
            }
            updateDots();
        }

        init();

        // ---------- При скрытии вкладки останавливаем видео ----------
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                const activeSlide = slides[currentIndex];
                const video = activeSlide.querySelector('video');
                if (video) video.pause();
            }
        });

        // ---------- Автоматическое переключение (опционально) ----------
        // Можно раскомментировать для автопроигрывания:
        // let autoPlay = setInterval(() => { toggleInPair(); }, 5000);
        // При клике на слайд сбрасываем таймер:
        // track.addEventListener('click', () => { clearInterval(autoPlay); });

        console.log('🎬 Слайдер готов! Навигация:');
        console.log('  ◄ ►  — переключение между парами (картинка → видео)');
        console.log('  Пробел / клик по слайду — переключение внутри пары');
        console.log('  Свайп вверх/вниз — переключение внутри пары');
    })();