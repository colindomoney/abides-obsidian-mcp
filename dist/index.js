#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const axios_1 = __importDefault(require("axios"));
const API_KEY = process.env.OBSIDIAN_API_KEY;
const HOST = process.env.OBSIDIAN_HOST ?? "127.0.0.1";
const PORT = process.env.OBSIDIAN_PORT ?? "27123";
if (!API_KEY) {
    console.error("Error: OBSIDIAN_API_KEY environment variable is required");
    process.exit(1);
}
const client = axios_1.default.create({
    baseURL: `http://${HOST}:${PORT}`,
    headers: { Authorization: `Bearer ${API_KEY}` },
});
const server = new index_js_1.Server({ name: "abides-obsidian-mcp", version: "1.0.0" }, { capabilities: { tools: {} } });
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({
    tools: [
        {
            name: "list_vault",
            description: "List files and folders in the vault or a subdirectory",
            inputSchema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Directory path (omit for vault root)" },
                },
            },
        },
        {
            name: "read_note",
            description: "Read the content of a note",
            inputSchema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the note (e.g. folder/note.md)" },
                },
                required: ["path"],
            },
        },
        {
            name: "write_note",
            description: "Create or replace a note with the given content",
            inputSchema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the note" },
                    content: { type: "string", description: "Full markdown content to write" },
                },
                required: ["path", "content"],
            },
        },
        {
            name: "append_note",
            description: "Append content to an existing note",
            inputSchema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the note" },
                    content: { type: "string", description: "Markdown content to append" },
                },
                required: ["path", "content"],
            },
        },
        {
            name: "delete_note",
            description: "Delete a note from the vault",
            inputSchema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the note to delete" },
                },
                required: ["path"],
            },
        },
        {
            name: "list_tags",
            description: "List all tags in the vault with their occurrence counts",
            inputSchema: { type: "object", properties: {} },
        },
    ],
}));
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    const a = args;
    switch (name) {
        case "list_vault": {
            const url = a.path ? `/vault/${encodeURIComponent(a.path)}/` : "/vault/";
            const res = await client.get(url);
            const files = res.data.files ?? [];
            return { content: [{ type: "text", text: files.join("\n") }] };
        }
        case "read_note": {
            const res = await client.get(`/vault/${encodeURIComponent(a.path)}`, {
                headers: { Accept: "text/markdown" },
                responseType: "text",
            });
            return { content: [{ type: "text", text: res.data }] };
        }
        case "write_note": {
            await client.put(`/vault/${encodeURIComponent(a.path)}`, a.content, {
                headers: { "Content-Type": "text/markdown" },
            });
            return { content: [{ type: "text", text: `Written: ${a.path}` }] };
        }
        case "append_note": {
            await client.post(`/vault/${encodeURIComponent(a.path)}`, a.content, {
                headers: { "Content-Type": "text/markdown" },
            });
            return { content: [{ type: "text", text: `Appended to: ${a.path}` }] };
        }
        case "delete_note": {
            await client.delete(`/vault/${encodeURIComponent(a.path)}`);
            return { content: [{ type: "text", text: `Deleted: ${a.path}` }] };
        }
        case "list_tags": {
            const res = await client.get("/tags");
            const tags = res.data.tags ?? [];
            const text = tags.map((t) => `#${t.name} (${t.count})`).join("\n");
            return { content: [{ type: "text", text: text || "No tags found" }] };
        }
        default:
            throw new Error(`Unknown tool: ${name}`);
    }
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("The Obsidian MCP abides.");
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
