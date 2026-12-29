import { open } from "node:fs/promises";

// Looks at the first bytes, because the declared file type can be anything.
export const isAllowedImage = async (path) => {
  const file = await open(path);
  try {
    const { buffer } = await file.read(Buffer.alloc(12), 0, 12, 0);
    const hex = buffer.toString("hex");
    return (
      hex.startsWith("89504e470d0a1a0a") || // PNG
      hex.startsWith("ffd8ff") || // JPEG
      (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP")
    );
  } finally {
    await file.close();
  }
};
