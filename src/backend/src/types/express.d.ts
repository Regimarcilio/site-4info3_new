import 'express';

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
      userProfile?: {
        userId: string;
        perfil: string;
        username: string;
      };
      tenantSchema?: string;
    }
  }
}
export {};
