'use client';

import { useState, useRef } from 'react';
import { Card, Button, Chip } from '@heroui/react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { useTranslation } from '../../i18n/LanguageContext';

type SplitMode = 'extract' | 'range' | 'every';

export default function SplitPdf() {
    const [mode, setMode] = useState<'single' | 'bulk'>('single');
    const [file, setFile] = useState<File | null>(null);
    const [bulkFiles, setBulkFiles] = useState<File[]>([]);
    const [totalPages, setTotalPages] = useState(0);
    const [splitMode, setSplitMode] = useState<SplitMode>('extract');
    const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
    const [rangeFrom, setRangeFrom] = useState(1);
    const [rangeTo, setRangeTo] = useState(1);
    const [everyN, setEveryN] = useState(1);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);
    const [justDropped, setJustDropped] = useState(false);
    const [bulkJustDropped, setBulkJustDropped] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const bulkFileInputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    const bulkDropZoneRef = useRef<HTMLDivElement>(null);
    const { t } = useTranslation();

    const showError = (message: string) => {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 right-4 bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-4 rounded-lg shadow-lg z-50 max-w-md transform transition-all duration-300 translate-x-full';
        errorDiv.innerHTML = `
      <div class="flex items-start gap-3">
        <svg class="w-6 h-6 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <div class="flex-1">
          <p class="font-semibold">${t.error}</p>
          <p class="text-sm mt-1 whitespace-pre-line">${message}</p>
        </div>
      </div>
    `;
        document.body.appendChild(errorDiv);
        setTimeout(() => errorDiv.classList.remove('translate-x-full'), 10);
        setTimeout(() => {
            errorDiv.classList.add('translate-x-full');
            setTimeout(() => document.body.removeChild(errorDiv), 300);
        }, 5000);
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 KB';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleSingleFileSelect = async (selectedFile: File) => {
        if (selectedFile.type !== 'application/pdf') {
            showError(`${t.onlyPdfSupported}\n"${selectedFile.name}"`);
            return;
        }
        try {
            const bytes = await selectedFile.arrayBuffer();
            const pdf = await PDFDocument.load(bytes);
            const count = pdf.getPageCount();
            setFile(selectedFile);
            setTotalPages(count);
            // Select all pages by default
            const allPages = new Set<number>();
            for (let i = 1; i <= count; i++) allPages.add(i);
            setSelectedPages(allPages);
            setRangeFrom(1);
            setRangeTo(count);
            setDone(false);
        } catch {
            showError(t.splitLoadError);
        }
    };

    const handleFileInputChange = () => {
        const f = fileInputRef.current?.files?.[0];
        if (f) handleSingleFileSelect(f);
    };

    const handleBulkFileSelect = () => {
        const allFiles = Array.from(bulkFileInputRef.current?.files || []);
        const pdfFiles = allFiles.filter(f => f.type === 'application/pdf');
        const rejected = allFiles.filter(f => f.type !== 'application/pdf');

        if (rejected.length > 0) {
            showError(`${t.onlyPdfSupported}\n\n${rejected.map(f => `• ${f.name}`).join('\n')}`);
        }
        if (pdfFiles.length > 0) {
            setBulkFiles(pdfFiles);
            setDone(false);
        }
    };

    const togglePage = (page: number) => {
        setSelectedPages(prev => {
            const newSelected = new Set(prev);
            if (newSelected.has(page)) newSelected.delete(page);
            else newSelected.add(page);
            return newSelected;
        });
    };

    const selectAllPages = () => {
        const all = new Set<number>();
        for (let i = 1; i <= totalPages; i++) all.add(i);
        setSelectedPages(all);
    };

    const deselectAllPages = () => {
        setSelectedPages(new Set());
    };

    const getPagesTtoExtract = (): number[] => {
        switch (splitMode) {
            case 'extract':
                return Array.from(selectedPages).sort((a, b) => a - b);
            case 'range': {
                const pages: number[] = [];
                for (let i = rangeFrom; i <= rangeTo; i++) pages.push(i);
                return pages;
            }
            case 'every': {
                const pages: number[] = [];
                for (let i = 1; i <= totalPages; i += everyN) pages.push(i);
                return pages;
            }
            default:
                return [];
        }
    };

    const splitSinglePdf = async () => {
        if (!file) return;
        const pages = getPagesTtoExtract();
        if (pages.length === 0) {
            showError(t.splitSelectAtLeast1);
            return;
        }

        setProcessing(true);
        setProgress(0);

        try {
            const fileBytes = await file.arrayBuffer();
            const srcPdf = await PDFDocument.load(fileBytes);

            if (pages.length === 1) {
                const newPdf = await PDFDocument.create();
                const [copiedPage] = await newPdf.copyPages(srcPdf, [pages[0] - 1]);
                newPdf.addPage(copiedPage);
                const pdfBytes = await newPdf.save();
                const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                const nameWithoutExt = file.name.replace(/\.pdf$/i, '');
                a.download = `${nameWithoutExt}_page${pages[0]}.pdf`;
                a.click();
                URL.revokeObjectURL(url);
            } else {
                const zip = new JSZip();
                for (let i = 0; i < pages.length; i++) {
                    const newPdf = await PDFDocument.create();
                    const [copiedPage] = await newPdf.copyPages(srcPdf, [pages[i] - 1]);
                    newPdf.addPage(copiedPage);
                    const pdfBytes = await newPdf.save();
                    const nameWithoutExt = file.name.replace(/\.pdf$/i, '');
                    zip.file(`${nameWithoutExt}_page${pages[i]}.pdf`, pdfBytes);
                    setProgress(Math.round(((i + 1) / pages.length) * 100));
                }
                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(zipBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${file.name.replace(/\.pdf$/i, '')}_split.zip`;
                a.click();
                URL.revokeObjectURL(url);
            }
            setDone(true);
        } catch (err) {
            showError(t.splitError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const splitBulk = async () => {
        if (bulkFiles.length === 0) return;
        setProcessing(true);
        setProgress(0);

        try {
            const zip = new JSZip();

            for (let i = 0; i < bulkFiles.length; i++) {
                const f = bulkFiles[i];
                const fileBytes = await f.arrayBuffer();
                const srcPdf = await PDFDocument.load(fileBytes);
                const pageCount = srcPdf.getPageCount();
                const nameWithoutExt = f.name.replace(/\.pdf$/i, '');
                const folder = zip.folder(nameWithoutExt)!;

                for (let p = 0; p < pageCount; p++) {
                    const newPdf = await PDFDocument.create();
                    const [copiedPage] = await newPdf.copyPages(srcPdf, [p]);
                    newPdf.addPage(copiedPage);
                    const pdfBytes = await newPdf.save();
                    folder.file(`${nameWithoutExt}_page${p + 1}.pdf`, pdfBytes);
                }

                setProgress(Math.round(((i + 1) / bulkFiles.length) * 100));
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'split_pdfs.zip';
            a.click();
            URL.revokeObjectURL(url);
            setDone(true);
        } catch (err) {
            showError(t.splitBulkError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    /* ── Shared: split options UI ── */
    const SplitOptions = () => (
        <div>
            <div className="flex flex-wrap gap-2 mb-4">
                <Button onClick={() => setSplitMode('extract')} variant={splitMode === 'extract' ? 'primary' : 'secondary'} className="text-sm">{t.selectPages}</Button>
                <Button onClick={() => setSplitMode('range')} variant={splitMode === 'range' ? 'primary' : 'secondary'} className="text-sm">{t.pageRange}</Button>
                <Button onClick={() => setSplitMode('every')} variant={splitMode === 'every' ? 'primary' : 'secondary'} className="text-sm">{t.everyNPages}</Button>
            </div>

            {splitMode === 'extract' && (
                <div>
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <Button onClick={selectAllPages} variant="secondary" className="text-xs">{t.selectAll}</Button>
                        <Button onClick={deselectAllPages} variant="secondary" className="text-xs">{t.deselectAll}</Button>
                        <Chip variant="primary" className="bg-primary text-primary-foreground ml-auto">{selectedPages.size} / {totalPages}</Chip>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 max-h-64 overflow-y-auto custom-scrollbar pr-1 p-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                            const isSelected = selectedPages.has(page);
                            return (
                                <button
                                    key={page}
                                    onClick={() => togglePage(page)}
                                    title={`Page ${page}`}
                                    className={[
                                        'relative flex flex-col items-center justify-center rounded-lg transition-all duration-150 select-none',
                                        'aspect-square h-12 text-xs font-semibold border-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                        isSelected
                                            ? 'bg-primary border-primary text-primary-foreground shadow-md scale-95'
                                            : 'bg-default-100 border-default-200 text-foreground hover:border-primary hover:bg-default-200 hover:scale-95',
                                    ].join(' ')}
                                >
                                    {isSelected && (
                                        <svg className="absolute top-0.5 right-0.5 w-3 h-3 opacity-80" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                    )}
                                    <span>{page}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {splitMode === 'range' && (
                <div className="flex items-center gap-3">
                    <label className="text-foreground font-medium">{t.from}</label>
                    <input
                        type="number" min={1} max={totalPages} value={rangeFrom}
                        onChange={(e) => setRangeFrom(Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)))}
                        className="w-20 px-3 py-2 text-center font-semibold rounded-lg border-2 border-default-200 bg-default-100 text-foreground focus:border-primary focus:outline-none"
                    />
                    <label className="text-foreground font-medium">{t.to}</label>
                    <input
                        type="number" min={1} max={totalPages} value={rangeTo}
                        onChange={(e) => setRangeTo(Math.max(1, Math.min(totalPages, parseInt(e.target.value) || 1)))}
                        className="w-20 px-3 py-2 text-center font-semibold rounded-lg border-2 border-default-200 bg-default-100 text-foreground focus:border-primary focus:outline-none"
                    />
                    <span className="text-foreground-400 text-sm">{t.of} {totalPages}</span>
                </div>
            )}

            {splitMode === 'every' && (
                <div className="flex items-center gap-3">
                    <label className="text-foreground font-medium">{t.extractEvery}</label>
                    <input
                        type="number" min={1} max={totalPages} value={everyN}
                        onChange={(e) => setEveryN(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-20 px-3 py-2 text-center font-semibold rounded-lg border-2 border-default-200 bg-default-100 text-foreground focus:border-primary focus:outline-none"
                    />
                    <label className="text-foreground font-medium">{t.pages}</label>
                    <span className="text-foreground-400 text-sm">{t.filesCount(Math.ceil(totalPages / everyN))}</span>
                </div>
            )}
        </div>
    );

    const SplitButton = () => (
        <>
            <Button
                onClick={splitSinglePdf}
                isDisabled={processing}
                variant="primary"
                className="w-full bg-gradient-to-r from-primary to-secondary"
            >
                {processing ? t.splitBtnSplitting : done ? t.splitBtnDone : t.splitBtnDownload}
            </Button>
            {processing && (
                <div className="mt-4">
                    <div className="bg-default-200 rounded-full h-4 overflow-hidden">
                        <div className="progress-bar bg-gradient-to-r from-primary to-secondary h-full flex items-center justify-center text-xs text-white font-semibold" style={{ width: `${progress}%` }}>{progress}%</div>
                    </div>
                </div>
            )}
        </>
    );

    const BulkSplitButton = () => (
        <>
            <Button
                onClick={splitBulk}
                isDisabled={processing}
                variant="primary"
                className="w-full bg-gradient-to-r from-primary to-secondary"
            >
                {processing ? t.splitBtnSplitting : done ? t.splitBulkBtnDone : t.splitBulkBtnLabel(bulkFiles.length)}
            </Button>
            {processing && (
                <div className="mt-4">
                    <div className="bg-default-200 rounded-full h-4 overflow-hidden">
                        <div className="progress-bar bg-gradient-to-r from-primary to-secondary h-full flex items-center justify-center text-xs text-white font-semibold" style={{ width: `${progress}%` }}>{progress}%</div>
                    </div>
                </div>
            )}
        </>
    );

    return (
        <div>
            {/* Hidden file inputs — rendered once, shared across all drop zones */}
            <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleFileInputChange} />
            <input ref={bulkFileInputRef} type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={handleBulkFileSelect} />

            {/* Mode Toggle */}
            <div className="flex gap-3 mb-6 justify-center">
                <Button onClick={() => { setMode('single'); setDone(false); }} variant={mode === 'single' ? 'primary' : 'secondary'}>{t.singlePdf}</Button>
                <Button onClick={() => { setMode('bulk'); setDone(false); }} variant={mode === 'bulk' ? 'primary' : 'secondary'}>{t.bulkSplit}</Button>
            </div>

            {/* ════════════ SINGLE MODE ════════════ */}
            {mode === 'single' && (
                <>
                    {/* ── Initial drop zone ── */}
                    {!file && (
                        <Card
                            ref={dropZoneRef}
                            variant="secondary"
                            className={`drop-zone border-2 border-dashed transition-all cursor-pointer mb-6 ${justDropped ? 'drop-success border-success bg-success-50 dark:bg-success-100/10' : 'border-default-300 hover:border-primary hover:bg-default-100'}`}
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e: React.DragEvent) => { e.preventDefault(); dropZoneRef.current?.classList.add('drag-over'); }}
                            onDragLeave={() => dropZoneRef.current?.classList.remove('drag-over')}
                            onDrop={(e: React.DragEvent) => {
                                e.preventDefault();
                                dropZoneRef.current?.classList.remove('drag-over');
                                const f = e.dataTransfer.files[0];
                                if (f) { setJustDropped(true); setTimeout(() => setJustDropped(false), 1000); handleSingleFileSelect(f); }
                            }}
                        >
                            <Card.Content className="text-center p-8">
                                <svg className="w-16 h-16 mx-auto mb-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                                </svg>
                                <p className="text-lg font-semibold text-foreground mb-2">{t.splitDropTitle}</p>
                                <p className="text-sm text-foreground-500">{t.splitDropSubtitle}</p>
                            </Card.Content>
                        </Card>
                    )}

                    {/* ── Post-upload: mobile stacked ── */}
                    {file && (
                        <div className="lg:hidden fade-in">
                            {/* Mini drop zone to re-upload */}
                            <Card
                                ref={dropZoneRef}
                                variant="secondary"
                                className={`drop-zone border-2 border-dashed transition-all cursor-pointer mb-4 ${justDropped ? 'drop-success border-success bg-success-50 dark:bg-success-100/10' : 'border-default-300 hover:border-primary hover:bg-default-100'}`}
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e: React.DragEvent) => { e.preventDefault(); dropZoneRef.current?.classList.add('drag-over'); }}
                                onDragLeave={() => dropZoneRef.current?.classList.remove('drag-over')}
                                onDrop={(e: React.DragEvent) => {
                                    e.preventDefault();
                                    dropZoneRef.current?.classList.remove('drag-over');
                                    const f = e.dataTransfer.files[0];
                                    if (f) { setJustDropped(true); setTimeout(() => setJustDropped(false), 1000); handleSingleFileSelect(f); }
                                }}
                            >
                                <Card.Content className="text-center p-4">
                                    <p className="text-sm font-semibold text-foreground">{file.name}</p>
                                    <p className="text-xs text-foreground-500">{t.splitDropInfo(totalPages, formatFileSize(file.size))}</p>
                                </Card.Content>
                            </Card>
                            <div className="mb-4">
                                <h3 className="text-lg font-semibold text-foreground mb-4">{t.splitOptions}</h3>
                                <SplitOptions />
                            </div>
                            <div className="mt-6">
                                <SplitButton />
                            </div>
                        </div>
                    )}

                    {/* ── Post-upload: DESKTOP 2-COL ── */}
                    {file && (
                        <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                            {/* Left: file dropzone + try another */}
                            <div className="flex flex-col gap-4">
                                <Card
                                    ref={dropZoneRef}
                                    variant="secondary"
                                    className={`drop-zone border-2 border-dashed transition-all cursor-pointer ${justDropped ? 'drop-success border-success bg-success-50 dark:bg-success-100/10' : 'border-default-300 hover:border-primary hover:bg-default-100'}`}
                                    onClick={() => fileInputRef.current?.click()}
                                    onDragOver={(e: React.DragEvent) => { e.preventDefault(); dropZoneRef.current?.classList.add('drag-over'); }}
                                    onDragLeave={() => dropZoneRef.current?.classList.remove('drag-over')}
                                    onDrop={(e: React.DragEvent) => {
                                        e.preventDefault();
                                        dropZoneRef.current?.classList.remove('drag-over');
                                        const f = e.dataTransfer.files[0];
                                        if (f) { setJustDropped(true); setTimeout(() => setJustDropped(false), 1000); handleSingleFileSelect(f); }
                                    }}
                                >
                                    <Card.Content className="text-center py-6 px-4">
                                        <svg className="w-10 h-10 mx-auto mb-2 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                                        </svg>
                                        <p className="text-sm font-semibold text-foreground truncate">{file.name}</p>
                                        <p className="text-xs text-foreground-500">{t.splitDropInfo(totalPages, formatFileSize(file.size))}</p>
                                    </Card.Content>
                                </Card>
                                <Button variant="outline" onClick={() => { setFile(null); setDone(false); }} className="flex items-center justify-center gap-2 w-full">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    {t.tryAnotherFile}
                                </Button>
                            </div>

                            {/* Right: title + mode selector + split button */}
                            <div className="flex flex-col gap-4 pt-1">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolSplitLabel}</h2>
                                    <p className="text-foreground-500 text-sm">{t.toolSplitDesc}</p>
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-foreground mb-3">{t.splitOptions}</h3>
                                    <SplitOptions />
                                </div>
                                <SplitButton />
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* ════════════ BULK MODE ════════════ */}
            {mode === 'bulk' && (
                <>
                    {/* ── Initial drop zone ── */}
                    {bulkFiles.length === 0 && (
                        <Card
                            ref={bulkDropZoneRef}
                            variant="secondary"
                            className={`drop-zone border-2 border-dashed transition-all cursor-pointer mb-6 ${bulkJustDropped ? 'drop-success border-success bg-success-50 dark:bg-success-100/10' : 'border-default-300 hover:border-primary hover:bg-default-100'}`}
                            onClick={() => bulkFileInputRef.current?.click()}
                            onDragOver={(e: React.DragEvent) => { e.preventDefault(); bulkDropZoneRef.current?.classList.add('drag-over'); }}
                            onDragLeave={() => bulkDropZoneRef.current?.classList.remove('drag-over')}
                            onDrop={(e: React.DragEvent) => {
                                e.preventDefault();
                                bulkDropZoneRef.current?.classList.remove('drag-over');
                                const droppedFiles = Array.from(e.dataTransfer.files).filter((f: File) => f.type === 'application/pdf');
                                if (droppedFiles.length > 0) { setBulkJustDropped(true); setTimeout(() => setBulkJustDropped(false), 1000); setBulkFiles(droppedFiles); setDone(false); }
                            }}
                        >
                            <Card.Content className="text-center p-8">
                                <input ref={bulkFileInputRef} type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={handleBulkFileSelect} />
                                <svg className="w-16 h-16 mx-auto mb-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                                </svg>
                                <p className="text-lg font-semibold text-foreground mb-2">{t.bulkDropTitle}</p>
                                <p className="text-sm text-foreground-500">{t.bulkSplitDropSubtitle}</p>
                            </Card.Content>
                        </Card>
                    )}

                    {/* ── Post-upload: mobile stacked ── */}
                    {bulkFiles.length > 0 && (
                        <div className="lg:hidden fade-in">
                            <div className="flex gap-3 mb-5">
                                <Button variant="outline" onClick={() => { setBulkFiles([]); setDone(false); }} className="flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    {t.startOver}
                                </Button>
                            </div>
                            <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                                {t.filesToSplit} <Chip variant="primary" className="bg-primary text-primary-foreground">{bulkFiles.length}</Chip>
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto custom-scrollbar mb-4">
                                {bulkFiles.map((f, i) => (
                                    <Card key={`${f.name}-${i}`} variant="secondary" className="bg-default-100">
                                        <Card.Content className="p-3">
                                            <div className="relative mb-2 aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40 flex items-center justify-center">
                                                <svg viewBox="0 0 40 50" className="w-10 h-12">
                                                    {/* Document body */}
                                                    <path d="M6 0h20l12 14v32a2 2 0 01-2 2H6a2 2 0 01-2-2V2a2 2 0 012-2z" fill="#fff1f2" stroke="#fca5a5" strokeWidth="1.5" />
                                                    {/* Folded corner */}
                                                    <path d="M26 0l12 14H28a2 2 0 01-2-2V0z" fill="#fca5a5" />
                                                    {/* Red label */}
                                                    <rect x="4" y="30" width="32" height="16" rx="2" fill="#ef4444" />
                                                    {/* PDF text */}
                                                    <text x="20" y="42" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white" fontFamily="Arial, sans-serif" letterSpacing="0.5">PDF</text>
                                                </svg>
                                                <button onClick={() => { setBulkFiles(prev => prev.filter((_, idx) => idx !== i)); setDone(false); }} title="Remove" className="absolute top-2 right-2 bg-danger text-white rounded-full p-1.5 shadow hover:bg-danger-600 transition-colors z-10">
                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                </button>
                                            </div>
                                            <p className="text-xs font-medium text-foreground truncate" title={f.name}>{f.name}</p>
                                            <p className="text-xs text-foreground-400">{formatFileSize(f.size)}</p>
                                        </Card.Content>
                                    </Card>
                                ))}
                            </div>
                            <BulkSplitButton />
                        </div>
                    )}

                    {/* ── Post-upload: DESKTOP 2-COL ── */}
                    {bulkFiles.length > 0 && (
                        <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                            {/* Left: file list */}
                            <div>
                                <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                    {t.filesToSplit} <Chip variant="primary" className="bg-primary text-primary-foreground">{bulkFiles.length}</Chip>
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto custom-scrollbar">
                                    {bulkFiles.map((f, i) => (
                                        <Card key={`${f.name}-${i}`} variant="secondary" className="bg-default-100">
                                            <Card.Content className="p-3">
                                                <div className="relative mb-2 aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40 flex items-center justify-center">
                                                    <svg viewBox="0 0 40 50" className="w-10 h-12">
                                                        {/* Document body */}
                                                        <path d="M6 0h20l12 14v32a2 2 0 01-2 2H6a2 2 0 01-2-2V2a2 2 0 012-2z" fill="#fff1f2" stroke="#fca5a5" strokeWidth="1.5" />
                                                        {/* Folded corner */}
                                                        <path d="M26 0l12 14H28a2 2 0 01-2-2V0z" fill="#fca5a5" />
                                                        {/* Red label */}
                                                        <rect x="4" y="30" width="32" height="16" rx="2" fill="#ef4444" />
                                                        {/* PDF text */}
                                                        <text x="20" y="42" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white" fontFamily="Arial, sans-serif" letterSpacing="0.5">PDF</text>
                                                    </svg>
                                                    <button onClick={() => { setBulkFiles(prev => prev.filter((_, idx) => idx !== i)); setDone(false); }} title="Remove" className="absolute top-2 right-2 bg-danger text-white rounded-full p-1.5 shadow hover:bg-danger-600 transition-colors z-10">
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                    </button>
                                                </div>
                                                <p className="text-xs font-medium text-foreground truncate" title={f.name}>{f.name}</p>
                                                <p className="text-xs text-foreground-400">{formatFileSize(f.size)}</p>
                                            </Card.Content>
                                        </Card>
                                    ))}
                                </div>
                            </div>

                            {/* Right: title + add more + start over + button */}
                            <div className="flex flex-col gap-4 pt-1">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolSplitLabel}</h2>
                                    <p className="text-foreground-500 text-sm">{t.toolSplitDesc}</p>
                                </div>
                                <button
                                    onClick={() => bulkFileInputRef.current?.click()}
                                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
                                    onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        e.currentTarget.classList.remove('drag-over');
                                        const dropped = Array.from(e.dataTransfer.files).filter((f: File) => f.type === 'application/pdf');
                                        if (dropped.length > 0) { setBulkFiles(prev => [...prev, ...dropped]); setDone(false); }
                                    }}
                                    className="add-more-tile drop-zone w-full border-2 border-dashed border-default-300 hover:border-primary hover:bg-default-100 rounded-xl transition-all flex flex-col items-center justify-center gap-2 py-5 px-4 text-foreground-400 hover:text-primary cursor-pointer"
                                >
                                    <svg className="upload-icon w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    <span className="text-sm font-semibold">{t.addMoreFiles}</span>
                                    <span className="text-xs text-foreground-400">{t.bulkSplitDropSubtitle}</span>
                                </button>
                                <input ref={bulkFileInputRef} type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={handleBulkFileSelect} />
                                <Button variant="outline" onClick={() => { setBulkFiles([]); setDone(false); }} className="flex items-center justify-center gap-2 w-full">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    {t.startOver}
                                </Button>
                                <BulkSplitButton />
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Success */}
            {done && (
                <Card variant="secondary" className="bg-success-50 dark:bg-success-100/10 border-2 border-success mt-4 fade-in">
                    <Card.Content className="text-center p-4">
                        <p className="text-lg font-bold text-success">{mode === 'single' ? t.splitSuccess : t.splitSuccess}</p>
                        <p className="text-sm text-foreground-500 mt-1">{t.splitSuccessSub}</p>
                    </Card.Content>
                </Card>
            )}
        </div>
    );
}
