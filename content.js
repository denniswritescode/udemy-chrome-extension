(function() {
    'use strict';

    console.log("Udemy Title Switcher: Initializing...");

    let lastSeenVideoTitle = "";

    function updateCourseHeader() {
        // 1. URL Guard
        const isLecturePage = /^\/course\/[^\/]+\/learn\/lecture\//.test(window.location.pathname);
        if (!isLecturePage) return;

        // 2. Find the active elements
        const activeVideoItem = document.querySelector('li[aria-current="true"]');
        const targetElement = document.querySelector('[class*="course-overview--course-header--"] [class*="course-lead--course-title--"]');

        if (!activeVideoItem || !targetElement) return;

        // 3. Extract and clean the VIDEO title
        const activeVideoSpan = activeVideoItem.querySelector('span[data-purpose="item-title"]');
        if (!activeVideoSpan) return;
        
        const currentVideoTitle = activeVideoSpan.textContent.trim().replace(/^\d+\.\s*/, '');

        if (currentVideoTitle === lastSeenVideoTitle) return;

        // 4. Traverse UP the DOM to find the SECTION title
        let currentSectionTitle = "";
        const sectionContainer = activeVideoItem.closest('div[data-purpose^="section-panel"]');
        
        if (sectionContainer) {
            const sectionTitleSpan = sectionContainer.querySelector('.ud-accordion-panel-title');
            if (sectionTitleSpan) {
                currentSectionTitle = sectionTitleSpan.textContent.trim().replace(/^Section\s*\d+:\s*/i, '');
            }
        }

        // 5. Store the original COURSE text (Truncation removed!)
        if (!targetElement.dataset.originalText) {
            targetElement.dataset.originalText = targetElement.textContent.trim();
        }
        
        const originalText = targetElement.dataset.originalText;

        // 6. Build the new HTML structure
        targetElement.innerHTML = ''; 

        // Level 1: Video Title
        const mainTitleDiv = document.createElement('div');
        mainTitleDiv.textContent = currentVideoTitle;
        targetElement.appendChild(mainTitleDiv);

        // Level 2: Section Title
        if (currentSectionTitle) {
            const sectionTitleDiv = document.createElement('div');
            sectionTitleDiv.textContent = currentSectionTitle;
            sectionTitleDiv.style.fontSize = '0.70em'; 
            sectionTitleDiv.style.fontWeight = 'normal';
            sectionTitleDiv.style.marginTop = '6px';
            // Updated: A lighter, more muted gray to sit further back in the visual hierarchy
            sectionTitleDiv.style.color = '#6a6f73'; 
            targetElement.appendChild(sectionTitleDiv);
        }

        // Level 3: Course Title
        const courseTitleDiv = document.createElement('div');
        // Updated: Now using the full, untruncated original text
        courseTitleDiv.textContent = originalText;
        courseTitleDiv.style.fontSize = '0.55em'; 
        courseTitleDiv.style.fontWeight = 'bold'; 
        courseTitleDiv.style.marginTop = '4px';
        courseTitleDiv.style.color = '#9333ea'; 
        targetElement.appendChild(courseTitleDiv);

        // 7. Update state
        lastSeenVideoTitle = currentVideoTitle;
        console.log(`Udemy Title Switcher: Updated UI to show Video > Section > Course`);
    }

    // Set up the MutationObserver
    function initObserver() {
        updateCourseHeader();

        const observer = new MutationObserver(() => {
            updateCourseHeader();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Smart initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initObserver);
    } else {
        initObserver();
    }

})();