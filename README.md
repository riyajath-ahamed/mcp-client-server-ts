# 🎓 MCP Education — TypeScript Client & Server

A fully working, heavily-commented MCP (Model Context Protocol) implementation in TypeScript demonstrating all three core primitives: **Tools**, **Prompts**, and **Resources**.

---

## 📁 Project Structure

```
mcp-education/
├── server/
│   └── index.ts        ← MCP Server (tools, prompts, resources)
├── client/
│   └── index.ts        ← MCP Client (discovery + calls all primitives)
├── package.json
└── README.md
```

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run the full demo (client spawns the server automatically)
npm run demo

# Or run the server standalone (for connecting external clients)
npm run server
```

---

## 🧠 MCP Architecture

```
┌──────────────────────────────────────────┐
│           Your App / LLM Host            │
└──────────────────┬───────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────┐
│              MCP Client                  │
│  • Discovers capabilities               │
│  • Calls tools                          │
│  • Fetches prompts                      │
│  • Reads resources                      │
└──────────────────┬───────────────────────┘
                   │  stdio / HTTP+SSE
                   ▼
┌──────────────────────────────────────────┐
│              MCP Server                  │
│                                          │
│  🔧 Tools      → callable functions      │
│  💬 Prompts    → prompt templates        │
│  📄 Resources  → readable data           │
└──────────────────────────────────────────┘
```

---

## 🔧 Tools (4 implemented)

Tools are functions the LLM can call. They have:
- A **name** (unique identifier)
- A **description** (tells the LLM when to use it)
- An **input schema** (Zod → JSON Schema, validated automatically)
- A **handler** that returns content

| Tool | Description | Key params |
|------|-------------|------------|
| `calculator` | Arithmetic operations | `operation`, `a`, `b` |
| `get_weather` | Simulated weather data | `city`, `units` |
| `analyze_text` | Text statistics | `text` |
| `generate_uuid` | UUID v4 generation | `count` |

### Tool Example (Server)
```typescript
server.tool(
  "calculator",                          // name
  "Perform basic arithmetic",            // description
  {                                      // input schema (Zod)
    operation: z.enum(["add", "subtract", "multiply", "divide"]),
    a: z.number(),
    b: z.number(),
  },
  async ({ operation, a, b }) => {       // handler
    const result = a + b; // ...
    return {
      content: [{ type: "text", text: `${a} + ${b} = ${result}` }],
    };
  }
);
```

### Tool Example (Client)
```typescript
const result = await client.callTool({
  name: "calculator",
  arguments: { operation: "add", a: 42, b: 58 },
});
console.log(result.content[0].text); // "🧮 42 + 58 = 100"
```

---

## 💬 Prompts (3 implemented)

Prompts are **reusable, parameterized message templates**. They're like prompt factories — you pass arguments, they return structured message arrays ready to send to an LLM.

| Prompt | Description | Key args |
|--------|-------------|---------|
| `code_review` | Code review prompt | `code`, `language`, `focus` |
| `explain_concept` | Audience-adaptive explanation | `concept`, `audience` |
| `debug_helper` | Structured debug prompt | `error_message`, `stack_trace` |

### Prompt Example (Server)
```typescript
server.prompt(
  "code_review",
  "Generate a code review prompt",
  {
    code: z.string(),
    language: z.string().optional(),
    focus: z.enum(["security", "performance", "readability", "all"]),
  },
  ({ code, language, focus }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Review this ${language} code focusing on ${focus}:\n\n${code}`,
        },
      },
    ],
  })
);
```

### Prompt Example (Client)
```typescript
const prompt = await client.getPrompt({
  name: "code_review",
  arguments: { code: "...", language: "TypeScript", focus: "security" },
});
// prompt.messages → ready to send to an LLM
```

---

## 📄 Resources (2 implemented)

Resources are **data the LLM can read** — identified by URIs. They can be static (docs) or dynamic (live data).

| Resource URI | Type | Description |
|---|---|---|
| `mcp://docs/concepts` | `text/markdown` | MCP concepts reference doc |
| `mcp://server/capabilities` | `application/json` | Live server capabilities |

### Resource Example (Server)
```typescript
server.resource(
  "docs-concepts",          // unique name
  "mcp://docs/concepts",    // URI
  { mimeType: "text/markdown" },
  async () => ({
    contents: [{
      uri: "mcp://docs/concepts",
      mimeType: "text/markdown",
      text: "# MCP Core Concepts\n...",
    }],
  })
);
```

### Resource Example (Client)
```typescript
const resource = await client.readResource({ uri: "mcp://docs/concepts" });
console.log(resource.contents[0].text); // Markdown docs
```

---

## 🔌 Transport: stdio vs SSE

This project uses **stdio transport** — the server runs as a child process.

```typescript
// Server side
const transport = new StdioServerTransport();
await server.connect(transport);

// Client side
const transport = new StdioClientTransport({
  command: "npx",
  args: ["tsx", "server/index.ts"],
});
await client.connect(transport);
```

For **remote/HTTP servers**, swap to SSE transport:
```typescript
// Client connecting to a remote server
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
const transport = new SSEClientTransport(new URL("https://my-server.com/sse"));
```

---

## 🛡️ Error Handling

Tools can signal errors via `isError: true` without throwing:
```typescript
return {
  content: [{ type: "text", text: "❌ Division by zero" }],
  isError: true,
};
```

The client checks this:
```typescript
if (result.isError) {
  console.error("Tool reported an error:", result.content[0].text);
}
```

---

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| `@modelcontextprotocol/sdk` | Official MCP SDK (client + server) |
| `zod` | Runtime schema validation for tool inputs |
| `tsx` | TypeScript execution without compilation step |

---

## 🔗 Further Reading

- [MCP Specification](https://spec.modelcontextprotocol.io)
- [MCP SDK on GitHub](https://github.com/modelcontextprotocol/typescript-sdk)
- [Anthropic MCP Docs](https://docs.anthropic.com/en/docs/agents-and-tools/mcp)
