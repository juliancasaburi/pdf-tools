'use client';

import { useState, useRef, useMemo } from 'react';
import { Card, Button, Chip } from '@heroui/react';
import { PDFDocument } from 'pdf-lib';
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

/* ── Need-one-more warning banner ── */
const NeedOneMoreBanner = ({ t }: { t: any }) => (
    <div className="flex items-center gap-3 rounded-xl border-2 border-warning bg-warning-50 dark:bg-warning-100/10 px-4 py-3 text-warning-700 dark:text-warning-400 mb-0 fade-in">
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
        <p className="text-sm font-medium">{t.mergeNeedOneMore}</p>
    </div>
);

/* ── Merge Actions Component ── */
const MergeActions = ({
    processing,
    done,
    progress,
    fileCount,
    t,
    onMerge
}: {
    processing: boolean,
    done: boolean,
    progress: number,
    fileCount: number,
    t: any,
    onMerge: () => void
}) => (
    <>
        <Button
            onClick={onMerge}
            isDisabled={processing || fileCount < 2}
            variant="primary"
            className="w-full bg-gradient-to-r from-primary to-secondary"
        >
            {processing ? t.mergeBtnMerging : done ? t.mergeBtnDone : t.mergeBtnLabel(fileCount)}
        </Button>
        {processing && (
            <div className="mt-4">
                <div className="bg-default-200 rounded-full h-4 overflow-hidden">
                    <div
                        className="progress-bar bg-gradient-to-r from-primary to-secondary h-full flex items-center justify-center text-xs text-white font-semibold transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    >
                        {progress}%
                    </div>
                </div>
            </div>
        )}
        {done && (
            <Card variant="secondary" className="bg-success-50 dark:bg-success-100/10 border-2 border-success mt-4 fade-in">
                <Card.Content className="text-center p-4">
                    <p className="text-lg font-bold text-success">{t.mergeSuccess}</p>
                    <p className="text-sm text-foreground-500 mt-1">{t.mergeSuccessSub}</p>
                </Card.Content>
            </Card>
        )}
    </>
);

/* ── Sortable Item Component ── */
const SortableFileCard = ({
    item,
    index,
    isLast,
    onRemove,
    onMove
}: {
    item: FileItem,
    index: number,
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
    } = useSortable({ id: item.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 'auto',
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div ref={setNodeRef} style={style}>
            <Card variant="secondary" className="bg-default-100 h-full group">
                <Card.Content className="p-3">
                    {/* Square icon area */}
                    <div
                        {...attributes}
                        {...listeners}
                        className="relative mb-2 aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/40 flex items-center justify-center cursor-grab active:cursor-grabbing transition-transform group-hover:scale-[1.02]"
                    >
                        {/* Order badge */}
                        <span className="absolute top-2 left-2 bg-black/50 text-white text-xs font-bold rounded-md px-1.5 py-0.5 leading-none z-10">
                            #{index + 1}
                        </span>
                        {/* PDF icon */}
                        <svg viewBox="0 0 40 50" className="w-10 h-12">
                            <path d="M6 0h20l12 14v32a2 2 0 01-2 2H6a2 2 0 01-2-2V2a2 2 0 012-2z" fill="#fff1f2" stroke="#fca5a5" strokeWidth="1.5" />
                            <path d="M26 0l12 14H28a2 2 0 01-2-2V0z" fill="#fca5a5" />
                            <rect x="4" y="30" width="32" height="16" rx="2" fill="#ef4444" />
                            <text x="20" y="42" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white" fontFamily="Arial, sans-serif" letterSpacing="0.5">PDF</text>
                        </svg>
                        {/* Delete button */}
                        <button
                            onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
                            title="Remove"
                            className="absolute top-2 right-2 bg-danger text-white rounded-full p-1.5 shadow hover:bg-danger-600 transition-colors z-20 pointer-events-auto"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        {/* Drag handle overlay hint */}
                        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors pointer-events-none flex items-center justify-center">
                            <svg className="w-8 h-8 text-primary opacity-0 group-hover:opacity-20 transform scale-75 group-hover:scale-100 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                            </svg>
                        </div>
                    </div>
                    {/* Filename + size */}
                    <p className="text-xs font-medium text-foreground truncate" title={item.file.name}>{item.file.name}</p>
                    <p className="text-xs text-foreground-400">{formatFileSize(item.file.size)}</p>
                    {/* Legacy Arrows */}
                    <div className="flex items-center gap-1 mt-2">
                        <button
                            onClick={(e) => { e.stopPropagation(); onMove(index, 'up'); }}
                            disabled={index === 0}
                            title="Move left"
                            className="flex-1 flex items-center justify-center py-1 rounded-md bg-default-200 hover:bg-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all text-foreground-500"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); onMove(index, 'down'); }}
                            disabled={isLast}
                            title="Move right"
                            className="flex-1 flex items-center justify-center py-1 rounded-md bg-default-200 hover:bg-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all text-foreground-500"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </Card.Content>
            </Card>
        </div>
    );
};

