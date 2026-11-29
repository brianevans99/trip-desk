import {Args, Mutation, Query, ResolveField, Parent, Resolver, Context, ID} from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Itinerary, ItineraryFlight, ItineraryItem } from '../models/itinerary.model';
import { AddFlightToItineraryInput, AddItemInput, CreateItineraryInput } from '../inputs/itinerary.inputs';
import type { Loaders } from "../loaders/loaders";
import { toItineraryFlight } from '../loaders/loaders';
import {formatDateOnly, parseDateOnly} from "../utils/dates";
import {GraphQLError} from "graphql";

function requireUser(userId: string | null) {
  if (!userId) throw new UnauthorizedException('Sign in to manage itineraries');
  return userId;
}

async function requireOwnedItinerary(
  prisma: PrismaService,
  itineraryId: string,
  userId: string | null,
) {
  const owned = await prisma.itinerary.findFirst({
    where: { id: itineraryId, ownerId: requireUser(userId) },
  });
  if (!owned) throw new UnauthorizedException();
  return owned;
}

function assertFlightSnapshot(input: AddFlightToItineraryInput) {
  if (!input.segments.length) {
    throw new GraphQLError('A flight must have at least one segment', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }
  for (const s of input.segments) {
    const fields = [s.from, s.to, s.departsAt, s.arrivesAt, s.carrier, s.flightNumber];
    if (fields.some((v) => !v.trim())) {
      throw new GraphQLError(
        'Each segment needs from, to, departsAt, arrivesAt, carrier, and flightNumber',
        { extensions: { code: 'BAD_USER_INPUT' } },
      );
    }
  }
  if (!input.priceAmount.trim() || !input.priceCurrency.trim()) {
    throw new GraphQLError('priceAmount and priceCurrency are required', {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }
}

@Resolver(() => Itinerary)
export class ItinerariesResolver {
  constructor(private readonly prisma: PrismaService) {}

  @Query(() => [Itinerary])
  itineraries(@Context('userId') userId: string | null) {
    return this.prisma.itinerary.findMany({
      where: { ownerId: requireUser(userId) },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Mutation(() => Itinerary)
  createItinerary(@Args('input') input: CreateItineraryInput, @Context('userId') userId: string | null) {
    const ownerId = requireUser(userId);
    const startDate = parseDateOnly(input.startDate, 'startDate');
    const endDate = parseDateOnly(input.endDate, 'endDate');
    if (startDate && endDate && endDate < startDate) {
      throw new GraphQLError('endDate must be on or after startDate', { extensions: { code: 'BAD_USER_INPUT' } });
    }
    return this.prisma.itinerary.create({
      data: { name: input.name, startDate, endDate, ownerId },
    });
  }

  @Mutation(() => Boolean)
  async deleteItinerary(
    @Args('id', { type: () => ID }) itineraryId: string,
    @Context('userId') userId: string | null,
  ): Promise<boolean> {
    await requireOwnedItinerary(this.prisma, itineraryId, userId);
    await this.prisma.itinerary.delete({ where: { id: itineraryId } });
    return true;
  }

  @ResolveField(() => String, { nullable: true })
  startDate(@Parent() it: { startDate: Date | null }) {
    return formatDateOnly(it.startDate);
  }

  @ResolveField(() => String, { nullable: true })
  endDate(@Parent() it: { endDate: Date | null }) {
    return formatDateOnly(it.endDate);
  }

  @Mutation(() => ItineraryItem)
  async addItineraryItem(@Args('input') input: AddItemInput, @Context('userId') userId: string | null) {
    await requireOwnedItinerary(this.prisma, input.itineraryId, userId);
    const position = await this.prisma.itineraryItem.count({
      where: { itineraryId: input.itineraryId },
    });
    return this.prisma.itineraryItem.create({ data: { ...input, position } });
  }

  @Mutation(() => ItineraryFlight)
  async addFlightToItinerary(
    @Args('input') input: AddFlightToItineraryInput,
    @Context('userId') userId: string | null,
  ): Promise<ItineraryFlight> {
    await requireOwnedItinerary(this.prisma, input.itineraryId, userId);
    assertFlightSnapshot(input);
    const row = await this.prisma.itineraryFlight.create({
      data: {
        itineraryId: input.itineraryId,
        offerId: input.offerId,
        priceAmount: input.priceAmount,
        priceCurrency: input.priceCurrency,
        isSample: input.isSample,
        stops: input.segments.length - 1,
        segments: input.segments.map((s) => ({
          from: s.from,
          to: s.to,
          departsAt: s.departsAt,
          arrivesAt: s.arrivesAt,
          carrier: s.carrier,
          flightNumber: s.flightNumber,
        })),
      },
    });
    return toItineraryFlight(row);
  }

  // Batched per request by DataLoader.
  @ResolveField(() => [ItineraryItem])
  items(@Parent() itinerary: Itinerary, @Context('loaders') loaders: Loaders) {
    return loaders.itemsByItinerary.load(itinerary.id);
  }

  @ResolveField(() => [ItineraryFlight])
  flights(@Parent() itinerary: Itinerary, @Context('loaders') loaders: Loaders) {
    return loaders.flightsByItinerary.load(itinerary.id);
  }

  @Mutation(() => Boolean)
  async removeItineraryItem(@Args('id', { type: () => ID }) id: string, @Context('userId') userId: string | null) {
    const item = await this.prisma.itineraryItem.findFirst({
      where: { id, itinerary: { ownerId: requireUser(userId) } },
    });
    if (!item) return false; // not found, or not yours; the caller can't tell which

    await this.prisma.$transaction([
      this.prisma.itineraryItem.delete({ where: { id } }),
      // Close the gap so positions stay 0, 1, 2…
      this.prisma.itineraryItem.updateMany({
        where: { itineraryId: item.itineraryId, position: { gt: item.position } },
        data: { position: { decrement: 1 } },
      }),
    ]);
    return true;
  }

  @Mutation(() => Boolean)
  async removeItineraryFlight(
    @Args('id', { type: () => ID }) id: string,
    @Context('userId') userId: string | null,
  ): Promise<boolean> {
    const flight = await this.prisma.itineraryFlight.findFirst({
      where: { id, itinerary: { ownerId: requireUser(userId) } },
    });
    if (!flight) return false; // not found, or not yours; the caller can't tell which
    await this.prisma.itineraryFlight.delete({ where: { id } });
    return true;
  }
}
