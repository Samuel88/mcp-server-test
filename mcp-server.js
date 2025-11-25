import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import express from "express";
import * as z from "zod/v3";
import cors from "cors";

const server = new McpServer({
  name: "Demo MCP Server",
  version: "1.0.0",
});


server.registerTool(
  'add',
  {
    title: "Addition Tool",
    description: "Adds two numbers together",
    inputSchema: {
      a: z.number().describe("The first number"),
      b: z.number().describe("The second number"),
    },
    outputSchema: {
      sum: z.number().describe("The sum of the two numbers"),
    }
  },
  async ({ a, b }) => {
    console.log('add Call');
    
    const output = { sum: a + b };
    return {
      content: [{ type: "text", text: JSON.stringify(output) }],
      structuredContent: output,
    }
  }
)

server.registerResource(
  'greeting',
  new ResourceTemplate('greeting://{name}', { list: undefined }),
  {
    title: "Greeting Resource",
    description: "Provides a greeting message for a given name",
  },
  async (uri, { name }) => ({
    contents: [
      {
        uri: uri.href,
        text: `Hello, ${name}! Welcome to the MCP Server.`,
      }
    ]
  })
)


// Main
const app = express();
app.use(express.json());
app.use(cors({
  origin: '*',
  exposedHeaders: ['Mcp-Session-Id'],
  allowedHeaders: ['Content-Type', 'Mcp-Session-Id'],
}));

app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => {
    transport.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});


const PORT = 3000;
app.listen(PORT, () => {
  console.log(`MCP Server is running on http://localhost:${PORT}/mcp`);
}).on('error', (error) => {
  console.error('Server error:', error);
  process.exit(1);
});