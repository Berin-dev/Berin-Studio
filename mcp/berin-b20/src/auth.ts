import type { Request, Response, NextFunction } from 'express';
import type { AppConfig } from './config.js';

export type RequestContext = {
  walletAddress?: string;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      berin?: RequestContext;
    }
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function createAuthMiddleware(config: AppConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!config.bearerToken) {
      return res.status(503).json({ error: 'BERIN_MCP_TOKEN not configured' });
    }

    const token = extractBearer(req);
    if (!token || token !== config.bearerToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const wallet = req.headers['x-wallet-address'];
    if (typeof wallet === 'string' && /^0x[0-9a-fA-F]{40}$/.test(wallet)) {
      req.berin = { walletAddress: wallet.toLowerCase() };
    }

    next();
  };
}
