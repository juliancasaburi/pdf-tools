'use client';

import { useState, useRef, useMemo } from 'react';
import { Card, Button, Chip } from '@heroui/react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { useTranslation } from '../../i18n/LanguageContext';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface FileItem {
    id: string;
    file: File;
}

const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/* ── Sortable Image Card ── */
const SortableImageCard = ({
    item,
    index,
    isSortable,
    isLast,
    onRemove,
    onMove
}: {
    item: FileItem,
    index: number,
    isSortable: boolean,
    isLast: boolean,
    onRemove: (id: string) => void,
    onMove: (index: number, direction: 'up' | 'down') => void
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id, disabled: !isSortable });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 'auto',
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div ref={setNodeRef} style={style}>
            <Card variant="secondary" className="bg-default-100 h-full group relative">
                <Card.Content className="p-3">
                    <div
                        {...(isSortable ? { ...attributes, ...listeners } : {})}
                        className={`relative mb-2 aspect-square rounded-lg overflow-hidden bg-default-200 ${isSortable ? 'cursor-grab active:cursor-grabbing hover:scale-[1.02] transition-transform' : ''}`}
                    >
                        <img
                            src={URL.createObjectURL(item.file)}
                            alt={item.file.name}
                            className="w-full h-full object-cover pointer-events-none"
                            onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)}
                        />
                        {/* Order badge - only show when sortable/combining */}
                        {isSortable && (
                            <span className="absolute top-2 left-2 bg-black/50 text-white text-xs font-bold rounded-md px-1.5 py-0.5 leading-none z-10">
                                #{index + 1}
                            </span>
                        )}
                        {/* Remove button */}
                        <button
                            onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
                            className="absolute top-2 right-2 bg-danger text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-danger-600 z-20 pointer-events-auto shadow-md"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                        {/* Drag handle overlay hint */}
                        {isSortable && (
                            <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors pointer-events-none flex items-center justify-center">
                                <svg className="w-8 h-8 text-primary opacity-0 group-hover:opacity-20 transform scale-75 group-hover:scale-100 transition-all text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                                </svg>
                            </div>
                        )}
                    </div>
                    <p className="text-xs font-medium text-foreground-600 truncate" title={item.file.name}>{item.file.name}</p>
                    <p className="text-xs text-foreground-400">{formatFileSize(item.file.size)}</p>

                    {/* Reorder arrows - only for combining bulk mode */}
                    {isSortable && (
                        <div className="flex items-center gap-1 mt-2">
                            <button
                                onClick={(e) => { e.stopPropagation(); onMove(index, 'up'); }}
                                disabled={index === 0}
                                title="Move up"
                                className="flex-1 flex items-center justify-center py-1 rounded-md bg-default-200 hover:bg-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all text-foreground-500"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); onMove(index, 'down'); }}
                                disabled={isLast}
                                title="Move down"
                                className="flex-1 flex items-center justify-center py-1 rounded-md bg-default-200 hover:bg-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all text-foreground-500"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>
                    )}
                </Card.Content>
            </Card>
        </div>
    );
};

