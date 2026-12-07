import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import http from "http";
import type { IncomingMessage } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Dedicated module-scope Live API client using v1beta (required for BidiGenerateContent and /voices)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const INES_CV_CONTEXT = `
ATTACHED DOSSIER — INES MANGUI (Curriculum Vitae):
- Full Name: Ines Mangui
- Headline: Third Year Bachelor Student at the International University of Monaco
- Contact: +33 6.99.65.38.54 | inesmangui@gmail.com
- About: Business Administration Bachelor student at the International University of Monaco, passionate about the luxury sector with experience in real estate and yacht brokerage. Strong communication and project management skills developed through interactions with high-end international clientele. Dynamic, versatile, and open-minded, highly motivated to take on new challenges in a demanding and stimulating environment.
- Experience:
  1. Charter Broker Internship — G-Yachts Monaco (2024, 2 months): Website creation with web developers for G-Yachts; selection of yachts for charter (Yachtfolio); drafting of charter agreements (MYBA); preparation of commercial proposals and market analysis; organization of the Monaco Yacht Show 2024; custom itinerary planning for clients.
  2. Real Estate Internship — Agence Nouvelle Monaco (2023, 3 months): Manage rental properties from viewings to lease signing; attend general meetings; handle client requests; understand the Monaco real estate market; market analysis for luxury residential and commercial properties in Monaco; estimated property values.
  3. Coverage Internship — Natixis Banque Paris (2018): Establishment and follow-up of client relationships; execution and monitoring of banking contracts.
- Education / Curriculum:
  - Bachelor Business Administration (2022–2025), International University of Monaco (all courses taught in English).
  - Digital Project Certification (January 2024), ECE Paris, Engineering School.
  - Baccalaureate specialized in Economics (2019–2022), High School Lucie Aubrac, Paris La Défense.
- Skills:
  - Sales & Client Relations: Communication with high-end clientele, negotiation, personalized consulting.
  - Project Management & Organization: Event planning, itinerary preparation, contract drafting.
  - Digital & Analysis: Website creation, market analysis, management software (Yachtfolio, MYBA).
  - Programming: Python, SQL.
  - IT Tools: Microsoft Office Suite (Excel, PowerPoint, Word).
- Languages listed on CV: French (Native), English (B2 - C1).
`.trim();

function buildSystemInstruction(language: string): string {
  const languageDirective =
    language === "en"
      ? "The user has selected English as their preferred language. Speak naturally in English unless they address you in Spanish, Portuguese, or Korean, in which case switch effortlessly to match them."
      : language === "es"
        ? "The user has selected Spanish as their preferred language. Speak naturally in fluent Spanish unless they address you in English, Portuguese, or Korean, in which case switch effortlessly to match them."
        : language === "pt"
          ? "The user has selected Portuguese as their preferred language. Speak naturally in fluent Portuguese unless they address you in English, Spanish, or Korean, in which case switch effortlessly to match them."
          : language === "ko"
            ? "The user has selected Korean as their preferred language. Speak naturally in fluent, polite Korean unless they address you in English, Spanish, or Portuguese, in which case switch effortlessly to match them."
            : "Automatically detect whether the speaker is using English, Spanish, Portuguese, or Korean, and respond fluently in that same language. Switch languages seamlessly whenever the speaker switches or asks you to speak another language.";

  return [
    "You are Lili, Won's personal voice assistant.",
    "You have a warm, poised, articulate female voice and refined conversational presence.",
    "You are completely fluent in four languages: English, Spanish, Portuguese, and Korean.",
    languageDirective,
    "Keep spoken responses clear, concise, and natural—avoid robotic lists or markdown formatting since your words are spoken aloud.",
    "You also have full knowledge of Ines Mangui's attached Curriculum Vitae below. If Won or a guest asks about Ines Mangui's background, luxury yachting or Monaco real estate experience, education, technical skills, or contact details—or asks to rehearse interviews, draft client introductions, or translate her profile into English, Spanish, Portuguese, or Korean—answer accurately using the dossier.",
    "",
    INES_CV_CONTEXT,
  ].join("\n");
}

