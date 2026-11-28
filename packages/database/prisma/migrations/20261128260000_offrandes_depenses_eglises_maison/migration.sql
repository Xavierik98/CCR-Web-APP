-- CreateEnum
CREATE TYPE "CollectionService" AS ENUM ('SUNDAY', 'TUESDAY', 'FRIDAY', 'OTHER');

-- CreateTable
CREATE TABLE "ServiceCollection" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "service" "CollectionService" NOT NULL,
    "label" TEXT,
    "offering" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "tithe" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "other" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "countedBy" TEXT,
    "note" TEXT,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServiceCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "spentAt" TIMESTAMP(3) NOT NULL,
    "label" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "paidTo" TEXT,
    "receiptUrl" TEXT,
    "departmentId" TEXT,
    "needId" TEXT,
    "note" TEXT,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HouseChurch" (
    "id" TEXT NOT NULL,
    "neighborhood" TEXT NOT NULL,
    "leaderId" TEXT,
    "toVerify" BOOLEAN NOT NULL DEFAULT false,
    "meetingInfo" TEXT,
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HouseChurch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceCollection_date_idx" ON "ServiceCollection"("date");

-- CreateIndex
CREATE INDEX "Expense_spentAt_idx" ON "Expense"("spentAt");

-- CreateIndex
CREATE UNIQUE INDEX "HouseChurch_neighborhood_key" ON "HouseChurch"("neighborhood");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_needId_fkey" FOREIGN KEY ("needId") REFERENCES "NeedsStatement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseChurch" ADD CONSTRAINT "HouseChurch_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ServiceCollection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Expense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HouseChurch" ENABLE ROW LEVEL SECURITY;
