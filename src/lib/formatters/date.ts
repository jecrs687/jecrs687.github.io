const toDate = (input: string | Date): Date => new Date(input);

export const formatDate = (input: string | Date): string =>
    new Intl.DateTimeFormat('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(toDate(input));