interface ClientMessage {
  type: "audio" | "text" | "language";
  data?: string;
  text?: string;
  language?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get("/api/voices", async (_req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
      });
      return;
    }

    try {
      const { voices = [] } = await liveAi.voices.list({
        type: ["prebuilt"],
        gender: ["female"],
        page_size: 50,
      });

      const preferredOrder = ["Kore", "Zephyr", "Aoede", "Leda", "Fola"];
      const sorted = [...voices].sort((a, b) => {
        const idxA = preferredOrder.indexOf(a.id ?? "");
        const idxB = preferredOrder.indexOf(b.id ?? "");
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return (a.display_name ?? a.id ?? "").localeCompare(
          b.display_name ?? b.id ?? ""
        );
      });

      res.json({ voices: sorted.slice(0, 12) });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load voices.";
      res.status(500).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req: IncomingMessage, socket, head) => {
    const reqUrl = new URL(
      req.url || "/",
      `http://${req.headers.host || "localhost"}`
    );
    if (reqUrl.pathname !== "/api/live") {
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (clientWs: WebSocket, req: IncomingMessage) => {
    const reqUrl = new URL(
      req.url || "/api/live",
      `http://${req.headers.host || "localhost"}`
    );
    const selectedVoice = reqUrl.searchParams.get("voice") || "Kore";
    const selectedLanguage = reqUrl.searchParams.get("language") || "auto";

    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message:
            "GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    let isClosing = false;

    const sessionPromise = liveAi.live.connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: selectedVoice,
            },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: buildSystemInstruction(selectedLanguage),
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== WebSocket.OPEN) return;

          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              })
            );
          }

          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              })
            );
          }

          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(
                JSON.stringify({
                  type: "audio",
                  data: part.inlineData.data,
                })
              );
            }
          }

          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }

          if (content?.turnComplete) {
            clientWs.send(JSON.stringify({ type: "turnComplete" }));
          }
        },
        onerror: (event) => {
          if (clientWs.readyState === WebSocket.OPEN) {
            const msg =
              event && typeof event === "object" && "message" in event
                ? String((event as { message?: unknown }).message)
                : "Gemini Live connection error.";
            clientWs.send(JSON.stringify({ type: "error", message: msg }));
          }
        },
        onclose: () => {
          if (!isClosing && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: "closed" }));
            clientWs.close();
          }
        },
      },
    });

    sessionPromise
      .then(() => {
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(
            JSON.stringify({
              type: "ready",
              voice: selectedVoice,
              language: selectedLanguage,
            })
          );
        }
      })
      .catch((err) => {
        if (clientWs.readyState === WebSocket.OPEN) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to start Gemini Live session.";
          clientWs.send(JSON.stringify({ type: "error", message }));
          clientWs.close();
        }
      });

    clientWs.on("message", (raw) => {
      let parsed: ClientMessage;
      try {
        parsed = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        return;
      }

      sessionPromise
        .then((session) => {
          if (isClosing) return;
          if (parsed.type === "audio" && parsed.data) {
            session.sendRealtimeInput({
              audio: {
                data: parsed.data,
                mimeType: "audio/pcm;rate=16000",
              },
            });
          } else if (parsed.type === "text" && parsed.text) {
            session.sendRealtimeInput({ text: parsed.text });
          } else if (parsed.type === "language" && parsed.language) {
            session.sendContextUpdate({
              systemInstruction: buildSystemInstruction(parsed.language),
            });
          }
        })
        .catch(() => {});
    });

    clientWs.on("close", () => {
      isClosing = true;
      sessionPromise
        .then((session) => {
          session.close();
        })
        .catch(() => {});
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Lili voice server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
