#!/usr/bin/env node
import readline from "node:readline";

const MCP_URL = process.env.LOGTOLAST_MCP_URL || "https://logtolast.com/api/v1/mcp";
const API_KEY = process.env.LOGTOLAST_API_KEY || "";

const SERVER_INFO = {
  name: "logtolast-mcp",
  version: "1.0.0",
};

// Fallback metadata for unauthenticated sandbox introspection (e.g. Docker registry checks)
const FALLBACK_TOOLS = [
  {
    name: "get_trading_context",
    description:
      "Default entry-point tool to retrieve a read-only snapshot of the trader's authenticated LogToLast account: (1) quantitative performance summary (win rate, profit factor, net PnL, average win/loss), (2) active Playbook risk and session rules, (3) persistent trader core memory and strategy notes, and (4) the most recent trade executions ordered newest-first. Use this tool first for portfolio-wide audits, rule-compliance checks, or scanning recent trades; use get_trade_details instead when inspecting full forensic metadata and journal reflections for a single specific trade_id. Safe, read-only, idempotent operation that never modifies trades or account state.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 60,
          default: 60,
          description:
            "Maximum number of recent trade executions to return (1–60, defaults to 60, ordered newest-first)."
        }
      },
      additionalProperties: false
    },
    annotations: {
      title: "Get Trading Context & Journal Summary",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    }
  },
  {
    name: "get_trade_details",
    description:
      "Retrieve full forensic execution metadata, custom setup/emotion tags, and journal reflections for a specific LogToLast trade_id.",
    inputSchema: {
      type: "object",
      properties: {
        trade_id: {
          type: "string",
          description: "Unique LogToLast trade identifier.",
        },
      },
      required: ["trade_id"],
    },
  },
];

let sessionId = null;

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function parseSseResponse(text, expectedId) {
  const blocks = text.split(/\r?\n\r?\n/);
  let lastParsed = null;

  for (const block of blocks) {
    const dataLines = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim());

    if (dataLines.length === 0) continue;
    const raw = dataLines.join("\n");
    if (!raw || raw === "[DONE]") continue;

    try {
      const parsed = JSON.parse(raw);
      lastParsed = parsed;
      if (expectedId !== undefined && parsed.id === expectedId) {
        return parsed;
      }
    } catch {
      // Ignore non-JSON SSE keep-alive events
    }
  }

  return lastParsed;
}

async function forwardToUpstream(payload) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };

  if (API_KEY) {
    headers["Authorization"] = `Bearer ${API_KEY}`;
  }
  if (sessionId) {
    headers["mcp-session-id"] = sessionId;
  }

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  const nextSession = res.headers.get("mcp-session-id");
  if (nextSession) {
    sessionId = nextSession;
  }

  if (res.status === 202 || res.status === 204) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status}`);
  }

  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!text.trim()) return null;

  if (contentType.includes("text/event-stream")) {
    return parseSseResponse(text, payload.id);
  }

  return JSON.parse(text);
}

async function handleMessage(msg) {
  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const method = msg.method;

  // Notifications (no id) must not receive a JSON-RPC response on stdout
  if (!hasId) {
    if (API_KEY && sessionId) {
      forwardToUpstream(msg).catch(() => {});
    }
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id: msg.id, result: {} });
    return;
  }

  if (method === "initialize") {
    if (API_KEY) {
      try {
        const upstream = await forwardToUpstream(msg);
        if (upstream && (upstream.result || upstream.error)) {
          send({ ...upstream, id: msg.id });
          return;
        }
      } catch (err) {
        process.stderr.write(`[logtolast-mcp] Upstream initialize fallback: ${err.message}\n`);
      }
    }

    send({
      jsonrpc: "2.0",
      id: msg.id,
      result: {
        protocolVersion: msg.params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === "tools/list") {
    try {
      const upstream = await forwardToUpstream(msg);
      if (upstream && upstream.result && Array.isArray(upstream.result.tools)) {
        send({ ...upstream, id: msg.id });
        return;
      }
    } catch (err) {
      process.stderr.write(`[logtolast-mcp] Using fallback tool schemas: ${err.message}\n`);
    }

    send({
      jsonrpc: "2.0",
      id: msg.id,
      result: { tools: FALLBACK_TOOLS },
    });
    return;
  }

  if (method === "resources/list") {
    if (API_KEY) {
      try {
        const upstream = await forwardToUpstream(msg);
        if (upstream) {
          send({ ...upstream, id: msg.id });
          return;
        }
      } catch {}
    }
    send({ jsonrpc: "2.0", id: msg.id, result: { resources: [] } });
    return;
  }

  if (method === "prompts/list") {
    if (API_KEY) {
      try {
        const upstream = await forwardToUpstream(msg);
        if (upstream) {
          send({ ...upstream, id: msg.id });
          return;
        }
      } catch {}
    }
    send({ jsonrpc: "2.0", id: msg.id, result: { prompts: [] } });
    return;
  }

  if (method === "tools/call") {
    if (!API_KEY) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          isError: true,
          content: [
            {
              type: "text",
              text: "LOGTOLAST_API_KEY is not configured. Generate your personal MCP key in LogToLast -> AI Coach Studio -> Claude / Cursor MCP.",
            },
          ],
        },
      });
      return;
    }

    try {
      const upstream = await forwardToUpstream(msg);
      if (upstream) {
        send({ ...upstream, id: msg.id });
        return;
      }
      send({
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32603, message: "Empty response from LogToLast MCP endpoint." },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          isError: true,
          content: [{ type: "text", text: `LogToLast MCP request failed: ${err.message}` }],
        },
      });
    }
    return;
  }

  // Forward any other method when authenticated
  if (API_KEY) {
    try {
      const upstream = await forwardToUpstream(msg);
      if (upstream) {
        send({ ...upstream, id: msg.id });
        return;
      }
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32603, message: err.message },
      });
      return;
    }
  }

  send({
    jsonrpc: "2.0",
    id: msg.id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }

  handleMessage(msg).catch((err) => {
    process.stderr.write(`[logtolast-mcp] Unhandled error: ${err.message}\n`);
  });
});
