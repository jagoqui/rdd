// Linux stops at 40 hops (ELOOP); a `.git` link chain longer than a handful is a mistake or a loop.
export const MAX_SYMLINK_HOPS = 8;
