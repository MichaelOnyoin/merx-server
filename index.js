// index.js
require("dotenv").config();
const express = require('express');
const cors = require("cors");
const path = require('path');
const { Pool } = require("pg");

//new stuff
//const { OpenAIEmbeddings } =  require('@langchain/openai');
const {ChatGoogleGenerativeAI} = require('@langchain/google-genai')
const {HumanMessage } = require("@langchain/core/messages") // Message types for conversations
const {
   ChatPromptTemplate,      // For creating structured prompts with placeholders
  MessagesPlaceholder,     // Placeholder for dynamic message history
 } = require("@langchain/core/prompts") 
const { StateGraph } = require("@langchain/langgraph")              // State-based workflow orchestration
const { Annotation } = require("@langchain/langgraph")               // Type annotations for state management             
const { tool } = require('@langchain/core/tools') // For creating custom tools/functions
const { ToolNode } = require("@langchain/langgraph/prebuilt")// Pre-built node for executing tools
const { PostgresSaver } = require("@langchain/langgraph-checkpoint-postgres");
const { z } = require("zod")    // Schema validation library

const app = express()
app.use(cors());
app.use(express.json()); // Parse JSON body

const pool = new Pool({

    connectionString: process.env.DATABASE_URL,
});

// Serve static files from /public
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/', function (req, res) {
  res.status(200).send(`
    <!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Express Server</title>
    <!-- Include Tailwind CSS from CDN -->  
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- For a production setup, you would link to your compiled CSS file like: 
    <link rel="stylesheet" href="style.css"> -->
</head>
<body class="bg-gray-100 font-sans">

    <!-- Navigation Bar -->
    <header class="bg-white shadow-md">
        <nav class="container mx-auto px-6 py-3 flex justify-between items-center">
            <a href="/" class="text-xl font-bold text-gray-800">ExpressApp</a>
            <div class="flex items-center space-x-4">
                <a href="/products" class="text-gray-600 hover:text-blue-600">Products</a>
                <a href="/about" class="text-gray-600 hover:text-blue-600">About</a>
                <a href="#contact" class="text-gray-600 hover:text-blue-600">Contact</a>
                <a href="/health" class="text-gray-600 hover:text-blue-600">Health</a>
            </div>
        </nav>
    </header>

    <!-- Hero Section -->
    <main>
        <div class="bg-blue-600 text-white py-20">
            <div class="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between">
                <div class="md:w-1/2 mb-10 md:mb-0">
                    <h1 class="text-5xl font-bold mb-4">Welcome to My Express Server!</h1>
                    <p class="text-xl mb-6">A powerful, scalable backend solution powered by Node.js and Express, styled beautifully with Tailwind CSS.</p>
                    <a href="#" class="bg-white text-blue-600 py-3 px-6 rounded-lg font-semibold shadow-lg hover:bg-gray-100">Get Started</a>
                </div>
                <div class="md:w-1/2">
                    <!-- Placeholder for an image or illustration -->
                    <div class="bg-blue-500 rounded-lg shadow-xl h-64 flex items-center justify-center">
                        <svg xmlns="www.w3.org" class="h-24 w-24 text-blue-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                        </svg>
                    </div>
                </div>
            </div>
        </div>

        <!-- Features Section -->
        <section id="features" class="container mx-auto px-6 py-20">
            <h2 class="text-3xl font-bold text-center text-gray-800 mb-10">Key Features</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div class="bg-white p-6 rounded-lg shadow-lg text-center">
                    <h3 class="text-xl font-semibold mb-4">Fast Performance</h3>
                    <p class="text-gray-600">Leverage the speed and efficiency of Node.js and Express for your application.</p>
                </div>
                <div class="bg-white p-6 rounded-lg shadow-lg text-center">
                    <h3 class="text-xl font-semibold mb-4">Responsive Design</h3>
                    <p class="text-gray-600">A mobile-first approach ensures your landing page looks great on all devices.</p>
                </div>
                <div class="bg-white p-6 rounded-lg shadow-lg text-center">
                    <h3 class="text-xl font-semibold mb-4">Easy Customization</h3>
                    <p class="text-gray-600">Easily modify colors, typography, and layouts using Tailwind utility classes.</p>
                </div>
            </div>
        </section>
    </main>

    <!-- Footer -->
    <footer id="contact" class="bg-gray-800 text-white mt-10">
        <div class="container mx-auto px-6 py-8 text-center">
            <p>&copy; 2025 ExpressApp. All rights reserved.</p>
            <div class="flex justify-center space-x-6 mt-4">
                <a href="#" class="hover:text-blue-400">Twitter</a>
                <a href="#" class="hover:text-blue-400">GitHub</a>
                <a href="#" class="hover:text-blue-400">LinkedIn</a>
            </div>
        </div>
    </footer>

</body>
</html>
  `);
})

app.get('/about', function (req, res) {
	res.sendFile(path.join(__dirname, '..', 'components', 'about.html'));
});

