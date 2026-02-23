export type Locale = 'en' | 'es';

export interface TranslationKeys {
    appTitle: string;
    appSubtitle: string;
    selectToolPrompt: string;
    privacyNotice: string;
    viewSource: string;
    toolMergeLabel: string;
    toolMergeDesc: string;
    toolSplitLabel: string;
    toolSplitDesc: string;
    toolToPdfLabel: string;
    toolToPdfDesc: string;
    toolFromPdfLabel: string;
    toolFromPdfDesc: string;
    error: string;
    onlyPdfSupported: string;
    onlyImageSupported: string;
    singlePdf: string;
    singleFile: string;
    bulkSplit: string;
    startOver: string;
    addMoreFiles: string;
    tryAnotherFile: string;
    bulkConvert: string;
    bulkConvertPdf: string;
    singleImage: string;
    mergeDropTitle: string;
    mergeDropSubtitle: string;
    filesToMerge: string;
    mergeMin2: string;
    mergeBtnMerging: string;
    mergeBtnDone: string;
    mergeBtnLabel: (n: number) => string;
    mergeError: string;
    mergeSuccess: string;
    mergeSuccessSub: string;
    mergeNeedOneMore: string;
    splitDropTitle: string;
    splitDropSubtitle: string;
    splitDropInfo: (pages: number, size: string) => string;
    splitOptions: string;
    selectPages: string;
    pageRange: string;
    everyNPages: string;
    selectAll: string;
    deselectAll: string;
    selected: string;
    from: string;
    to: string;
    of: string;
    extractEvery: string;
    pages: string;
    filesCount: (n: number) => string;
    splitSelectAtLeast1: string;
    splitBtnSplitting: string;
    splitBtnDone: string;
    splitBtnDownload: string;
    splitError: string;
    splitSuccess: string;
    splitSuccessSub: string;
    splitLoadError: string;
    bulkDropTitle: string;
    bulkSplitDropSubtitle: string;
    filesToSplit: string;
    splitBulkBtnDone: string;
    splitBulkBtnLabel: (n: number) => string;
    splitBulkError: string;
    toPdfDropSingle: string;
    toPdfDropBulk: string;
    toPdfSupports: string;
    outputMode: string;
    combineIntoOne: string;
    separatePdfs: string;
    selectedImage: string;
    selectedImages: string;
    selectedFile: string;
    selectedFiles: string;
    toPdfBtnConverting: string;
    toPdfBtnDone: string;
    toPdfBtnConvert: string;
    toPdfError: string;
    toPdfBulkError: string;
    toPdfSuccess: string;
    toPdfSuccessSub: string;
    format: string;
    quality: string;
    fromPdfDropTitle: string;
    fromPdfDropSubtitle: string;
    fromPdfConvertTo: (fmt: string) => string;
    fromPdfBtnConverting: string;
    fromPdfBtnDone: string;
    fromPdfPreview: (n: number) => string;
    fromPdfError: string;
    fromPdfSuccess: string;
    fromPdfSuccessSub: string;
    fromPdfBulkDropTitle: string;
    fromPdfBulkDropSubtitle: string;
    filesToConvert: string;
    fromPdfBulkBtnDone: string;
    fromPdfBulkBtnLabel: (fmt: string) => string;
    fromPdfBulkError: string;
}

