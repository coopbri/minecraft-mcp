import * as k8s from "@kubernetes/client-node";

let appsApi: k8s.AppsV1Api;
let coreApi: k8s.CoreV1Api;

function getClients() {
	if (!appsApi) {
		const kc = new k8s.KubeConfig();
		kc.loadFromDefault();
		appsApi = kc.makeApiClient(k8s.AppsV1Api);
		coreApi = kc.makeApiClient(k8s.CoreV1Api);
	}
	return { appsApi, coreApi };
}

// Middleware options to set strategic merge patch content type for patch requests
const strategicMergePatchOptions = {
	middleware: [
		{
			pre: (context: k8s.RequestContext) => {
				context.setHeaderParam(
					"Content-Type",
					"application/strategic-merge-patch+json",
				);
				return new k8s.Observable(Promise.resolve(context));
			},
			post: (context: k8s.ResponseContext) => {
				return new k8s.Observable(Promise.resolve(context));
			},
		},
	],
	middlewareMergeStrategy: "replace" as const,
};

interface PodInfo {
	name: string;
	phase: string;
	ready: boolean;
	restarts: number;
	age: string;
	ip: string | undefined;
}

async function listPods(
	namespace: string,
	labelSelector: string,
): Promise<PodInfo[]> {
	const { coreApi } = getClients();
	const res = await coreApi.listNamespacedPod({ namespace, labelSelector });
	return (res.items ?? []).map((pod) => {
		const status = pod.status?.containerStatuses?.[0];
		const created = pod.metadata?.creationTimestamp;
		const ageMs = created ? Date.now() - new Date(created).getTime() : 0;
		const ageMin = Math.floor(ageMs / 60000);
		return {
			name: pod.metadata?.name ?? "unknown",
			phase: pod.status?.phase ?? "Unknown",
			ready: status?.ready ?? false,
			restarts: status?.restartCount ?? 0,
			age:
				ageMin < 60
					? `${ageMin}m`
					: `${Math.floor(ageMin / 60)}h${ageMin % 60}m`,
			ip: pod.status?.podIP,
		};
	});
}

async function listDeployments(namespace: string, labelSelector: string) {
	const { appsApi } = getClients();
	const res = await appsApi.listNamespacedDeployment({
		namespace,
		labelSelector,
	});
	return (res.items ?? []).map((d) => ({
		name: d.metadata?.name ?? "unknown",
		replicas: d.spec?.replicas ?? 0,
		readyReplicas: d.status?.readyReplicas ?? 0,
		availableReplicas: d.status?.availableReplicas ?? 0,
	}));
}

async function scaleDeployment(
	namespace: string,
	name: string,
	replicas: number,
) {
	const { appsApi } = getClients();
	await appsApi.patchNamespacedDeployment(
		{ name, namespace, body: { spec: { replicas } } },
		strategicMergePatchOptions,
	);
}

async function restartDeployment(namespace: string, name: string) {
	const { appsApi } = getClients();
	await appsApi.patchNamespacedDeployment(
		{
			name,
			namespace,
			body: {
				spec: {
					template: {
						metadata: {
							annotations: {
								"kubectl.kubernetes.io/restartedAt": new Date().toISOString(),
							},
						},
					},
				},
			},
		},
		strategicMergePatchOptions,
	);
}

async function getPodLogs(
	namespace: string,
	podName: string,
	tailLines = 50,
): Promise<string> {
	const { coreApi } = getClients();
	const res = await coreApi.readNamespacedPodLog({
		name: podName,
		namespace,
		tailLines,
	});
	return typeof res === "string" ? res : String(res);
}

async function findRunningPod(
	namespace: string,
	labelSelector: string,
): Promise<string | undefined> {
	const pods = await listPods(namespace, labelSelector);
	return pods.find((p) => p.phase === "Running")?.name;
}

export {
	listPods,
	listDeployments,
	scaleDeployment,
	restartDeployment,
	getPodLogs,
	findRunningPod,
};
export type { PodInfo };
