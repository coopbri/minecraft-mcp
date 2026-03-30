import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { config } from "../config.js";
import { listPods } from "../lib/k8s.js";
import { rconCommand } from "../lib/rcon.js";

function registerRconTools(server: McpServer) {
	server.tool(
		"mc_rcon",
		"Send an RCON command to the Minecraft server",
		{
			command: z.string().describe("RCON command to execute"),
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ command, namespace }) => {
			if (!config.rconPassword) {
				return {
					content: [
						{
							type: "text" as const,
							text: "MC_RCON_PASSWORD is not set",
						},
					],
					isError: true,
				};
			}

			const ns = namespace ?? config.namespace;
			const pods = await listPods(ns, config.labelSelector);
			const runningPod = pods.find((p) => p.phase === "Running");

			if (!runningPod?.ip) {
				return {
					content: [
						{
							type: "text" as const,
							text: "No running Minecraft pod found",
						},
					],
					isError: true,
				};
			}

			const response = await rconCommand(
				{
					host: runningPod.ip,
					port: config.rconPort,
					password: config.rconPassword,
				},
				command,
			);

			return {
				content: [{ type: "text" as const, text: response }],
			};
		},
	);
}

export { registerRconTools };
