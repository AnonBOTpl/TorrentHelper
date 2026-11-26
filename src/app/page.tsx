"use client";

import {
  ArrowRight,
  ClipboardPaste,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Github,
  Info,
  Languages,
  Loader2,
  Magnet,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { buildMagnetWithTrackers, normalizeMagnetInput } from "@/lib/magnet";

const LANGUAGE_STORAGE_KEY = "magnet2torrent.language";
const CLIENT_TIMEOUT_MS = 35_000;

const translations = {
  pl: {
    languageName: "Polski",
    languageMenu: "Język",
    themeToDark: "Przełącz na tryb ciemny",
    themeToLight: "Przełącz na tryb jasny",
    sourceCode: "Zobacz kod źródłowy",
    appTitle: "TorrentHelper",
    description:
      "Wklej info hash lub link magnet, aby sprawdzić szczegóły i pobrać .torrent (z awaryjnym linkiem magnet).",
    inputAriaLabel: "Link magnet lub info hash",
    inputPlaceholder: "magnet:?xt=urn:btih:... lub info hash",
    pasteFromClipboard: "Wklej ze schowka",
    clipboardEmptyTitle: "Schowek jest pusty",
    clipboardEmptyDescription: "Skopiuj link magnet lub info hash i spróbuj ponownie.",
    clipboardFailedTitle: "Brak dostępu do schowka",
    clipboardFailedDescription: "Wklej link ręcznie skrótem Ctrl+V.",
    convert: "Konwertuj",
    converting: "Pobieranie metadanych...",
    timeoutNote: "To może potrwać do 30 sekund.",
    detailsTitle: "Szczegóły torrenta",
    detailsEmpty: "Wklej link magnet lub info hash po lewej i kliknij „Konwertuj”, aby zobaczyć pliki i akcje.",
    totalSizeLabel: "Rozmiar",
    filesCountLabel: "Pliki",
    trackersCountLabel: "Trackery",
    unknownSize: "Nieznany",
    moreFilesPrefix: "oraz jeszcze plików:",
    saveTorrentButton: "Zapisz .torrent",
    openInClient: "Otwórz w kliencie torrent",
    copyInfoHash: "Kopiuj info hash",
    copyMagnet: "Kopiuj magnet",
    copiedHashTitle: "Skopiowano info hash",
    copiedHashDescription: "Identyfikator info hash jest w schowku.",
    copiedTitle: "Skopiowano",
    copiedDescription: "Link magnet został skopiowany do schowka.",
    clearResult: "Wyczyść wynik",
    fallbackTitle: "Nie udało się pobrać metadanych .torrent",
    fallbackDescription:
      "Nie znaleziono peerów z metadanymi, ale wygenerowano awaryjny link magnet z publicznymi trackerami.",
    fallbackToastTitle: "Przygotowano awaryjny link magnet",
    fallbackToastDescription: "Metadane .torrent były niedostępne — wynik pojawił się po prawej stronie.",
    readyTitle: "Pobrano metadane torrenta",
    readyDescription: "Szczegóły i zawartość są widoczne po prawej stronie.",
    successTitle: "Zapisano pomyślnie",
    successDescription: "Plik .torrent został zapisany w wybranej lokalizacji.",
    invalidTitle: "Nieprawidłowy link magnet lub hash",
    invalidDescription: "Wprowadź pełny link magnet BTIH lub poprawny info hash (40 lub 32 znaki).",
    torrentFileDescription: "Plik Torrent",
  },
  en: {
    languageName: "English",
    languageMenu: "Language",
    themeToDark: "Switch to dark mode",
    themeToLight: "Switch to light mode",
    sourceCode: "View source code",
    appTitle: "TorrentHelper",
    description:
      "Paste an info hash or magnet link to inspect details and save a .torrent file (with magnet fallback).",
    inputAriaLabel: "Magnet link or info hash",
    inputPlaceholder: "magnet:?xt=urn:btih:... or info hash",
    pasteFromClipboard: "Paste from clipboard",
    clipboardEmptyTitle: "Clipboard is empty",
    clipboardEmptyDescription: "Copy a magnet link or info hash and try again.",
    clipboardFailedTitle: "Clipboard unavailable",
    clipboardFailedDescription: "Paste the link manually using Ctrl+V.",
    convert: "Convert",
    converting: "Fetching metadata...",
    timeoutNote: "This can take up to 30 seconds.",
    detailsTitle: "Torrent details",
    detailsEmpty: "Paste a magnet link or info hash on the left and click Convert to inspect files and actions.",
    totalSizeLabel: "Size",
    filesCountLabel: "Files",
    trackersCountLabel: "Trackers",
    unknownSize: "Unknown",
    moreFilesPrefix: "and more files:",
    saveTorrentButton: "Save .torrent",
    openInClient: "Open in torrent client",
    copyInfoHash: "Copy info hash",
    copyMagnet: "Copy magnet",
    copiedHashTitle: "Info hash copied",
    copiedHashDescription: "The info hash is in your clipboard.",
    copiedTitle: "Copied",
    copiedDescription: "The magnet link is in your clipboard.",
    clearResult: "Clear result",
    fallbackTitle: "Could not fetch .torrent metadata",
    fallbackDescription:
      "No peers returned metadata, so a fallback magnet link with public trackers was generated instead.",
    fallbackToastTitle: "Fallback magnet link ready",
    fallbackToastDescription: "Metadata was unavailable — fallback magnet is shown on the right.",
    readyTitle: "Torrent metadata ready",
    readyDescription: "Details and file list are shown on the right.",
    successTitle: "Saved successfully",
    successDescription: "The .torrent file has been saved.",
    invalidTitle: "Invalid magnet link or hash",
    invalidDescription: "Enter a complete BTIH magnet link or a valid info hash.",
    torrentFileDescription: "Torrent File",
  },
  "zh-CN": {
    languageName: "简体中文",
    languageMenu: "语言",
    themeToDark: "切换到深色模式",
    themeToLight: "切换到浅色模式",
    sourceCode: "查看源代码",
    appTitle: "TorrentHelper",
    description: "粘贴 Info Hash 或磁力链接，查看详情并保存 .torrent 文件（失败时提供磁力链接备选）。",
    inputAriaLabel: "磁力链接或 Info Hash",
    inputPlaceholder: "magnet:?xt=urn:btih:... 或 Info Hash",
    pasteFromClipboard: "从剪贴板粘贴",
    clipboardEmptyTitle: "剪贴板为空",
    clipboardEmptyDescription: "请先复制磁力链接或 Info Hash 后重试。",
    clipboardFailedTitle: "无法读取剪贴板",
    clipboardFailedDescription: "请使用 Ctrl+V 手动粘贴。",
    convert: "转换",
    converting: "正在获取元数据...",
    timeoutNote: "最长需要 30 秒。",
    detailsTitle: "种子详情",
    detailsEmpty: "在左侧粘贴磁力链接或 Info Hash 并点击“转换”，即可在此查看文件详情。",
    totalSizeLabel: "大小",
    filesCountLabel: "文件数",
    trackersCountLabel: "Tracker",
    unknownSize: "未知",
    moreFilesPrefix: "其余文件数：",
    saveTorrentButton: "保存 .torrent",
    openInClient: "在下载客户端中打开",
    copyInfoHash: "复制 Info Hash",
    copyMagnet: "复制磁力链接",
    copiedHashTitle: "已复制 Info Hash",
    copiedHashDescription: "Info Hash 已复制到剪贴板。",
    copiedTitle: "已复制",
    copiedDescription: "磁力链接已复制到剪贴板。",
    clearResult: "清除结果",
    fallbackTitle: "无法获取 .torrent 元数据",
    fallbackDescription: "未能从节点获取元数据，已生成带有公共 Tracker 的备选磁力链接。",
    fallbackToastTitle: "已生成备选磁力链接",
    fallbackToastDescription: "无法获取元数据，备选磁力链接已显示在右侧。",
    readyTitle: "已获取种子元数据",
    readyDescription: "文件详情与操作按钮已显示在右侧。",
    successTitle: "保存成功",
    successDescription: "种子文件已保存。",
    invalidTitle: "磁力链接无效",
    invalidDescription: "请输入完整的 BTIH 磁力链接或有效的 Info Hash。",
    torrentFileDescription: "Torrent 文件",
  },
  "zh-TW": {
    languageName: "繁體中文",
    languageMenu: "語言",
    themeToDark: "切換至深色模式",
    themeToLight: "切換至淺色模式",
    sourceCode: "檢視原始碼",
    appTitle: "TorrentHelper",
    description: "貼上 Info Hash 或磁力連結，檢視詳情並儲存 .torrent 檔案（失敗時提供磁力連結備選）。",
    inputAriaLabel: "磁力連結或 Info Hash",
    inputPlaceholder: "magnet:?xt=urn:btih:... 或 Info Hash",
    pasteFromClipboard: "從剪貼簿貼上",
    clipboardEmptyTitle: "剪貼簿是空的",
    clipboardEmptyDescription: "請先複製磁力連結或 Info Hash 後再試一次。",
    clipboardFailedTitle: "無法讀取剪貼簿",
    clipboardFailedDescription: "請使用 Ctrl+V 手動貼上。",
    convert: "轉換",
    converting: "正在取得中繼資料...",
    timeoutNote: "最長需要 30 秒。",
    detailsTitle: "種子詳情",
    detailsEmpty: "在左側貼上磁力連結或 Info Hash 並點擊「轉換」，即可在此檢視檔案詳情。",
    totalSizeLabel: "大小",
    filesCountLabel: "檔案數",
    trackersCountLabel: "Tracker",
    unknownSize: "未知",
    moreFilesPrefix: "其餘檔案數：",
    saveTorrentButton: "儲存 .torrent",
    openInClient: "在下載用戶端開啟",
    copyInfoHash: "複製 Info Hash",
    copyMagnet: "複製磁力連結",
    copiedHashTitle: "已複製 Info Hash",
    copiedHashDescription: "Info Hash 已複製到剪貼簿。",
    copiedTitle: "已複製",
    copiedDescription: "磁力連結已複製到剪貼簿。",
    clearResult: "清除結果",
    fallbackTitle: "無法取得 .torrent 中繼資料",
    fallbackDescription: "無法取得節點中繼資料，已改為產生含公共 Tracker 的備選磁力連結。",
    fallbackToastTitle: "已產生備選磁力連結",
    fallbackToastDescription: "無法取得中繼資料，備選磁力連結已顯示在右側。",
    readyTitle: "已取得種子中繼資料",
    readyDescription: "檔案詳情與操作按鈕已顯示在右側。",
    successTitle: "儲存成功",
    successDescription: "種子檔案已儲存。",
    invalidTitle: "磁力連結無效",
    invalidDescription: "請輸入完整的 BTIH 磁力連結或有效的 Info Hash。",
    torrentFileDescription: "Torrent 檔案",
  },
  ja: {
    languageName: "日本語",
    languageMenu: "言語",
    themeToDark: "ダークモードに切り替え",
    themeToLight: "ライトモードに切り替え",
    sourceCode: "ソースコードを見る",
    appTitle: "TorrentHelper",
    description:
      "Info Hash やマグネットリンクから詳細を確認し、.torrent ファイルを保存します（失敗時はマグネットリンクを生成）。",
    inputAriaLabel: "マグネットリンクまたは Info Hash",
    inputPlaceholder: "magnet:?xt=urn:btih:... または Info Hash",
    pasteFromClipboard: "クリップボードから貼り付け",
    clipboardEmptyTitle: "クリップボードが空です",
    clipboardEmptyDescription: "マグネットリンクまたは Info Hash をコピーしてからお試しください。",
    clipboardFailedTitle: "クリップボードを読み取れません",
    clipboardFailedDescription: "Ctrl+V で手動で貼り付けてください。",
    convert: "変換",
    converting: "メタデータを取得中...",
    timeoutNote: "最大 30 秒かかります。",
    detailsTitle: "トレントの詳細",
    detailsEmpty: "左側にマグネットリンクまたは Info Hash を入力して「変換」を押すと詳細が表示されます。",
    totalSizeLabel: "サイズ",
    filesCountLabel: "ファイル数",
    trackersCountLabel: "トラッカー",
    unknownSize: "不明",
    moreFilesPrefix: "その他のファイル数:",
    saveTorrentButton: ".torrent を保存",
    openInClient: "トレントクライアントで開く",
    copyInfoHash: "Info Hash をコピー",
    copyMagnet: "マグネットをコピー",
    copiedHashTitle: "Info Hash をコピーしました",
    copiedHashDescription: "Info Hash をクリップボードにコピーしました。",
    copiedTitle: "コピーしました",
    copiedDescription: "マグネットリンクをクリップボードにコピーしました。",
    clearResult: "結果をクリア",
    fallbackTitle: ".torrent メタデータを取得できませんでした",
    fallbackDescription:
      "メタデータを取得できなかったため、公開トラッカー付きの代替マグネットリンクを生成しました。",
    fallbackToastTitle: "代替マグネットリンクの準備ができました",
    fallbackToastDescription: "右側に代替マグネットリンクを表示しました。",
    readyTitle: "メタデータの取得が完了しました",
    readyDescription: "右側に詳細とファイル一覧が表示されます。",
    successTitle: "保存に成功しました",
    successDescription: ".torrent ファイルを保存しました。",
    invalidTitle: "無効なマグネットリンク",
    invalidDescription: "完全な BTIH マグネットリンクまたは有効な Info Hash を入力してください。",
    torrentFileDescription: "Torrent ファイル",
  },
} as const;

type Locale = keyof typeof translations;

type TorrentFilePreview = {
  length: number;
  name: string;
};

type TorrentDetails = {
  blob: Blob;
  fileCount: number;
  fileName: string;
  filesPreview: TorrentFilePreview[];
  infoHash: string;
  magnetUri: string;
  totalSize: number;
  trackerCount: number;
};

type FallbackMagnet = {
  infoHash: string;
  magnetUri: string;
};

type SaveResult = "saved" | "cancelled";

type SaveFilePickerOptions = {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
};

type FileSystemWritable = {
  write: (data: Blob) => Promise<void>;
  close: () => Promise<void>;
};

type FileSystemFileHandleLike = {
  createWritable: () => Promise<FileSystemWritable>;
};

type WindowWithSavePicker = Window & {
  showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandleLike>;
};

const localeOptions: Locale[] = ["pl", "en", "zh-CN", "zh-TW", "ja"];

function detectBrowserLocale(): Locale {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];

  for (const language of languages) {
    const normalized = language.toLowerCase();
    if (normalized.startsWith("pl")) return "pl";
    if (normalized.startsWith("ja")) return "ja";
    if (
      normalized.includes("hant") ||
      normalized.startsWith("zh-tw") ||
      normalized.startsWith("zh-hk") ||
      normalized.startsWith("zh-mo")
    ) {
      return "zh-TW";
    }
    if (normalized.startsWith("zh")) return "zh-CN";
  }

  return "en";
}

