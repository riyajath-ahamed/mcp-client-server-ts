/**
 * 🎓 MCP EDUCATIONAL SERVER
 * ─────────────────────────────────────────────────────────────
 * This server demonstrates all core MCP primitives:
 *   • Tools     → Functions the AI can call (like API endpoints)
 *   • Prompts   → Reusable prompt templates with arguments
 *   • Resources → Static or dynamic data the AI can read
 *
 * Transport: stdio (standard input/output)
 * ─────────────────────────────────────────────────────────────
 */
 
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
 
// ─── Create the MCP Server instance ───────────────────────────
const server = new McpServer({
  name: "mcp-education-server",
  version: "1.0.0",
});
 
// ═══════════════════════════════════════════════════════════════
// 🔧 TOOLS — Functions the LLM can invoke
//    Think of tools as "POST endpoints" — they take input,
//    do work, and return a result.
// ═══════════════════════════════════════════════════════════════
 
/**
 * Tool 1: Calculator
 * Demonstrates: typed input schema with Zod, returning text content
 */
server.tool(
  "calculator",
  "Perform basic arithmetic operations",
  {
    operation: z.enum(["add", "subtract", "multiply", "divide"]).describe(
      "The arithmetic operation to perform"
    ),
    a: z.number().describe("First operand"),
    b: z.number().describe("Second operand"),
  },
  async ({ operation, a, b }) => {
    let result: number;
    let symbol: string;
 
    switch (operation) {
      case "add":
        result = a + b;
        symbol = "+";
        break;
      case "subtract":
        result = a - b;
        symbol = "−";
        break;
      case "multiply":
        result = a * b;
        symbol = "×";
        break;
      case "divide":
        if (b === 0) {
          return {
            content: [{ type: "text", text: "❌ Error: Division by zero is undefined." }],
            isError: true,
          };
        }
        result = a / b;
        symbol = "÷";
        break;
    }
 
    return {
      content: [
        {
          type: "text",
          text: `🧮 ${a} ${symbol} ${b} = ${result}`,
        },
      ],
    };
  }
);
 
/**
 * Tool 2: Weather Simulator
 * Demonstrates: optional parameters, structured JSON output
 */
server.tool(
  "get_weather",
  "Get simulated weather data for a city (educational mock)",
  {
    city: z.string().describe("The city name to get weather for"),
    units: z
      .enum(["celsius", "fahrenheit"])
      .optional()
      .default("celsius")
      .describe("Temperature unit"),
  },
  async ({ city, units }) => {
    // Simulated weather data — in a real server, you'd call a weather API
    const conditions = ["Sunny ☀️", "Cloudy ☁️", "Rainy 🌧️", "Snowy ❄️", "Windy 🌬️"];
    const condition = conditions[Math.floor(Math.random() * conditions.length)];
    const tempC = Math.round(Math.random() * 40 - 5);
    const temp = units === "fahrenheit" ? Math.round(tempC * 9/5 + 32) : tempC;
    const humidity = Math.round(Math.random() * 60 + 30);
 
    const weatherData = {
      city,
      condition,
      temperature: `${temp}°${units === "fahrenheit" ? "F" : "C"}`,
      humidity: `${humidity}%`,
      timestamp: new Date().toISOString(),
    };
 
    return {
      content: [
        {
          type: "text",
          text: `🌍 Weather for ${city}:\n${JSON.stringify(weatherData, null, 2)}`,
        },
      ],
    };
  }
);
 
/**
 * Tool 3: Text Analyzer
 * Demonstrates: complex processing, multiple content blocks
 */
server.tool(
  "analyze_text",
  "Analyze text and return statistics (word count, char count, sentences, etc.)",
  {
    text: z.string().min(1).describe("The text to analyze"),
  },
  async ({ text }) => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, "").length;
    const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 0);
    const avgWordLength =
      words.reduce((sum, w) => sum + w.length, 0) / words.length;
 
    const report = [
      `📊 Text Analysis Report`,
      `━━━━━━━━━━━━━━━━━━━━━━━`,
      `Characters (total):    ${chars}`,
      `Characters (no spaces): ${charsNoSpaces}`,
      `Words:                 ${words.length}`,
      `Sentences:             ${sentences.length}`,
      `Paragraphs:            ${paragraphs.length}`,
      `Avg word length:       ${avgWordLength.toFixed(2)} chars`,
      `Reading time:          ~${Math.ceil(words.length / 200)} min`,
    ].join("\n");
 
    return {
      content: [{ type: "text", text: report }],
    };
  }
);
 