export const translations: Record<Locale, TranslationKeys> = {
    en: {
        // ─── Global / PdfTools ───
        appTitle: 'PDF Tools',
        appSubtitle: 'Merge, split, and convert PDF files — all in your browser',
        selectToolPrompt: 'Select a tool above to get started',
        privacyNotice: 'All processing happens in your browser. No files are uploaded to any server.',
        viewSource: 'View source on GitHub',

        // Tool labels & descriptions
        toolMergeLabel: 'Merge PDF',
        toolMergeDesc: 'Combine multiple PDFs into one',
        toolSplitLabel: 'Split PDF',
        toolSplitDesc: 'Extract pages from a PDF',
        toolToPdfLabel: 'Convert to PDF',
        toolToPdfDesc: 'Images to PDF',
        toolFromPdfLabel: 'Convert from PDF',
        toolFromPdfDesc: 'PDF to Images',

        // ─── Shared ───
        error: 'Error',
        onlyPdfSupported: 'Only PDF files are supported:',
        onlyImageSupported: 'Only image files are supported:',

        // Mode toggles
        singlePdf: 'Single PDF',
        singleFile: 'Single File',
        bulkSplit: 'Bulk Split',
        bulkConvert: 'Bulk Convert',
        bulkConvertPdf: 'Bulk Convert',
        singleImage: 'Single Image',

        // Actions
        startOver: 'Start over',
        addMoreFiles: 'Add more files',
        tryAnotherFile: 'Try another file',

        // ─── Merge PDF ───
        mergeDropTitle: 'Drop PDF files here or click to upload',
        mergeDropSubtitle: 'Add multiple PDF files to merge them into one',
        filesToMerge: 'Files to Merge',
        mergeMin2: 'Please add at least 2 PDF files to merge.',
        mergeBtnMerging: 'Merging...',
        mergeBtnDone: '✓ Merged! click to merge again',
        mergeBtnLabel: (n: number) => `Merge ${n} PDFs`,
        mergeError: 'Failed to merge PDFs. One or more files may be corrupted or encrypted.',
        mergeSuccess: '✓ PDFs Merged Successfully!',
        mergeSuccessSub: 'Your merged PDF has been downloaded.',
        mergeNeedOneMore: 'Add at least one more PDF to be able to merge.',

        // ─── Split PDF ───
        splitDropTitle: 'Drop a PDF here or click to upload',
        splitDropSubtitle: 'Select a PDF to split into individual pages',
        splitDropInfo: (pages: number, size: string) => `${pages} pages · ${size}`,
        splitOptions: 'Split Options',
        selectPages: 'Select Pages',
        pageRange: 'Page Range',
        everyNPages: 'Every N Pages',
        selectAll: 'Select All',
        deselectAll: 'Deselect All',
        selected: 'selected',
        from: 'From:',
        to: 'To:',
        of: 'of',
        extractEvery: 'Extract every',
        pages: 'page(s)',
        filesCount: (n: number) => `(${n} files)`,
        splitSelectAtLeast1: 'Please select at least one page to extract.',
        splitBtnSplitting: 'Splitting...',
        splitBtnDone: '✓ Split! click to split again',
        splitBtnDownload: 'Split & Download',
        splitError: 'Failed to split PDF.',
        splitSuccess: '✓ PDF Split Successfully!',
        splitSuccessSub: 'Your files have been downloaded.',
        splitLoadError: 'Failed to load PDF. The file may be corrupted or encrypted.',

        // Bulk split
        bulkDropTitle: 'Drop multiple PDFs here or click to upload',
        bulkSplitDropSubtitle: 'Each PDF will be split into individual pages',
        filesToSplit: 'Files to Split',
        splitBulkBtnDone: '✓ Done! click to split again',
        splitBulkBtnLabel: (n: number) => `Split All ${n} PDFs & Download ZIP`,
        splitBulkError: 'Failed to split one or more PDFs.',

        // ─── Convert to PDF ───
        toPdfDropSingle: 'Drop an image here or click to upload',
        toPdfDropBulk: 'Drop images here or click to upload',
        toPdfSupports: 'Supports: JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG',
        outputMode: 'Output Mode',
        combineIntoOne: 'Combine into one PDF',
        separatePdfs: 'Separate PDFs (ZIP)',
        selectedImage: 'Selected Image',
        selectedImages: 'Selected Images',
        selectedFile: 'Selected File',
        selectedFiles: 'Selected Files',
        toPdfBtnConverting: 'Converting...',
        toPdfBtnDone: '✓ Converted! click to convert again',
        toPdfBtnConvert: 'Convert to PDF',
        toPdfError: 'Failed to convert image to PDF.',
        toPdfBulkError: 'Failed to convert images to PDF.',
        toPdfSuccess: '✓ Converted Successfully!',
        toPdfSuccessSub: 'Your PDF has been downloaded.',

        // ─── Convert from PDF ───
        format: 'Format:',
        quality: 'Quality:',
        fromPdfDropTitle: 'Drop a PDF here or click to upload',
        fromPdfDropSubtitle: 'Convert PDF pages to images',
        fromPdfConvertTo: (fmt: string) => `Convert to ${fmt}`,
        fromPdfBtnConverting: 'Converting...',
        fromPdfBtnDone: '✓ Converted! click to convert again',
        fromPdfPreview: (n: number) => `Preview (first ${n} pages)`,
        fromPdfError: 'Failed to convert PDF to images.',
        fromPdfSuccess: '✓ Converted Successfully!',
        fromPdfSuccessSub: 'Your images have been downloaded.',

        // Bulk convert from PDF
        fromPdfBulkDropTitle: 'Drop multiple PDFs here or click to upload',
        fromPdfBulkDropSubtitle: 'All pages of each PDF will be converted to images',
        filesToConvert: 'Files to Convert',
        fromPdfBulkBtnDone: '✓ Done! click to convert again',
        fromPdfBulkBtnLabel: (fmt: string) => `Convert All to ${fmt} & Download ZIP`,
        fromPdfBulkError: 'Failed to convert one or more PDFs.',
    },

    es: {
        // ─── Global / PdfTools ───
        appTitle: 'Herramientas PDF',
        appSubtitle: 'Unir, dividir y convertir archivos PDF — todo desde tu navegador',
        selectToolPrompt: 'Seleccioná una herramienta para comenzar',
        privacyNotice: 'Todo el procesamiento ocurre en tu navegador. No se sube ningún archivo a ningún servidor.',
        viewSource: 'Ver código en GitHub',

        // Tool labels & descriptions
        toolMergeLabel: 'Unir PDF',
        toolMergeDesc: 'Combinar varios PDFs en uno',
        toolSplitLabel: 'Dividir PDF',
        toolSplitDesc: 'Extraer páginas de un PDF',
        toolToPdfLabel: 'Convertir a PDF',
        toolToPdfDesc: 'Imágenes a PDF',
        toolFromPdfLabel: 'Convertir desde PDF',
        toolFromPdfDesc: 'PDF a imágenes',

        // ─── Shared ───
        error: 'Error',
        onlyPdfSupported: 'Solo se admiten archivos PDF:',
        onlyImageSupported: 'Solo se admiten archivos de imagen:',

        // Mode toggles
        singlePdf: 'Un solo PDF',
        singleFile: 'Un solo archivo',
        bulkSplit: 'Múltiples PDFs',
        bulkConvert: 'Múltiples imágenes',
        bulkConvertPdf: 'Múltiples PDFs',
        singleImage: 'Una sola imagen',

        // Actions
        startOver: 'Empezar de nuevo',
        addMoreFiles: 'Agregar más archivos',
        tryAnotherFile: 'Probar con otro archivo',

        // ─── Merge PDF ───
        mergeDropTitle: 'Arrastrá archivos PDF aquí o hacé click para subir',
        mergeDropSubtitle: 'Agregá varios archivos PDF para unirlos en uno',
        filesToMerge: 'Archivos a unir',
        mergeMin2: 'Agregá al menos 2 archivos PDF para unir.',
        mergeBtnMerging: 'Uniendo...',
        mergeBtnDone: '✓ ¡Unidos! Hacé click para unir de nuevo',
        mergeBtnLabel: (n: number) => `Unir ${n} PDFs`,
        mergeError: 'Error al unir PDFs. Uno o más archivos pueden estar dañados o cifrados.',
        mergeSuccess: '✓ ¡PDFs unidos exitosamente!',
        mergeSuccessSub: 'Tu PDF unido fue descargado.',
        mergeNeedOneMore: 'Agregá al menos un PDF más para poder unirlos.',

        // ─── Split PDF ───
        splitDropTitle: 'Arrastrá un PDF aquí o hacé click para subir',
        splitDropSubtitle: 'Seleccioná un PDF para dividirlo en páginas',
        splitDropInfo: (pages: number, size: string) => `${pages} páginas · ${size}`,
        splitOptions: 'Opciones de división',
        selectPages: 'Seleccionar páginas',
        pageRange: 'Rango de páginas',
        everyNPages: 'Cada N páginas',
        selectAll: 'Seleccionar todo',
        deselectAll: 'Deseleccionar todo',
        selected: 'seleccionadas',
        from: 'Desde:',
        to: 'Hasta:',
        of: 'de',
        extractEvery: 'Extraer cada',
        pages: 'página(s)',
        filesCount: (n: number) => `(${n} archivos)`,
        splitSelectAtLeast1: 'Seleccioná al menos una página para extraer.',
        splitBtnSplitting: 'Dividiendo...',
        splitBtnDone: '✓ ¡Dividido! Hacé click para dividir de nuevo',
        splitBtnDownload: 'Dividir y descargar',
        splitError: 'Error al dividir el PDF.',
        splitSuccess: '✓ ¡PDF dividido exitosamente!',
        splitSuccessSub: 'Tus archivos fueron descargados.',
        splitLoadError: 'Error al cargar el PDF. El archivo puede estar dañado o cifrado.',

        // Bulk split
        bulkDropTitle: 'Arrastrá varios PDFs aquí o hacé click para subir',
        bulkSplitDropSubtitle: 'Cada PDF será dividido en páginas individuales',
        filesToSplit: 'Archivos a dividir',
        splitBulkBtnDone: '✓ ¡Listo! Hacé click para dividir de nuevo',
        splitBulkBtnLabel: (n: number) => `Dividir los ${n} PDFs y descargar ZIP`,
        splitBulkError: 'Error al dividir uno o más PDFs.',

        // ─── Convert to PDF ───
        toPdfDropSingle: 'Arrastrá una imagen aquí o hacé click para subir',
        toPdfDropBulk: 'Arrastrá imágenes aquí o hacé click para subir',
        toPdfSupports: 'Soporta: JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG',
        outputMode: 'Modo de salida',
        combineIntoOne: 'Combinar en un PDF',
        separatePdfs: 'PDFs separados (ZIP)',
        selectedImage: 'Imagen seleccionada',
        selectedImages: 'Imágenes seleccionadas',
        selectedFile: 'Archivo seleccionado',
        selectedFiles: 'Archivos seleccionados',
        toPdfBtnConverting: 'Convirtiendo...',
        toPdfBtnDone: '✓ ¡Convertido! Hacé click para convertir de nuevo',
        toPdfBtnConvert: 'Convertir a PDF',
        toPdfError: 'Error al convertir la imagen a PDF.',
        toPdfBulkError: 'Error al convertir las imágenes a PDF.',
        toPdfSuccess: '✓ ¡Convertido exitosamente!',
        toPdfSuccessSub: 'Tu PDF fue descargado.',

        // ─── Convert from PDF ───
        format: 'Formato:',
        quality: 'Calidad:',
        fromPdfDropTitle: 'Arrastrá un PDF aquí o hacé click para subir',
        fromPdfDropSubtitle: 'Convertir páginas del PDF a imágenes',
        fromPdfConvertTo: (fmt: string) => `Convertir a ${fmt}`,
        fromPdfBtnConverting: 'Convirtiendo...',
        fromPdfBtnDone: '✓ ¡Convertido! Hacé click para convertir de nuevo',
        fromPdfPreview: (n: number) => `Vista previa (primeras ${n} páginas)`,
        fromPdfError: 'Error al convertir el PDF a imágenes.',
        fromPdfSuccess: '✓ ¡Convertido exitosamente!',
        fromPdfSuccessSub: 'Tus imágenes fueron descargadas.',

        // Bulk convert from PDF
        fromPdfBulkDropTitle: 'Arrastrá varios PDFs aquí o hacé click para subir',
        fromPdfBulkDropSubtitle: 'Todas las páginas de cada PDF serán convertidas a imágenes',
        filesToConvert: 'Archivos a convertir',
        fromPdfBulkBtnDone: '✓ ¡Listo! Hacé click para convertir de nuevo',
        fromPdfBulkBtnLabel: (fmt: string) => `Convertir todo a ${fmt} y descargar ZIP`,
        fromPdfBulkError: 'Error al convertir uno o más PDFs.',
    },
};
