/** Characters Windows, macOS or Linux don't allow in file names, plus both path separators. */
const RESERVED = new Set(['\\', '/', ':', '*', '?', '"', '<', '>', '|']);

const isSafeChar = (char: string): boolean => char.charCodeAt(0) >= 32 && !RESERVED.has(char);

/** A file name without path, control or reserved characters, ending in `extension`. */
export function safeFileName(name: string | undefined, extension: string, fallback: string): string {
    const base =
        Array.from(name ?? '')
            .filter(isSafeChar)
            .join('')
            .trim()
            .slice(0, 200) || fallback;
    return base.toLowerCase().endsWith(extension) ? base : `${base}${extension}`;
}

/** Saves `content` as a file through a temporary link. Browser only. */
export function downloadFile(content: BlobPart, fileName: string, type: string): void {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 0);
}
