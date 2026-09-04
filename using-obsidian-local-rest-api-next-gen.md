# Using Obsidian Local REST API (Next Gen)

## Plugin

**Local REST API & MCP Server** by Adam Coddington  
GitHub: https://github.com/coddingtonbear/obsidian-local-rest-api

> As of 2026, this plugin has been removed from the Obsidian community plugin marketplace. Install manually (see below).

## Installation

1. Download `main.js`, `manifest.json`, `styles.css` from the [latest release](https://github.com/coddingtonbear/obsidian-local-rest-api/releases/latest) (v4.1.0+)
2. Create `.obsidian/plugins/obsidian-local-rest-api/` in your vault
3. Drop all three files in
4. Restart Obsidian fully
5. Enable the plugin in Settings > Community Plugins

> **Must be v4.1.0+** — earlier versions (e.g. 3.5.0) do not have the `/mcp/` endpoint.

## Endpoints

| Protocol | URL |
|---|---|
| HTTP | `http://127.0.0.1:27123/mcp/` |
| HTTPS | `https://127.0.0.1:27124/mcp/` (requires trusted cert) |

Use HTTP unless you've installed the plugin's self-signed cert as a trusted CA.

## API Key

Find your API key in Obsidian Settings > Local REST API. It's unique per vault.

## Claude Code MCP Config (`~/.claude.json`)

```json
{
  "mcpServers": {
    "obsidian": {
      "type": "http",
      "url": "http://127.0.0.1:27123/mcp/",
      "headers": {
        "Authorization": "Bearer <your-api-key>"
      }
    }
  }
}
```

## Claude Desktop MCP Config (`claude_desktop_config.json`)

Claude Desktop does not support `type: "http"` — use `mcp-proxy` with `--transport=streamablehttp`:

```json
{
  "mcpServers": {
    "obsidian": {
      "command": "mcp-proxy",
      "args": ["--transport=streamablehttp", "http://127.0.0.1:27123/mcp/"],
      "env": {
        "API_ACCESS_TOKEN": "<your-api-key>"
      }
    }
  }
}
```

> The `--transport=streamablehttp` flag is required — without it mcp-proxy uses the old SSE transport (GET) which gets a 400 from v4.1.0+.

## Running Multiple Vaults Simultaneously

The plugin ports are not configurable in the UI but can be changed by editing `data.json` directly:

```
<vault>/.obsidian/plugins/obsidian-local-rest-api/data.json
```

Change `insecurePort` (and `port` for HTTPS) to a free port, then restart Obsidian:

```json
{
  "port": 27126,
  "insecurePort": 27125,
  "enableInsecureServer": true,
  ...
}
```

Each vault needs unique ports and will have its own `apiKey`.

## Gotchas

- **Claude Desktop vs Claude Code**: use `type: "http"` for Claude Code, `mcp-proxy --transport=streamablehttp` for Claude Desktop
- **Do not use plain `mcp-proxy` without `--transport=streamablehttp`** — it uses old SSE transport, gets HTTP 400
- **OAuth errors on connect** — almost always means the plugin is old (pre-4.x) or Obsidian hasn't been restarted after updating
- **401 on `/mcp/` but 200 on `/`** — plugin is running but wrong version; update and restart
- **Restart Obsidian fully** after dropping in new plugin files — it won't pick them up otherwise
- The plugin must be enabled in Community Plugins settings after install
