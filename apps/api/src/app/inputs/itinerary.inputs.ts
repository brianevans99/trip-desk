import { Field, ID, InputType } from '@nestjs/graphql';

@InputType()
export class CreateItineraryInput {
  @Field() name!: string;
  @Field(() => String, { nullable: true }) startDate?: string | null;
  @Field(() => String, { nullable: true }) endDate?: string | null;
}

@InputType()
export class AddItemInput {
  @Field(() => ID) itineraryId!: string;
  @Field() destinationId!: string;
  @Field({ nullable: true }) placeId?: string;
  @Field({ nullable: true }) note?: string;
}

@InputType()
export class FlightSegmentInput {
  @Field() from!: string;
  @Field() to!: string;
  @Field() departsAt!: string;
  @Field() arrivesAt!: string;
  @Field() carrier!: string;
  @Field() flightNumber!: string;
}

@InputType()
export class AddFlightToItineraryInput {
  @Field(() => ID) itineraryId!: string;
  @Field({ nullable: true }) offerId?: string;
  @Field() priceAmount!: string;
  @Field() priceCurrency!: string;
  @Field() isSample!: boolean;
  @Field(() => [FlightSegmentInput]) segments!: FlightSegmentInput[];
}
