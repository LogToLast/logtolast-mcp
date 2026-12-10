[![LogToLast MCP connector](https://glama.ai/mcp/connectors/com.logtolast/log-to-last-trading-journal-ai-coaching-mcp-server/badges/score.svg)](https://glama.ai/mcp/connectors/com.logtolast/log-to-last-trading-journal-ai-coaching-mcp-server)
[![LogToLast/logtolast-mcp MCP server](https://glama.ai/mcp/servers/LogToLast/logtolast-mcp/badges/score.svg)](https://glama.ai/mcp/servers/LogToLast/logtolast-mcp)

# 🧠 LogToLast MCP Server — AI Trading Journal, Playbook & Performance Analytics

Official open-source **Model Context Protocol (MCP)** stdio server (`index.js` + `Dockerfile`) for [LogToLast](https://logtolast.com) — the unified Prop & Live Trading Operating System for **Tradovate, NinjaTrader Brokerage, and MetaTrader 5 (MT5)** traders.

Connect **Anthropic Claude Desktop**, **Cursor IDE**, **Windsurf**, or any MCP-compatible client to your live and historical trading telemetry with zero third-party npm dependencies.

- **Official Platform:** [https://logtolast.com](https://logtolast.com)
- **Platform Architecture & Features:** [https://logtolast.com/features](https://logtolast.com/features)
- **Quantitative Prop Firm Directory (26+ Firms Audited):** [https://logtolast.com/funding-hub](https://logtolast.com/funding-hub)
- **AI & LLM Grounding Manifest:** [https://logtolast.com/llms.txt](https://logtolast.com/llms.txt) | [https://logtolast.com/llms-full.txt](https://logtolast.com/llms-full.txt)

---

## 🔍 What Does the LogToLast MCP Server Do?

This repository implements a lightweight Node.js (20+) MCP stdio server that bridges local AI clients directly to your authenticated [LogToLast.com](https://logtolast.com) trading account over JSON-RPC 2.0.

Instead of manually exporting CSV files or copy-pasting trade logs into an AI chat, the MCP server exposes real-time, read-only access to your trading telemetry:

1. **Quantitative Performance Summary:** Total Trades, Win Rate %, Profit Factor, Total Net PnL (after broker commissions and swap), Average Win vs. Average Loss, and master account scope.
2. **Active Trading Playbook Rules:** Your configured session time windows (`time_start`, `time_end`), maximum daily trades, maximum daily loss limits, entry triggers, invalidation logic, and position sizing rules.
3. **Trader Core Memory & Strategy Profile:** Persistent trader profile notes and custom methodology rules configured inside the [AI Trading Journal](https://logtolast.com/guides/ai-trading-journal).
4. **Granular Trade Execution Logs (Last 60 Unique Executions):** Symbol, direction (Buy/Sell), contract/lot quantity, entry price, gross PnL, broker fees, net PnL, UTC entry/exit timestamps, hold duration in minutes, custom setup/emotion tags (`#revenge-trading`, `#fomo`, `#A-setup`), saved chart screenshot counts, and written journal reflections.
5. **Single-Trade Deep Forensic Lookup:** Retrieve full execution metadata and journal notes for any specific `trade_id`.

---

## 🛠️ Implemented MCP Tools

| Tool | Description | Parameters |
|---|---|---|
| `get_trading_context` | Retrieves quantitative performance summary, active Playbook risk rules, trader core memory, and recent trade execution logs. | `limit` *(integer, optional, default 60)* |
| `get_trade_details` | Retrieves full forensic execution metadata, custom setup/emotion tags, and journal reflections for a specific trade. | `trade_id` *(string, required)* |

---

## ⚡ Installation & Setup

### Step 1: Get Your Personal API Key
1. Log into your account at **[LogToLast.com](https://logtolast.com)** (or start a **[14-Day Free Elite Trial](https://logtolast.com/register?plan=elite)** — no credit card required).
2. Open **AI Coach Studio** and click **Claude / Cursor MCP** (`0 cr`).
3. Copy your **Personal MCP API Key**.

### Step 2: Run the MCP Server

#### Option A — Run Locally from Source (Node.js 20+)

Clone the repository (no `npm install` needed — zero external dependencies):

```bash
git clone [https://github.com/LogToLast/logtolast-mcp.git](https://github.com/LogToLast/logtolast-mcp.git)
cd logtolast-mcp
```

Add the server to **Claude Desktop** (`claude_desktop_config.json`) or **Cursor / Windsurf** (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "logtolast": {
      "command": "node",
      "args": ["/absolute/path/to/logtolast-mcp/index.js"],
      "env": {
        "LOGTOLAST_API_KEY": "YOUR_PERSONAL_LOGTOLAST_MCP_KEY"
      }
    }
  }
}
```

#### Option B — Run via Docker

Build the included `Dockerfile`:

```bash
docker build -t logtolast-mcp .
```

Configure in **Claude Desktop** or **Cursor**:

```json
{
  "mcpServers": {
    "logtolast": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e",
        "LOGTOLAST_API_KEY",
        "logtolast-mcp"
      ],
      "env": {
        "LOGTOLAST_API_KEY": "YOUR_PERSONAL_LOGTOLAST_MCP_KEY"
      }
    }
  }
}
```

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `LOGTOLAST_API_KEY` | Yes (for live data) | Your personal Bearer API key from LogToLast AI Coach Studio. |
| `LOGTOLAST_MCP_URL` | No | Upstream LogToLast API endpoint (defaults to `https://logtolast.com/api/v1/mcp`). |

---

## 💬 Example Prompts to Ask Claude via LogToLast MCP

Once connected, you can query your live trading data naturally:

- *"Pull my last 60 trades from LogToLast and calculate my Win Rate and Profit Factor when holding trades longer than 15 minutes versus scalps under 3 minutes."*
- *"Compare my recent losing trades against my active LogToLast Playbook rules—which specific rule am I breaking most often?"*
- *"Audit my trade notes and tags from this week: how much net profit did I leak to emotional or unjournaled impulse entries?"*
- *"Based on my average drawdown and hold time in LogToLast, which prop firm drawdown model (Static vs. EOD Trailing) fits my execution distribution best?"*

---

## 🔗 Key Resources & Documentation

- **[LogToLast Platform Overview](https://logtolast.com)** — Unified Multi-Broker Copier, Mechanical Playbook Active Enforcer, Native TradingView `Ctrl+C` Backtesting & AI Journal.
- **[Native TradingView Ctrl+C Backtesting Tool](https://logtolast.com/guides/tradingview-backtesting-tool)** — Extract Entry, SL, TP, R:R, and screenshots directly from real TradingView charts.
- **[Best Prop Firm Trade Copier Guide (2026)](https://logtolast.com/guides/best-prop-firm-trade-copier)** — Cloud Tradovate sync & residential-IP MT5 replication (`LogToSync`).
- **[2026 Prop Firm Copy Trading & EA Rules Matrix](https://logtolast.com/guides/trade-copier-rules-all-prop-firms)** — Verified compliance rules across 26+ Futures and Forex prop firms.
- **[Trading Software Alternatives & TCO Benchmarks](https://logtolast.com/alternatives)** — Compare LogToLast vs. [TradeZella](https://logtolast.com/alternatives/tradezella), [FX Replay](https://logtolast.com/alternatives/fxreplay), [Replikanto](https://logtolast.com/alternatives/replikanto), [Tradesyncer](https://logtolast.com/alternatives/tradesyncer), and [TradersPost](https://logtolast.com/alternatives/traderspost).
- **[Privacy Policy & GDPR / EU AI Act Compliance](https://logtolast.com/privacy-policy)** — AES-256-GCM encryption at rest and zero data selling.

---

## 📄 License

This MCP server implementation is open-source software released under the MIT License (see [LICENSE](./LICENSE)). Platform powered by **LogToLast LLC** (Sheridan, Wyoming, USA).