/**
 * Tool 4: UUID Generator
 * Demonstrates: tools with no required inputs, batch output
 */
server.tool(
  "generate_uuid",
  "Generate one or more UUID v4 identifiers",
  {
    count: z
      .number()
      .int()
      .min(1)
      .max(10)
      .optional()
      .default(1)
      .describe("Number of UUIDs to generate (1–10)"),
  },
  async ({ count }) => {
    const uuids: string[] = [];
    for (let i = 0; i < count; i++) {
      // Simple UUID v4 generation
      uuids.push("xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      }));
    }
 
    return {
      content: [
        {
          type: "text",
          text: `🔑 Generated ${count} UUID(s):\n\n${uuids.join("\n")}`,
        },
      ],
    };
  }
);
 
// ═══════════════════════════════════════════════════════════════
// 💬 PROMPTS — Reusable prompt templates with arguments
//    Think of prompts as "prompt factories" — parameterized
//    message templates that guide the LLM's behavior.
// ═══════════════════════════════════════════════════════════════
 
/**
 * Prompt 1: Code Review
 * Demonstrates: user + assistant turn templates, code context
 */
server.prompt(
  "code_review",
  "Generate a thorough code review prompt for a given code snippet",
  {
    code: z.string().describe("The code to review"),
    language: z.string().optional().describe("Programming language (e.g. TypeScript, Python)"),
    focus: z
      .enum(["security", "performance", "readability", "all"])
      .optional()
      .default("all")
      .describe("Focus area for the review"),
  },
  ({ code, language, focus }) => {
    const langHint = language ? ` (${language})` : "";
    const focusMap: Record<string, string> = {
      security: "potential security vulnerabilities, injection risks, and unsafe operations",
      performance: "performance bottlenecks, memory usage, and algorithmic complexity",
      readability: "code clarity, naming conventions, and maintainability",
      all: "security, performance, readability, best practices, and potential bugs",
    };
 
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Please review the following${langHint} code with a focus on ${focusMap[focus ?? "all"]}.\n\n\`\`\`${language ?? ""}\n${code}\n\`\`\`\n\nProvide specific, actionable feedback with examples where applicable.`,
          },
        },
      ],
    };
  }
);
 
/**
 * Prompt 2: Explain Concept
 * Demonstrates: multi-turn prompt with audience adaptation
 */
server.prompt(
  "explain_concept",
  "Create a tailored explanation of a technical concept for a specific audience",
  {
    concept: z.string().describe("The concept to explain"),
    audience: z
      .enum(["beginner", "intermediate", "expert"])
      .describe("Target audience level"),
    include_example: z
      .enum(["true", "false"])
      .optional()
      .default("true")
      .describe("Whether to include a practical example"),
  },
  ({ concept, audience, include_example }) => {
    const audienceGuide: Record<string, string> = {
      beginner: "Use simple language, avoid jargon, and use everyday analogies.",
      intermediate: "Assume basic knowledge. Use technical terms but explain nuances.",
      expert: "Be precise and technical. Focus on edge cases, tradeoffs, and depth.",
    };
 
    const exampleLine =
      include_example !== "false"
        ? " Include a concrete, practical example or code snippet."
        : "";
 
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Explain the concept of "${concept}" to a ${audience}-level audience.\n\n${audienceGuide[audience]}${exampleLine}`,
          },
        },
      ],
    };
  }
);
 
/**
 * Prompt 3: Debug Helper
 * Demonstrates: error context, structured debugging prompt
 */
server.prompt(
  "debug_helper",
  "Create a structured debugging prompt with error context",
  {
    error_message: z.string().describe("The error or bug description"),
    stack_trace: z.string().optional().describe("Stack trace if available"),
    code_context: z.string().optional().describe("Relevant code snippet"),
  },
  ({ error_message, stack_trace, code_context }) => {
    let content = `I'm encountering the following error:\n\n**Error:** ${error_message}\n`;
 
    if (stack_trace) {
      content += `\n**Stack Trace:**\n\`\`\`\n${stack_trace}\n\`\`\`\n`;
    }
 
    if (code_context) {
      content += `\n**Code Context:**\n\`\`\`\n${code_context}\n\`\`\`\n`;
    }
 
    content += `\nPlease help me:\n1. Understand why this error is occurring\n2. Identify the root cause\n3. Suggest a fix with explanation`;
 
    return {
      messages: [
        {
          role: "user",
          content: { type: "text", text: content },
        },
      ],
    };
  }
);
 
