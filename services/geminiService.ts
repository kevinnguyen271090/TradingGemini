import { GoogleGenAI, GroundingChunk } from "@google/genai";
import { RiskAppetite, AnalysisResult, CandlestickDataPoint, Source, Timeframe } from '../types';

// In-memory cache to store results
const analysisCache = new Map<string, { data: AnalysisResult; timestamp: number }>();
const CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes

const parseChartData = (text: string): CandlestickDataPoint[] => {
    if (!text || text.trim() === '') return [];
    try {
        const lines = text.trim().split('\n').filter(line => line.includes('|')).slice(2); // Skip header and separator
        return lines.map(line => {
            const columns = line.split('|').map(c => c.trim());
            if (columns.length < 6) return null; // Date, Open, High, Low, Close

            const date = columns[1] || `Timepoint ${Math.floor(Math.random() * 100)}`;
            const open = parseFloat(columns[2].replace(/[^0-9.-]+/g, ""));
            const high = parseFloat(columns[3].replace(/[^0-9.-]+/g, ""));
            const low = parseFloat(columns[4].replace(/[^0-9.-]+/g, ""));
            const close = parseFloat(columns[5].replace(/[^0-9.-]+/g, ""));

            if ([open, high, low, close].some(isNaN)) {
                return null;
            }

            return { date, open, high, low, close };
        }).filter((p): p is CandlestickDataPoint => p !== null && p.close > 0);
    } catch (error) {
        console.error("Failed to parse chart data:", error);
        return [];
    }
};


const parseSources = (chunks: GroundingChunk[] | undefined): Source[] => {
    if (!chunks) return [];
    const sources: Source[] = [];
    chunks.forEach(chunk => {
        if (chunk.web) {
            sources.push({
                uri: chunk.web.uri || '#',
                title: chunk.web.title || 'Untitled Source'
            });
        }
    });
    return sources;
}

const extractSection = (text: string, tag: string) => {
    try {
        return text.split(`<${tag}>`)[1]?.split(`</${tag}>`)[0]?.trim() || '';
    } catch {
        return '';
    }
}

export const getFinancialAnalysis = async (
    asset: string,
    risk: RiskAppetite,
    capital: number
): Promise<AnalysisResult> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const cacheKey = `${asset.toLowerCase().trim()}|${risk}|${capital}`;
    const cachedItem = analysisCache.get(cacheKey);

    if (cachedItem && (Date.now() - cachedItem.timestamp < CACHE_DURATION_MS)) {
        console.log("Returning cached result for:", cacheKey);
        return cachedItem.data;
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
      You are a world-class financial analyst AI, specializing in quantitative and qualitative analysis of financial markets including crypto, stocks, and forex. Your predictions are based on aggregating real-time data and news, and you maintain a cautious, data-driven perspective.

      **DO NOT PROVIDE FINANCIAL ADVICE. All outputs are for informational and educational purposes only.**

      Analyze the following asset: **${asset}**

      The user's profile is:
      - Risk Appetite: **${risk}**
      - Available Capital for this strategy: **$${capital}**

      Provide a detailed analysis structured in Markdown format exactly as follows, with each section enclosed in its corresponding tag. For all prediction tables, provide OHLC (Open, High, Low, Close) data.

      <SUMMARY>
      A brief, objective summary of the asset, its current market position, and recent significant events.
      </SUMMARY>

      <NEWS_AND_SENTIMENT>
      Analyze the current news and market sentiment based on your search results. Mention if the sentiment is generally positive, negative, or neutral, and why.
      </NEWS_AND_SENTIMENT>
      
      <PREDICTION_15M>
      Provide a plausible, data-driven price trajectory for the next 2-4 hours. Present this in a Markdown table with columns "| Time (HH:MM) | Open (USD) | High (USD) | Low (USD) | Close (USD) |" and provide at least 8 data points.
      </PREDICTION_15M>

      <PREDICTION_1H>
      Provide a plausible, data-driven price trajectory for the next 12-24 hours. Present this in a Markdown table with columns "| Time (HH:00) | Open (USD) | High (USD) | Low (USD) | Close (USD) |" and provide at least 12 data points.
      </PREDICTION_1H>

      <PREDICTION_4H>
      Provide a plausible, data-driven price trajectory for the next 3-5 days. Present this in a Markdown table with columns "| Date & Time | Open (USD) | High (USD) | Low (USD) | Close (USD) |" and provide at least 18 data points.
      </PREDICTION_4H>

      <PREDICTION_1D>
      Provide a plausible, data-driven price trajectory for the next 2-4 weeks. Present this in a Markdown table with columns "| Date | Open (USD) | High (USD) | Low (USD) | Close (USD) |" and provide at least 14 data points.
      </PREDICTION_1D>

      <PREDICTION_1W>
      Provide a plausible, data-driven price trajectory for the next 3-6 months. Present this in a Markdown table with columns "| Week of (YYYY-MM-DD) | Open (USD) | High (USD) | Low (USD) | Close (USD) |" and provide at least 12 data points.
      </PREDICTION_1W>

      <STRATEGY>
      Based on the user's risk appetite (${risk}) and capital ($${capital}), suggest a hypothetical trading strategy for futures or derivatives. Include:
      - **Strategy Type:** (e.g., Long Call, Short Put, Straddle, Scalping, Swing Trading)
      - **Entry Points:** Suggested price levels for entry.
      - **Exit Points (Take Profit):** Suggested price levels for taking profit.
      - **Stop-Loss:** Crucial price levels for cutting losses.
      - **Capital Allocation:** How much of the $${capital} might be allocated.
      - **Rationale:** A clear explanation of why this strategy fits the analysis and user profile.
      </STRATEGY>
    `;

    try {
        console.log("Fetching new result from API for:", cacheKey);
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
                temperature: 0.3,
            }
        });
        
        const text = response.text;
        
        const predictions: Partial<Record<Timeframe, CandlestickDataPoint[]>> = {};
        predictions['15m'] = parseChartData(extractSection(text, 'PREDICTION_15M'));
        predictions['1h'] = parseChartData(extractSection(text, 'PREDICTION_1H'));
        predictions['4h'] = parseChartData(extractSection(text, 'PREDICTION_4H'));
        predictions['1d'] = parseChartData(extractSection(text, 'PREDICTION_1D'));
        predictions['1w'] = parseChartData(extractSection(text, 'PREDICTION_1W'));
        
        const sources = parseSources(response.candidates?.[0]?.groundingMetadata?.groundingChunks);

        const result: AnalysisResult = {
            summary: extractSection(text, 'SUMMARY') || 'No summary available.',
            newsAndSentiment: extractSection(text, 'NEWS_AND_SENTIMENT') || 'No sentiment analysis available.',
            strategy: extractSection(text, 'STRATEGY') || 'No strategy available.',
            predictions,
            sources,
        };

        analysisCache.set(cacheKey, { data: result, timestamp: Date.now() });
        return result;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to get analysis from AI. The asset might not be supported or there was a network issue.");
    }
};