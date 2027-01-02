import * as userService from "../../services/admin/user.service.js";

export const list = async (req, res) => {
  const users = await userService.listUsers();
  res.json({ data: users });
};

export const create = async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ data: user });
};

export const update = async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, { actorId: req.user.id });
  res.json({ data: user });
};

export const resetPassword = async (req, res) => {
  await userService.resetPassword(req.params.id, req.body.password);
  res.status(204).end();
};
