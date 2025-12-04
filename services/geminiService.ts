import { GoogleGenAI, Type } from "@google/genai";
import { FlipSegment } from "../types";

const apiKey = process.env.API_KEY || ''; // Ensure this is set in your environment
const ai = new GoogleGenAI({ apiKey });

export const flipThoughts = async (text: string, tags: string[]): Promise<FlipSegment[]> => {
  const model = "gemini-2.5-flash";

  const prompt = `
    You are an empathetic AI psychologist specializing in Cognitive Behavioral Therapy (CBT).
    The user has written a journal entry. Your task is to identify negative, distorted, or hopeless phrases and "flip" them into more objective, hopeful, or constructive perspectives without being dismissive or overly toxic-positive.
    
    Context Tags: ${tags.join(', ')}
    User Text: "${text}"

    Return a JSON object with a list of "segments".
    Each segment represents a part of the text. You must reconstruct the ENTIRE text in order, but split it into segments.
    For parts of the text that are neutral or positive, return them as-is with "isFlipped": false.
    For parts that need reframing, return the original text, the replacement text, and "isFlipped": true.
    
    Structure the response exactly as a JSON array of objects.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              replacement: { type: Type.STRING },
              isFlipped: { type: Type.BOOLEAN },
            },
            required: ["original", "replacement", "isFlipped"]
          }
        }
      }
    });

    const jsonStr = response.text || "[]";
    const segments: any[] = JSON.parse(jsonStr);
    
    // Map to our internal type and add 'status'
    return segments.map(s => ({
      original: s.original,
      replacement: s.replacement,
      isFlipped: s.isFlipped,
      status: 'pending' // Default status
    }));

  } catch (error) {
    console.error("Gemini Flip Error:", error);
    // Fallback: return original text as one segment
    return [{ original: text, replacement: text, isFlipped: false, status: 'accepted' }];
  }
};

export const chatWithPsy = async (history: { role: 'user' | 'model', text: string }[], newMessage: string) => {
    const model = "gemini-2.5-flash";
    const chat = ai.chats.create({
        model,
        history: history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
        config: {
            systemInstruction: "You are a supportive, warm, and insightful AI therapy companion. Keep responses concise (under 50 words) and conversational."
        }
    });

    const result = await chat.sendMessage({ message: newMessage });
    return result.text;
};
