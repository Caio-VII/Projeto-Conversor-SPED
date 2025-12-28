
import { SpedRecord, SpedFile } from '../types';
import { SPED_LAYOUTS } from '../constants';

export class SpedProcessor {
  /**
   * Parses a SPED TXT file content.
   */
  static parse(content: string, fileName: string): SpedFile {
    const lines = content.split(/\r?\n/);
    const records: SpedRecord[] = [];
    const totals: Record<string, number> = {};
    const regOrder: string[] = [];
    let lastC100Key = '';

    lines.forEach((line, index) => {
      if (!line.trim()) return;

      const rawParts = line.split('|');
      if (rawParts[0] === '') rawParts.shift();
      if (rawParts[rawParts.length - 1] === '') rawParts.pop();

      const reg = rawParts[0];
      if (!regOrder.includes(reg)) {
        regOrder.push(reg);
      }

      const layout = SPED_LAYOUTS[reg];
      
      let values = [...rawParts];
      if (layout && values.length < layout.columns.length) {
        const diff = layout.columns.length - values.length;
        for (let i = 0; i < diff; i++) {
          values.push('');
        }
      }

      if (reg === 'C100') {
        lastC100Key = values[8] || 'N/A';
      }

      const record: SpedRecord = {
        id: `L${index + 1}-${reg}`,
        reg,
        values,
        lineNumber: index + 1,
        chavePaiVinculo: reg === 'C170' ? lastC100Key : undefined
      };

      records.push(record);
      totals[reg] = (totals[reg] || 0) + 1;
    });

    return {
      name: fileName,
      rawContent: content,
      records,
      totals,
      layoutVersion: records[0]?.values[1] || 'Unknown',
      regOrder
    };
  }

  /**
   * Reconstructs the records back to SPED TXT format.
   * Ensures Uppercase, handles Block 9 Recalculation, and correctly nests children.
   */
  static generateTxt(records: SpedRecord[]): string {
    // 1. Separate core records from Block 9
    const coreRecords = records.filter(r => !r.reg.startsWith('9'));
    
    // 2. Define SPED priority order based on Block Letters (0, B, C, D, E, G, H, K, 1, 9)
    // and internal Register numbering.
    const getSortKey = (reg: string) => {
      // 0000 -> "0000", C100 -> "C100"
      // Since numbers are < letters, string sort usually works, 
      // but we force a clean hierarchy.
      return reg;
    };

    // We group by REG to facilitate hierarchy injection
    const c100s = coreRecords.filter(r => r.reg === 'C100');
    const c170s = coreRecords.filter(r => r.reg === 'C170');
    
    // Get unique REGs in their natural SPED order
    const regs = Array.from(new Set(coreRecords.map(r => r.reg))).sort((a, b) => getSortKey(a).localeCompare(getSortKey(b)));
    
    const interleaved: SpedRecord[] = [];
    
    regs.forEach(reg => {
      if (reg === 'C100') {
        // Interleave C100 with its children
        c100s.forEach(parent => {
          interleaved.push(parent);
          const parentKey = parent.values[8];
          const children = c170s.filter(child => child.chavePaiVinculo === parentKey);
          interleaved.push(...children);
        });
      } else if (reg === 'C170') {
        // Skip C170 as it was handled within C100 loop
        return;
      } else {
        // All other registers in their natural sequence
        const currentRegRecords = coreRecords.filter(r => r.reg === reg);
        interleaved.push(...currentRegRecords);
      }
    });

    // 3. Count for 9900
    const counts: Record<string, number> = {};
    interleaved.forEach(r => {
      counts[r.reg] = (counts[r.reg] || 0) + 1;
    });

    // 4. Generate 9900 records
    const block9Records: string[] = [];
    const sortedRegsFor9900 = Object.keys(counts).sort((a, b) => getSortKey(a).localeCompare(getSortKey(b)));
    
    sortedRegsFor9900.forEach(reg => {
      block9Records.push(`|9900|${reg}|${counts[reg]}|`);
    });
    
    const total9900Count = block9Records.length + 3;
    block9Records.push(`|9900|9900|${total9900Count}|`);
    block9Records.push(`|9900|9990|1|`);
    block9Records.push(`|9900|9999|1|`);

    const block9TotalLines = block9Records.length + 1; 
    const grandTotalLines = interleaved.length + block9TotalLines + 1;

    // 5. Final Assembly
    const outputLines = interleaved.map(r => {
      const sanitized = r.values.map(v => {
        let str = String(v).toUpperCase().trim();
        if (str.endsWith('.0')) str = str.slice(0, -2);
        return str;
      });
      return `|${sanitized.join('|')}|`;
    });

    outputLines.push(...block9Records);
    outputLines.push(`|9990|${block9TotalLines}|`);
    outputLines.push(`|9999|${grandTotalLines}|`);

    return outputLines.join('\r\n');
  }
}
