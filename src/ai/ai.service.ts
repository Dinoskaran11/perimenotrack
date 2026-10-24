import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import 'dotenv/config';

@Injectable()
export class AiService {
  private ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
    
  });

  private supabase =
    process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
      ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
          realtime: { transport: ws },
        })
      : null;

  async weeklyInsight(symptoms: any[]) {
    if (!symptoms.length) {
      return {
        insight:
          'No symptom data for the past 7 days. Start logging to get personalised insights!',
      };
    }

    const summary = symptoms
      .map(
        (s) =>
          `${new Date(s.loggedAt).toDateString()}: mood ${s.mood}/10, energy ${s.energy}/10, sleep ${s.sleep}/10, hot flashes ${s.hotFlashes}/10, pain ${s.pain}/10${
            s.notes ? ` (${s.notes})` : ''
          }`,
      )
      .join('\n');

    const prompt = `
You are Sol, a compassionate health companion for women in perimenopause.

Analyse the user's symptom logs and return ONLY valid JSON.

Schema:
{
  "summary": "string",
  "top_pattern": "string",
  "best_day": "string",
  "most_challenging": "string",
  "recommendations": ["string","string","string"],
  "encouraging_note": "string"
}

Symptom logs:
${summary}
`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text ?? '';

    try {
      return JSON.parse(text);
    } catch {
      const cleaned = text.replace(/```json|```/g, '').trim();
      try {
        return JSON.parse(cleaned);
      } catch {
        return {
          summary: 'Could not parse AI response',
          top_pattern: '',
          best_day: '',
          most_challenging: '',
          recommendations: ['Please try again later.'],
          encouraging_note: 'Your health journey matters.',
        };
      }
    }
  }

  private async embed(text: string) {
    const response = await this.ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: text,
    });

    const values = response.embeddings?.[0]?.values;
    if (!values) {
      throw new Error('Failed to generate embedding');
    }
    return values;
  }

  private async retrieveChunks(
    question: string,
    count = 5,
  ) {
    if (!this.supabase) {
      return [];
    }
    try {
      const embedding = await this.embed(question);

      const { data, error } = await this.supabase.rpc(
        'match_knowledge',
        {
          query_embedding: embedding,
          match_count: count,
          similarity_threshold: 0.6,
        },
      );

      if (error) {
        return [];
      }

      return data ?? [];
    } catch {
      return [];
    }
  }

  async *chatStream(
    message: string,
    history: {
      role: string;
      content: string;
    }[],
  ) {
    const chunks =
      await this.retrieveChunks(message);

    const context = chunks.length
      ? chunks
          .map(
            (c: any, i: number) =>
              `[Source ${i + 1}]\n${c.content}`,
          )
          .join('\n\n---\n\n')
      : null;

    const prompt = context
      ? `
You are Sol, a health companion for women in perimenopause.

Use the provided knowledge base context and cite sources like (Source 1).

Knowledge Base Context:

${context}

Question:
${message}
`
      : `
You are Sol, a health companion for women in perimenopause.

Be warm, concise and clinically accurate.
Recommend consulting a healthcare provider for personal decisions.

Question:
${message}
`;

    const contents = [
      ...history.map((h) => ({
        role:
          h.role === 'assistant'
            ? 'model'
            : 'user',
        parts: [{ text: h.content }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ];

    const stream =
      await this.ai.models.generateContentStream({
        model: 'gemini-2.5-flash',
        contents,
      });

    for await (const chunk of stream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  }
}