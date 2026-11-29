import DataLoader from 'dataloader';
import { PrismaService } from '../prisma/prisma.service';
import { ItineraryFlight } from '../models/itinerary.model';
import { FlightSegment } from '../models/flight-offer.model';

export function toItineraryFlight(row: {
  id: string;
  offerId: string | null;
  priceAmount: string;
  priceCurrency: string;
  stops: number;
  isSample: boolean;
  segments: unknown;
  createdAt: Date;
}): ItineraryFlight {
  return {
    id: row.id,
    offerId: row.offerId,
    price: { amount: row.priceAmount, currency: row.priceCurrency },
    stops: row.stops,
    isSample: row.isSample,
    segments: row.segments as FlightSegment[],
    createdAt: row.createdAt,
  };
}

function firstDepartsAt(segments: unknown): string {
  const list = segments as { departsAt?: string }[] | null;
  return list?.[0]?.departsAt ?? '';
}

export function createLoaders(prisma: PrismaService) {
  return {
    itemsByItinerary: new DataLoader(async (itineraryIds: readonly string[]) => {
      console.log(`[query] items for ${itineraryIds.length} itineraries (batched)`);
      const items = await prisma.itineraryItem.findMany({
        where: { itineraryId: { in: [...itineraryIds] } },
        orderBy: { position: 'asc' },
      });
      // DataLoader needs results in the same order as the ids it was given.
      return itineraryIds.map((id) => items.filter((i) => i.itineraryId === id));
    }),
    flightsByItinerary: new DataLoader(async (itineraryIds: readonly string[]) => {
      console.log(`[query] flights for ${itineraryIds.length} itineraries (batched)`);
      const flights = await prisma.itineraryFlight.findMany({
        where: { itineraryId: { in: [...itineraryIds] } },
        orderBy: { createdAt: 'asc' },
      });
      const sorted = [...flights].sort((a, b) => {
        const byDepart = firstDepartsAt(a.segments).localeCompare(
          firstDepartsAt(b.segments),
        );
        if (byDepart !== 0) return byDepart;
        return a.createdAt.getTime() - b.createdAt.getTime();
      });
      return itineraryIds.map((id) =>
        sorted.filter((f) => f.itineraryId === id).map(toItineraryFlight),
      );
    }),
  };
}

export type Loaders = ReturnType<typeof createLoaders>;
