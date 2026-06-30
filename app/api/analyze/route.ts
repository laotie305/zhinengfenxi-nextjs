import { NextRequest, NextResponse } from "next/server";

// Scrape HTML content and extract title and plain text
async function scrapeUrl(url: string): Promise<{ title: string; content: string }> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
      next: { revalidate: 0 }, // Do not cache
    });

    if (!response.ok) {
      throw new Error(`无法获取网页内容 (HTTP ${response.status})`);
    }

    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = titleMatch ? titleMatch[1].trim() : "";
    // Clean up title (remove HTML entities)
    title = title
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");

    // Remove script, style, head, nav, footer, iframe, noscript tags
    let cleanHtml = html
      .replace(/<head[\s\S]*?<\/head>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<svg[\s\S]*?<\/svg>/gi, "")
      .replace(/<nav[\s\S]*?<\/nav>/gi, "")
      .replace(/<footer[\s\S]*?<\/footer>/gi, "")
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, "");

    // Strip remaining HTML tags
    let text = cleanHtml.replace(/<\/?[^>]+(>|$)/g, " ");

    // Decode standard HTML entities
    text = text
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&middot;/g, "·")
      .replace(/&ldquo;/g, "“")
      .replace(/&rdquo;/g, "”");

    // Normalize whitespaces
    text = text.replace(/\s+/g, " ").trim();

    // Limit text length to prevent context window overflow (e.g., max ~15000 chars)
    if (text.length > 15000) {
      text = text.substring(0, 15000) + "... [内容过长已截断]";
    }

    return {
      title: title || url,
      content: text || "无法提取出有效文本内容",
    };
  } catch (error: any) {
    console.error("Scraping error:", error);
    throw new Error(error.message || "网页抓取失败");
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, payload } = body;

    const apiKey = process.env.AGNES_API_KEY || "sk-ks4duOMwKB5dttQYf4bvT8bLXwAmtHeYmERoYkVBd9bwtZT3";
    const baseUrl = "https://apihub.agnes-ai.com/v1";
    const modelName = "agnes-2.0-flash";

    if (!apiKey) {
      return NextResponse.json(
        { error: "未配置 API Key (AGNES_API_KEY)" },
        { status: 500 }
      );
    }

    let messages: any[] = [];

    if (type === "image") {
      const { imageBase64, mimeType, prompt } = payload;
      if (!imageBase64) {
        return NextResponse.json({ error: "图片数据缺失" }, { status: 400 });
      }

      const defaultPrompt = "请帮我详细分析这张图片，描述其核心内容、场景、突出的细节和视觉风格。如果有文字，请将其提取出来。";
      const finalPrompt = prompt || defaultPrompt;

      messages = [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: finalPrompt,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
              },
            },
          ],
        },
      ];
    } else if (type === "file") {
      const { fileName, fileContent, fileType, prompt } = payload;
      if (!fileContent) {
        return NextResponse.json({ error: "文件内容缺失" }, { status: 400 });
      }

      const defaultPrompt = `请分析以下文件的内容，提取其关键信息，总结主要大意，并分点列出核心要点。`;
      const finalPrompt = prompt || defaultPrompt;

      messages = [
        {
          role: "user",
          content: `${finalPrompt}\n\n=== 文件名称: ${fileName} ===\n=== 文件类型: ${fileType} ===\n\n[文件内容开始]\n${fileContent}\n[文件内容结束]`,
        },
      ];
    } else if (type === "url") {
      const { url, prompt } = payload;
      if (!url) {
        return NextResponse.json({ error: "网页链接缺失" }, { status: 400 });
      }

      // First scrape the URL
      let scraped;
      try {
        scraped = await scrapeUrl(url);
      } catch (scrapeErr: any) {
        return NextResponse.json(
          { error: `网页抓取失败: ${scrapeErr.message}` },
          { status: 422 }
        );
      }

      const defaultPrompt = `请对以下网页的内容进行深度分析。总结该网页的主题、核心观点、逻辑大纲，并提炼其主要内容。`;
      const finalPrompt = prompt || defaultPrompt;

      messages = [
        {
          role: "user",
          content: `${finalPrompt}\n\n=== 网页标题: ${scraped.title} ===\n=== 网页链接: ${url} ===\n\n[网页抓取内容开始]\n${scraped.content}\n[网页抓取内容结束]`,
        },
      ];
    } else {
      return NextResponse.json({ error: "不支持的分析类型" }, { status: 400 });
    }

    // Call the external API (OpenAI Chat Completions format)
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: messages,
        temperature: 0.2,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Agnes API error response:", errText);
      return NextResponse.json(
        { error: `模型服务返回错误: HTTP ${response.status} - ${errText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const resultText = data?.choices?.[0]?.message?.content || "模型未返回任何有效分析。";
    
    // If it's a URL scrape, we also want to return the scraped title to update client UI
    const extraData = type === "url" ? { title: messages[0].content.match(/=== 网页标题: (.*?) ===/)?.[1] || "" } : {};

    return NextResponse.json({
      text: resultText,
      ...extraData
    });
  } catch (error: any) {
    console.error("API Route error:", error);
    return NextResponse.json(
      { error: error.message || "服务器内部发生错误" },
      { status: 500 }
    );
  }
}
