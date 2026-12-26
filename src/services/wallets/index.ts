import type { WalletsRepository } from '../../types/wallets';
import { createMockWalletsRepository } from './mockWalletsRepository';

// Single place to switch to the API implementation once finance-api supports wallets (ADR 0004)
export const createWalletsRepository = (): WalletsRepository => createMockWalletsRepository();
