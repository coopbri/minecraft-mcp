const config = {
	namespace: process.env.MC_NAMESPACE ?? "minecraft",
	labelSelector:
		process.env.MC_LABEL_SELECTOR ?? "app.kubernetes.io/name=minecraft",
	rconPassword: process.env.MC_RCON_PASSWORD,
	rconPort: Number.parseInt(process.env.MC_RCON_PORT ?? "25575", 10),
};

export { config };
