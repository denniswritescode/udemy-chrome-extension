# AI Agent Initialization & Context (AGENTS.md)

Hello! If you are an AI assistant reading this, you are helping me develop the **Udemy Focus Enhancer** (working title). Please read this document fully to understand the project's goals, technical constraints, and development philosophy before assisting with code generation or debugging.

## 🎯 Project Vision
The overarching goal of this project is to streamline and optimize the user experience (UX) and user interface (UI) for students taking long, deeply technical courses on Udemy. 

Udemy courses can span 80+ hours with hundreds of granular videos. The native UI does not always prioritize the student's immediate cognitive needs. This tool exists to inject quality-of-life (QoL) improvements, reduce distractions, manage cognitive load, and keep the user anchored in their current learning context.

## 🏗️ Architecture & Environment
* **Platform:** Browser environment (targeting `udemy.com`).
* **Deployment Flexibility:** The codebase is designed to be environment-agnostic. The primary source of truth (`content.js`) must be able to run flawlessly via a third-party script injector (like Tampermonkey) OR as a standalone compiled Chrome Extension (Manifest V3). 
* **Tech Stack:** 100% Vanilla JavaScript (ES6+) and DOM API. No external dependencies, libraries, or build steps (e.g., no Webpack, React, or jQuery).

## ⚠️ Technical Context & Constraints
1. **React Single Page Application (SPA):** Udemy is a React SPA. The DOM changes dynamically, and navigating between lectures *does not* trigger a full page reload. 
    * **Rule:** Do not rely on `DOMContentLoaded` or `window.onload` as the sole triggers for logic. You must use `MutationObserver` or URL path checking (`window.location.pathname`) to detect state changes.
2. **Fragile CSS Classes:** Udemy uses dynamically generated CSS class names (e.g., `class="course-lead--course-title--2Vq1"`). 
    * **Rule:** Avoid targeting exact class names. Use attribute wildcards (`[class*="course-lead--course-title--"]`) or semantic attributes (`aria-current="true"`, `data-purpose="item-title"`) for DOM traversal.
3. **Fail Gracefully:** Udemy updates their UI periodically. If a DOM element cannot be found, the script should fail silently (or log a warning) rather than throwing unhandled exceptions that could break the native page functionality.
4. **Lightweight Footprint:** Keep mutations efficient. Disconnect or carefully scope `MutationObserver` instances to prevent performance degradation or infinite rendering loops.

## 🛠️ Current Capabilities
* **Dynamic Header Reframing:** Replaces the static, oversized overall course title with a dynamic breadcrumb hierarchy: `Current Video Title` (Large) > `Current Section` (Medium) > `Overall Course Title` (Small).

## 🚀 Future Development Scope
Future features may include (but are not limited to):
* Video player QoL tweaks (e.g., persistent speed settings, theater mode enhancements).
* Auto-expanding/collapsing specific sidebar modules.
* Visual decluttering of non-essential UI elements during video playback.

---

### 🤖 Bootstrap Prompt for the User
*User: When starting a new session with an AI assistant in this repository, copy and paste the prompt below to initialize context.*

> **Prompt:** > "Please read the `AGENTS.md` file in this repository to understand the context, constraints, and goals of this project. Once you have read it, acknowledge that you understand we are building a vanilla JS DOM-manipulation tool for Udemy's React SPA, and let me know you are ready to help me build the next feature."