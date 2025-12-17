#!/usr/bin/env node
/**
 * Smartsheet MCP Server
 * Provides tools for interacting with Smartsheet workspaces and sheets
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { SmartsheetClient } from "./smartsheet-client.js";
// Get API key from environment
const SMARTSHEET_API_KEY = process.env.SMARTSHEET_API_KEY;
if (!SMARTSHEET_API_KEY) {
    console.error("Error: SMARTSHEET_API_KEY environment variable is required");
    process.exit(1);
}
const client = new SmartsheetClient({ apiKey: SMARTSHEET_API_KEY });
// Define available tools
const tools = [
    {
        name: "smartsheet_list_workspaces",
        description: "List all Smartsheet workspaces you have access to. Returns workspace names, IDs, and access levels.",
        inputSchema: {
            type: "object",
            properties: {},
            required: [],
        },
    },
    {
        name: "smartsheet_get_workspace",
        description: "Get details of a specific workspace including all sheets and folders within it.",
        inputSchema: {
            type: "object",
            properties: {
                workspaceId: {
                    type: "number",
                    description: "The ID of the workspace to retrieve",
                },
            },
            required: ["workspaceId"],
        },
    },
    {
        name: "smartsheet_list_sheets",
        description: "List all Smartsheet sheets you have access to across all workspaces.",
        inputSchema: {
            type: "object",
            properties: {},
            required: [],
        },
    },
    {
        name: "smartsheet_get_sheet",
        description: "Get full details of a sheet including columns and rows. Use pageSize to limit rows returned.",
        inputSchema: {
            type: "object",
            properties: {
                sheetId: {
                    type: "number",
                    description: "The ID of the sheet to retrieve",
                },
                pageSize: {
                    type: "number",
                    description: "Maximum number of rows to return (default: 100)",
                },
                page: {
                    type: "number",
                    description: "Page number for pagination (default: 1)",
                },
            },
            required: ["sheetId"],
        },
    },
    {
        name: "smartsheet_get_sheet_structure",
        description: "Get only the column structure of a sheet (no row data). Useful for understanding sheet schema.",
        inputSchema: {
            type: "object",
            properties: {
                sheetId: {
                    type: "number",
                    description: "The ID of the sheet",
                },
            },
            required: ["sheetId"],
        },
    },
    {
        name: "smartsheet_search_sheets",
        description: "Search for sheets by name or content.",
        inputSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Search query string",
                },
            },
            required: ["query"],
        },
    },
    {
        name: "smartsheet_get_user",
        description: "Get information about the current authenticated user.",
        inputSchema: {
            type: "object",
            properties: {},
            required: [],
        },
    },
    {
        name: "smartsheet_generate_sheet_documentation",
        description: "Generate documentation for a sheet including its purpose, columns, and sample data. Returns markdown-formatted documentation.",
        inputSchema: {
            type: "object",
            properties: {
                sheetId: {
                    type: "number",
                    description: "The ID of the sheet to document",
                },
                includeRowSamples: {
                    type: "boolean",
                    description: "Include sample rows in documentation (default: true)",
                },
                sampleRowCount: {
                    type: "number",
                    description: "Number of sample rows to include (default: 5)",
                },
            },
            required: ["sheetId"],
        },
    },
    {
        name: "smartsheet_generate_workspace_documentation",
        description: "Generate documentation for an entire workspace including all sheets and their structures.",
        inputSchema: {
            type: "object",
            properties: {
                workspaceId: {
                    type: "number",
                    description: "The ID of the workspace to document",
                },
            },
            required: ["workspaceId"],
        },
    },
];
// Helper function to format sheet data as markdown table
function formatSheetAsMarkdownTable(sheet, maxRows = 10) {
    const columns = sheet.columns;
    const rows = sheet.rows.slice(0, maxRows);
    if (columns.length === 0)
        return "*No columns defined*";
    // Header row
    const header = "| " + columns.map((c) => c.title).join(" | ") + " |";
    const separator = "| " + columns.map(() => "---").join(" | ") + " |";
    // Data rows
    const dataRows = rows.map((row) => {
        const cellValues = columns.map((col) => {
            const cell = row.cells.find((c) => c.columnId === col.id);
            return cell?.displayValue || cell?.value?.toString() || "";
        });
        return "| " + cellValues.join(" | ") + " |";
    });
    return [header, separator, ...dataRows].join("\n");
}
// Helper function to generate column documentation
function generateColumnDocs(columns) {
    return columns
        .map((col) => {
        let doc = `- **${col.title}** (${col.type})`;
        if (col.primary)
            doc += " - *Primary column*";
        if (col.options && col.options.length > 0) {
            doc += `\n  - Options: ${col.options.join(", ")}`;
        }
        return doc;
    })
        .join("\n");
}
// Create server
const server = new Server({
    name: "smartsheet-mcp-server",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
});
// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "smartsheet_list_workspaces": {
                const workspaces = await client.listWorkspaces();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(workspaces, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_get_workspace": {
                const workspace = await client.getWorkspace(args?.workspaceId);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(workspace, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_list_sheets": {
                const sheets = await client.listSheets();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(sheets, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_get_sheet": {
                const sheet = await client.getSheet(args?.sheetId, {
                    pageSize: args?.pageSize || 100,
                    page: args?.page,
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(sheet, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_get_sheet_structure": {
                const columns = await client.getSheetColumns(args?.sheetId);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(columns, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_search_sheets": {
                const results = await client.searchSheets(args?.query);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(results, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_get_user": {
                const user = await client.getCurrentUser();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(user, null, 2),
                        },
                    ],
                };
            }
            case "smartsheet_generate_sheet_documentation": {
                const sheetId = args?.sheetId;
                const includeRowSamples = args?.includeRowSamples !== false;
                const sampleRowCount = args?.sampleRowCount || 5;
                const sheet = await client.getSheet(sheetId, { pageSize: sampleRowCount });
                let doc = `# Sheet: ${sheet.name}\n\n`;
                doc += `**Sheet ID:** ${sheet.id}\n`;
                doc += `**Total Rows:** ${sheet.totalRowCount}\n`;
                doc += `**Columns:** ${sheet.columns.length}\n\n`;
                doc += `## Column Definitions\n\n`;
                doc += generateColumnDocs(sheet.columns);
                doc += "\n\n";
                if (includeRowSamples && sheet.rows.length > 0) {
                    doc += `## Sample Data (${Math.min(sampleRowCount, sheet.rows.length)} rows)\n\n`;
                    doc += formatSheetAsMarkdownTable(sheet, sampleRowCount);
                    doc += "\n";
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: doc,
                        },
                    ],
                };
            }
            case "smartsheet_generate_workspace_documentation": {
                const workspaceId = args?.workspaceId;
                const workspace = await client.getWorkspace(workspaceId);
                let doc = `# Workspace: ${workspace.name}\n\n`;
                doc += `**Workspace ID:** ${workspace.id}\n\n`;
                if (workspace.folders && workspace.folders.length > 0) {
                    doc += `## Folders\n\n`;
                    workspace.folders.forEach((folder) => {
                        doc += `- ${folder.name} (ID: ${folder.id})\n`;
                    });
                    doc += "\n";
                }
                if (workspace.sheets && workspace.sheets.length > 0) {
                    doc += `## Sheets\n\n`;
                    for (const sheet of workspace.sheets) {
                        doc += `### ${sheet.name}\n\n`;
                        doc += `- **ID:** ${sheet.id}\n`;
                        doc += `- **Access Level:** ${sheet.accessLevel}\n`;
                        // Get column structure for each sheet
                        try {
                            const columns = await client.getSheetColumns(sheet.id);
                            doc += `- **Columns:**\n`;
                            columns.forEach((col) => {
                                doc += `  - ${col.title} (${col.type})${col.primary ? " - Primary" : ""}\n`;
                            });
                        }
                        catch {
                            doc += `- *Unable to fetch column details*\n`;
                        }
                        doc += "\n";
                    }
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: doc,
                        },
                    ],
                };
            }
            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
            content: [
                {
                    type: "text",
                    text: `Error: ${errorMessage}`,
                },
            ],
            isError: true,
        };
    }
});
// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Smartsheet MCP Server running on stdio");
}
main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
