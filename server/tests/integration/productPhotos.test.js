import "../helpers/db.js";
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../../src/services/upload.service.js", () => ({
  uploadImage: vi.fn(async () => ({
    url: "https://example.com/photo.webp",
    publicId: `teveni-go/products/${Math.random().toString(36).slice(2)}`,
  })),
  deleteImage: vi.fn(async () => ({ result: "ok" })),
}));

import app from "../../src/app.js";
import { uploadImage, deleteImage } from "../../src/services/upload.service.js";
import { createProduct } from "../helpers/factories.js";
import { loginAs } from "../helpers/auth.js";
import { ROLES } from "../../src/constants/roles.js";

const fakeImage = (name = "photo.jpg", type = "image/jpeg", size = 1024) => ({
  buffer: Buffer.alloc(size),
  options: { filename: name, contentType: type },
});

const attach = (req, ...images) =>
  images.reduce((r, img) => r.attach("photos", img.buffer, img.options), req);

beforeEach(() => {
  vi.clearAllMocks();
  deleteImage.mockResolvedValueOnce(undefined);
});

describe("POST /api/admin/products/:id/photos", () => {
  it("requires login", async () => {
    const product = await createProduct();
    const res = await attach(
      request(app).post(`/api/admin/products/${product._id}/photos`),
      fakeImage(),
    );
    expect(res.status).toBe(401);
  });

  it("uploads photos and save their url and publicId", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    const res = await attach(
      agent.post(`/api/admin/products/${product._id}/photos`),
      fakeImage("a.jpg"),
      fakeImage("b.png", "image/png"),
    );

    expect(res.status).toBe(201);
    expect(res.body.data.photos).toHaveLength(2);
    expect(res.body.data.photos[0]).toHaveProperty("publicId");
    expect(uploadImage).toHaveBeenCalledTimes(2);
  });

  it("rejects files that are not images", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    const res = await attach(
      agent.post(`/api/admin/products/${product._id}/photos`),
      fakeImage("menu.pdf", "application/pdf"),
    );

    expect(res.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it("rejects photos larger than 5 MB", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    const res = await attach(
      agent.post(`/api/admin/products/${product._id}/photos`),
      fakeImage("big.jpg", "image/jpeg", 5 * 1024 * 1024 + 1),
    );

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/5 MB/);
  });

  it("limits a product to 5 photos in total", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const photos = Array.from({ length: 4 }, (_, i) => ({
      url: `https://x/${i}`,
      publicId: `p${i}`,
    }));

    const product = await createProduct({ photos });

    const res = await attach(
      agent.post(`/api/admin/products/${product._id}/photos`),
      fakeImage("a.jpg"),
      fakeImage("b.jpg"),
    );

    expect(res.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it("cleans up uploaded photos when one upload fails", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct();

    uploadImage
      .mockResolvedValueOnce({ url: "https://x/ok", publicId: "ok-photo" })
      .mockRejectedValueOnce(new Error("Cloudinary is down."));

    const res = await attach(
      agent.post(`/api/admin/products/${product._id}/photos`),
      fakeImage("a.jpg"),
      fakeImage("b.jpg"),
    );

    expect(res.status).toBe(502);
    expect(deleteImage).toHaveBeenCalledWith("ok-photo");
  });
});

describe("DELETE /api/admin/products/:id/photos/:photoId", () => {
  it("removes the photo from the product and from Cloudinary", async () => {
    const { agent } = await loginAs(ROLES.ADMIN);
    const product = await createProduct({ photos: [{ url: "https://x/1", publicId: "photo-1" }] });
    const photoId = product.photos[0]._id;

    const res = await agent.delete(`/api/admin/products/${product._id}/photos/${photoId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.photos).toHaveLength(0);
    expect(deleteImage).toHaveBeenCalledWith("photo-1");
  });
});
