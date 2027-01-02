import multer from "multer";
import { AppError } from "../utils/AppError.js";
import { ALLOWED_IMAGES_TYPES, MAX_PHOTOS, MAX_PHOTO_SIZE_MB } from "../constants/uploads.js";

const imageFilter = (req, file, cb) => {
  if (ALLOWED_IMAGES_TYPES.includes(file.mimetype)) return cb(null, true);
  cb(new AppError("Only JPG, PNG, or WEBP images are allowed", 400));
};

export const uploadPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE_MB * 1024 * 1024, files: MAX_PHOTOS },
  fileFilter: imageFilter,
}).array("photos", MAX_PHOTOS);

// Isang larawan, field name "image" (GCash QR, hero image)
export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: imageFilter,
}).single("image");
