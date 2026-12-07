// The length is public; only the same-length content comparison must not exit early.
export const sameToken = (left: string, right: string): boolean => {
  if (left.length !== right.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference += left.charCodeAt(index) === right.charCodeAt(index) ? 0 : 1;
  }
  return difference === 0;
};
