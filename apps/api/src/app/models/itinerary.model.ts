import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Money } from './money.model';
import { FlightSegment } from './flight-offer.model';

@ObjectType()
export class ItineraryItem {
  @Field(() => ID) id!: string;
  @Field() destinationId!: string;
  @Field({ nullable: true }) placeId?: string;
  @Field({ nullable: true }) note?: string;
  @Field(() => Int) position!: number;
}

@ObjectType({
  description:
    'A snapshot of a flight offer saved to an itinerary. Duffel offer ids expire, so price and segments are stored here rather than looked up later.',
})
export class ItineraryFlight {
  @Field(() => ID) id!: string;
  @Field(() => String, { nullable: true }) offerId?: string | null;
  @Field(() => Money) price!: Money;
  @Field(() => [FlightSegment]) segments!: FlightSegment[];
  @Field(() => Int) stops!: number;
  @Field() isSample!: boolean;
  @Field() createdAt!: Date;
}

@ObjectType()
export class Itinerary {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field(() => String, { nullable: true }) startDate?: string | null;
  @Field(() => String, { nullable: true }) endDate?: string | null;
  @Field() createdAt!: Date;
  @Field(() => [ItineraryItem]) items!: ItineraryItem[];
  @Field(() => [ItineraryFlight]) flights!: ItineraryFlight[];
}
