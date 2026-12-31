import * as React from 'react';
import { cn } from '@/lib';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
    icon,
    title,
    description,
    action,
    className,
}) => (
    <div className={cn('flex flex-col items-center justify-center py-12 px-4 text-center', className)}>
        {icon && (
            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4 text-gray-400 dark:text-gray-500">
                {icon}
            </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
        {description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mb-6">{description}</p>
        )}
        {action}
    </div>
);
