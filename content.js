(function() {
    'use strict';

    if (window.top !== window.self) {
        return;
    }

    const SELECTORS = {
        activeVideoItem: 'li[aria-current="true"]',
        activeVideoTitle: 'span[data-purpose="item-title"]',
        courseHeaderTarget: '[class*="course-overview--course-header--"] [class*="course-lead--course-title--"]',
        durationText: '[data-purpose="duration"]',
        progressDisplay: '[data-purpose="progress-display"]',
        playbackRateButton: '[data-purpose="playback-rate-button"]',
        videoControlBar: '[data-purpose="video-control-bar"], [class*="shaka-control-bar--control-bar-wrapper"], [class*="shaka-control-bar--control-bar"]',
        videoCandidates: [
            '[data-module-id="course-taking"] video',
            '[data-purpose="curriculum-item-viewer-content"] video',
            '[class*="video-player--container"] video',
            '[class*="video-player--mock-vjs-tech"] video',
            'video'
        ]
    };

    const IDS = {
        effectiveDuration: 'ufe-effective-duration'
    };

    let lastSeenVideoTitle = '';
    let lastPathname = window.location.pathname;
    let trackedVideoElement = null;
    let observer = null;
    let refreshScheduled = false;
    let lastEffectiveDurationText = '';
    let diagnosticSignatureByEvent = new Map();
    let retryTimerId = null;
    let retryUntilTimestamp = 0;
    let lastPhase = '';
    let lastWinningVideoSelector = '';
    let lastWinningHostSelector = '';

    const DEBUG = true;
    const LOG_PREFIX = '[UFE]';
    const RETRY_WINDOW_MS = 15000;
    const RETRY_INTERVAL_MS = 500;

    function logInfo(event, payload) {
        if (!DEBUG) return;
        console.log(`${LOG_PREFIX} ${event}`, payload || '');
    }

    function logStateOnce(event, payload) {
        if (!DEBUG) return;
        const signature = `${event}:${JSON.stringify(payload || {})}`;
        if (diagnosticSignatureByEvent.get(event) === signature) return;
        diagnosticSignatureByEvent.set(event, signature);
        console.log(`${LOG_PREFIX} ${event}`, payload || '');
    }

    function logPhase(phase, payload) {
        if (!DEBUG || phase === lastPhase) return;
        lastPhase = phase;
        logInfo('phase', { phase, ...(payload || {}) });
    }

    function isLecturePage() {
        return /^\/course\/[^\/]+\/learn\/lecture\//.test(window.location.pathname);
    }

    function isElementVisible(element) {
        if (!element || !element.isConnected) return false;

        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;

        const styles = window.getComputedStyle(element);
        return styles.display !== 'none' && styles.visibility !== 'hidden' && styles.opacity !== '0';
    }

    function formatDuration(seconds) {
        const safeSeconds = Math.max(0, Math.round(seconds));
        const hours = Math.floor(safeSeconds / 3600);
        const minutes = Math.floor((safeSeconds % 3600) / 60);
        const remainingSeconds = safeSeconds % 60;

        if (hours > 0) {
            return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
        }

        return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
    }

    function getActiveSectionTitle(activeVideoItem) {
        const sectionContainer = activeVideoItem.closest('div[data-purpose^="section-panel"]');
        if (!sectionContainer) return '';

        const sectionTitleSpan = sectionContainer.querySelector('.ud-accordion-panel-title');
        if (!sectionTitleSpan) return '';

        return sectionTitleSpan.textContent.trim().replace(/^Section\s*\d+:\s*/i, '');
    }

    function updateCourseHeader() {
        if (!isLecturePage()) return;

        const activeVideoItem = document.querySelector(SELECTORS.activeVideoItem);
        const targetElement = document.querySelector(SELECTORS.courseHeaderTarget);
        if (!activeVideoItem || !targetElement) return;

        const activeVideoSpan = activeVideoItem.querySelector(SELECTORS.activeVideoTitle);
        if (!activeVideoSpan) return;

        const currentVideoTitle = activeVideoSpan.textContent.trim().replace(/^\d+\.\s*/, '');
        if (!currentVideoTitle || currentVideoTitle === lastSeenVideoTitle) return;

        const currentSectionTitle = getActiveSectionTitle(activeVideoItem);

        if (!targetElement.dataset.originalText) {
            targetElement.dataset.originalText = targetElement.textContent.trim();
        }

        const originalText = targetElement.dataset.originalText;
        targetElement.innerHTML = '';

        const mainTitleDiv = document.createElement('div');
        mainTitleDiv.textContent = currentVideoTitle;
        targetElement.appendChild(mainTitleDiv);

        if (currentSectionTitle) {
            const sectionTitleDiv = document.createElement('div');
            sectionTitleDiv.textContent = currentSectionTitle;
            sectionTitleDiv.style.fontSize = '0.70em';
            sectionTitleDiv.style.fontWeight = 'normal';
            sectionTitleDiv.style.marginTop = '6px';
            sectionTitleDiv.style.color = '#6a6f73';
            targetElement.appendChild(sectionTitleDiv);
        }

        const courseTitleDiv = document.createElement('div');
        courseTitleDiv.textContent = originalText;
        courseTitleDiv.style.fontSize = '0.55em';
        courseTitleDiv.style.fontWeight = 'bold';
        courseTitleDiv.style.marginTop = '4px';
        courseTitleDiv.style.color = '#9333ea';
        targetElement.appendChild(courseTitleDiv);

        lastSeenVideoTitle = currentVideoTitle;
    }

    function getActiveVideoElement() {
        let bestVideo = null;
        let bestScore = -1;
        let bestSelector = '';
        let candidateCount = 0;

        for (const selector of SELECTORS.videoCandidates) {
            const candidates = Array.from(document.querySelectorAll(selector));
            candidateCount += candidates.length;

            for (const video of candidates) {
                let score = 0;

                if (video.isConnected) score += 2;
                if (isElementVisible(video)) score += 3;
                if (video.closest('[data-module-id="course-taking"]')) score += 3;
                if (Number.isFinite(Number(video.duration)) && Number(video.duration) > 0) score += 2;
                if (video.readyState > 0) score += 2;
                if (video.currentSrc || video.src) score += 1;

                if (score > bestScore) {
                    bestScore = score;
                    bestVideo = video;
                    bestSelector = selector;
                }
            }
        }

        logStateOnce('video-resolver', {
            candidateCount,
            bestScore,
            found: Boolean(bestVideo),
            selector: bestSelector || null
        });

        if (bestSelector && bestSelector !== lastWinningVideoSelector) {
            lastWinningVideoSelector = bestSelector;
            logInfo('video-selector-winner', { selector: bestSelector, score: bestScore });
        }

        return bestVideo;
    }

    function getClosestControlsRoot(video) {
        if (!video) return null;

        const nearestContent = video.closest('[data-purpose="curriculum-item-viewer-content"]');
        if (nearestContent) {
            const withinContent = nearestContent.querySelector(SELECTORS.videoControlBar);
            if (withinContent) return withinContent;
        }

        const nearestPlayerContainer = video.closest('[class*="video-player--container"], [class*="video-player--mock-vjs-tech"]');
        if (nearestPlayerContainer) {
            const withinPlayer = nearestPlayerContainer.querySelector(SELECTORS.videoControlBar);
            if (withinPlayer) return withinPlayer;
        }

        return document.querySelector(SELECTORS.videoControlBar);
    }

    function getEffectiveDurationHost(video) {
        const controlsRoot = getClosestControlsRoot(video);
        if (controlsRoot) {
            const duration = controlsRoot.querySelector(SELECTORS.durationText);
            if (duration) return { host: duration, selector: SELECTORS.durationText };

            const progressDisplay = controlsRoot.querySelector(SELECTORS.progressDisplay);
            if (progressDisplay) return { host: progressDisplay, selector: SELECTORS.progressDisplay };

            const rateButton = controlsRoot.querySelector(SELECTORS.playbackRateButton);
            if (rateButton) return { host: rateButton, selector: SELECTORS.playbackRateButton };

            return { host: controlsRoot, selector: SELECTORS.videoControlBar };
        }

        const duration = document.querySelector(SELECTORS.durationText);
        if (duration) return { host: duration, selector: SELECTORS.durationText };

        const progressDisplay = document.querySelector(SELECTORS.progressDisplay);
        if (progressDisplay) return { host: progressDisplay, selector: SELECTORS.progressDisplay };

        const rateButton = document.querySelector(SELECTORS.playbackRateButton);
        if (rateButton) return { host: rateButton, selector: SELECTORS.playbackRateButton };

        return { host: null, selector: null };
    }

    function getEffectiveDurationHostType(hostElement) {
        if (!hostElement) return 'none';
        if (hostElement.matches(SELECTORS.durationText)) return 'duration';
        if (hostElement.matches(SELECTORS.progressDisplay)) return 'progress-display';
        if (hostElement.matches(SELECTORS.playbackRateButton)) return 'playback-rate-button';
        if (hostElement.matches(SELECTORS.videoControlBar)) return 'video-control-bar';
        return 'other';
    }

    function getOrCreateEffectiveDurationElement(hostElement) {
        let element = document.getElementById(IDS.effectiveDuration);
        if (element) return element;

        element = document.createElement('span');
        element.id = IDS.effectiveDuration;
        element.style.marginLeft = '8px';
        element.style.opacity = '0.85';
        element.style.whiteSpace = 'nowrap';

        if (hostElement.matches(SELECTORS.durationText)) {
            hostElement.insertAdjacentElement('afterend', element);
            logInfo('badge-created', { placement: 'after-duration' });
        } else if (hostElement.matches(SELECTORS.playbackRateButton)) {
            hostElement.insertAdjacentElement('afterend', element);
            logInfo('badge-created', { placement: 'after-playback-rate-button' });
        } else {
            hostElement.appendChild(element);
            logInfo('badge-created', { placement: 'within-progress-display' });
        }

        return element;
    }

    function updateEffectiveDuration() {
        if (!isLecturePage()) return;

        const video = getActiveVideoElement();
        if (!video) {
            logPhase('waiting-video', { pathname: window.location.pathname });
            scheduleRetry('video-not-found');
            return;
        }

        const hostResolution = getEffectiveDurationHost(video);
        const host = hostResolution.host;

        if (hostResolution.selector && hostResolution.selector !== lastWinningHostSelector) {
            lastWinningHostSelector = hostResolution.selector;
            logInfo('host-selector-winner', { selector: hostResolution.selector });
        }

        if (!host) {
            logPhase('waiting-host', { pathname: window.location.pathname });
            scheduleRetry('host-not-found');
            return;
        }

        const element = getOrCreateEffectiveDurationElement(host);
        const duration = Number(video.duration);
        const speed = Number(video.playbackRate) || 1;

        if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(speed) || speed <= 0) {
            logPhase('waiting-metadata', {
                hostType: getEffectiveDurationHostType(host),
                duration,
                speed
            });
            const pendingText = '• at current speed: --:--';
            if (pendingText !== lastEffectiveDurationText) {
                element.textContent = pendingText;
                lastEffectiveDurationText = pendingText;
                logInfo('badge-text-updated', { text: pendingText, reason: 'invalid-duration-or-speed' });
            }
            return;
        }

        logPhase('active', {
            hostType: getEffectiveDurationHostType(host),
            duration: Math.round(duration),
            speed
        });

        const effectiveDuration = duration / speed;
        const pendingText = `• at current speed: ${formatDuration(effectiveDuration)}`;
        if (pendingText !== lastEffectiveDurationText) {
            element.textContent = pendingText;
            lastEffectiveDurationText = pendingText;
            logInfo('badge-text-updated', {
                text: pendingText,
                originalDurationSeconds: Math.round(duration),
                speed,
                effectiveDurationSeconds: Math.round(effectiveDuration)
            });
        }
    }

    function removeEffectiveDuration() {
        const existing = document.getElementById(IDS.effectiveDuration);
        if (existing) existing.remove();
        lastEffectiveDurationText = '';
        lastWinningHostSelector = '';
        lastPhase = '';
    }

    function attachVideoListenersIfNeeded() {
        const video = getActiveVideoElement();
        if (!video) {
            logStateOnce('video-not-found', { selectors: SELECTORS.videoCandidates });
            scheduleRetry('video-not-found');
            return;
        }

        if (trackedVideoElement === video) return;

        if (trackedVideoElement) {
            trackedVideoElement.removeEventListener('ratechange', updateEffectiveDuration);
            trackedVideoElement.removeEventListener('loadedmetadata', updateEffectiveDuration);
            trackedVideoElement.removeEventListener('durationchange', updateEffectiveDuration);
        }

        trackedVideoElement = video;
        trackedVideoElement.addEventListener('ratechange', updateEffectiveDuration);
        trackedVideoElement.addEventListener('loadedmetadata', updateEffectiveDuration);
        trackedVideoElement.addEventListener('durationchange', updateEffectiveDuration);
        logInfo('video-listeners-attached', {
            hasDuration: Number.isFinite(Number(video.duration)),
            currentDuration: Number(video.duration),
            currentRate: Number(video.playbackRate) || 1
        });
    }

    function refreshFeatures() {
        if (window.location.pathname !== lastPathname) {
            lastPathname = window.location.pathname;
            lastSeenVideoTitle = '';
            lastWinningVideoSelector = '';
            removeEffectiveDuration();
            startRetryWindow();
            logInfo('route-changed', { pathname: lastPathname });
        }

        if (!isLecturePage()) {
            removeEffectiveDuration();
            stopRetryTimer();
            logStateOnce('not-lecture-page', { pathname: window.location.pathname });
            return;
        }

        updateCourseHeader();
        attachVideoListenersIfNeeded();
        updateEffectiveDuration();
    }

    function startRetryWindow() {
        retryUntilTimestamp = Date.now() + RETRY_WINDOW_MS;
    }

    function stopRetryTimer() {
        if (!retryTimerId) return;
        clearTimeout(retryTimerId);
        retryTimerId = null;
    }

    function scheduleRetry(reason) {
        if (!isLecturePage()) return;

        if (retryUntilTimestamp < Date.now()) {
            startRetryWindow();
        }

        if (Date.now() > retryUntilTimestamp) {
            return;
        }

        if (retryTimerId) return;

        retryTimerId = window.setTimeout(() => {
            retryTimerId = null;
            refreshFeatures();
        }, RETRY_INTERVAL_MS);
    }

    function scheduleRefresh() {
        if (refreshScheduled) return;
        refreshScheduled = true;

        requestAnimationFrame(() => {
            refreshScheduled = false;
            refreshFeatures();
        });
    }

    function initObserver() {
        logInfo('init', {
            pathname: window.location.pathname,
            readyState: document.readyState,
            isTopWindow: window.top === window.self
        });

        startRetryWindow();

        refreshFeatures();

        if (observer) {
            observer.disconnect();
            observer = null;
        }

        const observeRoot = document.body || document.documentElement;
        if (!(observeRoot instanceof Node)) {
            logInfo('observer-skip-invalid-root', { hasBody: Boolean(document.body), hasDocumentElement: Boolean(document.documentElement) });
            return;
        }

        observer = new MutationObserver(() => {
            scheduleRefresh();
        });

        observer.observe(observeRoot, {
            childList: true,
            subtree: true
        });

        logInfo('observer-attached', { rootNodeName: observeRoot.nodeName });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initObserver);
    } else {
        initObserver();
    }
})();