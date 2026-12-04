import { gql } from 'graphql-tag'

export default gql`
  type VisitorEventCount {
    name: String!
    count: Int!
    lastTriggered: DateTime
  }

  type VisitorRecentEvent {
    name: String!
    domain: String
    url: String
    label: String
    value: Float
    created: DateTime
  }

  type Visitor {
    id: ID!
    visitorKey: String!
    googleClientId: String
    gclid: String
    gbraid: String
    wbraid: String
    customGoogleId: String
    gtmIds: [String!]!
    gtagIds: [String!]!
    gaSessionId: String
    fbp: String
    fbc: String
    fbclid: String
    adId: String
    adsetId: String
    shirubeId: String
    domains: [String!]!
    totalViews: Int!
    totalEvents: Int!
    eventCounts: [VisitorEventCount!]!
    recentEvents: [VisitorRecentEvent!]!
    browserName: String
    osName: String
    deviceName: String
    lastUrl: String
    firstSeen: DateTime!
    lastSeen: DateTime!
  }

  type VisitorTopEvent {
    name: String!
    totalCount: Int!
    uniqueVisitors: Int!
  }

  type VisitorSummary {
    totalVisitors: Int!
    withGoogleClientId: Int!
    withGclid: Int!
    withMetaId: Int!
    totalEvents: Int!
    topEvents: [VisitorTopEvent!]!
  }

  input TrackVisitorInput {
    siteLocation: String!
    siteReferrer: String
    siteLanguage: String
    source: String
    googleClientId: String
    gclid: String
    gbraid: String
    wbraid: String
    customGoogleId: String
    gtmIds: [String!]
    gtagIds: [String!]
    gaSessionId: String
    fbp: String
    fbc: String
    fbclid: String
    adId: String
    adsetId: String
    shirubeId: String
    isPageview: Boolean
    eventName: String
    eventLabel: String
    eventValue: Float
    screenWidth: Int
    screenHeight: Int
    screenColorDepth: Int
    deviceName: String
    deviceManufacturer: String
    osName: String
    osVersion: String
    browserName: String
    browserVersion: String
    browserWidth: Int
    browserHeight: Int
  }

  type TrackVisitorPayload {
    success: Boolean
    recordId: ID
    domainId: ID
    visitor: Visitor
  }

  type Query {
    visitors(domain: String, search: String, limit: Int): [Visitor!]!
    visitorByShirubeId(shirubeId: String!): Visitor
    visitorSummary(domain: String): VisitorSummary!
  }

  type Mutation {
    trackVisitor(input: TrackVisitorInput!): TrackVisitorPayload!
  }
`
