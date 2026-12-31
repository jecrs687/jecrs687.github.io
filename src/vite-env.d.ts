/// <reference types="vite/client" />

interface Window {
    /** The anonymous count of visits, public/visits.js. */
    VISITS?: { on: boolean; readonly choice: boolean; did(what: string): void };
}
