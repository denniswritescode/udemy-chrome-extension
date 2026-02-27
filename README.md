# Udemy Focus Enhancer

A lightweight, environment-agnostic script that reframes the Udemy course UI to prioritize your current learning context. 

## The Problem
Udemy courses can contain tens of hours of content and over a hundred highly technical, granular videos. When you are deep into a course and look away for a moment, returning to a page where the largest text simply reads the overall course title (e.g., "MATH") is completely unhelpful. 

## The Solution
This script reorganizes the visual hierarchy of the course header. Instead of a giant, static course title, the UI dynamically updates to show:
1. **The Current Video Title** (Largest, taking priority)
2. **The Current Section** (Medium, muted gray)
3. **The Overall Course Title** (Smallest, bolded purple)

This acts as a quick, customized breadcrumb trail to instantly refocus your attention on the specific topic at hand.

## Features
* **Smart URL Detection:** Only executes on Udemy lecture paths (`/course/*/learn/lecture/*`).
* **Dynamic DOM Observation:** Uses a `MutationObserver` to automatically update the title when you click to a new video in the React Single Page Application (SPA), without requiring a page refresh.
* **Semantic Traversal:** Safely climbs the DOM tree to extract accurate section and video titles directly from the active sidebar elements.
* **Clean Formatting:** Strips out redundant numbering (e.g., "16. ") and "Section X:" prefixes for a cleaner UI.

## Installation Usage

This project is designed to be flexible. You can use the core script in a third-party injector, or load the whole folder as a standalone Chrome extension.

### Option 1: Using a Script Injector (Quickest)
If you already use an extension like Tampermonkey, Custom JavaScript for Websites, or similar:
1. Open `content.js` and copy the code.
2. Create a new script in your injector extension.
3. Paste the code and set the URL matching pattern to `*://*.udemy.com/*` (the script itself will handle the exact path validation).

### Option 2: Standalone Chrome Extension
If you prefer not to use third-party injectors:
1. Clone or download this repository to your local machine.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Toggle on **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the folder containing these files.
5. Navigate to a Udemy course and watch the header transform.