# @haven/minecraft-mcp

MCP server for managing Minecraft servers on Kubernetes.

## Tools

| Tool | Description |
|------|-------------|
| `mc_status` | Server status, pod health, player list |
| `mc_start` | Start a stopped server |
| `mc_stop` | Gracefully stop a server (saves world first) |
| `mc_restart` | Restart a server (saves and warns players) |
| `mc_rcon` | Execute any RCON command |
| `mc_logs` | Tail recent server logs |

## Quick Start

```bash
MC_RCON_PASSWORD=changeme bunx @haven/minecraft-mcp
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `MC_NAMESPACE` | `minecraft` | Kubernetes namespace |
| `MC_LABEL_SELECTOR` | `app.kubernetes.io/name=minecraft` | Pod label selector |
| `MC_RCON_PASSWORD` | _(required for rcon/status)_ | RCON password |
| `MC_RCON_PORT` | `25575` | RCON port |
| `KUBECONFIG` | _(auto-detect)_ | Path to kubeconfig |

## Usage with Claude Code

```json
{
  "mcpServers": {
    "minecraft": {
      "command": "bunx",
      "args": ["@haven/minecraft-mcp"],
      "env": {
        "MC_RCON_PASSWORD": "your-password",
        "MC_NAMESPACE": "minecraft"
      }
    }
  }
}
```

## Usage with Beacon

Add to your persona's integrations:

```json
{
  "type": "mcp",
  "name": "minecraft",
  "transport": "stdio",
  "command": "bunx",
  "args": ["@haven/minecraft-mcp"],
  "env": {
    "MC_RCON_PASSWORD": "your-password"
  }
}
```

Then in Discord: "is the minecraft server online?" or "stop the mc server"

## Docker (In-Cluster)

```bash
docker build -t minecraft-mcp .
```

Runs with in-cluster service account auth automatically.

## License

MIT
