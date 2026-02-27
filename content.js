(function() {
    'use strict';

    const SELECTORS = {
        activeVideoItem: 'li[aria-current="true"]',
        activeVideoTitle: 'span[data-purpose="item-title"]',
        courseHeaderTarget: '[class*="course-overview--course-header--"] [class*="course-lead--course-title--"]',
        durationText: '[data-purpose="duration"]',
        progressDisplay: '[data-purpose="progress-display"]',
        viewerContent: '[data-purpose="curriculum-item-viewer-content"] video'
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
    let lastDiagnosticSignature = '';

    const DEBUG = true;
    const LOG_PREFIX = '[UFE]';

    function logInfo(event, payload) {
        if (!DEBUG) return;
        console.log(`${LOG_PREFIX} ${event}`, payload || '');
    }

    function logStateOnce(event, payload) {
        if (!DEBUG) return;
        const signature = `${event}:${JSON.stringify(payload || {})}`;
        if (signature === lastDiagnosticSignature) return;
        lastDiagnosticSignature = signature;
        console.log(`${LOG_PREFIX} ${event}`, payload || '');
    }

    function isLecturePage() {
        return /^\/course\/[^\/]+\/learn\/lecture\//.test(window.location.pathname);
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
        return document.querySelector(SELECTORS.viewerContent) || document.querySelector('video');
    }

    function getEffectiveDurationHost() {
        return document.querySelector(SELECTORS.durationText) || document.querySelector(SELECTORS.progressDisplay);
    }

    function getEffectiveDurationHostType(hostElement) {
        if (!hostElement) return 'none';
        if (hostElement.matches(SELECTORS.durationText)) return 'duration';
        if (hostElement.matches(SELECTORS.progressDisplay)) return 'progress-display';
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
        } else {
            hostElement.appendChild(element);
            logInfo('badge-created', { placement: 'within-progress-display' });
        }

        return element;
    }

    function updateEffectiveDuration() {
        if (!isLecturePage()) return;

        const video = getActiveVideoElement();
        const host = getEffectiveDurationHost();
        if (!video || !host) {
            logStateOnce('badge-prereq-missing', {
                hasVideo: Boolean(video),
                hasHost: Boolean(host),
                hostType: getEffectiveDurationHostType(host),
                pathname: window.location.pathname
            });
            return;
        }

        const element = getOrCreateEffectiveDurationElement(host);
        const duration = Number(video.duration);
        const speed = Number(video.playbackRate) || 1;

        logStateOnce('badge-inputs', {
            hostType: getEffectiveDurationHostType(host),
            duration,
            speed,
            isConnected: element.isConnected,
            hostConnected: host.isConnected
        });

        if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(speed) || speed <= 0) {
            const pendingText = '• at current speed: --:--';
            if (pendingText !== lastEffectiveDurationText) {
                element.textContent = pendingText;
                lastEffectiveDurationText = pendingText;
                logInfo('badge-text-updated', { text: pendingText, reason: 'invalid-duration-or-speed' });
            }
            return;
        }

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
    }

    function attachVideoListenersIfNeeded() {
        const video = getActiveVideoElement();
        if (!video) {
            logStateOnce('video-not-found', { selector: SELECTORS.viewerContent });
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
            removeEffectiveDuration();
            logInfo('route-changed', { pathname: lastPathname });
        }

        if (!isLecturePage()) {
            removeEffectiveDuration();
            logStateOnce('not-lecture-page', { pathname: window.location.pathname });
            return;
        }

        updateCourseHeader();
        attachVideoListenersIfNeeded();
        updateEffectiveDuration();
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