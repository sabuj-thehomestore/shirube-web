import { HeaderMap } from '@apollo/server'
import mongoose from 'mongoose'

import * as visitors from './database/visitors.js'
import config from './utils/config.js'
import connect from './utils/connect.js'
import createApolloServer from './utils/create-apollo-server.js'
import { createServerlessContext } from './utils/create-context.js'
import findMatchingOrigin from './utils/find-matching-origin.js'
import isAuthenticated from './utils/is-authenticated.js'
import setSecurityHeaders from './utils/security-headers.js'

if (config.dbUrl == null) {
  throw new Error('MongoDB connection URI missing in environment')
}

let connectionPromise

const ensureConnected = async () => {
  if (mongoose.connection.readyState === 0) {
    connectionPromise = null
  }

  if (connectionPromise == null) {
    connectionPromise = connect(config.dbUrl).catch((error) => {
      connectionPromise = null
      throw error
    })
  }

  await connectionPromise
}

const apolloServer = createApolloServer()
await apolloServer.start()

const buildCorsHeaders = (allowedOrigin) => {
  if (allowedOrigin == null) return {}

  return {
    'access-control-allow-origin': allowedOrigin,
    'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
    'access-control-allow-headers': 'Content-Type, Authorization, Time-Zone',
    'access-control-allow-credentials': 'true',
    'access-control-max-age': '3600',
  }
}

const buildResponseHeaders = (corsHeaders) => {
  const responseHeaders = new Headers(corsHeaders)
  setSecurityHeaders(responseHeaders)
  return responseHeaders
}

/**
 * Handles incoming requests using the Web API (Request/Response).
 * Manages CORS, delegates GraphQL operations to Apollo Server, and returns a Web Response.
 * Used by both Vercel and Netlify serverless entry points.
 *
 * @param {Request} request - The incoming web request.
 * @returns {Promise<Response>} - The web response to send back.
 */
export const handler = async (request) => {
  const requestOrigin = request.headers.get('origin')
  const allowedOrigin = await findMatchingOrigin(requestOrigin, config.allowOrigin, config.autoOrigin)
  const corsHeaders = buildCorsHeaders(allowedOrigin)

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildResponseHeaders(corsHeaders),
    })
  }

  await ensureConnected()

  const url = new URL(request.url)

  if (request.method === 'GET' && url.pathname.endsWith('/attribution')) {
    const authResult = await isAuthenticated(request.headers.get('authorization'), config.ttl)
    const jsonHeaders = buildResponseHeaders(corsHeaders)

    if (authResult !== true) {
      return Response.json(
        {
          success: false,
          message: authResult?.message || 'Unauthorized',
        },
        { status: 401, headers: jsonHeaders },
      )
    }

    const shirubeId = (url.searchParams.get('shirubeId') || url.searchParams.get('shirube_id') || '').trim()
    if (!shirubeId) {
      return Response.json(
        {
          success: false,
          message: 'shirubeId query parameter is required',
        },
        { status: 400, headers: jsonHeaders },
      )
    }

    const visitor = await visitors.findByShirubeId(shirubeId)
    if (visitor == null) {
      return Response.json({ success: true, found: false, data: null }, { status: 200, headers: jsonHeaders })
    }

    return Response.json(
      {
        success: true,
        found: true,
        data: {
          shirubeId: visitor.shirubeId || visitor.visitorKey,
          fbp: visitor.fbp || null,
          fbc: visitor.fbc || null,
          fbclid: visitor.fbclid || null,
          adId: visitor.adId || null,
          adsetId: visitor.adsetId || null,
          lastUrl: visitor.lastUrl || null,
          lastSeen: visitor.lastSeen || null,
        },
      },
      { status: 200, headers: jsonHeaders },
    )
  }

  const headers = new HeaderMap()
  for (const [key, value] of request.headers) {
    headers.set(key, value)
  }

  const body = request.method === 'POST' ? await request.json() : undefined

  const result = await apolloServer.executeHTTPGraphQLRequest({
    httpGraphQLRequest: {
      method: request.method,
      headers,
      body,
      search: url.search ?? '',
    },
    context: () => createServerlessContext(request),
  })

  const responseHeaders = buildResponseHeaders(corsHeaders)

  for (const [key, value] of result.headers) {
    responseHeaders.set(key, value)
  }

  for (const [key, value] of Object.entries(corsHeaders)) {
    responseHeaders.set(key, value)
  }

  if (result.body.kind === 'complete') {
    return new Response(result.body.string, {
      status: result.status ?? 200,
      headers: responseHeaders,
    })
  }

  const stream = new ReadableStream({
    async start(controller) {
      for await (const chunk of result.body.asyncIterator) {
        controller.enqueue(new TextEncoder().encode(chunk))
      }

      controller.close()
    },
  })

  return new Response(stream, {
    status: result.status ?? 200,
    headers: responseHeaders,
  })
}