// Example API endpoint - JSON
app.get('/api-data', (req, res) => {
  res.json({
    message: 'Here is some sample API data',
    items: ['apple', 'banana', 'cherry']
  });
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});
// 📝 **Routes**
// ✅ Get all products
app.get("/products", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM products ORDER BY id ASC");
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/products/:id", async(req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Product not found" });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/products", async (req, res) => {
    try {
        const { price, originalPrice, discount, title, description, imageUrl } = req.body;
        if (!price || !title) {
            return res.status(400).json({ error: "Title and price are required" });
        }
        const result = await
            pool.query(
                "INSERT INTO products (price, originalPrice, discount, title, description, imageUrl) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
                [price, originalPrice, discount, title, description, imageUrl]
            );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// ✅ Delete a product
app.delete("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query("DELETE FROM products WHERE id = $1", [id]);
        res.json({ message: "Product deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Chat endpoint - start new conversation
app.post('/chat', async (req, res) => {
  const initialMessage = req.body.message;
  const threadId = Date.now().toString();
  console.log(initialMessage);
  
  try {
    const response = await callAgent(initialMessage, threadId);
    res.json({ threadId, response });
  } catch (error) {
    console.error('Error starting conversation:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Chat endpoint - continue existing conversation
app.post('/chat/:threadId', async (req, res) => {
  const { threadId } = req.params;
  const { message } = req.body;
  
  try {
    const response = await callAgent(message, threadId);
    res.json({ response });
  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
// Utility function to handle API rate limits with exponential backoff
async function retryWithBackoff(fn, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (error.status === 429 && attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
        console.log(`Rate limit hit. Retrying in ${delay / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw new Error("Max retries exceeded");
}

// Main AI agent function
async function callAgent(query, thread_id) {
  try {
    //
    // 1. GRAPH STATE SETUP
    //
    const GraphState = Annotation.Root({
      messages: Annotation({
        reducer: (x, y) => x.concat(y),
      }),
    });

    //
    // 2. TOOL: item_lookup
    //
    const itemLookupTool = tool(
      async ({ query, n = 10 }) => {
        try {
          console.log("item_lookup called:", query);

          const countResult = await pool.query("SELECT COUNT(*) FROM products");
          const totalCount = parseInt(countResult.rows[0].count);

          if (totalCount === 0) {
            return JSON.stringify({
              error: "No items in inventory",
              query,
              count: 0
            });
          }

          const searchResult = await pool.query(
            `
            SELECT *
            FROM products
            WHERE title ILIKE $1
            OR description ILIKE $1
            OR price::text ILIKE $1
            LIMIT $2
          `,
            [`%${query}%`, n]
          );

          return JSON.stringify({
            results: searchResult.rows,
            count: searchResult.rows.length,
            query
          });

        } catch (err) {
          return JSON.stringify({
            error: err.message,
            query
          });
        }
      },
      {
        name: "item_lookup",
        description: "Search for products in the inventory database.",
        schema: z.object({
          query: z.string(),
          n: z.number().optional().default(10)
        })
      }
    );

    const tools = [itemLookupTool];
    const toolNode = new ToolNode(tools);

    //
    // 3. GEMINI MODEL
    //
    const model = new ChatGoogleGenerativeAI({
      model: "gemini-2.5-flash",
      temperature: 0,
      maxRetries: 0,
      apiKey: process.env.GOOGLE_API_KEY,
    }).bindTools(tools);

    //
    // 4. MODEL LOGIC
    //
    async function callModel(state) {
      return retryWithBackoff(async () => {
        const prompt = ChatPromptTemplate.fromMessages([
          [
            "system",
            `
            You are an AI E-commerce Assistant. You help customers find items or products.

            IMPORTANT RULES:
            - ALWAYS use the item_lookup tool when customer mentions items, products, furniture, prices, stock, availability.
            - Summarize tool results in simple, friendly language.
            - If no results found, politely explain and offer alternatives.
            - Only describe the first 3 relevant items unless the user asks for more.
            Current time: {time}
            `
          ],
          new MessagesPlaceholder("messages")
        ]);

        const formatted = await prompt.formatMessages({
          time: new Date().toISOString(),
          messages: state.messages
        });

        const result = await model.invoke(formatted);
        return { messages: [result] };
      });
    }

    //
    // 5. CONDITIONAL LOGIC
    //
    function shouldContinue(state) {
      const last = state.messages[state.messages.length - 1];
      return last.tool_calls?.length ? "tools" : "__end__";
    }

    //
    // 6. BUILD WORKFLOW GRAPH
    //
    const workflow = new StateGraph(GraphState)
      .addNode("agent", callModel)
      .addNode("tools", toolNode)
      .addEdge("__start__", "agent")
      .addConditionalEdges("agent", shouldContinue)
      .addEdge("tools", "agent");

    //
    // 7. POSTGRES CHECKPOINTER (FIXED)
    
    const checkpointer = PostgresSaver.fromConnString(
      //'postgres://default:UySgz0Q3maNH@ep-ancient-morning-a4pxjxf0-pooler.us-east-1.aws.neon.tech/verceldb?sslmode=require',
      process.env.DATABASE_URL,
      // optional configuration object
      {
        schema: "public" // defaults to "public"
      }
    );

    await checkpointer.setup();

    const graph = workflow.compile({ checkpointer });

    //
    // 8. RUN GRAPH EXECUTION
    //
    const finalState = await graph.invoke(
      {
        messages: [new HumanMessage(query)],
      },
      {
        recursionLimit: 15,
        configurable: { thread_id }
      }
    );

    const response =
      finalState.messages[finalState.messages.length - 1].content;

    console.log("Agent response:", response);
    return response;

  } catch (error) {
    console.error("Error in callAgent:", error);

    if (error.status === 429)
      throw new Error("Rate limited — try again shortly.");

    if (error.status === 401)
      throw new Error("Invalid API key.");

    throw new Error(`Agent failed: ${error.message}`);
  }
}


app.listen(8000, () => console.log("Express Server on port 8000."));
module.exports= app;