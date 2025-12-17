/**
 * Smartsheet API Client
 * Handles all HTTP requests to the Smartsheet API
 */

const SMARTSHEET_API_BASE = "https://api.smartsheet.com/2.0";

export interface SmartsheetConfig {
  apiKey: string;
}

export interface Workspace {
  id: number;
  name: string;
  accessLevel: string;
  permalink: string;
}

export interface Sheet {
  id: number;
  name: string;
  accessLevel: string;
  permalink: string;
  createdAt?: string;
  modifiedAt?: string;
}

export interface SheetDetails {
  id: number;
  name: string;
  columns: Column[];
  rows: Row[];
  totalRowCount: number;
}

export interface Column {
  id: number;
  index: number;
  title: string;
  type: string;
  primary?: boolean;
  options?: string[];
}

export interface Row {
  id: number;
  rowNumber: number;
  cells: Cell[];
}

export interface Cell {
  columnId: number;
  value?: string | number | boolean;
  displayValue?: string;
}

export class SmartsheetClient {
  private apiKey: string;

  constructor(config: SmartsheetConfig) {
    this.apiKey = config.apiKey;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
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

    return response.json() as Promise<T>;
  }

  /**
   * List all workspaces the user has access to
   */
  async listWorkspaces(): Promise<Workspace[]> {
    const result = await this.request<{ data: Workspace[] }>("/workspaces");
    return result.data;
  }

  /**
   * Get details of a specific workspace including its sheets
   */
  async getWorkspace(workspaceId: number): Promise<{
    id: number;
    name: string;
    sheets: Sheet[];
    folders: { id: number; name: string }[];
  }> {
    return this.request(`/workspaces/${workspaceId}`);
  }

  /**
   * List all sheets the user has access to
   */
  async listSheets(): Promise<Sheet[]> {
    const result = await this.request<{ data: Sheet[] }>("/sheets");
    return result.data;
  }

  /**
   * Get sheet details including columns and rows
   */
  async getSheet(sheetId: number, options?: { pageSize?: number; page?: number }): Promise<SheetDetails> {
    const params = new URLSearchParams();
    if (options?.pageSize) params.set("pageSize", options.pageSize.toString());
    if (options?.page) params.set("page", options.page.toString());

    const query = params.toString() ? `?${params.toString()}` : "";
    return this.request(`/sheets/${sheetId}${query}`);
  }

  /**
   * Get sheet columns only (lighter weight than full sheet)
   */
  async getSheetColumns(sheetId: number): Promise<Column[]> {
    const result = await this.request<{ data: Column[] }>(`/sheets/${sheetId}/columns`);
    return result.data;
  }

  /**
   * Search for sheets by name
   */
  async searchSheets(query: string): Promise<Sheet[]> {
    const result = await this.request<{ results: { objectId: number; objectType: string; text: string }[] }>(
      `/search/sheets?query=${encodeURIComponent(query)}`
    );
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
  async getCurrentUser(): Promise<{
    id: number;
    email: string;
    firstName: string;
    lastName: string;
  }> {
    return this.request("/users/me");
  }
}