/* ── Image Grid Component ── */
const ImageGrid = ({
    fileItems,
    maxH,
    isSortable,
    sensors,
    handleDragEnd,
    removeFile,
    moveFile
}: {
    fileItems: FileItem[],
    maxH?: string,
    isSortable: boolean,
    sensors: any,
    handleDragEnd: (event: DragEndEvent) => void,
    removeFile: (id: string) => void,
    moveFile: (index: number, direction: 'up' | 'down') => void
}) => {
    const itemIds = useMemo(() => fileItems.map(item => item.id), [fileItems]);

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={itemIds}
                strategy={rectSortingStrategy}
            >
                <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto custom-scrollbar [scrollbar-gutter:stable] mb-4 ${maxH || 'max-h-72'}`}>
                    {fileItems.map((item, index) => (
                        <SortableImageCard
                            key={item.id}
                            item={item}
                            index={index}
                            isSortable={isSortable}
                            isLast={index === fileItems.length - 1}
                            onRemove={removeFile}
                            onMove={moveFile}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};

/* ── Convert Actions Component ── */
const ConvertActions = ({
    processing,
    done,
    progress,
    t,
    onConvert
}: {
    processing: boolean,
    done: boolean,
    progress: number,
    t: any,
    onConvert: () => void
}) => (
    <>
        {!done && (
            <Button
                onClick={onConvert}
                isDisabled={processing}
                variant="primary"
                className="w-full bg-gradient-to-r from-primary to-secondary"
            >
                {processing ? t.toPdfBtnConverting : t.toPdfBtnConvert}
            </Button>
        )}
        {processing && (
            <div className="mt-4">
                <div className="bg-default-200 rounded-full h-4 overflow-hidden">
                    <div className="progress-bar bg-gradient-to-r from-primary to-secondary h-full flex items-center justify-center text-xs text-white font-semibold transition-all duration-300" style={{ width: `${progress}%` }}>
                        {progress}%
                    </div>
                </div>
            </div>
        )}
        {done && (
            <Card variant="secondary" className="bg-success-50 dark:bg-success-100/10 border-2 border-success fade-in">
                <Card.Content className="text-center p-4">
                    <p className="text-lg font-bold text-success">{t.toPdfSuccess}</p>
                    <p className="text-sm text-foreground-500 mt-1">{t.toPdfSuccessSub}</p>
                </Card.Content>
            </Card>
        )}
    </>
);

export default function ConvertToPdf() {
    const [mode, setMode] = useState<'single' | 'bulk'>('single');
    const [fileItems, setFileItems] = useState<FileItem[]>([]);
    const [bulkMode, setBulkMode] = useState<'combine' | 'separate'>('combine');
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [done, setDone] = useState(false);
    const [justDropped, setJustDropped] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    const { t } = useTranslation();

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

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

    const isImageFile = (file: File) => {
        if (file.type.startsWith('image/')) return true;
        const ext = file.name.split('.').pop()?.toLowerCase();
        return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'ico', 'svg', 'heic', 'heif'].includes(ext || '');
    };

    const addFiles = (newFiles: File[]) => {
        const imageFiles = newFiles.filter(isImageFile);
        const rejected = newFiles.filter(f => !isImageFile(f));

        if (rejected.length > 0) {
            showError(`${t.onlyImageSupported}\n\n${rejected.map(f => `• ${f.name}`).join('\n')}`);
        }
        if (imageFiles.length > 0) {
            const newFileItems = imageFiles.map(file => ({
                id: `${file.name}-${Date.now()}-${Math.random()}`,
                file,
            }));

            if (mode === 'single') {
                setFileItems([newFileItems[0]]);
            } else {
                setFileItems(prev => [...prev, ...newFileItems]);
            }
            setDone(false);
        }
    };

    const handleFileSelect = () => {
        addFiles(Array.from(fileInputRef.current?.files || []));
    };

    const addDroppedFiles = (droppedFiles: File[]) => {
        addFiles(droppedFiles);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            setFileItems((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
            setDone(false);
        }
    };

    const removeFile = (id: string) => {
        setFileItems(prev => prev.filter(item => item.id !== id));
        setDone(false);
    };

    const moveFile = (index: number, direction: 'up' | 'down') => {
        const newItems = [...fileItems];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= newItems.length) return;
        [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
        setFileItems(newItems);
        setDone(false);
    };

    const loadImageAsBytes = (file: File): Promise<{ bytes: Uint8Array; type: string }> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const arrayBuffer = reader.result as ArrayBuffer;
                resolve({ bytes: new Uint8Array(arrayBuffer), type: file.type || `image/${file.name.split('.').pop() || 'png'}` });
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    };

    const embedImageInPdf = async (pdf: PDFDocument, imageBytes: Uint8Array, imageType: string) => {
        let image;

        const fallbackToCanvas = async () => {
            const blob = new Blob([imageBytes as BlobPart], { type: imageType });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            try {
                await new Promise<void>((resolve, reject) => {
                    img.onload = () => resolve();
                    img.onerror = () => reject(new Error('Failed to load image for canvas fallback'));
                    img.src = url;
                });
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d')!;
                ctx.drawImage(img, 0, 0);

                const pngBlob = await new Promise<Blob>((resolve, reject) => {
                    canvas.toBlob((b) => {
                        if (b) resolve(b);
                        else reject(new Error('Canvas toBlob failed'));
                    }, 'image/png');
                });
                const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
                return await pdf.embedPng(pngBytes);
            } finally {
                URL.revokeObjectURL(url);
            }
        };

        try {
            if (imageType === 'image/png') {
                image = await pdf.embedPng(imageBytes);
            } else if (imageType === 'image/jpeg' || imageType === 'image/jpg') {
                image = await pdf.embedJpg(imageBytes);
            } else {
                image = await fallbackToCanvas();
            }
        } catch (err) {
            console.warn('Direct embedding failed, falling back to canvas conversion:', err);
            try {
                image = await fallbackToCanvas();
            } catch (fallbackErr) {
                console.error('Canvas fallback also failed:', fallbackErr);
                throw fallbackErr;
            }
        }

        const page = pdf.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    };

    const convertSingle = async () => {
        if (fileItems.length === 0) return;
        setProcessing(true);
        setProgress(0);

        try {
            const pdf = await PDFDocument.create();
            const { bytes, type } = await loadImageAsBytes(fileItems[0].file);
            await embedImageInPdf(pdf, bytes, type);
            setProgress(100);

            const pdfBytes = await pdf.save();
            const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const nameWithoutExt = fileItems[0].file.name.substring(0, fileItems[0].file.name.lastIndexOf('.')) || fileItems[0].file.name;
            a.download = `${nameWithoutExt}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
            setDone(true);
        } catch (err) {
            showError(t.toPdfError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const convertBulk = async () => {
        if (fileItems.length === 0) return;
        setProcessing(true);
        setProgress(0);

        try {
            if (bulkMode === 'combine') {
                const pdf = await PDFDocument.create();
                for (let i = 0; i < fileItems.length; i++) {
                    const { bytes, type } = await loadImageAsBytes(fileItems[i].file);
                    await embedImageInPdf(pdf, bytes, type);
                    setProgress(Math.round(((i + 1) / fileItems.length) * 100));
                }
                const pdfBytes = await pdf.save();
                const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'images_combined.pdf';
                a.click();
                URL.revokeObjectURL(url);
            } else {
                const zip = new JSZip();
                for (let i = 0; i < fileItems.length; i++) {
                    const pdf = await PDFDocument.create();
                    const { bytes, type } = await loadImageAsBytes(fileItems[i].file);
                    await embedImageInPdf(pdf, bytes, type);
                    const pdfBytes = await pdf.save();
                    const nameWithoutExt = fileItems[i].file.name.substring(0, fileItems[i].file.name.lastIndexOf('.')) || fileItems[i].file.name;
                    zip.file(`${nameWithoutExt}.pdf`, pdfBytes);
                    setProgress(Math.round(((i + 1) / fileItems.length) * 100));
                }
                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(zipBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'converted_pdfs.zip';
                a.click();
                URL.revokeObjectURL(url);
            }
            setDone(true);
        } catch (err) {
            showError(t.toPdfBulkError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const resetAll = () => {
        setFileItems([]);
        setDone(false);
        setProgress(0);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const isReorderingEnabled = mode === 'bulk' && bulkMode === 'combine' && fileItems.length > 1;

    return (
        <div>
            {/* Mode Toggle */}
            <div className="flex gap-3 mb-6 justify-center">
                <Button onClick={() => { setMode('single'); setFileItems([]); setDone(false); }} variant={mode === 'single' ? 'primary' : 'secondary'}>{t.singleImage}</Button>
                <Button onClick={() => { setMode('bulk'); setFileItems([]); setDone(false); }} variant={mode === 'bulk' ? 'primary' : 'secondary'}>{t.bulkConvert}</Button>
            </div>

            {/* ── Initial drop zone (no files yet) ── */}
            {fileItems.length === 0 && (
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
                        const dropped = Array.from(e.dataTransfer.files);
                        if (dropped.length > 0) { setJustDropped(true); setTimeout(() => setJustDropped(false), 1000); addDroppedFiles(dropped); }
                    }}
                >
                    <Card.Content className="text-center p-8">
                        <input ref={fileInputRef} type="file" accept="image/*" multiple={mode === 'bulk'} className="hidden" onChange={handleFileSelect} />
                        <svg className="w-16 h-16 mx-auto mb-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                        </svg>
                        <p className="text-lg font-semibold text-foreground mb-2">{mode === 'single' ? t.toPdfDropSingle : t.toPdfDropBulk}</p>
                        <p className="text-sm text-foreground-500">{t.toPdfSupports}</p>
                    </Card.Content>
                </Card>
            )}

            {/* ── Post-upload CONTENT ── */}
            {fileItems.length > 0 && (
                <>
                    {/* MOBILE STACKED */}
                    <div className="lg:hidden fade-in">
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
                            onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
                            onDrop={(e) => {
                                e.preventDefault();
                                e.currentTarget.classList.remove('drag-over');
                                addDroppedFiles(Array.from(e.dataTransfer.files));
                            }}
                            className="add-more-tile drop-zone w-full border-2 border-dashed border-default-300 hover:border-primary hover:bg-default-100 rounded-xl transition-all flex items-center justify-center gap-3 p-3 text-foreground-400 hover:text-primary cursor-pointer mb-4"
                        >
                            <svg className="upload-icon w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <span className="text-sm font-semibold">{mode === 'bulk' ? t.addMoreFiles : t.tryAnotherFile}</span>
                        </button>
                        <input ref={fileInputRef} type="file" accept="image/*" multiple={mode === 'bulk'} className="hidden" onChange={handleFileSelect} />

                        <div className="flex items-center justify-between mb-4">
                            <h4 className="font-semibold text-foreground flex items-center gap-2">
                                {mode === 'single' ? t.selectedImage : t.selectedImages}
                                {mode === 'bulk' && <Chip variant="primary" className="bg-primary text-primary-foreground">{fileItems.length}</Chip>}
                            </h4>
                            <Button variant="outline" onClick={resetAll} className="text-sm">{t.startOver}</Button>
                        </div>

                        {mode === 'bulk' && fileItems.length > 1 && (
                            <div className="mb-4">
                                <h4 className="font-semibold text-foreground mb-2">{t.outputMode}</h4>
                                <div className="flex gap-2">
                                    <Button onClick={() => setBulkMode('combine')} variant={bulkMode === 'combine' ? 'primary' : 'secondary'} className="text-sm flex-1">{t.combineIntoOne}</Button>
                                    <Button onClick={() => setBulkMode('separate')} variant={bulkMode === 'separate' ? 'primary' : 'secondary'} className="text-sm flex-1">{t.separatePdfs}</Button>
                                </div>
                            </div>
                        )}

                        <ImageGrid
                            fileItems={fileItems}
                            isSortable={isReorderingEnabled}
                            sensors={sensors}
                            handleDragEnd={handleDragEnd}
                            removeFile={removeFile}
                            moveFile={moveFile}
                        />
                        <ConvertActions processing={processing} done={done} progress={progress} t={t} onConvert={mode === 'single' ? convertSingle : convertBulk} />
                    </div>

                    {/* DESKTOP 2-COL */}
                    <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                        {/* Left: image preview grid */}
                        <div>
                            <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                {mode === 'single' ? t.selectedImage : t.selectedImages}
                                {mode === 'bulk' && <Chip variant="primary" className="bg-primary text-primary-foreground">{fileItems.length}</Chip>}
                            </h4>
                            <div className={mode === 'single' ? 'flex justify-center' : ''}>
                                <div className={mode === 'single' ? 'w-full max-w-sm' : 'w-full'}>
                                    <ImageGrid
                                        fileItems={fileItems}
                                        maxH="max-h-[420px]"
                                        isSortable={isReorderingEnabled}
                                        sensors={sensors}
                                        handleDragEnd={handleDragEnd}
                                        removeFile={removeFile}
                                        moveFile={moveFile}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Right: title + add-more + output options + convert button */}
                        <div className="flex flex-col gap-4 pt-1">
                            <div>
                                <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolToPdfLabel}</h2>
                                <p className="text-foreground-500 text-sm">{t.toolToPdfDesc}</p>
                            </div>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
                                onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    e.currentTarget.classList.remove('drag-over');
                                    addDroppedFiles(Array.from(e.dataTransfer.files));
                                }}
                                className="add-more-tile drop-zone w-full border-2 border-dashed border-default-300 hover:border-primary hover:bg-default-100 rounded-xl transition-all flex flex-col items-center justify-center gap-2 py-6 px-4 text-foreground-400 hover:text-primary cursor-pointer"
                            >
                                <svg className="upload-icon w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                <span className="text-sm font-semibold">{mode === 'bulk' ? t.addMoreFiles : t.tryAnotherFile}</span>
                                <span className="text-xs text-foreground-400">{t.toPdfSupports}</span>
                            </button>
                            <input ref={fileInputRef} type="file" accept="image/*" multiple={mode === 'bulk'} className="hidden" onChange={handleFileSelect} />
                            <Button variant="outline" onClick={resetAll} className="flex items-center justify-center gap-2 w-full">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                {t.startOver}
                            </Button>
                            {mode === 'bulk' && fileItems.length > 1 && (
                                <div>
                                    <h4 className="font-semibold text-foreground mb-2">{t.outputMode}</h4>
                                    <div className="flex flex-col gap-2">
                                        <Button onClick={() => setBulkMode('combine')} variant={bulkMode === 'combine' ? 'primary' : 'secondary'} className="text-sm w-full">{t.combineIntoOne}</Button>
                                        <Button onClick={() => setBulkMode('separate')} variant={bulkMode === 'separate' ? 'primary' : 'secondary'} className="text-sm w-full">{t.separatePdfs}</Button>
                                    </div>
                                </div>
                            )}
                            <ConvertActions processing={processing} done={done} progress={progress} t={t} onConvert={mode === 'single' ? convertSingle : convertBulk} />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
