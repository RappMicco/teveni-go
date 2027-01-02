import * as authService from "../services/auth.service.js";

export const login = async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.cookie(authService.AUTH_COOKIE, token, authService.cookieOptions());
  res.json({ data: user });
};

export const logout = (req, res) => {
  res.clearCookie(authService.AUTH_COOKIE, authService.cookieOptions());
  res.status(204).end();
};

export const me = (req, res) => {
  res.json({ data: req.user });
};

export const changePassword = async (req, res) => {
  const token = await authService.changePassword(req.user.id, req.body);
  res.cookie(authService.AUTH_COOKIE, token, authService.cookieOptions());
  res.status(204).end();
};
