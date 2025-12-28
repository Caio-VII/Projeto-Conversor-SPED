
import * as XLSX from 'xlsx';
import { SpedRecord, SpedFile } from '../types';
import { SPED_LAYOUTS } from '../constants';

export class ExcelService {
  /**
   * Exports SPED records to a multi-sheet Excel file.
   */
  static exportToExcel(fileData: SpedFile) {
    const wb = XLSX.utils.book_new();
    const groups: Record<string, SpedRecord[]> = {};

    // Group records by Register
    fileData.records.forEach(rec => {
      if (!groups[rec.reg]) groups[rec.reg] = [];
      groups[rec.reg].push(rec);
    });

    // Use the original sequence of registers from the TXT file instead of alpha sort
    const order = fileData.regOrder || Object.keys(groups).sort();

    order.forEach(reg => {
      if (!groups[reg]) return; // Register in order list but no data

      const layout = SPED_LAYOUTS[reg];
      const headers = layout ? [...layout.columns] : ['REG', 'DATA'];
      
      // If C170, add the link column as requested
      if (reg === 'C170') headers.push('CHAVE_PAI_VINCULO');

      const data = groups[reg].map(rec => {
        const row: any = {};
        headers.forEach((h, i) => {
          if (h === 'CHAVE_PAI_VINCULO') {
            row[h] = rec.chavePaiVinculo || '';
          } else {
            row[h] = rec.values[i] || '';
          }
        });
        return row;
      });

      const ws = XLSX.utils.json_to_sheet(data, { header: headers });
      XLSX.utils.book_append_sheet(wb, ws, reg);
    });

    XLSX.writeFile(wb, `${fileData.name.replace('.txt', '')}_EXCEL.xlsx`);
  }

  /**
   * Imports SPED records from an Excel file.
   */
  static async importFromExcel(file: File): Promise<Partial<SpedFile>> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const allRecords: SpedRecord[] = [];
          const regOrder: string[] = [];
          
          workbook.SheetNames.forEach(sheetName => {
            if (!regOrder.includes(sheetName)) regOrder.push(sheetName);

            const worksheet = workbook.Sheets[sheetName];
            const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
            const layout = SPED_LAYOUTS[sheetName];

            json.forEach((row, idx) => {
              const reg = String(row['REG'] || sheetName).toUpperCase();
              const values: string[] = [];

              if (layout) {
                layout.columns.forEach(col => {
                  let val = String(row[col] || '');
                  // Normalization: Uppercase, Fix Excel integers and scientific notation
                  val = val.trim().toUpperCase();
                  if (val.endsWith('.0')) val = val.slice(0, -2);
                  values.push(val);
                });
              } else {
                Object.values(row).forEach(v => values.push(String(v).toUpperCase()));
              }

              allRecords.push({
                id: `IMPORT-${sheetName}-${idx}`,
                reg,
                values,
                lineNumber: 0, 
                chavePaiVinculo: row['CHAVE_PAI_VINCULO']
              });
            });
          });

          resolve({
            name: file.name,
            records: allRecords,
            regOrder: regOrder
          });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsArrayBuffer(file);
    });
  }
}
