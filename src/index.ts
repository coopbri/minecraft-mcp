import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { registerLifecycleTools } from "./tools/lifecycle.js";
import { registerLogTools } from "./tools/logs.js";
import { registerRconTools } from "./tools/rcon.js";
import { registerStatusTools } from "./tools/status.js";

const server = new McpServer({
	name: "@haven/minecraft-mcp",
	version: "0.1.0",
});

registerStatusTools(server);
registerLifecycleTools(server);
registerRconTools(server);
registerLogTools(server);

async function main() {
	const transport = new StdioServerTransport();
	await server.connect(transport);
}

main().catch((err) => {
	console.error("Fatal:", err);
	process.exit(1);
});

export { server };
