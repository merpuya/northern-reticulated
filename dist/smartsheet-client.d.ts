/**
 * Smartsheet API Client
 * Handles all HTTP requests to the Smartsheet API
 */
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
export declare class SmartsheetClient {
    private apiKey;
    constructor(config: SmartsheetConfig);
    private request;
    /**
     * List all workspaces the user has access to
     */
    listWorkspaces(): Promise<Workspace[]>;
    /**
     * Get details of a specific workspace including its sheets
     */
    getWorkspace(workspaceId: number): Promise<{
        id: number;
        name: string;
        sheets: Sheet[];
        folders: {
            id: number;
            name: string;
        }[];
    }>;
    /**
     * List all sheets the user has access to
     */
    listSheets(): Promise<Sheet[]>;
    /**
     * Get sheet details including columns and rows
     */
    getSheet(sheetId: number, options?: {
        pageSize?: number;
        page?: number;
    }): Promise<SheetDetails>;
    /**
     * Get sheet columns only (lighter weight than full sheet)
     */
    getSheetColumns(sheetId: number): Promise<Column[]>;
    /**
     * Search for sheets by name
     */
    searchSheets(query: string): Promise<Sheet[]>;
    /**
     * Get current user info
     */
    getCurrentUser(): Promise<{
        id: number;
        email: string;
        firstName: string;
        lastName: string;
    }>;
}
