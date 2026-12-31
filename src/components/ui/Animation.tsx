import * as React from 'react';
import { motion } from 'framer-motion';

interface FadeInProps {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    duration?: number;
    direction?: 'up' | 'down' | 'left' | 'right' | 'none';
}

const directionVariants = {
    up: { y: 20, x: 0 },
    down: { y: -20, x: 0 },
    left: { y: 0, x: 20 },
    right: { y: 0, x: -20 },
    none: { y: 0, x: 0 },
};

export const FadeIn: React.FC<FadeInProps> = ({
    children,
    className,
    delay = 0,
    duration = 0.5,
    direction = 'up',
}) => (
    <motion.div
        className={className}
        initial={{ opacity: 0, ...directionVariants[direction] }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ delay, duration, ease: 'easeOut' }}
    >
        {children}
    </motion.div>
);

interface StaggerContainerProps {
    children: React.ReactNode;
    className?: string;
    staggerDelay?: number;
}

export const StaggerContainer: React.FC<StaggerContainerProps> = ({
    children,
    className,
    staggerDelay = 0.1,
}) => (
    <motion.div
        className={className}
        initial="hidden"
        animate="visible"
        variants={{
            hidden: { opacity: 0 },
            visible: {
                opacity: 1,
                transition: { staggerChildren: staggerDelay },
            },
        }}
    >
        {children}
    </motion.div>
);

interface StaggerItemProps {
    children: React.ReactNode;
    className?: string;
    index?: number;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({ children, className }) => (
    <motion.div
        className={className}
        variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
        }}
    >
        {children}
    </motion.div>
);
