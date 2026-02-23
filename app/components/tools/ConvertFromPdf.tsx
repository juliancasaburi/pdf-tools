'use client';

import { useState, useRef, useCallback } from 'react';
import { Card, Button, Chip } from '@heroui/react';
import JSZip from 'jszip';
import { useTranslation } from '../../i18n/LanguageContext';

export default function ConvertFromPdf() {
    const [mode, setMode] = useState<'single' | 'bulk'>('single');
    const [file, setFile] = useState<File | null>(null);
    const [bulkFiles, setBulkFiles] = useState<File[]>([]);
    const [format, setFormat] = useState<'png' | 'jpeg'>('png');
    const [scale, setScale] = useState(2);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);
    const [justDropped, setJustDropped] = useState(false);
    const [bulkJustDropped, setBulkJustDropped] = useState(false);
    const [previewImages, setPreviewImages] = useState<string[]>([]);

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

    const getPdfJs = useCallback(async () => {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
        return pdfjsLib;
    }, []);

    const renderPage = async (pdfDoc: any, pageNum: number, scaleFactor: number, outputFormat: 'png' | 'jpeg'): Promise<Blob> => {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: scaleFactor });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d')!;

        await page.render({ canvasContext: ctx, viewport }).promise;

        return new Promise((resolve) => {
            canvas.toBlob(
                (blob) => resolve(blob!),
                outputFormat === 'png' ? 'image/png' : 'image/jpeg',
                outputFormat === 'jpeg' ? 0.92 : undefined
            );
        });
    };

    const handleSingleFileSelect = (selectedFile: File) => {
        if (selectedFile.type !== 'application/pdf') {
            showError(`${t.onlyPdfSupported}\n"${selectedFile.name}"`);
            return;
        }
        setFile(selectedFile);
        setDone(false);
        setPreviewImages([]);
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

    const convertSingle = async () => {
        if (!file) return;
        setProcessing(true);
        setProgress(0);
        setPreviewImages([]);

        try {
            const pdfjsLib = await getPdfJs();
            const arrayBuffer = await file.arrayBuffer();
            const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            const numPages = pdfDoc.numPages;

            if (numPages === 1) {
                const blob = await renderPage(pdfDoc, 1, scale, format);
                setProgress(100);
                const url = URL.createObjectURL(blob);
                setPreviewImages([url]);

                const a = document.createElement('a');
                a.href = url;
                const nameWithoutExt = file.name.replace(/\.pdf$/i, '');
                a.download = `${nameWithoutExt}.${format}`;
                a.click();
            } else {
                const zip = new JSZip();
                const previews: string[] = [];
                for (let i = 1; i <= numPages; i++) {
                    const blob = await renderPage(pdfDoc, i, scale, format);
                    const nameWithoutExt = file.name.replace(/\.pdf$/i, '');
                    zip.file(`${nameWithoutExt}_page${i}.${format}`, blob);

                    if (i <= 4) {
                        previews.push(URL.createObjectURL(blob));
                    }

                    setProgress(Math.round((i / numPages) * 100));
                }
                setPreviewImages(previews);

                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(zipBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${file.name.replace(/\.pdf$/i, '')}_images.zip`;
                a.click();
                URL.revokeObjectURL(url);
            }
            setDone(true);
        } catch (err) {
            showError(t.fromPdfError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const convertBulk = async () => {
        if (bulkFiles.length === 0) return;
        setProcessing(true);
        setProgress(0);

        try {
            const pdfjsLib = await getPdfJs();
            const zip = new JSZip();

            for (let i = 0; i < bulkFiles.length; i++) {
                const f = bulkFiles[i];
                const arrayBuffer = await f.arrayBuffer();
                const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                const numPages = pdfDoc.numPages;
                const nameWithoutExt = f.name.replace(/\.pdf$/i, '');
                const folder = zip.folder(nameWithoutExt)!;

                for (let p = 1; p <= numPages; p++) {
                    const blob = await renderPage(pdfDoc, p, scale, format);
                    folder.file(`${nameWithoutExt}_page${p}.${format}`, blob);
                }

                setProgress(Math.round(((i + 1) / bulkFiles.length) * 100));
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'pdf_to_images.zip';
            a.click();
            URL.revokeObjectURL(url);
            setDone(true);
        } catch (err) {
            showError(t.fromPdfBulkError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    /* ── Shared: settings panel (inline / mobile) ── */
    const Settings = () => (
        <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
                <label className="text-foreground font-medium text-sm">{t.format}</label>
                <Button onClick={() => setFormat('png')} variant={format === 'png' ? 'primary' : 'secondary'} className="text-sm">PNG</Button>
                <Button onClick={() => setFormat('jpeg')} variant={format === 'jpeg' ? 'primary' : 'secondary'} className="text-sm">JPEG</Button>
            </div>
            <div className="flex items-center gap-2">
                <label className="text-foreground font-medium text-sm">{t.quality}</label>
                <Button onClick={() => setScale(1)} variant={scale === 1 ? 'primary' : 'secondary'} className="text-sm">1x</Button>
                <Button onClick={() => setScale(2)} variant={scale === 2 ? 'primary' : 'secondary'} className="text-sm">2x</Button>
                <Button onClick={() => setScale(3)} variant={scale === 3 ? 'primary' : 'secondary'} className="text-sm">3x</Button>
            </div>
        </div>
    );

    /* ── Shared: settings as column (desktop right panel) ── */
    const SettingsColumn = () => (
        <div className="flex flex-col gap-3">
            <div>
                <label className="text-foreground font-medium text-sm block mb-2">{t.format}</label>
                <div className="flex gap-2">
                    <Button onClick={() => setFormat('png')} variant={format === 'png' ? 'primary' : 'secondary'} className="text-sm flex-1">PNG</Button>
                    <Button onClick={() => setFormat('jpeg')} variant={format === 'jpeg' ? 'primary' : 'secondary'} className="text-sm flex-1">JPEG</Button>
                </div>
            </div>
            <div>
                <label className="text-foreground font-medium text-sm block mb-2">{t.quality}</label>
                <div className="flex gap-2">
                    <Button onClick={() => setScale(1)} variant={scale === 1 ? 'primary' : 'secondary'} className="text-sm flex-1">1x</Button>
                    <Button onClick={() => setScale(2)} variant={scale === 2 ? 'primary' : 'secondary'} className="text-sm flex-1">2x</Button>
                    <Button onClick={() => setScale(3)} variant={scale === 3 ? 'primary' : 'secondary'} className="text-sm flex-1">3x</Button>
                </div>
            </div>
        </div>
    );

    const PreviewImages = () => previewImages.length > 0 ? (
        <div className="fade-in">
            <h4 className="font-semibold text-foreground mb-3">{t.fromPdfPreview(Math.min(previewImages.length, 4))}</h4>
            <div className="grid grid-cols-2 gap-3">
                {previewImages.map((url, i) => (
                    <div key={i} className="aspect-[3/4] rounded-lg overflow-hidden bg-default-200 shadow-md">
                        <img src={url} alt={`Page ${i + 1}`} className="w-full h-full object-contain" />
                    </div>
                ))}
            </div>
        </div>
    ) : null;

    const ConvertActions = ({ onConvert }: { onConvert: () => void }) => (
        <>
            <Button
                onClick={onConvert}
                isDisabled={processing}
                variant="primary"
                className="w-full bg-gradient-to-r from-primary to-secondary"
            >
                {processing ? t.fromPdfBtnConverting : done ? t.fromPdfBtnDone : mode === 'single' ? t.fromPdfConvertTo(format.toUpperCase()) : t.fromPdfBulkBtnLabel(format.toUpperCase())}
            </Button>
            {processing && (
                <div className="mt-4">
                    <div className="bg-default-200 rounded-full h-4 overflow-hidden">
                        <div className="progress-bar bg-gradient-to-r from-primary to-secondary h-full flex items-center justify-center text-xs text-white font-semibold" style={{ width: `${progress}%` }}>{progress}%</div>
                    </div>
                </div>
            )}
            {done && (
                <Card variant="secondary" className="bg-success-50 dark:bg-success-100/10 border-2 border-success mt-4 fade-in">
                    <Card.Content className="text-center p-4">
                        <p className="text-lg font-bold text-success">{t.fromPdfSuccess}</p>
                        <p className="text-sm text-foreground-500 mt-1">{t.fromPdfSuccessSub}</p>
                    </Card.Content>
                </Card>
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
                <Button onClick={() => { setMode('single'); setDone(false); setPreviewImages([]); }} variant={mode === 'single' ? 'primary' : 'secondary'}>{t.singlePdf}</Button>
                <Button onClick={() => { setMode('bulk'); setDone(false); setPreviewImages([]); }} variant={mode === 'bulk' ? 'primary' : 'secondary'}>{t.bulkConvertPdf}</Button>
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
                                <p className="text-lg font-semibold text-foreground mb-2">{t.fromPdfDropTitle}</p>
                                <p className="text-sm text-foreground-500">{t.fromPdfDropSubtitle}</p>
                            </Card.Content>
                        </Card>
                    )}

                    {/* ── Post-upload: mobile stacked ── */}
                    {file && (
                        <div className="lg:hidden fade-in">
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
                                    <p className="text-sm font-semibold text-foreground truncate">{file.name}</p>
                                    <p className="text-xs text-foreground-500">{formatFileSize(file.size)}</p>
                                </Card.Content>
                            </Card>
                            <div className="mb-4">
                                <Settings />
                            </div>
                            <ConvertActions onConvert={convertSingle} />
                            <div className="mt-4">
                                <PreviewImages />
                            </div>
                        </div>
                    )}

                    {/* ── Post-upload: DESKTOP 2-COL ── */}
                    {file && (
                        <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                            {/* Left: file dropzone + try another + preview images */}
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
                                        <p className="text-xs text-foreground-500">{formatFileSize(file.size)}</p>
                                    </Card.Content>
                                </Card>
                                <Button variant="outline" onClick={() => { setFile(null); setDone(false); setPreviewImages([]); }} className="flex items-center justify-center gap-2 w-full">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    {t.tryAnotherFile}
                                </Button>
                                {previewImages.length > 0 && <PreviewImages />}
                            </div>

                            {/* Right: title + settings + convert button */}
                            <div className="flex flex-col gap-4 pt-1">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolFromPdfLabel}</h2>
                                    <p className="text-foreground-500 text-sm">{t.toolFromPdfDesc}</p>
                                </div>
                                <SettingsColumn />
                                <ConvertActions onConvert={convertSingle} />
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
                                <svg className="w-16 h-16 mx-auto mb-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                                </svg>
                                <p className="text-lg font-semibold text-foreground mb-2">{t.fromPdfBulkDropTitle}</p>
                                <p className="text-sm text-foreground-500">{t.fromPdfBulkDropSubtitle}</p>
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
                                {t.filesToConvert} <Chip variant="primary" className="bg-primary text-primary-foreground">{bulkFiles.length}</Chip>
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto custom-scrollbar mb-4">
                                {bulkFiles.map((f, i) => (
                                    <Card key={`${f.name}-${i}`} variant="secondary" className="bg-default-100">
                                        <Card.Content className="p-3">
                                            <div className="relative mb-2 aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40 flex items-center justify-center">
                                                <svg viewBox="0 0 40 50" className="w-10 h-12">
                                                    <path d="M6 0h20l12 14v32a2 2 0 01-2 2H6a2 2 0 01-2-2V2a2 2 0 012-2z" fill="#fff1f2" stroke="#fca5a5" strokeWidth="1.5" />
                                                    <path d="M26 0l12 14H28a2 2 0 01-2-2V0z" fill="#fca5a5" />
                                                    <rect x="4" y="30" width="32" height="16" rx="2" fill="#ef4444" />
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
                            <div className="mb-4">
                                <Settings />
                            </div>
                            <ConvertActions onConvert={convertBulk} />
                        </div>
                    )}

                    {/* ── Post-upload: DESKTOP 2-COL ── */}
                    {bulkFiles.length > 0 && (
                        <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                            {/* Left: file list */}
                            <div>
                                <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                    {t.filesToConvert} <Chip variant="primary" className="bg-primary text-primary-foreground">{bulkFiles.length}</Chip>
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto custom-scrollbar">
                                    {bulkFiles.map((f, i) => (
                                        <Card key={`${f.name}-${i}`} variant="secondary" className="bg-default-100">
                                            <Card.Content className="p-3">
                                                <div className="relative mb-2 aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40 flex items-center justify-center">
                                                    <svg viewBox="0 0 40 50" className="w-10 h-12">
                                                        <path d="M6 0h20l12 14v32a2 2 0 01-2 2H6a2 2 0 01-2-2V2a2 2 0 012-2z" fill="#fff1f2" stroke="#fca5a5" strokeWidth="1.5" />
                                                        <path d="M26 0l12 14H28a2 2 0 01-2-2V0z" fill="#fca5a5" />
                                                        <rect x="4" y="30" width="32" height="16" rx="2" fill="#ef4444" />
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

                            {/* Right: title + start over + add more + settings + convert button */}
                            <div className="flex flex-col gap-4 pt-1">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolFromPdfLabel}</h2>
                                    <p className="text-foreground-500 text-sm">{t.toolFromPdfDesc}</p>
                                </div>
                                <Button variant="outline" onClick={() => { setBulkFiles([]); setDone(false); }} className="flex items-center justify-center gap-2 w-full">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    {t.startOver}
                                </Button>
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
                                    className="add-more-tile drop-zone w-full border-2 border-dashed border-default-300 hover:border-primary hover:bg-default-100 rounded-xl transition-all flex flex-col items-center justify-center gap-2 py-6 px-4 text-foreground-400 hover:text-primary cursor-pointer"
                                >
                                    <svg className="upload-icon w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    <span className="text-sm font-semibold">{t.addMoreFiles}</span>
                                    <span className="text-xs text-foreground-400">{t.fromPdfDropSubtitle}</span>
                                </button>
                                <SettingsColumn />
                                <ConvertActions onConvert={convertBulk} />
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
