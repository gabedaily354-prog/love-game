document.addEventListener('DOMContentLoaded', () => {

    /* ============================================================================
       1. HELPER: SAFE LISTENERS & DOM UTILS
       Defensive coding to prevent crashes if elements are missing.
    ============================================================================ */

    function safeAddListener(id, event, callback) {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener(event, callback);
        } else {
            console.warn(`Element with ID '${id}' not found. Skipping '${event}' listener.`);
        }
    }

    function safeGetElement(id) {
        const el = document.getElementById(id);
        if (!el) {
            console.warn(`Element with ID '${id}' not found.`);
        }
        return el;
    }

    /* ============================================================================
       2. ELEMENT REFERENCES
    ============================================================================ */

    // Screens
    const startScreen = safeGetElement('start-screen');
    const timelineSection = safeGetElement('timeline-section');
    const daniellaSection = safeGetElement('daniella-section');
    const surpriseSection = safeGetElement('surprise-section');
    const finalScreen = safeGetElement('final-screen');

    // Buttons
    const startBtn = document.getElementById('start-btn');
    const nextToDaniella = document.getElementById('next-to-daniella');
    const nextToSurprise = document.getElementById('next-to-surprise');
    const nextToFinal = document.getElementById('next-to-final');
    const finishBtn = document.getElementById('finish-btn'); // Triggers constellation

    // Media
    const bgMusic = document.getElementById('bg-music');
    const muteBtn = document.getElementById('mute-btn');
    let musicStarted = false;

    // Video Modal
    const modal = document.getElementById('video-modal');
    const modalVideo = document.getElementById('modal-video-player');
    const closeModal = document.querySelector('.close-modal');
    const milestoneImages = document.querySelectorAll('.milestone-img');

    // Milestones
    const milestones = document.querySelectorAll('.milestone');

    // Icons
    const icons = document.querySelectorAll('.icon-item');
    const messageDisplay = document.getElementById('message-display');

    /* ============================================================================
       3. AUDIO LOGIC (Background Music)
    ============================================================================ */

    if (muteBtn && bgMusic) {
        const muteIcon = muteBtn.querySelector('i');
        muteBtn.addEventListener('click', () => {
            if (bgMusic.paused) {
                bgMusic.play().then(() => {
                    if (muteIcon) {
                        muteIcon.classList.remove('fa-volume-mute');
                        muteIcon.classList.add('fa-volume-up');
                    }
                }).catch(e => console.log("Audio play failed"));
            } else {
                bgMusic.muted = !bgMusic.muted;
                if (muteIcon) {
                    if (bgMusic.muted) {
                        muteIcon.classList.remove('fa-volume-up');
                        muteIcon.classList.add('fa-volume-mute');
                    } else {
                        muteIcon.classList.remove('fa-volume-mute');
                        muteIcon.classList.add('fa-volume-up');
                    }
                }
            }
        });
    }

    function startMusic() {
        if (!musicStarted && bgMusic) {
            bgMusic.volume = 0.5;
            bgMusic.play().then(() => {
                musicStarted = true;
                if (muteBtn) {
                    const muteIcon = muteBtn.querySelector('i');
                    if (muteIcon) {
                        muteIcon.classList.remove('fa-volume-mute');
                        muteIcon.classList.add('fa-volume-up');
                    }
                }
            }).catch(e => {
                // Autoplay blocked, expected
            });
        }
    }

    function fadeOutMusic() {
        if (bgMusic) {
            let vol = bgMusic.volume;
            const fadeInterval = setInterval(() => {
                if (vol > 0.2) {
                    vol -= 0.05;
                    bgMusic.volume = vol;
                } else {
                    bgMusic.volume = 0.2;
                    clearInterval(fadeInterval);
                }
            }, 500);
        }
    }

    /* ============================================================================
       4. NAVIGATION & SCENE MANAGEMENT (Robust & Safe)
    ============================================================================ */

    function switchSection(hideEl, showEl, showId) {
        if (!hideEl || !showEl) {
            console.error("Critical: switchSection called with missing element.");
            return;
        }

        // 1. Fade out current
        hideEl.style.opacity = 0;
        hideEl.style.pointerEvents = 'none';

        setTimeout(() => {
            // 2. Hide current fully
            hideEl.classList.add('hidden');
            hideEl.classList.remove('active');

            // 3. Prepare next (Ensure visibility before fade)
            showEl.classList.remove('hidden');
            showEl.style.display = 'flex'; // Enforce layout

            // Force reflow
            void showEl.offsetWidth;

            // 4. Fade in next
            showEl.classList.add('active');
            showEl.style.opacity = 1;
            showEl.style.pointerEvents = 'all';

            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // Special Handler: Timeline Fail-safe
            if (showId === 'timeline-section') {
                ensureTimelineVisibility();
            }

        }, 800);
    }

    // --- Timeline Interaction Logic (Reverted to Scroll/Static) ---
    // No complicated click logic, just pure vertical scroll flow.
    // milestones is already defined at top of file

    // --- Timeline Visibility and Animation ---
    function ensureTimelineVisibility() {
        // Force all milestones to be visible immediately
        if (milestones) {
            milestones.forEach((m, i) => {
                // Stagger slightly for effect but ensure they end up visible
                setTimeout(() => m.classList.add('visible'), i * 300);
            });
        }

        // Ensure "Continuar" button appears
        if (nextToDaniella) {
            nextToDaniella.classList.remove('hidden');
            setTimeout(() => {
                nextToDaniella.classList.add('visible');
                nextToDaniella.style.pointerEvents = "all";
            }, 1000); // Shorter delay
        }
    }

    /* ============================================================================
       5. EVENT LISTENERS (Navigation)
    ============================================================================ */

    safeAddListener('start-btn', 'click', () => {
        startMusic();
        switchSection(startScreen, timelineSection, 'timeline-section');
    });

    safeAddListener('next-to-daniella', 'click', () => {
        switchSection(timelineSection, daniellaSection);
    });

    safeAddListener('next-to-surprise', 'click', () => {
        switchSection(daniellaSection, surpriseSection);
    });

    safeAddListener('next-to-final', 'click', () => {
        switchSection(surpriseSection, finalScreen);
    });

    safeAddListener('finish-btn', 'click', () => {
        playConstellationSequence();
    });

    /* ============================================================================
       6. VIDEO MODAL LOGIC (Robust)
    ============================================================================ */

    // milestoneImages is already defined at top of file

    if (milestoneImages) {
        milestoneImages.forEach(img => {
            img.addEventListener('click', () => {
                const videoSrc = img.dataset.video;
                if (!videoSrc || !modal || !modalVideo) return;

                // Step 1: Blur
                const activeScreen = document.querySelector('.screen.active');
                if (activeScreen) activeScreen.classList.add('blurred-bg');

                // Step 2: Open Modal
                setTimeout(() => {
                    modalVideo.src = videoSrc;

                    // Volume Control
                    if (videoSrc.includes('month4.mp4')) {
                        modalVideo.volume = 0.3;
                    } else {
                        modalVideo.volume = 1.0;
                    }

                    modal.classList.remove('hidden');
                    void modal.offsetWidth; // Reflow
                    modal.classList.add('visible');

                    setTimeout(() => {
                        modalVideo.play().catch(e => console.log("Video play failed", e));
                    }, 500);

                }, 500);
            });
        });
    }

    function closeVideoModal() {
        if (!modal || !modalVideo) return;
        modal.classList.remove('visible');

        const activeScreen = document.querySelector('.screen.active');
        if (activeScreen) activeScreen.classList.remove('blurred-bg');

        setTimeout(() => {
            modal.classList.add('hidden');
            modalVideo.pause();
            modalVideo.src = "";
        }, 800);
    }

    if (closeModal) closeModal.addEventListener('click', closeVideoModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeVideoModal();
        });
    }

    /* ============================================================================
       7. SURPRISE INTERACTION (Icons)
    ============================================================================ */

    if (icons) {
        icons.forEach(icon => {
            icon.addEventListener('click', function () {
                const msg = this.dataset.msg;
                if (messageDisplay) {
                    messageDisplay.style.opacity = 0;
                    setTimeout(() => {
                        messageDisplay.innerText = msg;
                        messageDisplay.style.opacity = 1;
                    }, 300);
                }

                this.style.color = '#d4af37';
                this.classList.add('clicked');

                // Infinity Trigger
                if (this.classList.contains('infinity-trigger')) {
                    const grid = document.querySelector('.icons-grid');
                    if (grid) grid.classList.add('dimmed');

                    setTimeout(() => {
                        if (nextToFinal) {
                            nextToFinal.classList.remove('hidden');
                            void nextToFinal.offsetWidth;
                            nextToFinal.classList.add('reveal');
                        }
                    }, 700);
                }
            });
        });
    }

    /* ============================================================================
       8. CONSTELLATION SEQUENCE (Final Logic)
    ============================================================================ */

    function playConstellationSequence() {
        // Elements
        const constellationSection = safeGetElement('constellation-section');
        const breathingContainer = safeGetElement('breathing-container');
        const breathingText = safeGetElement('breathing-text');
        const constellationContainer = safeGetElement('constellation-container');
        const eternalClosing = safeGetElement('eternal-closing');
        const finalMainScreen = safeGetElement('final-screen');

        if (!constellationSection || !constellationContainer) return;

        // Transition Out Final
        if (finalMainScreen) {
            finalMainScreen.style.opacity = 0;
            setTimeout(() => finalMainScreen.classList.add('hidden'), 1000);
        }

        // Show Constellation Overlay
        constellationSection.classList.remove('hidden');
        setTimeout(() => constellationSection.classList.add('active'), 100);

        // Sequence 1: Breathing Texts
        const texts = ["Respirar.", "Escuchar.", "Quedarnos."];
        let delay = 1000;

        if (breathingText) {
            texts.forEach((text, index) => {
                setTimeout(() => {
                    breathingText.style.opacity = 0;
                    setTimeout(() => {
                        breathingText.innerText = text;
                        breathingText.style.opacity = 1;
                    }, 500);
                }, delay);
                delay += 3000;
            });
        }

        // Sequence 2: Constellation Birth
        setTimeout(() => {
            if (breathingContainer) {
                breathingContainer.style.opacity = 0;
                setTimeout(() => breathingContainer.classList.add('hidden'), 1000);
            }

            // Show Stars
            constellationContainer.classList.remove('hidden-content');
            constellationContainer.classList.add('active'); // pointer-events:all
            setTimeout(() => {
                constellationContainer.style.opacity = 1;
            }, 100);

        }, delay + 1000);

        setupStarInteractions(delay + 1000);
    }

    /* ----------------------------------------------------------------------------
       9. STAR INTERACTIONS & CLOSING
    ---------------------------------------------------------------------------- */

    function setupStarInteractions(startDelay) {
        const stars = document.querySelectorAll('.star-point');
        const lines = document.querySelectorAll('.constellation-lines line');
        const messageBox = document.getElementById('constellation-message');

        let hoveredStars = new Set();
        let isFinalTriggered = false;

        const onInteract = (star) => {
            if (messageBox) {
                messageBox.innerText = star.dataset.msg;
                messageBox.style.opacity = 1;
            }
            if (lines) {
                lines.forEach(l => {
                    l.style.stroke = "rgba(212, 175, 55, 0.6)";
                    l.style.strokeWidth = "2";
                });
            }
            hoveredStars.add(star.dataset.label);
            checkCompletion();
        };

        stars.forEach(star => {
            star.addEventListener('mouseenter', () => onInteract(star));
            star.addEventListener('click', (e) => {
                e.stopPropagation();
                onInteract(star);
            });
            star.addEventListener('mouseleave', () => {
                if (messageBox) messageBox.style.opacity = 0;
                if (lines) {
                    lines.forEach(l => {
                        l.style.stroke = "rgba(255, 255, 255, 0.2)";
                        l.style.strokeWidth = "1";
                    });
                }
            });
        });

        function checkCompletion() {
            if (hoveredStars.size === 3 && !isFinalTriggered) {
                isFinalTriggered = true;
                setTimeout(startFinalTransition, 4000);
            }
        }
    }

    function startFinalTransition() {
        const constellationContainer = safeGetElement('constellation-container');
        const eternalClosing = safeGetElement('eternal-closing');

        // Fade out stars
        if (constellationContainer) {
            constellationContainer.style.opacity = 0;
            constellationContainer.style.pointerEvents = 'none';
        }

        // Show Eternal Closing
        // Use 'display' logic first to ensure layout
        if (eternalClosing) {
            eternalClosing.classList.remove('hidden-content');
            eternalClosing.classList.add('visible'); // opacity 1
        }

        fadeOutMusic();

        // Trigger Final Interaction
        setTimeout(initFinalInteraction, 4000);
    }

    /* ============================================================================
       10. FINAL INTERACTION (Name Input & Infinity)
    ============================================================================ */

    function initFinalInteraction() {
        const eternalClosing = safeGetElement('eternal-closing');
        const finalInteraction = safeGetElement('final-interaction');
        const inputContainer = document.querySelector('.input-container');
        const nameInput = document.getElementById('partner-name');
        const infinityContainer = document.getElementById('infinity-container');
        const infinityName = document.getElementById('infinity-name');
        const infinityNameRepeat = document.getElementById('infinity-name-repeat');
        const heartbeat = document.getElementById('heartbeat-sound');

        // Fade out previous
        if (eternalClosing) {
            eternalClosing.style.opacity = 0;
            setTimeout(() => eternalClosing.classList.add('hidden'), 1500);
        }

        // Show Final Section
        if (finalInteraction) {
            finalInteraction.classList.remove('hidden');
            setTimeout(() => finalInteraction.classList.add('active'), 100);
        }

        // Show Input
        setTimeout(() => {
            if (inputContainer && nameInput) {
                inputContainer.classList.add('visible');
                nameInput.focus();
            }
        }, 1000);

        if (nameInput) {
            nameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && nameInput.value.trim() !== "") {
                    // Force "Tú" regardless of name, as requested
                    const name = "Tú";
                    if (infinityName) infinityName.textContent = name;
                    if (infinityNameRepeat) infinityNameRepeat.textContent = name;

                    if (inputContainer) inputContainer.classList.remove('visible');

                    setTimeout(() => {
                        if (inputContainer) inputContainer.classList.add('hidden');
                        if (infinityContainer) {
                            infinityContainer.classList.remove('hidden');
                            setTimeout(() => {
                                infinityContainer.classList.add('visible');
                                // Heartbeat
                                if (heartbeat) {
                                    heartbeat.volume = 0.4;
                                    heartbeat.play().catch(() => { });
                                }
                                // Ensure Music background
                                if (bgMusic) {
                                    bgMusic.volume = 0.2;
                                    bgMusic.play().catch(() => { });
                                }
                            }, 500);
                        }
                    }, 1000);
                }
            });
        }
    }

});
