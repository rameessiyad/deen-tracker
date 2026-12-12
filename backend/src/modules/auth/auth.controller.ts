import type { Request, Response } from "express";
import { ok } from "../../utils/response.js";
import * as auth from "./auth.service.js";

type B<T> = Request<object, unknown, T>;

export const register = async (req: B<Parameters<typeof auth.register>[0]>, res: Response) => ok(res, await auth.register(req.body), 201);
export const login = async (req: B<Parameters<typeof auth.login>[0]>, res: Response) => ok(res, await auth.login(req.body));
export const google = async (req: B<{ idToken: string; language?: string }>, res: Response) =>
  ok(res, await auth.googleLogin(req.body.idToken, req.body.language));
export const refresh = async (req: B<{ refreshToken: string }>, res: Response) => ok(res, await auth.refresh(req.body.refreshToken));
export const logout = async (req: B<{ refreshToken: string }>, res: Response) => {
  await auth.logout(req.body.refreshToken);
  ok(res, { loggedOut: true });
};
export const forgotPassword = async (req: B<{ email: string }>, res: Response) => ok(res, await auth.forgotPassword(req.body.email));
export const resetPassword = async (req: B<{ token: string; newPassword: string }>, res: Response) =>
  ok(res, await auth.resetPassword(req.body.token, req.body.newPassword));
