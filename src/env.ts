import { EnvVarError } from "./errors/EnvVarError";

const DISCORD_BOT_TOKEN = Bun.env.DISCORD_BOT_TOKEN;
const DISCORD_CLIENT_ID = Bun.env.DISCORD_CLIENT_ID;
const DUNGEON_MASTER_ROLE = Bun.env.DUNGEON_MASTER_ROLE;
const DISCORD_GUILD_ID = Bun.env.DISCORD_GUILD_ID;

if (!DISCORD_BOT_TOKEN) {
    throw new EnvVarError("DISCORD_BOT_TOKEN env variable initialization error");
}
if (!DISCORD_CLIENT_ID) {
    throw new EnvVarError("DISCORD_CLIENT_ID env variable initialization error");
}
if (!DUNGEON_MASTER_ROLE) {
    throw new EnvVarError("DUNGEON_MASTER_ROLE env variable initialization error");
}
if (!DISCORD_GUILD_ID) {
    throw new EnvVarError("DISCORD_GUILD_ID env variable initialization error");
}

// After validation, these are guaranteed to be strings
export const DISCORD_BOT_TOKEN_VALIDATED: string = DISCORD_BOT_TOKEN;
export const DISCORD_CLIENT_ID_VALIDATED: string = DISCORD_CLIENT_ID;
export const DUNGEON_MASTER_ROLE_VALIDATED: string = DUNGEON_MASTER_ROLE;
export const DISCORD_GUILD_ID_VALIDATED: string = DISCORD_GUILD_ID;

// Export with original names for backwards compatibility
export {
    DISCORD_BOT_TOKEN_VALIDATED as DISCORD_BOT_TOKEN,
    DISCORD_CLIENT_ID_VALIDATED as DISCORD_CLIENT_ID,
    DUNGEON_MASTER_ROLE_VALIDATED as DUNGEON_MASTER_ROLE,
    DISCORD_GUILD_ID_VALIDATED as DISCORD_GUILD_ID
}