import * as settingsService from "../services/settings.service.js";

export const getPublicSettings = async (req, res) => {
  const settings = await settingsService.getSettings();
  res.json({ data: settingsService.toPublicSettings(settings) });
};

export const getSettings = async (req, res) => {
  const settings = await settingsService.getSettings();
  res.json({ data: settings });
};

export const updateSettings = async (req, res) => {
  const settings = await settingsService.updateSettings(req.body);
  res.json({ data: settings });
};

export const setImage = async (req, res) => {
  const settings = await settingsService.setImage(req.params.name, req.file);
  res.json({ data: settings });
};

export const removeImage = async (req, res) => {
  const settings = await settingsService.removeImage(req.params.name);
  res.json({ data: settings });
};
