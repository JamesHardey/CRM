import * as ImagePicker from "expo-image-picker";
import productService from "../services/product.service";
import { ProductUploadMediaInput } from "../types/domain.types";

export const MAX_PRODUCT_MEDIA_COUNT = 6;
export const MAX_PRODUCT_VIDEO_COUNT = 1;
export const MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO = 5;
export const MAX_PRODUCT_VIDEO_SIZE_BYTES = 31 * 1024 * 1024;
export const MAX_PRODUCT_VIDEO_DURATION_MS = 30.5 * 1000;

type LocalProductImageAsset = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  duration?: number | null;
};

export const pickProductImages = async (
  existingCount: number,
): Promise<ImagePicker.ImagePickerAsset[]> => {
  const remainingSlots = Math.max(MAX_PRODUCT_MEDIA_COUNT - existingCount, 0);

  if (remainingSlots === 0) {
    return [];
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: [
      'images',
      'videos',
    ],
    allowsEditing: false,
    allowsMultipleSelection: true,
    selectionLimit: remainingSlots,
    quality: 0.9,
  });

  if (result.canceled) {
    return [];
  }

  return result.assets;
};

export const getProductMediaValidationError = (
  existingMimeTypes: string[],
  pickedAssets: ImagePicker.ImagePickerAsset[],
) => {
  const existingVideoCount = existingMimeTypes.filter((mimeType) =>
    mimeType.startsWith("video/"),
  ).length;
  const existingImageCount = existingMimeTypes.filter(
    (mimeType) => !mimeType.startsWith("video/"),
  ).length;
  const pickedVideoAssets = pickedAssets.filter((asset) =>
    asset.mimeType?.startsWith("video/"),
  );
  const pickedImageAssets = pickedAssets.filter(
    (asset) => !asset.mimeType?.startsWith("video/"),
  );
  const totalVideoCount = existingVideoCount + pickedVideoAssets.length;
  const totalImageCount = existingImageCount + pickedImageAssets.length;

  if (totalVideoCount > MAX_PRODUCT_VIDEO_COUNT) {
    return "You can upload only 1 video per product.";
  }

  if (
    totalVideoCount === 1 &&
    totalImageCount > MAX_PRODUCT_IMAGE_COUNT_WITH_VIDEO
  ) {
    return "You can upload up to 5 photos when a video is included.";
  }

  if (totalVideoCount === 0 && totalImageCount > MAX_PRODUCT_MEDIA_COUNT) {
    return "You can upload up to 6 photos per product.";
  }

  const oversizedVideo = pickedVideoAssets.find(
    (asset) =>
      typeof asset.fileSize === "number" &&
      asset.fileSize > MAX_PRODUCT_VIDEO_SIZE_BYTES,
  );

  if (oversizedVideo) {
    return "Video must be 31 MB or less.";
  }

  const longVideo = pickedVideoAssets.find(
    (asset) =>
      typeof asset.duration === "number" &&
      asset.duration > MAX_PRODUCT_VIDEO_DURATION_MS,
  );

  if (longVideo) {
    return "Video must be 30.5 seconds or less.";
  }

  return null;
};

export const uploadProductAssets = async (
  assets: LocalProductImageAsset[],
): Promise<ProductUploadMediaInput[]> => {
  const uploads: ProductUploadMediaInput[] = [];

  for (const asset of assets) {
    const mimeType = asset.mimeType || "image/jpeg";
    const fileName = asset.fileName || `product-${Date.now()}.jpg`;
    const fileBlob = await fetch(asset.uri).then((response) => response.blob());
    const uploadTarget = await productService.getPresignedUrl({
      fileName,
      fileType: mimeType,
      fileSize: fileBlob.size,
      duration:
        mimeType.startsWith("video/") && typeof asset.duration === "number"
          ? asset.duration / 1000
          : undefined,
    });

    const uploadResponse = await fetch(uploadTarget.url, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
      },
      body: fileBlob,
    });

    if (!uploadResponse.ok) {
      throw new Error("Failed to upload product media.");
    }

    uploads.push({
      url: uploadTarget.publicUrl,
      mimeType,
      fileName,
    });
  }

  return uploads;
};
