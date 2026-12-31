/**
 * Interactive Features Components
 * 
 * Cool UI features for enhanced user experience:
 * - Cursor follower effect
 * - Scroll progress indicator
 * - Magnetic buttons
 * - Text reveal animations
 */

import { useState, useEffect, memo } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

// ============================================================================
// CURSOR FOLLOWER
// ============================================================================

interface CursorFollowerProps {
    /** Enable/disable the effect */
    enabled?: boolean;
    /** Size of the cursor dot */
    dotSize?: number;
    /** Size of the cursor ring */
    ringSize?: number;
}

/**
 * Custom cursor follower with smooth spring animation
 * Hides on mobile devices for better UX
 */
export const CursorFollower = memo(({
    enabled = true,
    dotSize = 8,
    ringSize = 40
}: CursorFollowerProps) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isHovering, setIsHovering] = useState(false);
    const [isMobile, setIsMobile] = useState(true);

    const cursorX = useMotionValue(0);
    const cursorY = useMotionValue(0);

    const springConfig = { damping: 25, stiffness: 700 };
    const cursorXSpring = useSpring(cursorX, springConfig);
    const cursorYSpring = useSpring(cursorY, springConfig);

    useEffect(() => {
        // Check if mobile device
        const checkMobile = () => {
            setIsMobile(window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);

        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        if (isMobile || !enabled) return;

        const handleMouseMove = (e: MouseEvent) => {
            cursorX.set(e.clientX);
            cursorY.set(e.clientY);
            if (!isVisible) setIsVisible(true);
        };

        const handleMouseEnter = () => setIsVisible(true);
        const handleMouseLeave = () => setIsVisible(false);

        // Detect hoverable elements
        const handleElementHover = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            const isHoverable = target.closest('a, button, [data-cursor-hover]');
            setIsHovering(!!isHoverable);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseenter', handleMouseEnter);
        window.addEventListener('mouseleave', handleMouseLeave);
        document.addEventListener('mouseover', handleElementHover);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseenter', handleMouseEnter);
            window.removeEventListener('mouseleave', handleMouseLeave);
            document.removeEventListener('mouseover', handleElementHover);
        };
    }, [cursorX, cursorY, enabled, isMobile, isVisible]);

    if (isMobile || !enabled) return null;

    return (
        <>
            {/* Cursor dot */}
            <motion.div
                className="fixed top-0 left-0 pointer-events-none z-[9999] mix-blend-difference"
                style={{
                    x: cursorXSpring,
                    y: cursorYSpring,
                    translateX: '-50%',
                    translateY: '-50%',
                }}
            >
                <motion.div
                    className="rounded-full bg-white"
                    animate={{
                        width: isHovering ? dotSize * 2 : dotSize,
                        height: isHovering ? dotSize * 2 : dotSize,
                        opacity: isVisible ? 1 : 0,
                    }}
                    transition={{ duration: 0.15 }}
                />
            </motion.div>

            {/* Cursor ring */}
            <motion.div
                className="fixed top-0 left-0 pointer-events-none z-[9998]"
                style={{
                    x: cursorXSpring,
                    y: cursorYSpring,
                    translateX: '-50%',
                    translateY: '-50%',
                }}
            >
                <motion.div
                    className="rounded-full border-2 border-blue-500/50 dark:border-blue-400/50"
                    animate={{
                        width: isHovering ? ringSize * 1.5 : ringSize,
                        height: isHovering ? ringSize * 1.5 : ringSize,
                        opacity: isVisible ? 0.5 : 0,
                    }}
                    transition={{ duration: 0.2 }}
                />
            </motion.div>
        </>
    );
});

CursorFollower.displayName = 'CursorFollower';

// ============================================================================
// SCROLL PROGRESS INDICATOR
// ============================================================================

interface ScrollProgressProps {
    /** Position of the indicator */
    position?: 'top' | 'bottom';
    /** Height in pixels */
    height?: number;
    /** Color scheme */
    color?: 'gradient' | 'blue' | 'purple' | 'pink';
}

/**
 * Shows reading progress as a colored bar at top/bottom of screen
 */
export const ScrollProgress = memo(({
    position = 'top',
    height = 3,
    color = 'gradient'
}: ScrollProgressProps) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const handleScroll = () => {
            const scrollTop = window.scrollY;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrollProgress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
            setProgress(scrollProgress);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const colorClasses = {
        gradient: 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500',
        blue: 'bg-blue-500',
        purple: 'bg-purple-500',
        pink: 'bg-pink-500',
    };

    return (
        <div
            className={`fixed left-0 right-0 z-50 ${position === 'top' ? 'top-0' : 'bottom-0'}`}
            style={{ height }}
        >
            <motion.div
                className={`h-full ${colorClasses[color]} shadow-lg`}
                style={{ width: `${progress}%` }}
                initial={{ width: 0 }}
                transition={{ duration: 0.1 }}
            />
        </div>
    );
});

ScrollProgress.displayName = 'ScrollProgress';

