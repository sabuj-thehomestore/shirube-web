import mongoose from 'mongoose'
import { randomUUID as uuid } from 'node:crypto'

const eventCountSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      maxlength: 250,
    },
    count: {
      type: Number,
      required: true,
      default: 0,
    },
    lastTriggered: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false },
)

const recentEventSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      maxlength: 250,
    },
    domain: {
      type: String,
      maxlength: 250,
    },
    url: {
      type: String,
      maxlength: 1000,
    },
    label: {
      type: String,
      maxlength: 500,
    },
    value: {
      type: Number,
    },
    created: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false },
)

const schema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    default: uuid,
  },
  visitorKey: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  googleClientId: {
    type: String,
    index: true,
    maxlength: 250,
  },
  gclid: {
    type: String,
    index: true,
    maxlength: 250,
  },
  gbraid: {
    type: String,
    maxlength: 250,
  },
  wbraid: {
    type: String,
    maxlength: 250,
  },
  customGoogleId: {
    type: String,
    index: true,
    maxlength: 250,
  },
  gtmIds: {
    type: [String],
    default: [],
    index: true,
  },
  gtagIds: {
    type: [String],
    default: [],
    index: true,
  },
  gaSessionId: {
    type: String,
    maxlength: 120,
  },
  fbp: {
    type: String,
    index: true,
    maxlength: 250,
  },
  fbc: {
    type: String,
    index: true,
    maxlength: 350,
  },
  fbclid: {
    type: String,
    index: true,
    maxlength: 350,
  },
  adId: {
    type: String,
    index: true,
    maxlength: 250,
  },
  adsetId: {
    type: String,
    index: true,
    maxlength: 250,
  },
  shirubeId: {
    type: String,
    index: true,
    maxlength: 250,
  },
  domains: {
    type: [String],
    default: [],
  },
  totalViews: {
    type: Number,
    required: true,
    default: 0,
  },
  totalEvents: {
    type: Number,
    required: true,
    default: 0,
  },
  eventCounts: {
    type: [eventCountSchema],
    default: [],
  },
  recentEvents: {
    type: [recentEventSchema],
    default: [],
  },
  browserName: {
    type: String,
    maxlength: 200,
  },
  osName: {
    type: String,
    maxlength: 200,
  },
  deviceName: {
    type: String,
    maxlength: 200,
  },
  lastUrl: {
    type: String,
    maxlength: 1000,
  },
  firstSeen: {
    type: Date,
    required: true,
    default: Date.now,
  },
  lastSeen: {
    type: Date,
    required: true,
    index: true,
    default: Date.now,
  },
})

export default mongoose.model('Visitor', schema)
