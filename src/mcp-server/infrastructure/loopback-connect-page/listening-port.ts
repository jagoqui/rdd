import type { AddressInfo } from 'node:net';

// A TCP listener reports an address object; a pipe or a closed server reports a string or nothing, which has no port.
export const listeningPort = (address: AddressInfo | string | null): number =>
  address !== null && typeof address === 'object' ? address.port : 0;
