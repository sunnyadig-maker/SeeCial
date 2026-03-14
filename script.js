// SeeCial - Main Script

document.addEventListener('DOMContentLoaded', function () {

    // Mobile Navigation Toggle
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function () {
            const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
            navToggle.setAttribute('aria-expanded', !isExpanded);
            navMenu.classList.toggle('active');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('click', function (event) {
            if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // Active nav link on scroll
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    function updateActiveLink() {
        const scrollPos = window.scrollY + 100;
        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');
            if (scrollPos >= top && scrollPos < top + height) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === '#' + id) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    window.addEventListener('scroll', updateActiveLink, { passive: true });
    updateActiveLink();

    // Scroll-based fade-in animation
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    const animatedElements = document.querySelectorAll(
        '.about-card, .about-highlight, .feature-card, .process-step, .arch-card, .result-card, .results-detail, .research-card, .references-section, .cta-card, .demo-container'
    );

    animatedElements.forEach(el => {
        el.classList.add('fade-in');
        observer.observe(el);
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // Navbar background on scroll
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', function () {
        if (window.scrollY > 10) {
            navbar.style.borderBottomColor = 'rgba(255, 255, 255, 0.08)';
        } else {
            navbar.style.borderBottomColor = 'rgba(255, 255, 255, 0.04)';
        }
    }, { passive: true });

    // ==========================================
    // EMOTION DETECTION DEMO (via server-side /api/analyze)
    // ==========================================

    const startCameraBtn = document.getElementById('startCameraBtn');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const autoAnalyzeBtn = document.getElementById('autoAnalyzeBtn');
    const webcam = document.getElementById('webcam');
    const captureCanvas = document.getElementById('captureCanvas');
    const videoOverlay = document.getElementById('videoOverlay');
    const videoStatus = document.getElementById('videoStatus');
    const emotionResult = document.getElementById('emotionResult');
    const logEntries = document.getElementById('logEntries');

    let stream = null;
    let autoAnalyzeInterval = null;
    let isAnalyzing = false;

    const EMOTION_EMOJIS = {
        joy: '😊',
        trust: '🤝',
        surprise: '😲',
        anticipation: '🤔',
        anger: '😠',
        disgust: '🤢',
        sadness: '😢',
        boredom: '😑',
        neutral: '😐',
        fear: '😨'
    };

    // Start Camera
    if (startCameraBtn) {
        startCameraBtn.addEventListener('click', async function () {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
                });
                webcam.srcObject = stream;
                videoOverlay.classList.add('hidden');
                videoStatus.textContent = 'Camera Active';
                videoStatus.className = 'video-status active';
                analyzeBtn.disabled = false;
                autoAnalyzeBtn.disabled = false;
                startCameraBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Camera';
                startCameraBtn.onclick = stopCamera;
            } catch (err) {
                showError('Camera access denied. Please allow camera permissions.');
            }
        });
    }

    function stopCamera() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
        if (autoAnalyzeInterval) {
            clearInterval(autoAnalyzeInterval);
            autoAnalyzeInterval = null;
            autoAnalyzeBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Auto-Analyze';
        }
        webcam.srcObject = null;
        videoOverlay.classList.remove('hidden');
        videoStatus.className = 'video-status';
        analyzeBtn.disabled = true;
        autoAnalyzeBtn.disabled = true;
        startCameraBtn.innerHTML = '<i class="fas fa-camera"></i> Start Camera';
        startCameraBtn.onclick = null;
        startCameraBtn.addEventListener('click', startCameraHandler, { once: true });
    }

    function startCameraHandler() {
        startCameraBtn.click();
    }

    // Capture frame as base64
    function captureFrame() {
        const ctx = captureCanvas.getContext('2d');
        captureCanvas.width = webcam.videoWidth || 640;
        captureCanvas.height = webcam.videoHeight || 480;
        ctx.drawImage(webcam, 0, 0, captureCanvas.width, captureCanvas.height);
        return captureCanvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    }

    // Analyze emotion via server-side API route
    async function analyzeEmotion() {
        if (isAnalyzing || !stream) return;
        isAnalyzing = true;
        videoStatus.textContent = 'Analyzing...';
        videoStatus.className = 'video-status analyzing';

        try {
            const imageBase64 = captureFrame();

            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageBase64 })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || `Server error ${response.status}`);
            }

            displayResult(result);
            addLogEntry(result);
            updateEmotionBars(result.scores);

            videoStatus.textContent = 'Camera Active';
            videoStatus.className = 'video-status active';
        } catch (err) {
            showError(err.message);
            videoStatus.textContent = 'Camera Active';
            videoStatus.className = 'video-status active';
        }

        isAnalyzing = false;
    }

    // Display result
    function displayResult(result) {
        const emoji = EMOTION_EMOJIS[result.primary_emotion] || '😐';
        const emotionName = result.primary_emotion.charAt(0).toUpperCase() + result.primary_emotion.slice(1);

        emotionResult.innerHTML = `
            <div class="emotion-primary">
                <div class="emotion-emoji">${emoji}</div>
                <div class="emotion-info">
                    <div class="emotion-name">${emotionName}</div>
                    <div class="emotion-confidence">${result.confidence}% confidence</div>
                    <div class="emotion-description">${result.description}</div>
                </div>
            </div>
        `;
    }

    // Update emotion bars
    function updateEmotionBars(scores) {
        if (!scores) return;
        const emotions = ['joy', 'trust', 'surprise', 'anticipation', 'anger', 'disgust', 'sadness', 'boredom'];
        emotions.forEach(emotion => {
            const fill = document.getElementById(`fill-${emotion}`);
            if (fill) {
                const value = scores[emotion] || 0;
                fill.style.width = value + '%';
                // Color coding: warm emotions get purple, negative get red-ish
                if (['anger', 'disgust', 'sadness'].includes(emotion)) {
                    fill.style.background = `linear-gradient(90deg, #ef4444, #f97316)`;
                } else if (['joy', 'trust'].includes(emotion)) {
                    fill.style.background = `linear-gradient(90deg, #22c55e, #06b6d4)`;
                } else {
                    fill.style.background = `var(--accent-gradient)`;
                }
            }
        });
    }

    // Add log entry
    function addLogEntry(result) {
        const now = new Date();
        const time = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const emoji = EMOTION_EMOJIS[result.primary_emotion] || '😐';
        const name = result.primary_emotion.charAt(0).toUpperCase() + result.primary_emotion.slice(1);

        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `<span class="log-time">${time}</span> ${emoji} <span class="log-emotion">${name}</span> <span>${result.confidence}%</span>`;

        logEntries.insertBefore(entry, logEntries.firstChild);

        // Keep max 20 entries
        while (logEntries.children.length > 20) {
            logEntries.removeChild(logEntries.lastChild);
        }
    }

    // Show error
    function showError(message) {
        emotionResult.innerHTML = `
            <div class="emotion-primary" style="border-color: rgba(239, 68, 68, 0.3); background: rgba(239, 68, 68, 0.06);">
                <div class="emotion-emoji">⚠️</div>
                <div class="emotion-info">
                    <div class="emotion-name" style="color: #ef4444;">Error</div>
                    <div class="emotion-description">${message}</div>
                </div>
            </div>
        `;
    }

    // Analyze button
    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', analyzeEmotion);
    }

    // Auto-analyze toggle
    if (autoAnalyzeBtn) {
        autoAnalyzeBtn.addEventListener('click', function () {
            if (autoAnalyzeInterval) {
                clearInterval(autoAnalyzeInterval);
                autoAnalyzeInterval = null;
                autoAnalyzeBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Auto-Analyze';
            } else {
                analyzeEmotion(); // Run immediately
                autoAnalyzeInterval = setInterval(analyzeEmotion, 4000); // Then every 4 seconds
                autoAnalyzeBtn.innerHTML = '<i class="fas fa-pause"></i> Stop Auto';
            }
        });
    }
});
