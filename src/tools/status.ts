import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { config } from "../config.js";
import { findRunningPod, listDeployments, listPods } from "../lib/k8s.js";
import { getPlayerList } from "../lib/rcon.js";

function registerStatusTools(server: McpServer) {
	server.tool(
		"mc_status",
		"Get status of Minecraft server deployments, pods, and players",
		{
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ namespace }) => {
			const ns = namespace ?? config.namespace;
			const selector = config.labelSelector;

			const [deployments, pods] = await Promise.all([
				listDeployments(ns, selector),
				listPods(ns, selector),
			]);

			const result: Record<string, unknown> = { deployments, pods };

			// Fetch player info if RCON password is configured
			if (config.rconPassword) {
				const runningPod = pods.find((p) => p.phase === "Running");
				if (runningPod?.ip) {
					try {
						const players = await getPlayerList({
							host: runningPod.ip,
							port: config.rconPort,
							password: config.rconPassword,
						});
						result.players = players;
					} catch (err) {
						result.players = {
							error: `Failed to query RCON: ${err}`,
						};
					}
				}
			}

			return {
				content: [
					{ type: "text" as const, text: JSON.stringify(result, null, 2) },
				],
			};
		},
	);
}

export { registerStatusTools };
