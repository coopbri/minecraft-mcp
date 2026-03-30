import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { config } from "../config.js";
import { findRunningPod, getPodLogs } from "../lib/k8s.js";

function registerLogTools(server: McpServer) {
	server.tool(
		"mc_logs",
		"Get recent logs from the Minecraft server pod",
		{
			lines: z
				.number()
				.optional()
				.describe("Number of log lines to return (default 50)"),
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ lines, namespace }) => {
			const ns = namespace ?? config.namespace;
			const podName = await findRunningPod(ns, config.labelSelector);

			if (!podName) {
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

			const logs = await getPodLogs(ns, podName, lines ?? 50);

			return {
				content: [{ type: "text" as const, text: logs }],
			};
		},
	);
}

export { registerLogTools };
