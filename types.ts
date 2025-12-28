
export interface SpedRecord {
  id: string;
  reg: string;
  values: string[];
  lineNumber: number;
  chavePaiVinculo?: string; // Links C170 to C100
}

export interface BlockTotal {
  reg: string;
  count: number;
}

export interface SpedFile {
  name: string;
  rawContent: string;
  records: SpedRecord[];
  totals: Record<string, number>;
  layoutVersion: string;
  regOrder: string[]; // Order of registers (sheets) found in the file
}

export interface LayoutDefinition {
  reg: string;
  columns: string[];
}
