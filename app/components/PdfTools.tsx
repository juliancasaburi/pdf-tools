'use client';

import { useState } from 'react';
import { Card, Button, Link } from '@heroui/react';
import ThemeSwitcher from './ThemeSwitcher';
import LanguageSwitcher from './LanguageSwitcher';
import MergePdf from './tools/MergePdf';
import SplitPdf from './tools/SplitPdf';
import ConvertToPdf from './tools/ConvertToPdf';
import ConvertFromPdf from './tools/ConvertFromPdf';
import { useTranslation } from '../i18n/LanguageContext';

type Tool = 'merge' | 'split' | 'to-pdf' | 'from-pdf';

export default function PdfTools() {
    const [activeTool, setActiveTool] = useState<Tool | null>(null);
    const { t } = useTranslation();

    const tools: { id: Tool; label: string; description: string; icon: React.ReactNode }[] = [
        {
            id: 'merge',
            label: t.toolMergeLabel,
            description: t.toolMergeDesc,
            icon: (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
            ),
        },
        {
            id: 'split',
            label: t.toolSplitLabel,
            description: t.toolSplitDesc,
            icon: (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                </svg>
            ),
        },
        {
            id: 'to-pdf',
            label: t.toolToPdfLabel,
            description: t.toolToPdfDesc,
            icon: (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            ),
        },
        {
            id: 'from-pdf',
            label: t.toolFromPdfLabel,
            description: t.toolFromPdfDesc,
            icon: (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            ),
        },
    ];

    const renderTool = () => {
        switch (activeTool) {
            case 'merge':
                return <MergePdf />;
            case 'split':
                return <SplitPdf />;
            case 'to-pdf':
                return <ConvertToPdf />;
            case 'from-pdf':
                return <ConvertFromPdf />;
            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900 dark:to-secondary-900">
            <div className="flex-1 flex flex-col p-4 sm:p-6">
                <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col">
                    <Card className="flex-1 flex flex-col p-6 sm:p-8">
                        {/* Toolbar row */}
                        <div className="flex items-center justify-end gap-2 mb-6">
                            <LanguageSwitcher />
                            <ThemeSwitcher />
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-bold text-center mb-2 text-foreground">
                            {t.appTitle}
                        </h1>
                        <p className="text-center text-foreground-500 mb-8">
                            {t.appSubtitle}
                        </p>

                        {/* Tool Selector */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-8">
                            {tools.map((tool) => (
                                <button
                                    key={tool.id}
                                    onClick={() => setActiveTool(tool.id)}
                                    className={`tool-card relative rounded-xl p-4 sm:p-5 text-center border-2 transition-all cursor-pointer ${activeTool === tool.id
                                        ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-xl scale-[1.02] ring-2 ring-primary z-10'
                                        : 'border-default-200 bg-default-50 dark:bg-default-100/5 hover:border-primary-300 hover:scale-[1.01]'
                                        }`}
                                >
                                    {activeTool === tool.id && (
                                        <div className="absolute top-2 right-2 text-primary animate-in fade-in zoom-in duration-300">
                                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    )}
                                    <div className={`flex justify-center mb-2 transition-colors ${activeTool === tool.id ? 'text-primary' : 'text-foreground-500'
                                        }`}>
                                        {tool.icon}
                                    </div>
                                    <p className={`font-semibold text-sm sm:text-base transition-colors ${activeTool === tool.id ? 'text-primary' : 'text-foreground'
                                        }`}>
                                        {tool.label}
                                    </p>
                                    <p className="text-xs text-foreground-400 mt-1 hidden sm:block">
                                        {tool.description}
                                    </p>
                                </button>
                            ))}
                        </div>

                        {/* Active Tool Content */}
                        {activeTool ? (
                            <div className="fade-in">
                                {renderTool()}
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <div className="animate-bounce mb-6 flex justify-center">
                                    <svg className="w-12 h-12 text-primary drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                    </svg>
                                </div>
                                <p className="text-xl font-medium text-foreground-500">
                                    {t.selectToolPrompt}
                                </p>
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {/* Footer */}
            <div className="text-center p-4 sm:p-6 space-y-3">
                <p className="text-foreground-500 dark:text-foreground-400 text-sm">
                    {t.privacyNotice}
                </p>
                <Link
                    href="https://github.com/juliancasaburi/pdf-tools"
                >
                    <Button
                        variant="ghost"
                        className="bg-default-100 dark:bg-default-50 text-foreground-600 hover:text-primary gap-2"
                    >
                        <svg
                            className="w-5 h-5"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                fillRule="evenodd"
                                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                                clipRule="evenodd"
                            />
                        </svg>
                        {t.viewSource}
                    </Button>
                </Link>
            </div>
        </div>
    );
}
