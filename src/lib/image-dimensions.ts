function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  // PNG signature + IHDR chunk (width at offset 16, height at offset 20)
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    }
  }
  return null
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let offset = 2
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = buf[offset + 1]
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      }
    }
    const segLen = buf.readUInt16BE(offset + 2)
    if (segLen < 2) break
    offset += 2 + segLen
  }
  return null
}

export async function getScaledImageDimensions(
  imageUrl: string,
  maxBox = 800
): Promise<{ width: number; height: number } | null> {
  try {
    const res = await fetch(imageUrl, {
      headers: { Range: 'bytes=0-16383' },
      signal: AbortSignal.timeout(1500),
    })
    if (!res.ok && res.status !== 206) return null

    const buf = Buffer.from(await res.arrayBuffer())
    const dims = parsePngDimensions(buf) ?? parseJpegDimensions(buf)
    if (!dims || dims.width <= 0 || dims.height <= 0) return null

    const scale = Math.min(1, maxBox / Math.max(dims.width, dims.height))
    return {
      width: Math.max(1, Math.round(dims.width * scale)),
      height: Math.max(1, Math.round(dims.height * scale)),
    }
  } catch {
    return null
  }
}
