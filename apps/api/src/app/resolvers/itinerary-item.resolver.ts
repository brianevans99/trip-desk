import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { ItineraryItem } from '../models/itinerary.model';
import { Destination } from '../models/destination.model';
import { findFeaturedById } from '../data/destinations';
import { GeoapifyService } from '../providers/geoapify.service';

@Resolver(() => ItineraryItem)
export class ItineraryItemResolver {
  constructor(private readonly geoapifyService: GeoapifyService) {}

  @ResolveField(() => Destination, { nullable: true })
  async destination(@Parent() item: ItineraryItem): Promise<Destination | null> {
    return (
      findFeaturedById(item.destinationId) ??
      this.geoapifyService.getCityByPlaceId(item.destinationId)
    );
  }
}
