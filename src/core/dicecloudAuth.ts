/**
 * DiceCloud API Authentication
 * Handles login and token management for DiceCloud API
 */

import fs from 'fs/promises';
import path from 'path';

const CONFIG_DIR = path.join(process.cwd(), 'data');
const CONFIG_FILE = path.join(CONFIG_DIR, 'dicecloud.config.json');
const TOKEN_FILE = path.join(CONFIG_DIR, 'dicecloud.token.json');

const DICECLOUD_API_BASE = 'https://beta.dicecloud.com/api';

export interface DiceCloudConfig {
    username: string;
    password: string;
}

export interface DiceCloudToken {
    token: string;
    expiresAt?: number; // Optional: timestamp when token expires
    createdAt: number; // Timestamp when token was created
}

export interface LoginResponse {
    token: string;
    userId?: string;
    expiresIn?: number; // Optional: seconds until expiration
}

/**
 * Ensures the config directory exists
 */
async function ensureConfigDir(): Promise<void> {
    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true });
    } catch (error) {
        throw new Error(`Failed to create config directory: ${error}`);
    }
}

/**
 * Loads credentials from the config file
 * @returns DiceCloud credentials
 * @throws Error if config file doesn't exist or is invalid
 */
export async function loadConfig(): Promise<DiceCloudConfig> {
    try {
        const configData = await fs.readFile(CONFIG_FILE, 'utf-8');
        const config: DiceCloudConfig = JSON.parse(configData);
        
        if (!config.username || !config.password) {
            throw new Error('Config file must contain both username and password');
        }
        
        return config;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            throw new Error(
                `Config file not found at ${CONFIG_FILE}. ` +
                `Please create a config file with your DiceCloud credentials. `
            );
        }
        throw new Error(`Failed to load config: ${error}`);
    }
}

/**
 * Saves credentials to the config file
 * @param config - DiceCloud credentials to save
 */
export async function saveConfig(config: DiceCloudConfig): Promise<void> {
    await ensureConfigDir();
    
    if (!config.username || !config.password) {
        throw new Error('Config must contain both username and password');
    }
    
    try {
        await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
    } catch (error) {
        throw new Error(`Failed to save config: ${error}`);
    }
}

/**
 * Loads the stored authentication token
 * @returns Stored token or null if not found
 */
export async function loadToken(): Promise<DiceCloudToken | null> {
    try {
        const tokenData = await fs.readFile(TOKEN_FILE, 'utf-8');
        const token: DiceCloudToken = JSON.parse(tokenData);
        return token;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            return null;
        }
        throw new Error(`Failed to load token: ${error}`);
    }
}

/**
 * Saves the authentication token to disk
 * @param token - Token to save
 */
export async function saveToken(token: string, expiresIn?: number): Promise<void> {
    await ensureConfigDir();
    
    const tokenData: DiceCloudToken = {
        token,
        createdAt: Date.now(),
        ...(expiresIn && { expiresAt: Date.now() + expiresIn * 1000 })
    };
    
    try {
        await fs.writeFile(TOKEN_FILE, JSON.stringify(tokenData, null, 2), 'utf-8');
    } catch (error) {
        throw new Error(`Failed to save token: ${error}`);
    }
}

/**
 * Checks if the stored token is still valid (not expired)
 * @param token - Token to check
 * @returns true if token is valid, false otherwise
 */
export function isTokenValid(token: DiceCloudToken | null): boolean {
    if (!token) {
        return false;
    }
    
    if (token.expiresAt) {
        return Date.now() < token.expiresAt;
    }
    
    // If no expiration time, assume token is valid
    return true;
}

/**
 * Logs in to DiceCloud API using credentials from config
 * @returns Authentication token
 * @throws Error if login fails
 */
export async function login(): Promise<string> {
    const config = await loadConfig();
    
    const loginUrl = `${DICECLOUD_API_BASE}/login`;
  
    try {
        const response = await fetch(loginUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: config.username,
                password: config.password,
            }),
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                `Login failed: ${response.status} ${response.statusText}. ${errorText}`
            );
        }
        
        const loginData: LoginResponse = (await response.json()) as LoginResponse;
        
        if (!loginData.token) {
            throw new Error('Login response did not contain a token');
        }
        
        // Save the token
        await saveToken(loginData.token, loginData.expiresIn);
        
        return loginData.token;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error(`Login failed: ${error}`);
    }
}

/**
 * Gets a valid authentication token, logging in if necessary
 * @param forceRefresh - If true, forces a new login even if token exists
 * @returns Valid authentication token
 */
export async function getAuthToken(forceRefresh: boolean = false): Promise<string> {
    // If not forcing refresh, check for existing valid token
    if (!forceRefresh) {
        const existingToken = await loadToken();
        if (existingToken && isTokenValid(existingToken)) {
            return existingToken.token;
        }
    }
    
    // Need to login
    return await login();
}

/**
 * Clears the stored authentication token
 */
export async function clearToken(): Promise<void> {
    try {
        await fs.unlink(TOKEN_FILE);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw new Error(`Failed to clear token: ${error}`);
        }
        // File doesn't exist, which is fine
    }
}

/**
 * Gets the Authorization header value for API requests
 * @param forceRefresh - If true, forces a new login even if token exists
 * @returns Authorization header value (e.g., "Bearer <token>")
 */
export async function getAuthHeader(forceRefresh: boolean = false): Promise<string> {
    const token = await getAuthToken(forceRefresh);
    return `Bearer ${token}`;
}
