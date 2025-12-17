/**
 * Smartsheet API Client
 * Handles all HTTP requests to the Smartsheet API
 */
const SMARTSHEET_API_BASE = "https://api.smartsheet.com/2.0";
export class SmartsheetClient {
    apiKey;
    constructor(config) {
        this.apiKey = config.apiKey;
    }
    async request(endpoint, options = {}) {
        const url = `${SMARTSHEET_API_BASE}${endpoint}`;
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
                ...options.headers,
            },
        });
        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`Smartsheet API error (${response.status}): ${errorBody}`);
        }
        return response.json();
    }
    /**
     * List all workspaces the user has access to
     */
    async listWorkspaces() {
        const result = await this.request("/workspaces");
        return result.data;
    }
    /**
     * Get details of a specific workspace including its sheets
     */
    async getWorkspace(workspaceId) {
        return this.request(`/workspaces/${workspaceId}`);
    }
    /**
     * List all sheets the user has access to
     */
    async listSheets() {
        const result = await this.request("/sheets");
        return result.data;
    }
    /**
     * Get sheet details including columns and rows
     */
    async getSheet(sheetId, options) {
        const params = new URLSearchParams();
        if (options?.pageSize)
            params.set("pageSize", options.pageSize.toString());
        if (options?.page)
            params.set("page", options.page.toString());
        const query = params.toString() ? `?${params.toString()}` : "";
        return this.request(`/sheets/${sheetId}${query}`);
    }
    /**
     * Get sheet columns only (lighter weight than full sheet)
     */
    async getSheetColumns(sheetId) {
        const result = await this.request(`/sheets/${sheetId}/columns`);
        return result.data;
    }
    /**
     * Search for sheets by name
     */
    async searchSheets(query) {
        const result = await this.request(`/search/sheets?query=${encodeURIComponent(query)}`);
        // Filter to only sheet results and map to Sheet interface
        const sheetIds = result.results
            .filter((r) => r.objectType === "sheet")
            .map((r) => r.objectId);
        // Get full sheet details for each match
        const sheets = await this.listSheets();
        return sheets.filter((s) => sheetIds.includes(s.id));
    }
    /**
     * Get current user info
     */
    async getCurrentUser() {
        return this.request("/users/me");
    }
}
