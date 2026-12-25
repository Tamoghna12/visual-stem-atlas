import {
  getMcpDiscoveryDocument,
  handleMcpMessage,
  type JsonRpcResponse,
} from '../src/harness/mcpServer.ts';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
  'Cache-Control': 'no-store',
  Vary: 'Accept',
};

function getOrigin(request: Request): string {
  try {
    return new URL(request.url).origin;
  } catch {
    return 'https://visual-stem-atlas.vercel.app';
  }
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request): Promise<Response> {
  const accept = (request.headers.get('accept') ?? '').toLowerCase();
  // Stateless Streamable HTTP server: reject pure SSE stream requests cleanly per MCP spec
  if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
    return new Response(
      JSON.stringify({
        error: 'This stateless MCP endpoint does not open server-initiated SSE streams. Send JSON-RPC requests via POST.',
      }),
      {
        status: 405,
        headers: {
          ...CORS_HEADERS,
          Allow: 'GET, POST, DELETE, OPTIONS',
          'Content-Type': 'application/json; charset=utf-8',
        },
      },
    );
  }

  return new Response(JSON.stringify(getMcpDiscoveryDocument(getOrigin(request)), null, 2), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  const origin = getOrigin(request);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const parseError: JsonRpcResponse = {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error: request body must be valid JSON.' },
    };
    return new Response(JSON.stringify(parseError), {
      status: 400,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
  }

  if (Array.isArray(body)) {
    if (body.length === 0) {
      const invalidReq: JsonRpcResponse = {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request: batch array must not be empty.' },
      };
      return new Response(JSON.stringify(invalidReq), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
    const results = await Promise.all(body.map((item) => handleMcpMessage(item, origin)));
    const responses = results.filter((r): r is JsonRpcResponse => r !== null);
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return new Response(JSON.stringify(responses), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const result = await handleMcpMessage(body, origin);
  if (result === null) {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function DELETE(): Promise<Response> {
  return new Response(JSON.stringify({ ok: true, stateless: true }), {
    status: 200,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}
