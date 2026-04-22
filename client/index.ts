/**
 * 🎓 MCP EDUCATIONAL CLIENT
 * ─────────────────────────────────────────────────────────────
 * This client demonstrates how to:
 *   1. Connect to an MCP server via stdio transport
 *   2. Discover server capabilities (tools, prompts, resources)
 *   3. Call tools with typed arguments
 *   4. Fetch and use prompts
 *   5. Read resources
 *   6. Handle errors gracefully
 *
 * Run: npx tsx client/index.ts
 * ─────────────────────────────────────────────────────────────
 */
 
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
 
const __dirname = dirname(fileURLToPath(import.meta.url));
 
// ─── ANSI color helpers ────────────────────────────────────────
const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  red: "\x1b[31m",
  gray: "\x1b[90m",
};
 
function header(title: string, emoji = "▶") {
  const line = "─".repeat(60);
  console.log(`\n${c.bold}${c.cyan}${line}${c.reset}`);
  console.log(`${c.bold}${c.cyan} ${emoji} ${title}${c.reset}`);
  console.log(`${c.bold}${c.cyan}${line}${c.reset}`);
}
 
function section(title: string) {
  console.log(`\n${c.bold}${c.yellow}  ◆ ${title}${c.reset}`);
}
 
function result(label: string, value: unknown) {
  const formatted =
    typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
  console.log(`${c.green}  ✓ ${c.bold}${label}:${c.reset}`);
  console.log(
    formatted
      .split("\n")
      .map((l) => `${c.gray}    ${l}${c.reset}`)
      .join("\n")
  );
}
 
function info(msg: string) {
  console.log(`${c.dim}  ℹ ${msg}${c.reset}`);
}
 
function error(label: string, err: unknown) {
  console.log(`${c.red}  ✗ ${label}: ${err}${c.reset}`);
}
 
