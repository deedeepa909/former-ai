import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  AnimatedButton,
  AnimatedCard,
  AnimatedCounter,
  FloatingElement,
} from '../components/motion/MotionPrimitives';
import { CsvPreviewResult } from '../types/market';
import { parseAndValidateCsvFile } from '../utils/csvParser';
import { formatFileSize, formatIndianNumber } from '../utils/formatters';

interface DataManagementPageProps {
  onPreviewChange?: (preview: CsvPreviewResult | null) => void;
  shareCsvWithAi?: boolean;
  onToggleShareCsvWithAi?: (share: boolean) => void;
}

export const DataManagementPage: React.FC<DataManagementPageProps> = ({
  onPreviewChange,
  shareCsvWithAi = false,
  onToggleShareCsvWithAi,
}) => {
  const prefersReduced = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CsvPreviewResult | null>(null);

  const handleFile = async (file: File) => {
    setIsParsing(true);
    setError(null);
    const outcome = await parseAndValidateCsvFile(file);
    setIsParsing(false);

    if (!outcome.ok) {
      setError(outcome.error);
      setPreview(null);
      onPreviewChange?.(null);
      return;
    }
    setPreview(outcome.data);
    onPreviewChange?.(outcome.data);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleLoadBundledSample = async () => {
    setIsParsing(true);
    setError(null);
    try {
      const sampleText = [
        'date,commodity,market,modal_price_rs_per_q,arrivals_q,demand_q,notes',
        '2026-06-01,Tomato,Davanagere,2030,1150,1000,"Morning auction, Grade A"',
        '2026-06-02,Tomato,Davanagere,2100,1180,1000,"Steady local arrivals"',
        '2026-06-03,Tomato,Davanagere,2075,,1000,"Missing arrivals cell example"',
        '2026-06-04,Tomato,Bengaluru,2545,860,1000,"High retail demand"',
        '2026-06-04,Tomato,Bengaluru,2545,860,1000,"High retail demand"',
        '2026-06-05,Tomato,Mysuru,2320,1000,1000,"Balanced arrivals"',
        '2026-06-06,Onion,Davanagere,1700,1250,1000,"Dry cured lots"',
        '2026-06-07,Onion,Bengaluru,1850,910,1000,"Good quality bulbs"',
        '2026-06-08,Onion,Mysuru,1920,1050,1000,""',
        '2026-06-09,Tomato,Davanagere,2210,1200,1000,"Afternoon lot cleared"',
        '2026-06-10,Onion,Davanagere,1835,1250,1000,"Standard mandi grade"',
        '2026-06-11,Tomato,Bengaluru,2695,860,1000,"Strong wholesale bidding"',
      ].join('\n');
      const sampleFile = new File([sampleText], 'sample.csv', {
        type: 'text/csv',
      });
      await handleFile(sampleFile);
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Privacy & Demo Data Notice */}
      <AnimatedCard
        index={0}
        hoverLift={false}
        className="card-surface flex flex-wrap items-center justify-between gap-3 border-[#FFE2AD] bg-[#FFF8ED] p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFE2AD]/80 text-[#B87520]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#192C22]">
              Local-Only CSV Validation &amp; Preview
            </h2>
            <p className="mt-0.5 text-xs text-[#192C22]/80">
              Files are parsed strictly in browser memory using Papa Parse and
              are never uploaded. Previewing a CSV never silently replaces the
              dashboard demo dataset.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AnimatedButton
            type="button"
            onClick={handleLoadBundledSample}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#174D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103D29]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#FFE2AD]" />
            Preview sample.csv
          </AnimatedButton>
          <a
            href="./sample.csv"
            download="sample.csv"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#192C22]/15 bg-white px-4 py-2 text-xs font-semibold text-[#192C22] hover:bg-[#F7F9F5]"
          >
            <Download className="h-3.5 w-3.5" />
            Download sample.csv
          </a>
        </div>
      </AnimatedCard>

      {/* Illustrated Drop Zone */}
      <AnimatedCard index={1} hoverLift={false}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`card-surface relative flex flex-col items-center justify-center overflow-hidden border-2 border-dashed p-8 text-center transition-colors ${
            isDragging
              ? 'border-[#174D35] bg-[#EEF7F1]'
              : 'border-[#192C22]/20 bg-white hover:border-[#247A4B]/60'
          }`}
        >
          <FloatingElement duration={4.5} yOffset={6}>
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF8ED] text-[#B87520] shadow-xs ring-1 ring-[#FFE2AD]">
              <UploadCloud className="h-8 w-8" strokeWidth={1.75} />
              <span className="absolute -right-2 -bottom-1 rounded-md bg-[#174D35] px-1.5 py-0.5 text-[9px] font-bold text-[#FFE2AD]">
                .CSV
              </span>
            </div>
          </FloatingElement>

          <h3 className="mt-4 text-base font-bold text-[#192C22]">
            Drop a CSV file here, or browse from disk
          </h3>
          <p className="mt-1 max-w-md text-xs text-[#65756B]">
            Supports quoted cells and skips empty lines. Maximum size 5 MB.
            Rejects non-CSV extensions, malformed quotes, blank/duplicate
            headers, inconsistent row widths, and empty datasets.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileInputChange}
            aria-label="Browse CSV files"
            className="sr-only"
          />

          <AnimatedButton
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#174D35] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#103D29] disabled:opacity-60"
          >
            {isParsing ? 'Validating CSV...' : 'Browse files'}
          </AnimatedButton>

          {isParsing && (
            <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[#E2EBE4]">
              <motion.div
                className="h-full bg-[#247A4B]"
                initial={{ width: '10%' }}
                animate={{ width: '90%' }}
                transition={{ duration: 0.5 }}
              />
            </div>
          )}
        </div>
      </AnimatedCard>

      {/* Validation Error State */}
      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={prefersReduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
            className="card-surface flex flex-wrap items-center justify-between gap-3 border-[#F7C6C2] bg-[#FEF1F0] p-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC5B52]" />
              <div>
                <p className="text-sm font-bold text-[#DC5B52]">
                  CSV Validation Failed
                </p>
                <p className="mt-0.5 text-xs text-[#192C22]">{error}</p>
              </div>
            </div>
            <AnimatedButton
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#192C22] shadow-xs hover:bg-[#F7F9F5]"
            >
              Choose another file
            </AnimatedButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Summary & Table */}
      <AnimatePresence>
        {preview && (
          <motion.section
            aria-label="CSV validation summary"
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
              <AnimatedCard index={0} className="card-surface p-4">
                <p className="text-xs text-[#65756B]">Filename</p>
                <p className="mt-1 truncate text-sm font-bold text-[#192C22]">
                  {preview.fileName}
                </p>
                <p className="mt-0.5 text-[11px] text-[#65756B]">
                  {formatFileSize(preview.fileSizeBytes)}
                </p>
              </AnimatedCard>

              <AnimatedCard index={1} className="card-surface p-4">
                <p className="text-xs text-[#65756B]">Total Data Rows</p>
                <p className="mt-1 text-xl font-bold text-[#192C22] tabular-nums">
                  <AnimatedCounter
                    value={preview.totalDataRows}
                    format={(n) => formatIndianNumber(n, 0)}
                  />
                </p>
                <p className="mt-0.5 text-[11px] text-[#65756B]">
                  Excluding header row
                </p>
              </AnimatedCard>

              <AnimatedCard index={2} className="card-surface p-4">
                <p className="text-xs text-[#65756B]">Missing Cells</p>
                <p className="mt-1 text-xl font-bold text-[#192C22] tabular-nums">
                  <AnimatedCounter
                    value={preview.missingCellCount}
                    format={(n) => formatIndianNumber(n, 0)}
                  />
                </p>
                <p className="mt-0.5 text-[11px] text-[#65756B]">
                  Blank values in rows
                </p>
              </AnimatedCard>

              <AnimatedCard index={3} className="card-surface p-4">
                <p className="text-xs text-[#65756B]">Repeated Rows</p>
                <p className="mt-1 text-xl font-bold text-[#192C22] tabular-nums">
                  <AnimatedCounter
                    value={preview.duplicateRowCount}
                    format={(n) => formatIndianNumber(n, 0)}
                  />
                </p>
                <p className="mt-0.5 text-[11px] text-[#65756B]">
                  Beyond first occurrence
                </p>
              </AnimatedCard>

              <AnimatedCard
                index={4}
                className="card-surface col-span-2 p-4 lg:col-span-1"
              >
                <p className="text-xs text-[#65756B]">Validation Status</p>
                <div className="mt-1.5">
                  {preview.status === 'Passed' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF7F1] px-3 py-1 text-xs font-bold text-[#174D35]">
                      <CheckCircle2 className="h-4 w-4" />
                      Passed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8ED] px-3 py-1 text-xs font-bold text-[#B87520]">
                      <AlertCircle className="h-4 w-4" />
                      Review
                    </span>
                  )}
                </div>
                {preview.issues.length > 0 && (
                  <p className="mt-1 text-[11px] text-[#B87520]">
                    {preview.issues.join(' · ')}
                  </p>
                )}
              </AnimatedCard>
            </div>

            <div className="card-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#192C22]/8 px-5 py-3.5">
                <h3 className="text-sm font-bold text-[#192C22]">
                  First {preview.previewRows.length} Data Rows Preview
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  {onToggleShareCsvWithAi && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#174D35]">
                      <input
                        type="checkbox"
                        checked={shareCsvWithAi}
                        onChange={(e) =>
                          onToggleShareCsvWithAi(e.target.checked)
                        }
                        className="h-3.5 w-3.5 rounded border-[#174D35] accent-[#174D35]"
                      />
                      Share summary with AgriPulse Assistant
                    </label>
                  )}
                  <span className="text-xs text-[#65756B]">
                    {preview.headers.length} columns
                  </span>
                </div>
              </div>
              <div className="max-h-96 overflow-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-[#F7F9F5] text-[#192C22] shadow-2xs">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold text-[#65756B]">
                        #
                      </th>
                      {preview.headers.map((header) => (
                        <th key={header} className="px-4 py-2.5 font-semibold">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#192C22]/6">
                    {preview.previewRows.map((row, rIdx) => {
                      const hasMissing = row.some((c) => c.trim() === '');
                      return (
                        <tr
                          key={rIdx}
                          className={
                            hasMissing
                              ? 'bg-[#FFF8ED]/55 hover:bg-[#FFF8ED]'
                              : 'hover:bg-[#F7F9F5]'
                          }
                        >
                          <td className="px-4 py-2.5 text-[#65756B] tabular-nums">
                            {rIdx + 1}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-4 py-2.5 text-[#192C22]"
                            >
                              {cell.trim() === '' ? (
                                <span className="rounded-full bg-[#FEF1F0] px-2 py-0.5 text-[11px] font-semibold text-[#DC5B52]">
                                  Missing
                                </span>
                              ) : (
                                cell
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
