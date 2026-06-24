import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class GroqService {
  private apiKey = environment.groq.apiKey;
  private apiUrl = 'https://api.groq.com/openai/v1/chat/completions';

  async sendMessage(messages: Array<{ role: string; content: string }>, model: string = 'llama-3.3-70b-versatile'): Promise<string> {
    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          temperature: 0.7,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to get response from Groq API');
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || 'No response received';
    } catch (error: any) {
      console.error('Groq API error:', error);
      throw error;
    }
  }

  async chatWithHistory(userMessage: string, conversationHistory: string, systemPrompt: string): Promise<string> {
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: conversationHistory + '\n\n' + userMessage },
    ];

    return this.sendMessage(messages);
  }

  async analyzeDocument(documentText: string, analysisPrompt: string): Promise<string> {
    const messages = [
      { role: 'system', content: analysisPrompt },
      { role: 'user', content: documentText },
    ];

    return this.sendMessage(messages);
  }
}
