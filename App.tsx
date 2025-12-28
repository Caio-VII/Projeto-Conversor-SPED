
import React, { useState, useCallback, useRef } from 'react';
import { 
  FileUp, 
  FileText, 
  Database, 
  RefreshCw, 
  Download, 
  AlertCircle, 
  Terminal, 
  Settings,
  Table as TableIcon,
  ChevronRight,
  ChevronDown,
  Layout,
  FileSpreadsheet
} from 'lucide-react';
import { SpedProcessor } from './services/spedProcessor';
import { ExcelService } from './services/excelService';
import { SpedFile, SpedRecord } from './types';
import { SPED_LAYOUTS } from './constants';

const App: React.FC = () => {
  const [fileData, setFileData] = useState<SpedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<string[]>(["System Initialized...", "Awaiting SPED Fiscal file..."]);
  const [viewMode, setViewMode] = useState<'grid' | 'stats' | 'raw'>('grid');
  const [filterReg, setFilterReg] = useState<string>('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev.slice(-19), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    addLog(`Loading TXT file: ${file.name}`);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        const parsed = SpedProcessor.parse(content, file.name);
        setFileData(parsed);
        addLog(`TXT Import complete. Sequence: ${parsed.regOrder.join(' > ')}`);
        addLog(`Records: ${parsed.records.length}`);
        setIsProcessing(false);
      } catch (err) {
        addLog(`Error parsing TXT: ${err}`);
        setIsProcessing(false);
      }
    };
    reader.readAsText(file);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    addLog(`Reading Excel: ${file.name}`);

    try {
      const imported = await ExcelService.importFromExcel(file);
      const records = imported.records || [];
      const totals: Record<string, number> = {};
      records.forEach(r => totals[r.reg] = (totals[r.reg] || 0) + 1);

      setFileData({
        name: imported.name || 'imported_excel.txt',
        records: records,
        totals: totals,
        rawContent: 'EXCEL_IMPORT_MODE',
        layoutVersion: records[0]?.values[1] || 'Unknown',
        regOrder: imported.regOrder || []
      });
      addLog(`Excel Import complete. Sheets preserved: ${imported.regOrder?.join(' > ')}`);
    } catch (err) {
      addLog(`Error importing Excel: ${err}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadExcel = () => {
    if (!fileData) return;
    addLog("Exporting to Excel (preserving file structure order)...");
    ExcelService.exportToExcel(fileData);
    addLog("Excel generated with correct tab sequence.");
  };

  const downloadNewTxt = () => {
    if (!fileData) return;
    addLog("Recalculating Block 9 and restoring SPED sequence...");
    const content = SpedProcessor.generateTxt(fileData.records);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FISCA_RECONSTRUCTED_${fileData.name.replace('.xlsx', '').replace('.txt', '')}.txt`;
    link.click();
    addLog("SPED TXT generated successfully.");
  };

  const filteredRecords = fileData?.records.filter(r => 
    filterReg ? r.reg.includes(filterReg.toUpperCase()) : true
  ).slice(0, 100) || [];

  return (
    <div className="flex flex-col h-screen bg-slate-950 overflow-hidden">
      <header className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-900/20">
            <Database className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Projeto Fisca! <span className="text-blue-400">Web</span></h1>
            <p className="text-xs text-slate-400 font-medium">Brazil SPED Fiscal Processor v2.6.0</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-700 text-slate-300 rounded-md transition-all font-medium text-xs active:scale-95"
            >
              <FileUp className="w-3.5 h-3.5" /> Import TXT
            </button>
            <button 
              onClick={() => excelInputRef.current?.click()}
              className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-700 text-slate-300 rounded-md transition-all font-medium text-xs active:scale-95"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Import Excel
            </button>
          </div>

          <div className="h-8 w-px bg-slate-800 mx-2" />

          <button 
            disabled={!fileData}
            onClick={downloadExcel}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-md transition-all font-medium text-sm shadow-md active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> Export Excel
          </button>

          <button 
            disabled={!fileData}
            onClick={downloadNewTxt}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-md transition-all font-medium text-sm shadow-md active:scale-95"
          >
            <Download className="w-4 h-4" /> Export SPED (TXT)
          </button>
          
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".txt" />
          <input type="file" ref={excelInputRef} onChange={handleExcelUpload} className="hidden" accept=".xlsx,.xls" />
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <nav className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col p-4 gap-2">
          <div className="mb-6">
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest px-2 mb-2 block">Navigation</label>
            <NavItem active={viewMode === 'grid'} onClick={() => setViewMode('grid')} icon={<TableIcon size={18}/>} label="Data Grid" />
            <NavItem active={viewMode === 'stats'} onClick={() => setViewMode('stats')} icon={<Layout size={18}/>} label="Block Statistics" />
            <NavItem active={viewMode === 'raw'} onClick={() => setViewMode('raw')} icon={<Terminal size={18}/>} label="Raw Console" />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest px-2 mb-2 block">Quick Filters</label>
            <div className="relative px-2">
              <input 
                value={filterReg}
                onChange={(e) => setFilterReg(e.target.value)}
                placeholder="Search Reg (e.g. C100)"
                className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="mt-auto bg-slate-950/50 rounded-xl p-4 border border-slate-800">
             <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500">Status</span>
                <span className={`flex h-2 w-2 rounded-full shadow-[0_0_8px] ${isProcessing ? 'bg-amber-500 animate-pulse shadow-amber-500/50' : 'bg-emerald-500 shadow-emerald-500/50'}`}></span>
             </div>
             <p className="text-[11px] text-slate-400 leading-relaxed italic">
               "{isProcessing ? "Processing fiscal data hierarchy..." : "System idle. Operational."}"
             </p>
          </div>
        </nav>

        <section className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto p-6">
            {!fileData ? (
               <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
                  <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800 shadow-inner">
                    <FileText className="w-10 h-10 text-slate-700" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-300">Structure Engine Active</h2>
                    <p className="text-slate-500 max-w-xs mx-auto">Upload a SPED TXT or Excel. Tab order and record hierarchy are preserved.</p>
                  </div>
               </div>
            ) : (
              <>
                {viewMode === 'grid' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-white flex items-center gap-2">
                        <TableIcon size={20} className="text-blue-400" /> 
                        Record Explorer <span className="text-slate-500 text-sm font-normal">Showing first 100 entries</span>
                      </h3>
                      <div className="flex gap-2">
                        {fileData.regOrder.slice(0, 8).map(r => (
                          <span key={r} className="text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded border border-slate-700">{r}</span>
                        ))}
                        {fileData.regOrder.length > 8 && <span className="text-[9px] text-slate-600 self-center">...</span>}
                      </div>
                    </div>
                    
                    <div className="border border-slate-800 rounded-xl bg-slate-900/50 overflow-hidden shadow-2xl">
                      <table className="w-full text-left border-collapse table-auto">
                        <thead>
                          <tr className="bg-slate-800/80 text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                            <th className="px-4 py-3 border-b border-slate-800">Line</th>
                            <th className="px-4 py-3 border-b border-slate-800">REG</th>
                            <th className="px-4 py-3 border-b border-slate-800">Data Preview</th>
                            <th className="px-4 py-3 border-b border-slate-800">Parent Link (Key)</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm text-slate-300 divide-y divide-slate-800/50">
                          {filteredRecords.map((rec) => (
                            <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors group">
                              <td className="px-4 py-3 mono text-slate-500 text-xs">{rec.lineNumber || 'NEW'}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  rec.reg === 'C100' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 
                                  rec.reg === 'C170' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                                  'bg-slate-700/30 text-slate-400 border border-slate-600/30'
                                }`}>
                                  {rec.reg}
                                </span>
                              </td>
                              <td className="px-4 py-3 mono truncate max-w-xs text-xs">
                                {rec.values.slice(1, 5).join(' | ')}...
                              </td>
                              <td className="px-4 py-3 mono text-[10px] text-slate-500">
                                {rec.chavePaiVinculo || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {viewMode === 'stats' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.entries(fileData.totals).map(([reg, count]) => {
                      const countValue = Number(count);
                      const totalRecords = fileData.records.length;
                      return (
                        <div key={reg} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm group hover:border-blue-500/50 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-3xl font-bold text-white mono">{countValue}</span>
                            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded font-bold uppercase tracking-tight">{reg}</span>
                          </div>
                          <p className="text-sm text-slate-500">
                            Total records for {reg === 'C100' ? 'Invoices' : reg === 'C170' ? 'Item Details' : `Register ${reg}`}
                          </p>
                          <div className="mt-4 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                             <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min(100, (countValue / (totalRecords || 1)) * 100)}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {viewMode === 'raw' && (
                  <div className="h-full bg-slate-950 border border-slate-800 rounded-xl p-4 mono text-xs text-slate-400 overflow-auto whitespace-pre">
                    {fileData.rawContent === 'EXCEL_IMPORT_MODE' ? 'File imported from Excel. Raw TXT preview unavailable.' : fileData.rawContent.split('\n').slice(0, 500).join('\n')}
                  </div>
                )}
              </>
            )}
          </div>

          <footer className="h-64 bg-slate-900 border-t border-slate-800 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center gap-2">
                <Terminal size={14} className="text-slate-400" />
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">System Engine Logs</span>
              </div>
              <button onClick={() => setLogs([])} className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors">Clear Console</button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto mono text-[12px] space-y-1 bg-slate-950/30">
              {logs.map((log, i) => (
                <div key={i} className="flex gap-3">
                   <span className="text-slate-600 select-none">{i + 1}</span>
                   <span className={`${log.includes('Error') ? 'text-red-400' : log.includes('complete') ? 'text-emerald-400' : 'text-slate-300'}`}>
                    {log}
                   </span>
                </div>
              ))}
            </div>
          </footer>
        </section>
      </main>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium ${
      active ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
    }`}
  >
    {icon}
    {label}
  </button>
);

export default App;