// ═══════════════════════════════════════════════════════════════
// Main Client Demo
// ═══════════════════════════════════════════════════════════════
async function main() {
  header("MCP Education Client — Full Demo", "🎓");
 
  // ─── 1. CREATE CLIENT ───────────────────────────────────────
  /**
   * The Client is the entry point. It manages the connection
   * lifecycle and exposes methods for all MCP operations.
   */
  const client = new Client(
    {
      name: "mcp-education-client",
      version: "1.0.0",
    },
    {
      capabilities: {
        // Declare what THIS client supports
        // (important for negotiation with the server)
        tools: {},
        prompts: {},
        resources: {},
      },
    }
  );
 
  // ─── 2. CREATE TRANSPORT ────────────────────────────────────
  /**
   * StdioClientTransport spawns the server as a child process
   * and communicates over its stdin/stdout.
   * This is the most common transport for local MCP servers.
   */
  const transport = new StdioClientTransport({
    command: "npx",
    args: ["tsx", join(__dirname, "../server/index.ts")],
  });
 
  // ─── 3. CONNECT ─────────────────────────────────────────────
  info("Connecting to server via stdio transport...");
  await client.connect(transport);
  console.log(`${c.green}  ✓ Connected!${c.reset}\n`);
 
  // ═══════════════════════════════════════════════════════════
  // PART A: DISCOVERY — What can this server do?
  // ═══════════════════════════════════════════════════════════
  header("PART A — Server Discovery", "🔍");
 
  // List all Tools
  section("Available Tools");
  const toolsResponse = await client.listTools();
  for (const tool of toolsResponse.tools) {
    console.log(`${c.blue}  🔧 ${c.bold}${tool.name}${c.reset} — ${tool.description}`);
    if (tool.inputSchema?.properties) {
      const params = Object.keys(tool.inputSchema.properties).join(", ");
      info(`params: ${params}`);
    }
  }
 
  // List all Prompts
  section("Available Prompts");
  const promptsResponse = await client.listPrompts();
  for (const prompt of promptsResponse.prompts) {
    console.log(`${c.magenta}  💬 ${c.bold}${prompt.name}${c.reset} — ${prompt.description}`);
    if (prompt.arguments) {
      const args = prompt.arguments.map((a) => a.name).join(", ");
      info(`args: ${args}`);
    }
  }
 
  // List all Resources
  section("Available Resources");
  const resourcesResponse = await client.listResources();
  for (const resource of resourcesResponse.resources) {
    console.log(`${c.cyan}  📄 ${c.bold}${resource.uri}${c.reset} — ${resource.name}`);
  }
 
  // ═══════════════════════════════════════════════════════════
  // PART B: TOOLS — Call each tool
  // ═══════════════════════════════════════════════════════════
  header("PART B — Tool Calls", "🔧");
 
  // Tool 1: Calculator
  section("calculator — addition");
  try {
    const calcResult = await client.callTool({
      name: "calculator",
      arguments: { operation: "add", a: 42, b: 58 },
    });
    result("Response", (calcResult.content[0] as { text: string }).text);
  } catch (err) {
    error("calculator", err);
  }
 
  section("calculator — division by zero (error handling)");
  try {
    const divResult = await client.callTool({
      name: "calculator",
      arguments: { operation: "divide", a: 10, b: 0 },
    });
    result("Response", (divResult.content[0] as { text: string }).text);
    info(`isError: ${divResult.isError ?? false}`);
  } catch (err) {
    error("calculator", err);
  }
 
  // Tool 2: Weather
  section("get_weather — Tokyo in Celsius");
  try {
    const weatherResult = await client.callTool({
      name: "get_weather",
      arguments: { city: "Tokyo", units: "celsius" },
    });
    result("Response", (weatherResult.content[0] as { text: string }).text);
  } catch (err) {
    error("get_weather", err);
  }
 
  // Tool 3: Text Analyzer
  section("analyze_text");
  try {
    const textResult = await client.callTool({
      name: "analyze_text",
      arguments: {
        text: "The Model Context Protocol standardizes how AI apps provide context to LLMs. It defines tools, prompts, and resources as core primitives. Each primitive serves a distinct purpose in the protocol.",
      },
    });
    result("Response", (textResult.content[0] as { text: string }).text);
  } catch (err) {
    error("analyze_text", err);
  }
 
  // Tool 4: UUID Generator
  section("generate_uuid — batch of 3");
  try {
    const uuidResult = await client.callTool({
      name: "generate_uuid",
      arguments: { count: 3 },
    });
    result("Response", (uuidResult.content[0] as { text: string }).text);
  } catch (err) {
    error("generate_uuid", err);
  }
 
  // ═══════════════════════════════════════════════════════════
  // PART C: PROMPTS — Fetch prompt templates
  // ═══════════════════════════════════════════════════════════
  header("PART C — Prompt Templates", "💬");
 
  // Prompt 1: Code Review
  section("code_review — security focus");
  try {
    const codeReviewPrompt = await client.getPrompt({
      name: "code_review",
      arguments: {
        code: `function login(user, pass) {
  const query = "SELECT * FROM users WHERE name = '" + user + "'";
  return db.execute(query);
}`,
        language: "JavaScript",
        focus: "security",
      },
    });
    result(
      "Generated message",
      (codeReviewPrompt.messages[0].content as { text: string }).text
    );
  } catch (err) {
    error("code_review", err);
  }
 
  // Prompt 2: Explain Concept
  section("explain_concept — MCP for beginners");
  try {
    const explainPrompt = await client.getPrompt({
      name: "explain_concept",
      arguments: {
        concept: "Model Context Protocol",
        audience: "beginner",
        include_example: "true",
      },
    });
    result(
      "Generated message",
      (explainPrompt.messages[0].content as { text: string }).text
    );
  } catch (err) {
    error("explain_concept", err);
  }
 
  // Prompt 3: Debug Helper
  section("debug_helper — with error context");
  try {
    const debugPrompt = await client.getPrompt({
      name: "debug_helper",
      arguments: {
        error_message: "TypeError: Cannot read properties of undefined (reading 'map')",
        stack_trace: "  at Array.map (<anonymous>)\n  at renderList (app.ts:42:18)",
        code_context: "const items = getData();\nreturn items.map(i => i.name);",
      },
    });
    result(
      "Generated message",
      (debugPrompt.messages[0].content as { text: string }).text
    );
  } catch (err) {
    error("debug_helper", err);
  }
 
  // ═══════════════════════════════════════════════════════════
  // PART D: RESOURCES — Read server data
  // ═══════════════════════════════════════════════════════════
  header("PART D — Resources", "📄");
 
  // Resource 1: Docs
  section("Reading mcp://docs/concepts");
  try {
    const docsResource = await client.readResource({ uri: "mcp://docs/concepts" });
    const docContent = docsResource.contents[0];
    if ("text" in docContent) {
      // Show just the first 400 chars as a preview
      const preview = docContent.text.substring(0, 400) + "\n... [truncated for demo]";
      result("Content preview", preview);
    }
  } catch (err) {
    error("mcp://docs/concepts", err);
  }
 
  // Resource 2: Live capabilities
  section("Reading mcp://server/capabilities");
  try {
    const capsResource = await client.readResource({ uri: "mcp://server/capabilities" });
    const capsContent = capsResource.contents[0];
    if ("text" in capsContent) {
      result("Server capabilities", JSON.parse(capsContent.text));
    }
  } catch (err) {
    error("mcp://server/capabilities", err);
  }
 
  // ─── Wrap up ────────────────────────────────────────────────
  header("Demo Complete!", "✅");
  console.log(`
${c.bold}${c.green}  Summary of what this demo covered:${c.reset}
  
  ${c.blue}🔧 Tools${c.reset}     — callable functions (calculator, weather, text analysis, UUID)
  ${c.magenta}💬 Prompts${c.reset}   — reusable templates (code review, explain, debug)
  ${c.cyan}📄 Resources${c.reset} — readable data (docs, live capabilities)
  ${c.yellow}🔍 Discovery${c.reset} — listTools / listPrompts / listResources
 
  ${c.dim}The MCP server ran as a child process over stdio transport.
  In production, servers can also run over HTTP with SSE transport.${c.reset}
`);
 
  await client.close();
  process.exit(0);
}
 
main().catch((err) => {
  console.error(`${c.red}Fatal client error:${c.reset}`, err);
  process.exit(1);
});