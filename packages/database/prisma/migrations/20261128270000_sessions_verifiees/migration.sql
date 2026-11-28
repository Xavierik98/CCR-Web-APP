-- AlterTable
ALTER TABLE "User" ADD COLUMN     "verifiedSessions" TEXT[] DEFAULT ARRAY[]::TEXT[];

