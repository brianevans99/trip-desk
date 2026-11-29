/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  mutation AddFlightToItinerary($input: AddFlightToItineraryInput!) {\n    addFlightToItinerary(input: $input) { id stops }\n  }\n": typeof types.AddFlightToItineraryDocument,
    "\n  query Me { me { id login avatarUrl } }\n": typeof types.MeDocument,
    "\n  query Destination($id: ID!) {\n    destination(id: $id) {\n      id name country airportCode summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n      places { id name category address }\n    }\n  }\n": typeof types.DestinationDocument,
    "\n  query Destinations {\n    destinations {\n      id name country summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n    }\n  }\n": typeof types.DestinationsDocument,
    "\n  query SearchDestinations($query: String!) {\n    searchDestinations(query: $query) {\n      id name country\n    }\n  }\n": typeof types.SearchDestinationsDocument,
    "\n  query FlightOffers($origin: String!, $destination: String!, $date: String!) {\n    flightOffers(origin: $origin, destination: $destination, date: $date) {\n      id stops isSample\n      price { amount currency }\n      segments { from to departsAt arrivesAt carrier flightNumber }\n    }\n  }\n": typeof types.FlightOffersDocument,
    "\n  query FlightItineraryOptions {\n    itineraries { id name }\n  }\n": typeof types.FlightItineraryOptionsDocument,
    "\n  query Itineraries {\n    itineraries {\n      id\n      name\n      startDate\n      endDate\n      createdAt\n      items {\n        id\n        position\n        note\n        destination {\n          id\n          name\n          country\n          photos {\n            url\n            alt\n          }\n        }\n      }\n      flights {\n        id\n        stops\n        isSample\n        price { amount currency }\n        segments { from to departsAt arrivesAt carrier flightNumber }\n      }\n    }\n  }\n": typeof types.ItinerariesDocument,
    "\n  mutation CreateItinerary($input: CreateItineraryInput!) {\n    createItinerary(input: $input) { id name startDate endDate }\n  }\n": typeof types.CreateItineraryDocument,
    "\n  mutation RemoveItineraryItem($id: ID!) {\n    removeItineraryItem(id: $id)\n  }\n": typeof types.RemoveItineraryItemDocument,
    "\n  mutation RemoveItineraryFlight($id: ID!) {\n    removeItineraryFlight(id: $id)\n  }\n": typeof types.RemoveItineraryFlightDocument,
    "\n  mutation DeleteItinerary($id: ID!) {\n    deleteItinerary(id: $id)\n  }\n": typeof types.DeleteItineraryDocument,
    "\n  query ItineraryOptions {\n    itineraries { id name }\n  }\n": typeof types.ItineraryOptionsDocument,
    "\n  mutation AddItineraryItem($input: AddItemInput!) {\n    addItineraryItem(input: $input) { id position }\n  }\n": typeof types.AddItineraryItemDocument,
};
const documents: Documents = {
    "\n  mutation AddFlightToItinerary($input: AddFlightToItineraryInput!) {\n    addFlightToItinerary(input: $input) { id stops }\n  }\n": types.AddFlightToItineraryDocument,
    "\n  query Me { me { id login avatarUrl } }\n": types.MeDocument,
    "\n  query Destination($id: ID!) {\n    destination(id: $id) {\n      id name country airportCode summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n      places { id name category address }\n    }\n  }\n": types.DestinationDocument,
    "\n  query Destinations {\n    destinations {\n      id name country summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n    }\n  }\n": types.DestinationsDocument,
    "\n  query SearchDestinations($query: String!) {\n    searchDestinations(query: $query) {\n      id name country\n    }\n  }\n": types.SearchDestinationsDocument,
    "\n  query FlightOffers($origin: String!, $destination: String!, $date: String!) {\n    flightOffers(origin: $origin, destination: $destination, date: $date) {\n      id stops isSample\n      price { amount currency }\n      segments { from to departsAt arrivesAt carrier flightNumber }\n    }\n  }\n": types.FlightOffersDocument,
    "\n  query FlightItineraryOptions {\n    itineraries { id name }\n  }\n": types.FlightItineraryOptionsDocument,
    "\n  query Itineraries {\n    itineraries {\n      id\n      name\n      startDate\n      endDate\n      createdAt\n      items {\n        id\n        position\n        note\n        destination {\n          id\n          name\n          country\n          photos {\n            url\n            alt\n          }\n        }\n      }\n      flights {\n        id\n        stops\n        isSample\n        price { amount currency }\n        segments { from to departsAt arrivesAt carrier flightNumber }\n      }\n    }\n  }\n": types.ItinerariesDocument,
    "\n  mutation CreateItinerary($input: CreateItineraryInput!) {\n    createItinerary(input: $input) { id name startDate endDate }\n  }\n": types.CreateItineraryDocument,
    "\n  mutation RemoveItineraryItem($id: ID!) {\n    removeItineraryItem(id: $id)\n  }\n": types.RemoveItineraryItemDocument,
    "\n  mutation RemoveItineraryFlight($id: ID!) {\n    removeItineraryFlight(id: $id)\n  }\n": types.RemoveItineraryFlightDocument,
    "\n  mutation DeleteItinerary($id: ID!) {\n    deleteItinerary(id: $id)\n  }\n": types.DeleteItineraryDocument,
    "\n  query ItineraryOptions {\n    itineraries { id name }\n  }\n": types.ItineraryOptionsDocument,
    "\n  mutation AddItineraryItem($input: AddItemInput!) {\n    addItineraryItem(input: $input) { id position }\n  }\n": types.AddItineraryItemDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddFlightToItinerary($input: AddFlightToItineraryInput!) {\n    addFlightToItinerary(input: $input) { id stops }\n  }\n"): (typeof documents)["\n  mutation AddFlightToItinerary($input: AddFlightToItineraryInput!) {\n    addFlightToItinerary(input: $input) { id stops }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me { me { id login avatarUrl } }\n"): (typeof documents)["\n  query Me { me { id login avatarUrl } }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Destination($id: ID!) {\n    destination(id: $id) {\n      id name country airportCode summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n      places { id name category address }\n    }\n  }\n"): (typeof documents)["\n  query Destination($id: ID!) {\n    destination(id: $id) {\n      id name country airportCode summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n      places { id name category address }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Destinations {\n    destinations {\n      id name country summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n    }\n  }\n"): (typeof documents)["\n  query Destinations {\n    destinations {\n      id name country summary\n      summaryAttribution { source url license }\n      photos { url alt attribution { author url } }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SearchDestinations($query: String!) {\n    searchDestinations(query: $query) {\n      id name country\n    }\n  }\n"): (typeof documents)["\n  query SearchDestinations($query: String!) {\n    searchDestinations(query: $query) {\n      id name country\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FlightOffers($origin: String!, $destination: String!, $date: String!) {\n    flightOffers(origin: $origin, destination: $destination, date: $date) {\n      id stops isSample\n      price { amount currency }\n      segments { from to departsAt arrivesAt carrier flightNumber }\n    }\n  }\n"): (typeof documents)["\n  query FlightOffers($origin: String!, $destination: String!, $date: String!) {\n    flightOffers(origin: $origin, destination: $destination, date: $date) {\n      id stops isSample\n      price { amount currency }\n      segments { from to departsAt arrivesAt carrier flightNumber }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FlightItineraryOptions {\n    itineraries { id name }\n  }\n"): (typeof documents)["\n  query FlightItineraryOptions {\n    itineraries { id name }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Itineraries {\n    itineraries {\n      id\n      name\n      startDate\n      endDate\n      createdAt\n      items {\n        id\n        position\n        note\n        destination {\n          id\n          name\n          country\n          photos {\n            url\n            alt\n          }\n        }\n      }\n      flights {\n        id\n        stops\n        isSample\n        price { amount currency }\n        segments { from to departsAt arrivesAt carrier flightNumber }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Itineraries {\n    itineraries {\n      id\n      name\n      startDate\n      endDate\n      createdAt\n      items {\n        id\n        position\n        note\n        destination {\n          id\n          name\n          country\n          photos {\n            url\n            alt\n          }\n        }\n      }\n      flights {\n        id\n        stops\n        isSample\n        price { amount currency }\n        segments { from to departsAt arrivesAt carrier flightNumber }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateItinerary($input: CreateItineraryInput!) {\n    createItinerary(input: $input) { id name startDate endDate }\n  }\n"): (typeof documents)["\n  mutation CreateItinerary($input: CreateItineraryInput!) {\n    createItinerary(input: $input) { id name startDate endDate }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RemoveItineraryItem($id: ID!) {\n    removeItineraryItem(id: $id)\n  }\n"): (typeof documents)["\n  mutation RemoveItineraryItem($id: ID!) {\n    removeItineraryItem(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RemoveItineraryFlight($id: ID!) {\n    removeItineraryFlight(id: $id)\n  }\n"): (typeof documents)["\n  mutation RemoveItineraryFlight($id: ID!) {\n    removeItineraryFlight(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteItinerary($id: ID!) {\n    deleteItinerary(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteItinerary($id: ID!) {\n    deleteItinerary(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ItineraryOptions {\n    itineraries { id name }\n  }\n"): (typeof documents)["\n  query ItineraryOptions {\n    itineraries { id name }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddItineraryItem($input: AddItemInput!) {\n    addItineraryItem(input: $input) { id position }\n  }\n"): (typeof documents)["\n  mutation AddItineraryItem($input: AddItemInput!) {\n    addItineraryItem(input: $input) { id position }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;