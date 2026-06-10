import { Router } from "express";
import type { Request, Response } from "express";

import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";

import { config } from "../config.js";
import { SYSTEM_PROMPT } from "../prompts.js";
import { sql } from "../db.js";

const router = Router();

const ai = new GoogleGenAI({
  apiKey: config.geminiApiKey,
});

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
}

interface ChatRequestBody {
  conversationId?: string;
  messages: ChatMessage[];
}

router.post("/", async (req: Request, res: Response) => {
  const { messages, conversationId } =
    req.body as ChatRequestBody;

  if (!messages?.length) {
    res.status(400).json({
      error: "Messages required",
    });
    return;
  }

  let currentConversationId = conversationId;

  try {
    /*
      Create conversation if first message
    */
    if (!currentConversationId) {
      const result = await sql`
        INSERT INTO conversations
        DEFAULT VALUES
        RETURNING id
      `;

      currentConversationId = result[0].id;
    }

    const latestUserMessage =
      messages[messages.length - 1];

    /*
      Save user message
    */
    await sql`
      INSERT INTO messages (
        conversation_id,
        sender,
        text
      )
      VALUES (
        ${currentConversationId},
        ${"user"},
        ${latestUserMessage.text}
      )
    `;

    const contents: Content[] = messages.map(
      (msg) => ({
        role:
          msg.sender === "user"
            ? "user"
            : "model",
        parts: [{ text: msg.text }],
      })
    );

    res.setHeader(
      "Content-Type",
      "text/event-stream"
    );
    res.setHeader(
      "Cache-Control",
      "no-cache"
    );
    res.setHeader(
      "Connection",
      "keep-alive"
    );

    res.flushHeaders();

    /*
      Send conversationId to frontend
    */
    res.write(
      `data: ${JSON.stringify({
        conversationId:
          currentConversationId,
      })}\n\n`
    );

    const stream =
      await ai.models.generateContentStream({
        model: config.geminiModel,
        contents,
        config: {
          systemInstruction:
            SYSTEM_PROMPT,
          maxOutputTokens: 1024,
        },
      });

    let aiResponse = "";

    for await (const chunk of stream) {
      const text = chunk.text;

      if (text) {
        aiResponse += text;

        res.write(
          `data: ${JSON.stringify({
            text,
          })}\n\n`
        );
      }
    }

    /*
      Save AI response
    */
    await sql`
      INSERT INTO messages (
        conversation_id,
        sender,
        text
      )
      VALUES (
        ${currentConversationId},
        ${"ai"},
        ${aiResponse}
      )
    `;

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error(error);

    res.write(
      `data: ${JSON.stringify({
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      })}\n\n`
    );

    res.end();
  }
});

router.get(
  "/:conversationId",
  async (req, res) => {
    try {
      const { conversationId } =
        req.params;

      const messages = await sql`
        SELECT
          sender,
          text,
          timestamp
        FROM messages
        WHERE conversation_id = ${conversationId}
        ORDER BY timestamp ASC
      `;

      res.json(messages);
    } catch (error) {
      res.status(500).json({
        error: "Failed to load history",
      });
    }
  }
);

export default router;

