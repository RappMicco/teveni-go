import { Setting } from "../models/Setting.js";
import { AppError } from "../utils/AppError.js";
import { SETTINGS_KEY, SETTING_IMAGES } from "../constants/shop.js";
import { uploadImage, deleteImage } from "./upload.service.js";

// Kapag wala pang naka-save, ibinabalik ang mga default nang HINDI nagsusulat sa database.
// (new Setting() ang naglalapat ng mga default ng schema.)
export const getSettings = async () => {
  const doc = await Setting.findOne({ key: SETTINGS_KEY }).lean();
  return doc ?? new Setting().toObject();
};

// { gcash: { name: "Ana" } }  →  { "gcash.name": "Ana" }
// Kung "$set: { gcash: { name } }" ang gagamitin, MABUBURA ang gcash.number at gcash.qr.
const toDotPaths = (obj, prefix = "") =>
  Object.entries(obj).reduce((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    const isPlainObject = value !== null && typeof value === "object" && !Array.isArray(value);
    return isPlainObject ? { ...acc, ...toDotPaths(value, path) } : { ...acc, [path]: value };
  }, {});

const saveFields = (fields) =>
  Setting.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: fields },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  ).lean();

export const updateSettings = (data) => saveFields(toDotPaths(data));

const imagePathFor = (name) => {
  const path = SETTING_IMAGES[name];
  if (!path) throw new AppError(`Unknown image: ${name}`, 404);
  return path;
};

const valueAt = (obj, path) => path.split(".").reduce((o, key) => o?.[key], obj);

export const setImage = async (name, file) => {
  const path = imagePathFor(name);
  if (!file) throw new AppError("Choose an image.", 400);

  const previous = valueAt(await getSettings(), path);
  const uploaded = await uploadImage(file.buffer, "teveni-go/settings").catch(() => {
    throw new AppError("Image upload failed. Please try again.", 502);
  });

  // Buong object ang ise-set ({ url, publicId }), kaya hindi dumadaan sa toDotPaths
  const updated = await saveFields({ [path]: uploaded });

  // DB muna, saka burahin ang luma (gaya ng removePhoto)
  if (previous?.publicId) {
    deleteImage(previous.publicId).catch((err) =>
      console.error("Cloudinary delete failed:", err.message),
    );
  }
  return updated;
};

export const removeImage = async (name) => {
  const path = imagePathFor(name);
  const previous = valueAt(await getSettings(), path);

  const updated = await saveFields({ [path]: null });

  if (previous?.publicId) {
    deleteImage(previous.publicId).catch((err) =>
      console.error("Cloudinary delete failed:", err.message),
    );
  }
  return updated;
};

// Ang makikita ng publiko: walang publicId o ibang internal na detalye
export const toPublicSettings = (s) => ({
  deliveryFee: s.deliveryFee,
  freeDeliveryMin: s.freeDeliveryMin ?? null,
  gcash: {
    name: s.gcash?.name ?? "",
    number: s.gcash?.number ?? "",
    qrUrl: s.gcash?.qr?.url ?? null,
  },
  store: s.store ?? {},
  hero: {
    title: s.hero?.title ?? "",
    subtitle: s.hero?.subtitle ?? "",
    imageUrl: s.hero?.image?.url ?? null,
  },
  announcement: s.announcement ?? "",
});
