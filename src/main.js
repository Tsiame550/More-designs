/**
 * src/main.js — more Design Tool
 * Vite entry point.
 *
 * CSS is imported directly (Vite processes into a single optimised bundle).
 * JS is imported via the virtual:more-scripts module which concatenates
 * all IIFE files in dependency order into a single shared scope — exactly
 * as they were loaded with <script> tags, with no ESM refactoring needed.
 */

// ─── CSS ─────────────────────────────────────────────────────────
import '../css/reset.css';
import '../css/tokens.css';
import '../css/layout.css';
import '../css/topbar.css';
import '../css/settings.css';
import '../css/sidebar.css';
import '../css/canvas.css';
import '../css/panel.css';
import '../css/code.css';
import '../css/statusbar.css';
import '../css/components.css';
import '../css/animations.css';
import '../css/canvas-elements.css';
import '../css/pages.css';
import '../css/ui-clean.css';
import '../css/canvas-features.css';
import '../css/canvas-preview.css';
import '../css/webworks-shell.css';
import '../css/webworks-assistant.css';

// ─── JS (all files concatenated into one shared scope) ───────────
import 'virtual:more-scripts';