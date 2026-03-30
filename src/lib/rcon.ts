import { Rcon } from "rcon-client";

interface RconOptions {
	host: string;
	port: number;
	password: string;
}

async function rconCommand(
	options: RconOptions,
	command: string,
): Promise<string> {
	const rcon = await Rcon.connect({
		host: options.host,
		port: options.port,
		password: options.password,
	});

	try {
		return await rcon.send(command);
	} finally {
		rcon.end();
	}
}

async function getPlayerList(
	options: RconOptions,
): Promise<{ online: number; max: number; players: string[] }> {
	const response = await rconCommand(options, "list");
	const match = response.match(
		/There are (\d+) of a max of (\d+) players online:(.*)/,
	);
	if (!match) return { online: 0, max: 0, players: [] };
	return {
		online: Number.parseInt(match[1], 10),
		max: Number.parseInt(match[2], 10),
		players: match[3]
			.trim()
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean),
	};
}

export { rconCommand, getPlayerList };
export type { RconOptions };
