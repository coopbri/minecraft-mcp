import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { config } from "../config.js";
import {
	listDeployments,
	listPods,
	restartDeployment,
	scaleDeployment,
} from "../lib/k8s.js";
import { rconCommand } from "../lib/rcon.js";

/** Resolve deployment name, auto-detecting if only one exists */
async function resolveDeployment(
	ns: string,
	selector: string,
	explicit?: string,
): Promise<string> {
	if (explicit) return explicit;

	const deployments = await listDeployments(ns, selector);
	if (deployments.length === 0) {
		throw new Error("No Minecraft deployments found");
	}
	if (deployments.length > 1) {
		const names = deployments.map((d) => d.name).join(", ");
		throw new Error(
			`Multiple deployments found (${names}), specify one with the deployment parameter`,
		);
	}
	return deployments[0].name;
}

/** Send RCON save and shutdown warning if possible */
async function saveAndWarn(ns: string, selector: string) {
	if (!config.rconPassword) return;

	const pods = await listPods(ns, selector);
	const runningPod = pods.find((p) => p.phase === "Running");
	if (!runningPod?.ip) return;

	const opts = {
		host: runningPod.ip,
		port: config.rconPort,
		password: config.rconPassword,
	};

	try {
		await rconCommand(opts, "save-all");
		await rconCommand(opts, "say Server shutting down...");
	} catch {
		// Best effort -- server may already be unreachable
	}
}

function registerLifecycleTools(server: McpServer) {
	server.tool(
		"mc_stop",
		"Stop a Minecraft server by scaling its deployment to 0",
		{
			deployment: z
				.string()
				.optional()
				.describe("Deployment name (auto-detected if only one exists)"),
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ deployment, namespace }) => {
			const ns = namespace ?? config.namespace;
			const selector = config.labelSelector;
			const name = await resolveDeployment(ns, selector, deployment);

			await saveAndWarn(ns, selector);
			await scaleDeployment(ns, name, 0);

			return {
				content: [
					{
						type: "text" as const,
						text: `Deployment ${name} scaled to 0 replicas`,
					},
				],
			};
		},
	);

	server.tool(
		"mc_start",
		"Start a Minecraft server by scaling its deployment to 1",
		{
			deployment: z
				.string()
				.optional()
				.describe("Deployment name (auto-detected if only one exists)"),
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ deployment, namespace }) => {
			const ns = namespace ?? config.namespace;
			const selector = config.labelSelector;
			const name = await resolveDeployment(ns, selector, deployment);

			await scaleDeployment(ns, name, 1);

			return {
				content: [
					{
						type: "text" as const,
						text: `Deployment ${name} scaled to 1 replica`,
					},
				],
			};
		},
	);

	server.tool(
		"mc_restart",
		"Restart a Minecraft server deployment with a rolling restart",
		{
			deployment: z
				.string()
				.optional()
				.describe("Deployment name (auto-detected if only one exists)"),
			namespace: z
				.string()
				.optional()
				.describe("Kubernetes namespace (defaults to MC_NAMESPACE)"),
		},
		async ({ deployment, namespace }) => {
			const ns = namespace ?? config.namespace;
			const selector = config.labelSelector;
			const name = await resolveDeployment(ns, selector, deployment);

			await saveAndWarn(ns, selector);
			await restartDeployment(ns, name);

			return {
				content: [
					{
						type: "text" as const,
						text: `Deployment ${name} restarted`,
					},
				],
			};
		},
	);
}

export { registerLifecycleTools };