function isLocale(value: string | null): value is Locale {
  return localeOptions.includes(value as Locale);
}

function decodeHeaderString(value: string | null, fallback = "") {
  if (!value) return fallback;
  try {
    return decodeURIComponent(value);
  } catch {
    return fallback;
  }
}

function parseFilesPreview(value: string | null): TorrentFilePreview[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TorrentFilePreview =>
        typeof item === "object" &&
        item !== null &&
        typeof item.name === "string" &&
        typeof item.length === "number",
    );
  } catch {
    return [];
  }
}

function formatBytes(bytes: number, unknownLabel: string) {
  if (!Number.isFinite(bytes) || bytes <= 0) return unknownLabel;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[unitIndex]}`;
}

function sanitizeFileName(fileName: string) {
  const withoutControl = Array.from(fileName)
    .filter((char) => char.charCodeAt(0) >= 32)
    .join("");
  const cleaned = withoutControl.replace(/[<>:"/\\|?*]/g, "_").trim();
  const base = cleaned || "download.torrent";
  return base.toLowerCase().endsWith(".torrent") ? base : `${base}.torrent`;
}

function triggerDownload(blob: Blob, fileName: string) {
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1_000);
}

async function saveTorrentFile(
  blob: Blob,
  fileName: string,
  fileTypeDescription: string,
): Promise<SaveResult> {
  const safeFileName = sanitizeFileName(fileName);
  const pickerWindow = window as WindowWithSavePicker;

  if (typeof pickerWindow.showSaveFilePicker === "function") {
    try {
      const handle = await pickerWindow.showSaveFilePicker({
        suggestedName: safeFileName,
        types: [
          {
            description: fileTypeDescription,
            accept: { "application/x-bittorrent": [".torrent"] },
          },
        ],
      });

      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return "saved";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      console.warn("showSaveFilePicker fallback:", error);
    }
  }

  triggerDownload(blob, safeFileName);
  return "saved";
}

export default function Home() {
  const { resolvedTheme, setTheme } = useTheme();
  const [locale, setLocale] = useState<Locale>("en");
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [torrentDetails, setTorrentDetails] = useState<TorrentDetails | null>(null);
  const [fallbackMagnet, setFallbackMagnet] = useState<FallbackMagnet | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const t = translations[locale];
  const isDark = isMounted && resolvedTheme === "dark";

  useEffect(() => {
    const storedLocale = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    const initialLocale = isLocale(storedLocale) ? storedLocale : detectBrowserLocale();

    document.documentElement.lang = initialLocale;
    const frame = window.requestAnimationFrame(() => {
      setLocale(initialLocale);
      setIsMounted(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  function changeLocale(nextLocale: Locale) {
    setLocale(nextLocale);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLocale);
    document.documentElement.lang = nextLocale;
  }

  async function handlePasteFromClipboard() {
    if (isSubmitting) return;

    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();

      if (!trimmed) {
        toast.info(t.clipboardEmptyTitle, {
          description: t.clipboardEmptyDescription,
          duration: 3_500,
        });
        return;
      }

      setInput(trimmed);
      if (inputError) setInputError(false);
    } catch {
      toast.error(t.clipboardFailedTitle, {
        description: t.clipboardFailedDescription,
        duration: 4_000,
      });
    }
  }

  async function handleSaveTorrent() {
    if (!torrentDetails) return;

    const result = await saveTorrentFile(
      torrentDetails.blob,
      torrentDetails.fileName,
      t.torrentFileDescription,
    );

    if (result === "saved") {
      toast.success(t.successTitle, {
        description: t.successDescription,
        duration: 4_000,
      });
    }
  }

  async function copyText(value: string, title: string, description: string) {
    await navigator.clipboard.writeText(value);
    toast.success(title, {
      description,
      duration: 3_500,
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const normalized = normalizeMagnetInput(input);
    if (!normalized.success) {
      setInputError(true);
      toast.error(t.invalidTitle, { description: t.invalidDescription, duration: 5_000 });
      return;
    }

    setInputError(false);
    setTorrentDetails(null);
    setFallbackMagnet(null);
    setIsSubmitting(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    const activateFallback = () => {
      const readyMagnet =
        buildMagnetWithTrackers(normalized.value.magnet) || normalized.value.magnet;
      setFallbackMagnet({
        infoHash: normalized.value.infoHash,
        magnetUri: readyMagnet,
      });
      toast.warning(t.fallbackToastTitle, {
        description: t.fallbackToastDescription,
        duration: 5_000,
      });
    };

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ magnet: normalized.value.magnet }),
        signal: controller.signal,
      });

      if (!response.ok) {
        activateFallback();
        return;
      }

      const fileName = decodeHeaderString(
        response.headers.get("X-Torrent-Name"),
        "download.torrent",
      );
      const infoHash = response.headers.get("X-Info-Hash") || normalized.value.infoHash;
      const totalSize = Number(response.headers.get("X-Torrent-Size")) || 0;
      const fileCount = Number(response.headers.get("X-Torrent-Files-Count")) || 0;
      const trackerCount = Number(response.headers.get("X-Torrent-Trackers-Count")) || 0;
      const filesPreview = parseFilesPreview(response.headers.get("X-Torrent-Files-Preview"));
      const torrentFile = await response.blob();

      const magnetUri =
        buildMagnetWithTrackers(normalized.value.magnet, fileName) || normalized.value.magnet;

      setTorrentDetails({
        blob: torrentFile,
        fileCount,
        fileName,
        filesPreview,
        infoHash,
        magnetUri,
        totalSize,
        trackerCount,
      });

      toast.success(t.readyTitle, {
        description: t.readyDescription,
        duration: 3_500,
      });
    } catch {
      activateFallback();
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      <header className="mx-auto flex h-12 w-full max-w-6xl shrink-0 items-center justify-end px-4 sm:px-6">
        <nav className="flex items-center gap-1" aria-label="Preferences and source code">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.languageMenu}
                title={t.languageMenu}
              >
                <Languages aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 border-border/80 bg-popover">
              <DropdownMenuRadioGroup
                value={locale}
                onValueChange={(value) => changeLocale(value as Locale)}
              >
                {localeOptions.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {translations[option].languageName}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? t.themeToLight : t.themeToDark}
            title={isDark ? t.themeToLight : t.themeToDark}
          >
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </Button>

          <Button variant="ghost" size="icon" asChild>
            <a
              href="https://github.com/AnonBOTpl/TorrentHelper"
              target="_blank"
              rel="noreferrer"
              aria-label={t.sourceCode}
              title={t.sourceCode}
            >
              <Github aria-hidden="true" />
            </a>
          </Button>
        </nav>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
        <div className="grid h-[min(32rem,calc(100svh-4.75rem))] w-full gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card className="flex min-h-0 flex-col justify-center border-border/80 bg-card shadow-lg">
            <CardHeader className="items-center p-5 pb-4 text-center sm:p-6 sm:pb-5">
              <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
                <h1>{t.appTitle}</h1>
              </CardTitle>
              <CardDescription className="mt-1.5">{t.description}</CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="relative flex items-center">
                  <Input
                    id="magnet-input"
                    value={input}
                    onChange={(event) => {
                      setInput(event.target.value);
                      if (inputError) setInputError(false);
                    }}
                    placeholder={t.inputPlaceholder}
                    disabled={isSubmitting}
                    aria-label={t.inputAriaLabel}
                    aria-invalid={inputError}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="h-11 pr-11 font-mono text-sm"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void handlePasteFromClipboard()}
                    disabled={isSubmitting}
                    aria-label={t.pasteFromClipboard}
                    title={t.pasteFromClipboard}
                    className="absolute right-2 text-muted-foreground hover:text-foreground"
                  >
                    <ClipboardPaste aria-hidden="true" />
                  </Button>
                </div>

                <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight aria-hidden="true" />
                  )}
                  {isSubmitting ? t.converting : t.convert}
                </Button>

                {isSubmitting && (
                  <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground sm:text-sm">
                    <Clock3 className="size-4 shrink-0" aria-hidden="true" />
                    {t.timeoutNote}
                  </p>
                )}
              </form>
            </CardContent>
          </Card>

          <Card className="flex min-h-0 flex-col border-border/80 bg-card shadow-lg">
            <CardHeader className="shrink-0 flex-row items-center justify-between border-b border-border p-4">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                {fallbackMagnet ? (
                  <Magnet className="size-5 text-amber-500" aria-hidden="true" />
                ) : (
                  <Info className="size-5 text-primary" aria-hidden="true" />
                )}
                {fallbackMagnet ? t.fallbackTitle : t.detailsTitle}
              </CardTitle>
              {(torrentDetails || fallbackMagnet) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    setTorrentDetails(null);
                    setFallbackMagnet(null);
                  }}
                  aria-label={t.clearResult}
                  title={t.clearResult}
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
              {!torrentDetails && !fallbackMagnet ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center text-muted-foreground">
                  <Info className="size-10 opacity-45" strokeWidth={1.5} aria-hidden="true" />
                  <p className="max-w-sm text-sm">{t.detailsEmpty}</p>
                </div>
              ) : fallbackMagnet ? (
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">{t.fallbackDescription}</p>
                    <div className="space-y-1.5 rounded-md border border-border/60 bg-background/70 p-3">
                      <p className="font-mono text-xs text-muted-foreground">
                        Hash: <span className="text-foreground">{fallbackMagnet.infoHash}</span>
                      </p>
                      <p
                        className="break-all font-mono text-xs text-muted-foreground line-clamp-4"
                        title={fallbackMagnet.magnetUri}
                      >
                        {fallbackMagnet.magnetUri}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button type="button" size="sm" asChild>
                      <a href={fallbackMagnet.magnetUri}>
                        <ExternalLink aria-hidden="true" />
                        {t.openInClient}
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void copyText(
                          fallbackMagnet.magnetUri,
                          t.copiedTitle,
                          t.copiedDescription,
                        )
                      }
                    >
                      <Copy aria-hidden="true" />
                      {t.copyMagnet}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void copyText(
                          fallbackMagnet.infoHash,
                          t.copiedHashTitle,
                          t.copiedHashDescription,
                        )
                      }
                    >
                      <Copy aria-hidden="true" />
                      {t.copyInfoHash}
                    </Button>
                  </div>
                </div>
              ) : (
                torrentDetails && (
                  <>
                    <div className="shrink-0 space-y-2">
                      <p className="truncate text-sm font-semibold sm:text-base" title={torrentDetails.fileName}>
                        {torrentDetails.fileName}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          {t.totalSizeLabel}:{" "}
                          <strong className="font-medium text-foreground">
                            {formatBytes(torrentDetails.totalSize, t.unknownSize)}
                          </strong>
                        </span>
                        <span>
                          {t.filesCountLabel}:{" "}
                          <strong className="font-medium text-foreground">
                            {torrentDetails.fileCount}
                          </strong>
                        </span>
                        <span>
                          {t.trackersCountLabel}:{" "}
                          <strong className="font-medium text-foreground">
                            {torrentDetails.trackerCount}
                          </strong>
                        </span>
                      </div>
                      <p className="truncate font-mono text-[11px] text-muted-foreground" title={torrentDetails.infoHash}>
                        Hash: {torrentDetails.infoHash}
                      </p>
                    </div>

                    <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto rounded-md border border-border/60 bg-background/70 p-2.5 text-xs">
                      {torrentDetails.filesPreview.map((file) => (
                        <li
                          key={file.name}
                          className="flex items-center justify-between gap-2 text-muted-foreground"
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate" title={file.name}>
                              {file.name}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px]">
                            {formatBytes(file.length, t.unknownSize)}
                          </span>
                        </li>
                      ))}
                      {torrentDetails.fileCount > torrentDetails.filesPreview.length && (
                        <li className="pt-1 text-[11px] text-muted-foreground">
                          {t.moreFilesPrefix}{" "}
                          {torrentDetails.fileCount - torrentDetails.filesPreview.length}
                        </li>
                      )}
                    </ul>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => void handleSaveTorrent()}>
                        <Download aria-hidden="true" />
                        {t.saveTorrentButton}
                      </Button>
                      <Button type="button" variant="outline" size="sm" asChild>
                        <a href={torrentDetails.magnetUri}>
                          <ExternalLink aria-hidden="true" />
                          {t.openInClient}
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void copyText(
                            torrentDetails.infoHash,
                            t.copiedHashTitle,
                            t.copiedHashDescription,
                          )
                        }
                      >
                        <Copy aria-hidden="true" />
                        {t.copyInfoHash}
                      </Button>
                    </div>
                  </>
                )
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}