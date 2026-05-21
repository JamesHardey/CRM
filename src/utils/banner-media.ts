const BANNER_MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

const inferBannerMimeType = (uri: string, blobType?: string | null) => {
  const normalizedBlobType = blobType?.trim().toLowerCase();
  if (normalizedBlobType && normalizedBlobType.startsWith("image/")) {
    return normalizedBlobType;
  }

  const cleanUri = uri.split("?")[0];
  const extension = cleanUri.split(".").pop()?.toLowerCase() || "";
  return BANNER_MIME_BY_EXTENSION[extension] || "image/jpeg";
};

const inferBannerFileName = (uri: string, mimeType: string) => {
  const cleanUri = uri.split("?")[0];
  const lastSegment = cleanUri.split("/").pop();

  if (lastSegment && lastSegment.includes(".")) {
    return lastSegment;
  }

  const extension =
    Object.entries(BANNER_MIME_BY_EXTENSION).find(
      ([, value]) => value === mimeType,
    )?.[0] || "jpg";

  return `business-banner-${Date.now()}.${extension}`;
};

export const getBannerUploadPayload = async (uri: string) => {
  const fileBlob = await fetch(uri).then((response) => response.blob());
  const mimeType = inferBannerMimeType(uri, fileBlob.type);
  const fileName = inferBannerFileName(uri, mimeType);

  return {
    fileBlob,
    fileName,
    mimeType,
  };
};
