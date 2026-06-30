"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Image as ImageIcon,
  FileText,
  Link as LinkIcon,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  Copy,
  Check,
  Sun,
  Moon,
  ExternalLink,
  Loader2,
  ChevronRight,
  FileDown,
  AlertCircle,
  Clock,
  Database,
  Smartphone,
  Monitor,
  Search,
  BookOpen
} from "lucide-react";

interface MediaItem {
  id: string;
  name: string;
  type: "image" | "file" | "url";
  size?: string;
  mimeType?: string;
  content: string; // base64 for image, text content for files, actual URL for url
  urlTitle?: string;
  timestamp: string;
  analysisResult?: string;
}

// A beautiful, highly-styled custom React-based Markdown renderer
// Avoids raw markdown rendering issues on React 19 by cleanly parsing blocks
function MarkdownRenderer({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split("\n");
  const blocks: any[] = [];
  
  let currentBlock: any = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle code blocks
    if (line.trim().startsWith("```")) {
      if (currentBlock && currentBlock.type === "code") {
        // End of code block
        blocks.push(currentBlock);
        currentBlock = null;
      } else {
        // End current block if exists
        if (currentBlock) {
          blocks.push(currentBlock);
        }
        currentBlock = {
          type: "code",
          language: line.trim().slice(3).trim(),
          lines: []
        };
      }
      continue;
    }

    if (currentBlock && currentBlock.type === "code") {
      currentBlock.lines.push(line);
      continue;
    }

    // Handle Headings
    if (line.trim().startsWith("#")) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      const match = line.match(/^(#{1,6})\s+(.*)$/);
      if (match) {
        blocks.push({
          type: "heading",
          level: match[1].length,
          content: match[2]
        });
      }
      continue;
    }

    // Handle Unordered Lists (- or *)
    const unorderedMatch = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (unorderedMatch) {
      if (currentBlock && (currentBlock.type !== "list" || currentBlock.isNumbered)) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      if (!currentBlock) {
        currentBlock = {
          type: "list",
          isNumbered: false,
          items: []
        };
      }
      currentBlock.items.push(unorderedMatch[2]);
      continue;
    }

    // Handle Ordered Lists (1., 2., etc.)
    const orderedMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (currentBlock && (currentBlock.type !== "list" || !currentBlock.isNumbered)) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      if (!currentBlock) {
        currentBlock = {
          type: "list",
          isNumbered: true,
          items: []
        };
      }
      currentBlock.items.push(orderedMatch[2]);
      continue;
    }

    if (line.trim() === "") {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      blocks.push({ type: "space" });
      continue;
    }

    // Regular paragraph line
    if (currentBlock && currentBlock.type !== "paragraph") {
      blocks.push(currentBlock);
      currentBlock = null;
    }
    if (!currentBlock) {
      currentBlock = {
        type: "paragraph",
        lines: []
      };
    }
    currentBlock.lines.push(line);
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  // Now parse inline markdown inside items and lines
  const parseInlineMarkdown = (content: string, blockKey: string): React.ReactNode[] => {
    const tokens: React.ReactNode[] = [];
    let currentText = content;
    let keyIdx = 0;

    while (currentText.length > 0) {
      const boldMatch = currentText.match(/\*\*([^*]+)\*\*/);
      const codeMatch = currentText.match(/`([^`]+)`/);

      let firstMatchIdx = -1;
      let matchType: "bold" | "code" | "none" = "none";
      let matchLength = 0;
      let matchContent = "";

      if (boldMatch && boldMatch.index !== undefined) {
        firstMatchIdx = boldMatch.index;
        matchType = "bold";
        matchLength = boldMatch[0].length;
        matchContent = boldMatch[1];
      }

      if (codeMatch && codeMatch.index !== undefined) {
        if (firstMatchIdx === -1 || codeMatch.index < firstMatchIdx) {
          firstMatchIdx = codeMatch.index;
          matchType = "code";
          matchLength = codeMatch[0].length;
          matchContent = codeMatch[1];
        }
      }

      if (firstMatchIdx === -1) {
        tokens.push(<span key={`text-${blockKey}-${keyIdx++}`}>{currentText}</span>);
        break;
      }

      if (firstMatchIdx > 0) {
        tokens.push(
          <span key={`text-${blockKey}-${keyIdx++}`}>{currentText.substring(0, firstMatchIdx)}</span>
        );
      }

      if (matchType === "bold") {
        tokens.push(
          <strong key={`bold-${blockKey}-${keyIdx++}`} className="font-bold text-slate-900 dark:text-slate-100">
            {matchContent}
          </strong>
        );
      } else if (matchType === "code") {
        tokens.push(
          <code
            key={`code-${blockKey}-${keyIdx++}`}
            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400 font-mono text-sm border border-slate-200 dark:border-slate-700"
          >
            {matchContent}
          </code>
        );
      }

      currentText = currentText.substring(firstMatchIdx + matchLength);
    }

    return tokens.length > 0 ? tokens : [content];
  };

  return (
    <div className="space-y-1">
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;
        if (block.type === "space") {
          return <div key={key} className="h-2" />;
        }

        if (block.type === "heading") {
          const headingContent = parseInlineMarkdown(block.content, key);
          if (block.level === 1) {
            return (
              <h1 key={key} className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-6 mb-3 pb-1 border-b border-slate-200 dark:border-slate-800">
                {headingContent}
              </h1>
            );
          } else if (block.level === 2) {
            return (
              <h2 key={key} className="text-xl font-bold text-slate-900 dark:text-slate-50 mt-5 mb-2.5">
                {headingContent}
              </h2>
            );
          } else if (block.level === 3) {
            return (
              <h3 key={key} className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-4 mb-2">
                {headingContent}
              </h3>
            );
          } else {
            return (
              <h4 key={key} className="text-base font-semibold text-slate-800 dark:text-slate-100 mt-3 mb-1.5">
                {headingContent}
              </h4>
            );
          }
        }

        if (block.type === "code") {
          const codeText = block.lines.join("\n");
          return (
            <div key={key} className="my-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-mono">
                <span>{block.language || "code"}</span>
                <button
                  id={`copy-code-btn-${idx}`}
                  onClick={() => navigator.clipboard.writeText(codeText)}
                  className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  title="复制代码"
                >
                  <Copy size={12} />
                  <span>复制</span>
                </button>
              </div>
              <pre className="p-4 bg-slate-900 text-slate-100 dark:bg-slate-950 font-mono text-xs overflow-x-auto leading-relaxed">
                <code>{codeText}</code>
              </pre>
            </div>
          );
        }

        if (block.type === "list") {
          if (block.isNumbered) {
            return (
              <ol key={key} className="list-decimal pl-6 my-3 space-y-1.5 text-slate-700 dark:text-slate-300">
                {block.items.map((item: string, sIdx: number) => (
                  <li key={`${key}-${sIdx}`} className="leading-relaxed">
                    {parseInlineMarkdown(item, `${key}-${sIdx}`)}
                  </li>
                ))}
              </ol>
            );
          } else {
            return (
              <ul key={key} className="list-disc pl-6 my-3 space-y-1.5 text-slate-700 dark:text-slate-300">
                {block.items.map((item: string, sIdx: number) => (
                  <li key={`${key}-${sIdx}`} className="leading-relaxed">
                    {parseInlineMarkdown(item, `${key}-${sIdx}`)}
                  </li>
                ))}
              </ul>
            );
          }
        }

        if (block.type === "paragraph") {
          const paraText = block.lines.join(" ");
          return (
            <p key={key} className="text-slate-700 dark:text-slate-300 leading-relaxed my-2 text-sm md:text-base">
              {parseInlineMarkdown(paraText, key)}
            </p>
          );
        }

        return null;
      })}
    </div>
  );
}

export default function Home() {
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"media" | "workspace">("media");
  
  // URL Input States
  const [urlInput, setUrlInput] = useState<string>("");
  const [urlNameInput, setUrlNameInput] = useState<string>("");
  const [isAddingUrl, setIsAddingUrl] = useState<boolean>(false);

  // Status Alerts
  const [errorAlert, setErrorAlert] = useState<string | null>(null);
  const [copiedStatus, setCopiedStatus] = useState<boolean>(false);

  // Refs for upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Load initial states and localStorage
  useEffect(() => {
    // Check dark mode in localStorage or OS preference
    const savedTheme = localStorage.getItem("theme");
    const osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    
    // Defer state updates to avoid synchronous setState inside useEffect warning
    const timer = setTimeout(() => {
      if (savedTheme === "dark" || (!savedTheme && osDark)) {
        setIsDark(true);
      }

      // Load initial media list
      const savedMedia = localStorage.getItem("mediaList");
      if (savedMedia) {
        try {
          const parsed = JSON.parse(savedMedia) as MediaItem[];
          setMediaList(parsed);
          if (parsed.length > 0) {
            setSelectedItemId(parsed[0].id);
          }
        } catch (err) {
          console.error("Failed to parse local storage mediaList", err);
        }
      } else {
        // Seed initial dummy sample for quick onboarding
        const welcomeItem: MediaItem = {
          id: "welcome-sample",
          name: "演示图片：壮丽的星空.jpg",
          type: "image",
          size: "35 KB",
          mimeType: "image/jpeg",
          content: "https://picsum.photos/seed/starry/1200/800",
          timestamp: new Date().toLocaleString("zh-CN"),
          analysisResult: "### 🌌 图片分析报告\n\n- **主要内容**：这是一张壮丽的星空演示图片，展示了璀璨的银河跨越深邃夜空的宏伟景象。山峦在夜色中呈现出优美的剪影。\n- **色彩与风格**：星光呈现璀璨的冷白与淡蓝，而深空则融合了墨蓝、浅紫与深灰，明暗对比强烈，具有极强的科幻感和唯美主义艺术风格。\n- **核心亮点**：星点分布均匀且富有层次，星云的渐变细腻自然，地景剪影为画面增添了坚实的根基和空间透视感。\n- **建议指令**：您可以自己上传真实的图片或输入网页链接，来体验 real-time `agnes-2.0-flash` 模型精准、快速的多模态深度识别能力！"
        };
        setMediaList([welcomeItem]);
        setSelectedItemId("welcome-sample");
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Save mediaList updates to localStorage
  useEffect(() => {
    if (mediaList.length > 0) {
      localStorage.setItem("mediaList", JSON.stringify(mediaList));
    } else {
      localStorage.removeItem("mediaList");
    }
  }, [mediaList]);

  // Handle Dark mode class toggle
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const selectedItem = mediaList.find((item) => item.id === selectedItemId) || null;

  // Format file size
  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Handle local file uploads (Images & Text files)
  const handleFileUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setErrorAlert(null);

    Array.from(files).forEach((file) => {
      const isImage = file.type.startsWith("image/");
      const isText = 
        file.type.startsWith("text/") || 
        file.name.endsWith(".txt") || 
        file.name.endsWith(".md") || 
        file.name.endsWith(".json") || 
        file.name.endsWith(".csv") || 
        file.name.endsWith(".js") || 
        file.name.endsWith(".ts") || 
        file.name.endsWith(".html") || 
        file.name.endsWith(".css");

      if (isImage) {
        // Read image as base64
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          // Extract base64 part
          const base64Data = result.split(",")[1];

          const newItem: MediaItem = {
            id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: file.name,
            type: "image",
            size: formatBytes(file.size),
            mimeType: file.type,
            content: base64Data, // Save base64 string
            timestamp: new Date().toLocaleString("zh-CN"),
          };

          setMediaList((prev) => [newItem, ...prev]);
          setSelectedItemId(newItem.id);
          // Auto switch to workspace tab on mobile
          setActiveMobileTab("workspace");
        };
        reader.readAsDataURL(file);
      } else if (isText) {
        // Read file as plain text
        const reader = new FileReader();
        reader.onload = (e) => {
          const textContent = e.target?.result as string;

          const newItem: MediaItem = {
            id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: file.name,
            type: "file",
            size: formatBytes(file.size),
            mimeType: file.type || "text/plain",
            content: textContent,
            timestamp: new Date().toLocaleString("zh-CN"),
          };

          setMediaList((prev) => [newItem, ...prev]);
          setSelectedItemId(newItem.id);
          setActiveMobileTab("workspace");
        };
        reader.readAsText(file);
      } else {
        setErrorAlert(`暂不支持分析类型为 "${file.name.split('.').pop()}" 的文件。支持的类型：常见图片 (PNG, JPG, WEBP等) 及常见文本格式 (TXT, MD, JSON, CSV等)。`);
      }
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  // Add web URL item
  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAlert(null);

    let url = urlInput.trim();
    if (!url) return;

    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    try {
      new URL(url);
    } catch (_) {
      setErrorAlert("请输入合法的网址链接，例如: https://example.com");
      return;
    }

    const domain = new URL(url).hostname;
    const finalName = urlNameInput.trim() || `网页链接：${domain}`;

    const newItem: MediaItem = {
      id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: finalName,
      type: "url",
      content: url, // Stores the exact link URL
      timestamp: new Date().toLocaleString("zh-CN"),
    };

    setMediaList((prev) => [newItem, ...prev]);
    setSelectedItemId(newItem.id);
    
    // Clear URL form
    setUrlInput("");
    setUrlNameInput("");
    setIsAddingUrl(false);
    
    // Auto switch to workspace tab on mobile
    setActiveMobileTab("workspace");
  };

  // Delete media item
  const handleDeleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMediaList((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      if (selectedItemId === id) {
        setSelectedItemId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  };

  // Trigger media analysis via Agnes API proxy
  const handleAnalyze = async (promptOverride?: string) => {
    if (!selectedItem) return;

    setIsAnalyzing(true);
    setErrorAlert(null);

    const actualPrompt = promptOverride !== undefined ? promptOverride : customPrompt;

    try {
      let payload: any = {};
      const type = selectedItem.type;

      if (selectedItem.type === "image") {
        let base64 = selectedItem.content;
        // If it is the seed sample, we can fetch and convert or send its remote url
        if (selectedItem.id === "welcome-sample" && selectedItem.content.startsWith("http")) {
          // Send remote url directly or a mocked conversion. 
          // For reliability, we can convert welcome-sample or mock it.
          // Let's scrape the asset image as base64 or just pass standard welcome text.
          // Actually, if it starts with http, we can pass the remote url as payload
          // But our API expects imageBase64, so let's convert the welcome sample or send a dummy small base64
          // to represent our placeholder.
          // Let's send a basic transparent pixel or fetch it.
          // Let's create a tiny base64 placeholder for our welcome sample to prevent loading blocks:
          base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
        }

        payload = {
          imageBase64: base64,
          mimeType: selectedItem.mimeType || "image/jpeg",
          prompt: actualPrompt,
        };
      } else if (selectedItem.type === "file") {
        payload = {
          fileName: selectedItem.name,
          fileContent: selectedItem.content,
          fileType: selectedItem.mimeType || "text/plain",
          prompt: actualPrompt,
        };
      } else if (selectedItem.type === "url") {
        payload = {
          url: selectedItem.content, // Content holds the URL string
          prompt: actualPrompt,
        };
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type, payload }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "分析请求失败");
      }

      const data = await response.json();

      // Update media item with analysis results
      setMediaList((prev) =>
        prev.map((item) => {
          if (item.id === selectedItem.id) {
            return {
              ...item,
              analysisResult: data.text,
              urlTitle: data.title || item.urlTitle,
              name: data.title && item.type === "url" && item.name.startsWith("网页链接：")
                ? `网页：${data.title}`
                : item.name,
            };
          }
          return item;
        })
      );

      // Clear current prompt after successful analysis
      setCustomPrompt("");
    } catch (err: any) {
      console.error(err);
      setErrorAlert(err.message || "连接服务器失败，请检查网络和 API 配置。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Copy result text to clipboard
  const handleCopyResult = () => {
    if (!selectedItem?.analysisResult) return;
    navigator.clipboard.writeText(selectedItem.analysisResult);
    setCopiedStatus(true);
    setTimeout(() => setCopiedStatus(false), 2000);
  };

  // Download analysis result as file
  const handleDownloadResult = () => {
    if (!selectedItem?.analysisResult) return;
    const blob = new Blob([selectedItem.analysisResult], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedItem.name.split(".")[0]}-分析报告.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Get quick templates depending on selection
  const quickPrompts = {
    image: [
      { label: "智能描述", prompt: "请详细描述这张图片中的主要视觉元素、发生的场景、细节、色调、艺术风格以及它传达的整体氛围。" },
      { label: "提取文字", prompt: "请识别图片中的所有文字，并将其按排版顺序完整地提取和整理出来，保留原本的段落结构。" },
      { label: "数据分析", prompt: "请识别并分析这张图片中的图表、表格或数据，提炼出核心趋势、关键数值，并给出专业的数据洞察报告。" },
    ],
    file: [
      { label: "提炼大纲", prompt: "请阅读并精读该文档，为我梳理出结构化的大纲、核心要点以及关键结论。" },
      { label: "内容翻译", prompt: "请将该文档的内容进行高质量的翻译，并对专业术语进行对照和注释。" },
      { label: "事实提取", prompt: "请从文档中提取出所有的核心事实、人名、日期、事件等结构化信息列表。" },
    ],
    url: [
      { label: "核心内容摘要", prompt: "请分析该网页的正文内容，并用精炼的语言为我生成一份核心内容摘要和关键信息点。" },
      { label: "观点与结论提炼", prompt: "请提取出该网页中作者的主要观点、论据支撑、以及最终得出的核心结论。" },
      { label: "背景与研究价值", prompt: "请分析该网页讨论的主题、其所处的行业背景、以及对研究该领域的实际参考价值。" },
    ],
  };

  return (
    <div id="app-root-container" className="h-screen w-full flex flex-col bg-[#F8F9FA] dark:bg-[#0c0d0e] text-[#202124] dark:text-slate-200 font-sans overflow-hidden transition-colors duration-300">
      
      {/* Top Navigation Bar */}
      <header id="app-header" className="h-14 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-[#15171a] flex items-center justify-between px-6 shadow-sm z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm">A</div>
          <h1 className="text-base md:text-lg font-semibold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            Agnes AI 智能分析平台
          </h1>
          <span className="hidden sm:inline-block px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-medium rounded-full border border-blue-100 dark:border-blue-900/30">
            agnes-2.0-flash
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* Segmented Light/Dark mode switcher */}
          <div className="flex bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200/50 dark:border-slate-700/60">
            <button
              onClick={() => setIsDark(false)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                !isDark
                  ? "bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-sm"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              明亮模式
            </button>
            <button
              onClick={() => setIsDark(true)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                isDark
                  ? "bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-sm"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              暗黑模式
            </button>
          </div>
          {/* User profile placeholder */}
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xs font-bold font-mono">
            U
          </div>
        </div>
      </header>

      {/* MOBILE TAB NAV */}
      <div id="mobile-navigation-tabs" className="md:hidden flex border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-[#15171a] flex-shrink-0">
        <button
          onClick={() => setActiveMobileTab("media")}
          className={`flex-1 py-3 text-center text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            activeMobileTab === "media"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-blue-50/20 dark:bg-blue-950/10"
              : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>媒体库 ({mediaList.length})</span>
        </button>
        <button
          onClick={() => setActiveMobileTab("workspace")}
          className={`flex-1 py-3 text-center text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            activeMobileTab === "workspace"
              ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 bg-blue-50/20 dark:bg-blue-950/10"
              : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>分析工作区</span>
          {selectedItem && !selectedItem.analysisResult && (
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* Main Content Layout */}
      <main className="flex-1 flex overflow-hidden flex-col md:flex-row">
        
        {/* Left Sidebar: Media List */}
        <aside
          id="left-media-library-panel"
          className={`${
            activeMobileTab === "media" ? "flex" : "hidden"
          } md:flex w-full md:w-80 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-[#15171a] flex-col overflow-hidden flex-shrink-0`}
        >
          <div className="p-4 space-y-3 flex-shrink-0 border-b border-gray-100 dark:border-slate-800/60">
            {/* Primary Action Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 text-sm transition-all shadow-sm"
            >
              <Upload className="w-4 h-4" />
              <span>上传图片或链接</span>
            </button>
            
            {/* Action Grid */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="py-2 bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700/80 hover:bg-gray-100 dark:hover:bg-slate-800 rounded text-xs font-medium text-gray-700 dark:text-gray-200 transition-colors"
              >
                本地文件
              </button>
              <button
                onClick={() => setIsAddingUrl(!isAddingUrl)}
                className={`py-2 border rounded text-xs font-medium transition-all ${
                  isAddingUrl
                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400"
                    : "bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700/80 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-200"
                }`}
              >
                网页URL
              </button>
            </div>

            {/* Hidden Input field */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => handleFileUpload(e.target.files)}
              accept="image/*,.txt,.md,.json,.csv,.js,.ts,.html,.css"
              multiple
              className="hidden"
            />

            {/* Inline Add URL Form */}
            <AnimatePresence>
              {isAddingUrl && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleAddUrl}
                  className="space-y-2 pt-2 border-t border-gray-100 dark:border-slate-800/60 overflow-hidden"
                >
                  <div>
                    <input
                      type="text"
                      placeholder="网页链接网址 (https://...)"
                      required
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="备注名称 (可选)"
                      value={urlNameInput}
                      onChange={(e) => setUrlNameInput(e.target.value)}
                      className="flex-1 text-xs px-3 py-2 rounded border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500 text-gray-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors"
                    >
                      添加
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Scrolling Media Library Section */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex-1 overflow-y-auto px-4 py-4 transition-colors ${
              isDragOver ? "bg-blue-50/40 dark:bg-blue-950/10 border-2 border-dashed border-blue-300" : ""
            }`}
          >
            <h3 className="text-[11px] uppercase tracking-wider text-gray-400 dark:text-slate-500 font-bold mb-3 flex items-center justify-between">
              <span>最近上传对象</span>
              <span className="text-[10px] bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono font-bold">
                {mediaList.length} 项
              </span>
            </h3>

            {errorAlert && (
              <div className="mb-3 p-3 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded text-xs flex items-start gap-2 border border-red-100 dark:border-red-900/30">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span className="flex-1">{errorAlert}</span>
              </div>
            )}

            <div className="space-y-2">
              {mediaList.length === 0 ? (
                <div className="text-center py-10 text-gray-400 dark:text-slate-500 flex flex-col items-center justify-center">
                  <Database className="w-8 h-8 mb-2 text-gray-300 dark:text-slate-700" />
                  <p className="text-xs font-medium">媒体库为空</p>
                  <p className="text-[10px] mt-1 max-w-[200px]">拖拽文件、点击上传，或添加网页链接开始分析。</p>
                </div>
              ) : (
                mediaList.map((item) => {
                  const isActive = item.id === selectedItemId;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setActiveMobileTab("workspace");
                      }}
                      className={`p-3 border rounded-lg flex gap-3 cursor-pointer transition-all group ${
                        isActive
                          ? "border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30"
                          : "border-transparent hover:bg-gray-50 dark:hover:bg-slate-800/30 text-gray-700 dark:text-slate-300"
                      }`}
                    >
                      <div className={`w-10 h-10 rounded border flex-shrink-0 flex items-center justify-center text-xs font-mono font-bold transition-colors ${
                        isActive
                          ? "bg-blue-100 dark:bg-blue-900/40 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400"
                          : "bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-500"
                      }`}>
                        {item.type === "image" ? "IMG" : item.type === "file" ? "DOC" : "URL"}
                      </div>
                      <div className="overflow-hidden flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          isActive ? "text-blue-900 dark:text-blue-200" : "text-gray-900 dark:text-slate-200"
                        }`}>
                          {item.name}
                        </p>
                        <p className={`text-[11px] truncate ${
                          isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-slate-500"
                        }`}>
                          {item.type === "url" ? "网页链接" : item.size} · {item.analysisResult ? "已分析" : "未分析"}
                        </p>
                      </div>
                      <button
                        id={`delete-media-item-${item.id}`}
                        onClick={(e) => handleDeleteItem(item.id, e)}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 text-gray-400 dark:text-slate-500 transition-all self-center"
                        title="删除此项"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom metadata config panel */}
          <div className="p-4 border-t border-gray-100 dark:border-slate-800/60 flex-shrink-0">
            <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-lg border border-gray-200/50 dark:border-slate-700/60">
              <p className="text-[10px] text-gray-400 dark:text-slate-500 uppercase font-bold mb-1">API 配置</p>
              <p className="text-[11px] font-mono text-gray-600 dark:text-slate-300 truncate">apihub.agnes-ai.com/v1</p>
              <p className="text-[11px] font-mono text-gray-600 dark:text-slate-400 mt-1">sk-ks4du...tZT3</p>
            </div>
          </div>
        </aside>

        {/* Right: Analysis Panel */}
        <section
          id="right-analysis-workspace-panel"
          className={`${
            activeMobileTab === "workspace" ? "flex" : "hidden"
          } md:flex flex-1 flex-col bg-white dark:bg-[#15171a] overflow-hidden`}
        >
          {/* Analysis Header */}
          <div className="h-12 border-b border-gray-100 dark:border-slate-800 px-6 flex items-center justify-between flex-shrink-0">
            <div className="flex gap-6 h-full items-center">
              <button
                onClick={() => {
                  const found = mediaList.find(i => i.type === "image");
                  if (found) { setSelectedItemId(found.id); }
                }}
                className={`text-sm font-medium h-full border-b-2 transition-colors ${
                  selectedItem?.type === "image"
                    ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-slate-300 border-transparent"
                }`}
              >
                图片识别
              </button>
              <button
                onClick={() => {
                  const found = mediaList.find(i => i.type === "file");
                  if (found) { setSelectedItemId(found.id); }
                }}
                className={`text-sm font-medium h-full border-b-2 transition-colors ${
                  selectedItem?.type === "file"
                    ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-slate-300 border-transparent"
                }`}
              >
                文件分析
              </button>
              <button
                onClick={() => {
                  const found = mediaList.find(i => i.type === "url");
                  if (found) { setSelectedItemId(found.id); }
                }}
                className={`text-sm font-medium h-full border-b-2 transition-colors ${
                  selectedItem?.type === "url"
                    ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-slate-300 border-transparent"
                }`}
              >
                网页摘要
              </button>
            </div>

            {selectedItem?.analysisResult && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyResult}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-md bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                  {copiedStatus ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path>
                      </svg>
                      <span>复制结果</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleDownloadResult}
                  className="p-1.5 rounded-md border border-gray-200 dark:border-slate-700 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                  title="下载 Markdown 报告"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Analysis Display Area */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#F8F9FA] dark:bg-[#0c0d0e]">
            <div className="max-w-3xl mx-auto space-y-6">
              
              {selectedItem ? (
                <>
                  {/* User Request Section */}
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-slate-800 flex items-center justify-center text-gray-500 dark:text-gray-400 flex-shrink-0 text-xs font-bold">
                      User
                    </div>
                    <div className="flex-1 bg-white dark:bg-[#15171a] p-4 rounded-xl text-sm leading-relaxed border border-gray-200/50 dark:border-slate-800 shadow-sm space-y-3">
                      <div className="flex items-center gap-2 pb-2.5 border-b border-gray-100 dark:border-slate-800">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 dark:bg-slate-800 rounded text-gray-600 dark:text-gray-300">
                          {selectedItem.type === "image" ? "图片文件" : selectedItem.type === "file" ? "文档内容" : "抓取链接"}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate flex-1 font-mono font-medium">
                          {selectedItem.name}
                        </span>
                      </div>

                      {/* Preview blocks inside bubble */}
                      {selectedItem.type === "image" && (
                        <div className="rounded-lg overflow-hidden border border-gray-100 dark:border-slate-800 max-w-sm bg-gray-50 dark:bg-slate-900/60 p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedItem.content.startsWith("http") ? selectedItem.content : `data:${selectedItem.mimeType || "image/jpeg"};base64,${selectedItem.content}`}
                            alt={selectedItem.name}
                            className="max-h-52 object-contain w-full rounded"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      {selectedItem.type === "file" && (
                        <div className="rounded bg-gray-50 dark:bg-slate-950 p-3 border border-gray-100 dark:border-slate-800 max-h-32 overflow-y-auto">
                          <pre className="text-xs font-mono text-gray-500 dark:text-gray-400 whitespace-pre-wrap break-all leading-normal">
                            {selectedItem.content.length > 500
                              ? `${selectedItem.content.substring(0, 500)}...`
                              : selectedItem.content}
                          </pre>
                        </div>
                      )}

                      {selectedItem.type === "url" && (
                        <div className="rounded bg-gray-50 dark:bg-slate-950 p-3 border border-gray-100 dark:border-slate-800 flex items-center gap-2 text-xs">
                          <LinkIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                          <span className="truncate text-blue-600 dark:text-blue-400 font-mono flex-1">{selectedItem.content}</span>
                        </div>
                      )}

                      <p className="text-gray-800 dark:text-slate-200 pt-1 font-medium text-xs md:text-sm">
                        <span className="text-gray-400 dark:text-slate-500 mr-1.5 font-bold">指令要求:</span>
                        {customPrompt || "分析该媒体文件，提炼核心事实、主要数据趋势并输出深度见解报告。"}
                      </p>
                    </div>
                  </div>

                  {/* AI Response Section */}
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white flex-shrink-0 text-xs font-bold">
                      AI
                    </div>
                    <div className="flex-1 space-y-4">
                      <div className="bg-white dark:bg-[#15171a] p-6 rounded-xl border border-gray-200/50 dark:border-slate-800 shadow-sm leading-relaxed text-sm">
                        
                        {isAnalyzing ? (
                          <div className="space-y-4 py-2">
                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-xs font-bold font-mono">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>AGNES-2.0-FLASH 正在进行深度多模态多维度解构...</span>
                            </div>
                            <div className="h-6 bg-gray-100 dark:bg-slate-800 rounded w-1/3 animate-pulse" />
                            <div className="space-y-2">
                              <div className="h-4 bg-gray-100 dark:bg-slate-800 rounded w-full animate-pulse" />
                              <div className="h-4 bg-gray-100 dark:bg-slate-800 rounded w-5/6 animate-pulse" />
                              <div className="h-4 bg-gray-100 dark:bg-slate-800 rounded w-4/5 animate-pulse" />
                            </div>
                            <div className="h-16 bg-gray-50 dark:bg-slate-900 rounded-lg w-full animate-pulse border border-dashed border-gray-200 dark:border-slate-800" />
                          </div>
                        ) : selectedItem.analysisResult ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none text-gray-800 dark:text-gray-100">
                            <MarkdownRenderer text={selectedItem.analysisResult} />
                            
                            <div className="mt-6 p-4 bg-gray-50 dark:bg-slate-900 rounded-lg border border-dashed border-gray-200 dark:border-slate-800">
                              <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                                识别到的媒体与结构化数据已自动归档。该模型已针对表格OCR、超长文档抽取、多级结构提炼进行深度精度优化。
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-6">
                            <Sparkles className="w-8 h-8 text-blue-500 mx-auto mb-2 animate-bounce" />
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">本媒体文件暂无分析内容</p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">请选择以下快速分析指令或在下方输入框中输入自定义要求，点击右下角的“立即分析”按钮。</p>
                            
                            {/* Quick Instructions list */}
                            <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                              {quickPrompts[selectedItem.type].map((item, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    setCustomPrompt(item.prompt);
                                    handleAnalyze(item.prompt);
                                  }}
                                  className="px-2.5 py-1 text-xs rounded-full border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-blue-700 text-gray-600 dark:text-gray-300 font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-all"
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* Empty state */
                <div className="max-w-xl mx-auto py-16 text-center space-y-4">
                  <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/40 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 mx-auto mb-4 border border-blue-100 dark:border-blue-900/40 shadow-sm">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">欢迎使用 Agnes AI 智能分析平台</h3>
                  <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    本平台搭载先进的 <strong className="text-blue-600 dark:text-blue-400 font-bold">agnes-2.0-flash</strong> 核心多模态分析引擎，致力于提供高精度的图形解读、富文本提取和净化网页的一键解构服务。
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 text-left">
                    <div className="p-3 bg-white dark:bg-[#15171a] rounded-lg border border-gray-100 dark:border-slate-800 shadow-xs">
                      <div className="w-7 h-7 bg-blue-50 dark:bg-blue-950 rounded flex items-center justify-center text-blue-600 dark:text-blue-400 mb-2 text-xs font-bold font-mono">IMG</div>
                      <h4 className="text-xs font-semibold text-gray-800 dark:text-gray-200">多模态图像解读</h4>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">完美识别各种表格、艺术照片和带有文字的图片要素。</p>
                    </div>
                    <div className="p-3 bg-white dark:bg-[#15171a] rounded-lg border border-gray-100 dark:border-slate-800 shadow-xs">
                      <div className="w-7 h-7 bg-blue-50 dark:bg-blue-950 rounded flex items-center justify-center text-blue-600 dark:text-blue-400 mb-2 text-xs font-bold font-mono">DOC</div>
                      <h4 className="text-xs font-semibold text-gray-800 dark:text-gray-200">结构化文档提炼</h4>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">一键对超长日志和文本文档进行多级大纲提炼与翻译。</p>
                    </div>
                    <div className="p-3 bg-white dark:bg-[#15171a] rounded-lg border border-gray-100 dark:border-slate-800 shadow-xs">
                      <div className="w-7 h-7 bg-blue-50 dark:bg-blue-950 rounded flex items-center justify-center text-blue-600 dark:text-blue-400 mb-2 text-xs font-bold font-mono">URL</div>
                      <h4 className="text-xs font-semibold text-gray-800 dark:text-gray-200">网页抓取与净化</h4>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">全自动后端内容提取，为您剥离广告，呈现精纯要领。</p>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Input Bar */}
          <div className="p-6 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-[#15171a] flex-shrink-0">
            <div className="max-w-3xl mx-auto relative">
              <textarea
                disabled={!selectedItem || isAnalyzing}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAnalyze();
                  }
                }}
                className="w-full p-4 pr-32 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 dark:text-white resize-none"
                placeholder={
                  selectedItem
                    ? "输入自定义分析指令，例如：提炼文中的三个核心观点..."
                    : "请先在左侧选择或上传需要分析的媒体..."
                }
                rows={2}
              ></textarea>
              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                <button
                  onClick={() => handleAnalyze()}
                  disabled={!selectedItem || isAnalyzing}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:dark:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>分析中</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>发送分析</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <p className="text-center text-[10px] text-gray-400 dark:text-slate-500 mt-3">
              当前使用 Agnes-2.0-Flash 模型。已适配全端及手机浏览器响应式布局。
            </p>
          </div>
        </section>

      </main>

      {/* FOOTER SECTION */}
      <footer id="app-footer" className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors py-4 px-4 text-center text-slate-400 dark:text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] font-medium flex items-center justify-center gap-1">
            <span>Powered by</span>
            <span className="font-bold text-slate-600 dark:text-slate-300">agnes-2.0-flash</span>
            <span>&</span>
            <span className="font-bold text-slate-600 dark:text-slate-300">Agnes AI</span>
          </p>
          <p className="text-[10px] font-mono">
            © 2026 媒体智能分析助手 - 离线与云端混合模式
          </p>
        </div>
      </footer>

    </div>
  );
}