// ═══════════════════════════════════════════════════════════════
// 📄 RESOURCES — Data the LLM can read
//    Think of resources as "GET endpoints" — they expose
//    data (text, JSON, binary) identified by a URI.
// ═══════════════════════════════════════════════════════════════
 
/**
 * Resource 1: MCP Concepts Reference
 * Demonstrates: static text resource (documentation)
 */
server.resource(
  "docs-concepts",
  "mcp://docs/concepts",
  { mimeType: "text/markdown", description: "MCP Concepts Reference" },
  async () => ({
    contents: [
      {
        uri: "mcp://docs/concepts",
        mimeType: "text/markdown",
        text: `# MCP Core Concepts
 
## What is MCP?
The **Model Context Protocol (MCP)** is an open protocol that standardizes how AI applications
provide context, tools, and capabilities to language models.
 
## The Three Primitives
 
### 🔧 Tools
Functions that the LLM can call to take actions or retrieve dynamic data.
- Have a name, description, and typed input schema (JSON Schema)
- Return content (text, images, or embedded resources)
- Example: \`calculator\`, \`get_weather\`, \`search_database\`
 
### 💬 Prompts
Reusable, parameterized prompt templates.
- Accept typed arguments
- Return structured message arrays
- Help standardize common LLM interaction patterns
- Example: \`code_review\`, \`summarize\`, \`explain_concept\`
 
### 📄 Resources
Data that the LLM can read — like files or API responses.
- Identified by URIs (e.g., \`mcp://docs/guide\`)
- Can be static (documentation) or dynamic (live data)
- Support text and binary content types
 
## Transport Layer
MCP supports multiple transports:
- **stdio**: Communication over stdin/stdout (local processes)
- **SSE**: Server-Sent Events over HTTP (remote servers)
 
## Architecture
\`\`\`
[LLM / Host App]
      │
      ▼
[MCP Client]  ←──── manages one or more ────►  [MCP Server]
                                                   ├── Tools
                                                   ├── Prompts
                                                   └── Resources
\`\`\`
`,
      },
    ],
  })
);
 
/**
 * Resource 2: Server Capabilities (dynamic)
 * Demonstrates: dynamic resource that reflects live server state
 */
server.resource(
  "server-capabilities",
  "mcp://server/capabilities",
  { mimeType: "application/json", description: "Live server capabilities snapshot" },
  async () => ({
    contents: [
      {
        uri: "mcp://server/capabilities",
        mimeType: "application/json",
        text: JSON.stringify(
          {
            server: "mcp-education-server",
            version: "1.0.0",
            timestamp: new Date().toISOString(),
            tools: [
              { name: "calculator", description: "Basic arithmetic" },
              { name: "get_weather", description: "Simulated weather data" },
              { name: "analyze_text", description: "Text statistics" },
              { name: "generate_uuid", description: "UUID v4 generation" },
            ],
            prompts: [
              { name: "code_review", description: "Code review prompt builder" },
              { name: "explain_concept", description: "Audience-adaptive explanation" },
              { name: "debug_helper", description: "Structured debug prompt" },
            ],
            resources: [
              { uri: "mcp://docs/concepts", description: "MCP concepts reference" },
              { uri: "mcp://server/capabilities", description: "This document" },
            ],
          },
          null,
          2
        ),
      },
    ],
  })
);
 
// ─── Start the server ──────────────────────────────────────────
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Note: console.log goes to stderr in stdio transport to avoid polluting stdout
  console.error("🚀 MCP Education Server running on stdio transport");
}
 
main().catch((err) => {
  console.error("Fatal server error:", err);
  process.exit(1);
});
 