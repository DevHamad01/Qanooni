import { Injectable } from '@angular/core';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: environment.apiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.http.get(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.http.post(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.http.put(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.http.delete(url, config);
    return response.data;
  }

  // ==========================================
  // Auth Integration (Mocked from base44)
  // ==========================================
  async getMe(): Promise<any> {
    // TODO: Implement your auth "me" endpoint
    return null;
  }

  logout(): void {
    // TODO: Implement custom logout
  }

  redirectToLogin(): void {
    // TODO: Implement redirection to custom login route
  }

  // ==========================================
  // Core Integration (Mocked from base44)
  // ==========================================
  async uploadFile(file: File): Promise<{ file_url: string }> {
    // TODO: Implement file upload API
    return { file_url: '' };
  }

  async invokeLLM(prompt: string, fileUrls?: string[], model?: string): Promise<string> {
    // TODO: Implement custom LLM provider (OpenAI/Anthropic etc.)
    return "Placeholder AI response";
  }

  async extractDataFromUploadedFile(fileUrl: string, jsonSchema: any): Promise<any> {
    // TODO: Implement custom extraction logic
    return "Extracted data";
  }
}
