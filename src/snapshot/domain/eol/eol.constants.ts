export const CARRIAGE_RETURN = 0x0d;
export const LINE_FEED = 0x0a;
export const END_OF_FILE_MARK = 0x1a;
export const DELETE = 0x7f;
export const FIRST_PRINTABLE = 0x20;
export const PRINTABLE_CONTROLS: ReadonlySet<number> = new Set([0x08, 0x09, 0x1b, 0x0c]);