/* ── File List Component ── */
const FileList = ({
    fileItems,
    scrollable,
    sensors,
    handleDragEnd,
    removeFile,
    moveFile
}: {
    fileItems: FileItem[],
    scrollable?: boolean,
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
                <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto custom-scrollbar [scrollbar-gutter:stable] ${scrollable ? 'max-h-[420px]' : 'max-h-80'}`}>
                    {fileItems.map((item, index) => (
                        <SortableFileCard
                            key={item.id}
                            item={item}
                            index={index}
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

/* ── MAIN COMPONENT ── */
export default function MergePdf() {
    const [fileItems, setFileItems] = useState<FileItem[]>([]);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [justDropped, setJustDropped] = useState(false);
    const [done, setDone] = useState(false);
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

    const addFiles = (newFiles: File[]) => {
        const pdfFiles = newFiles.filter(f => f.type === 'application/pdf');
        const rejectedFiles = newFiles.filter(f => f.type !== 'application/pdf');
        if (rejectedFiles.length > 0) {
            const rejectedList = rejectedFiles.map(f => `• ${f.name}`).join('\n');
            showError(`${t.onlyPdfSupported}\n\n${rejectedList}`);
        }
        if (pdfFiles.length > 0) {
            const newFileItems = pdfFiles.map(file => ({
                id: `${file.name}-${Date.now()}-${Math.random()}`,
                file,
            }));
            setFileItems(prev => [...prev, ...newFileItems]);
            setDone(false);
        }
    };

    const handleFileSelect = () => {
        addFiles(Array.from(fileInputRef.current?.files || []));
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

    const resetAll = () => {
        setFileItems([]);
        setDone(false);
        setProgress(0);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const mergePdfs = async () => {
        if (fileItems.length < 2) {
            showError(t.mergeMin2);
            return;
        }

        setProcessing(true);
        setProgress(0);

        try {
            const mergedPdf = await PDFDocument.create();

            for (let i = 0; i < fileItems.length; i++) {
                const fileBytes = await fileItems[i].file.arrayBuffer();
                const pdf = await PDFDocument.load(fileBytes);
                const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                pages.forEach(page => mergedPdf.addPage(page));
                setProgress(Math.round(((i + 1) / fileItems.length) * 100));
            }

            const mergedBytes = await mergedPdf.save();
            const blob = new Blob([mergedBytes as BlobPart], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'merged.pdf';
            a.click();
            URL.revokeObjectURL(url);
            setDone(true);
        } catch (err) {
            showError(t.mergeError);
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const DropZone = ({ compact }: { compact?: boolean }) => (
        <Card
            ref={dropZoneRef}
            variant="secondary"
            className={`drop-zone border-2 border-dashed transition-all cursor-pointer ${justDropped
                ? 'drop-success border-success bg-success-50 dark:bg-success-100/10'
                : 'border-default-300 hover:border-primary hover:bg-default-100'
                } ${compact ? '' : 'mb-6'}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); dropZoneRef.current?.classList.add('drag-over'); }}
            onDragLeave={() => dropZoneRef.current?.classList.remove('drag-over')}
            onDrop={(e) => {
                e.preventDefault();
                dropZoneRef.current?.classList.remove('drag-over');
                const droppedFiles = Array.from(e.dataTransfer.files);
                if (droppedFiles.length > 0) {
                    setJustDropped(true);
                    setTimeout(() => setJustDropped(false), 1000);
                    addFiles(droppedFiles);
                }
            }}
        >
            <Card.Content className={`text-center ${compact ? 'p-6' : 'p-8'}`}>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                />
                <svg className={`mx-auto text-primary ${compact ? 'w-10 h-10 mb-2' : 'w-16 h-16 mb-4'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                </svg>
                <p className={`font-semibold text-foreground mb-2 ${compact ? 'text-sm' : 'text-lg'}`}>{t.mergeDropTitle}</p>
                {!compact && <p className="text-sm text-foreground-500">{t.mergeDropSubtitle}</p>}
            </Card.Content>
        </Card>
    );

    return (
        <div>
            {/* ── Initial drop zone (no files yet) ── */}
            {fileItems.length === 0 && <DropZone />}

            {/* ── Post-upload CONTENT ── */}
            {fileItems.length > 0 && (
                <>
                    {/* MOBILE STACKED */}
                    <div className="lg:hidden mb-6 fade-in">
                        <DropZone compact />
                        <div className="mb-4 mt-4 text-left">
                            <Button variant="outline" onClick={resetAll} className="flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                {t.startOver}
                            </Button>
                        </div>
                        <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                            {t.filesToMerge} <Chip variant="primary" className="bg-primary text-primary-foreground">{fileItems.length}</Chip>
                        </h3>
                        <div className="mb-4">
                            <FileList
                                fileItems={fileItems}
                                sensors={sensors}
                                handleDragEnd={handleDragEnd}
                                removeFile={removeFile}
                                moveFile={moveFile}
                            />
                        </div>
                        {fileItems.length === 1 && <div className="mb-4"><NeedOneMoreBanner t={t} /></div>}
                        <MergeActions processing={processing} done={done} progress={progress} fileCount={fileItems.length} t={t} onMerge={mergePdfs} />
                    </div>

                    {/* DESKTOP 2-COL */}
                    <div className="hidden lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 lg:items-start fade-in">
                        {/* Left: file list */}
                        <div>
                            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                {t.filesToMerge} <Chip variant="primary" className="bg-primary text-primary-foreground">{fileItems.length}</Chip>
                            </h3>
                            <FileList
                                fileItems={fileItems}
                                scrollable
                                sensors={sensors}
                                handleDragEnd={handleDragEnd}
                                removeFile={removeFile}
                                moveFile={moveFile}
                            />
                        </div>

                        {/* Right: title + add more + start over + actions */}
                        <div className="flex flex-col gap-4 pt-1">
                            <div>
                                <h2 className="text-2xl font-bold mb-1 text-foreground">{t.toolMergeLabel}</h2>
                                <p className="text-foreground-500 text-sm">{t.toolMergeDesc}</p>
                            </div>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
                                onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    e.currentTarget.classList.remove('drag-over');
                                    const dropped = Array.from(e.dataTransfer.files);
                                    if (dropped.length > 0) addFiles(dropped);
                                }}
                                className="add-more-tile drop-zone w-full border-2 border-dashed border-default-300 hover:border-primary hover:bg-default-100 rounded-xl transition-all flex flex-col items-center justify-center gap-2 py-5 px-4 text-foreground-400 hover:text-primary cursor-pointer"
                            >
                                <svg className="upload-icon w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                <span className="text-sm font-semibold">{t.addMoreFiles}</span>
                                <span className="text-xs text-foreground-400">{t.mergeDropSubtitle}</span>
                            </button>
                            <Button variant="outline" onClick={resetAll} className="flex items-center justify-center gap-2 w-full">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                {t.startOver}
                            </Button>
                            {fileItems.length === 1 && <NeedOneMoreBanner t={t} />}
                            <MergeActions processing={processing} done={done} progress={progress} fileCount={fileItems.length} t={t} onMerge={mergePdfs} />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
