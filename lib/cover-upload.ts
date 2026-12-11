import "server-only";
import { maxCoverBytes, maxCoverSide } from "./cover";

// Check the frame and scan headers of the JPEG produced by the browser.
export function validCoverJpeg(bytes: Buffer) {
  if (
    bytes.length < 10 ||
    bytes.length > maxCoverBytes ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    return false;
  let position = 2;
  let foundFrame = false;
  while (position + 4 < bytes.length && bytes[position] === 0xff) {
    const marker = bytes[position + 1];
    const length = bytes.readUInt16BE(position + 2);
    if (length < 2 || position + 2 + length > bytes.length) return false;
    if (marker === 0xc0 || marker === 0xc2) {
      if (length < 11) return false;
      const height = bytes.readUInt16BE(position + 5);
      const width = bytes.readUInt16BE(position + 7);
      if (!width || !height || Math.max(height, width) > maxCoverSide)
        return false;
      foundFrame = true;
    }
    if (marker === 0xda)
      return (
        foundFrame && length >= 6 && position + 2 + length < bytes.length - 2
      );
    position += 2 + length;
  }
  return false;
}
