export interface RoomTokenClaims {
  chatId: string;
  userId: string;
  /** Expiry as a Unix timestamp in seconds. */
  exp: number;
}

export function signRoomToken(chatId: string, userId: string): string;
export function verifyRoomToken(token: unknown): RoomTokenClaims | null;
