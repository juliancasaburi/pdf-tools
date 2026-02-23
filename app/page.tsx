import { LanguageProvider } from "./i18n/LanguageContext";
import PdfTools from "./components/PdfTools";

export default function Home() {
    return (
        <LanguageProvider>
            <PdfTools />
        </LanguageProvider>
    );
}
