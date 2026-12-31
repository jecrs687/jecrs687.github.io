import { isBrowser } from './dom';

const MOBILE_BREAKPOINT = 768;

const checkUserAgent = (pattern: RegExp): boolean =>
    isBrowser && pattern.test(navigator.userAgent);

export const isMobileUserAgent = (): boolean =>
    checkUserAgent(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i);

export const isMobileViewport = (): boolean =>
    isBrowser && window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches;

export const isMobile = (): boolean => isMobileUserAgent() || isMobileViewport();
