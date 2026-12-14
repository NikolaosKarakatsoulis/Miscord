import fs from "node:fs";
import path from "node:path";

const pngPath = path.resolve("build/icon.png");
const icoPath = path.resolve("build/icon.ico");
const png = fs.readFileSync(pngPath);

// ICONDIR (6 bytes) + ICONDIRENTRY (16 bytes) + PNG payload
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);      // reserved
header.writeUInt16LE(1, 2);      // type: 1 = ICO
header.writeUInt16LE(1, 4);      // count: 1 image

const entry = Buffer.alloc(16);
entry[0] = 0;                    // 0 = 256px width
entry[1] = 0;                    // 0 = 256px height
entry[2] = 0;                    // color palette
entry[3] = 0;                    // reserved
entry.writeUInt16LE(1, 4);       // color planes
entry.writeUInt16LE(32, 6);      // bits per pixel
entry.writeUInt32LE(png.length, 8);
entry.writeUInt32LE(22, 12);     // offset after 6 + 16 bytes

fs.writeFileSync(icoPath, Buffer.concat([header, entry, png]));
console.log("Created:", icoPath);