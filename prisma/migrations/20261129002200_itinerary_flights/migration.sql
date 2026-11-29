-- CreateTable
CREATE TABLE "ItineraryFlight" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "offerId" TEXT,
    "priceAmount" TEXT NOT NULL,
    "priceCurrency" TEXT NOT NULL,
    "stops" INTEGER NOT NULL,
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "segments" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ItineraryFlight_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ItineraryFlight_itineraryId_idx" ON "ItineraryFlight"("itineraryId");

-- AddForeignKey
ALTER TABLE "ItineraryFlight" ADD CONSTRAINT "ItineraryFlight_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;
