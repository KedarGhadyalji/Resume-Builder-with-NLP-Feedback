import { getImageKit } from "../configs/imageKit.js";

// Removes uploaded photos. A failure never blocks deletion of the data; it is logged and counted.
export const deletePhotos = async (fileIds = []) => {
  const results = await Promise.allSettled(fileIds.map(async (id) => getImageKit().files.delete(id)));
  const failed = fileIds.filter((_, i) => results[i].status === "rejected");
  if (failed.length) console.error("Photos not removed from the image host:", failed.join(", "));
  return failed.length;
};
