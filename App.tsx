import React, { useState, useCallback, useEffect } from 'react';
import { RiskAppetite, AnalysisResult, Timeframe } from './types';
import { getFinancialAnalysis } from './services/geminiService';
import PriceChart from './components/PriceChart';
import MarkdownRenderer from './components/MarkdownRenderer';
import { Search, TrendingUp, Shield, DollarSign, Activity, FileText, Link as LinkIcon, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
    const [asset, setAsset] = useState<string>('Bitcoin (BTC)');
    const [risk, setRisk] = useState<RiskAppetite>(RiskAppetite.Medium);
    const [capital, setCapital] = useState<number>(10000);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [timeframe, setTimeframe] = useState<Timeframe>('1d');

    const handleAnalyze = useCallback(async () => {
        if (!asset) {
            setError('Please enter an asset to analyze.');
            return;
        }
        setLoading(true);
        setError(null);
        setAnalysis(null);

        try {
            const result = await getFinancialAnalysis(asset, risk, capital);
            setAnalysis(result);
            // Set a default timeframe if available
            if (result.predictions['1d'] && result.predictions['1d'].length > 0) {
                setTimeframe('1d');
            } else {
                const firstAvailable = Object.keys(result.predictions).find(
                    key => result.predictions[key as Timeframe] && result.predictions[key as Timeframe]!.length > 0
                );
                if (firstAvailable) {
                    setTimeframe(firstAvailable as Timeframe);
                }
            }
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setLoading(false);
        }
    }, [asset, risk, capital]);

    const Card: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
        <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 backdrop-blur-sm">
            <div className="flex items-center mb-4">
                {icon}
                <h2 className="ml-3 text-xl font-bold text-purple-300">{title}</h2>
            </div>
            {children}
        </div>
    );
    
    const loadingMessages = [
        "Aggregating real-time market data...",
        "Analyzing news and market sentiment...",
        "Running predictive models for multiple timeframes...",
        "Consulting with digital gnomes...",
        "Compiling strategic insights...",
        "Generating high-frequency financial forecasts...",
    ];
    const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);

    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (loading) {
            let i = 0;
            interval = setInterval(() => {
                i = (i + 1) % loadingMessages.length;
                setLoadingMessage(loadingMessages[i]);
            }, 2500);
        }
        return () => clearInterval(interval);
    }, [loading]);

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100">
            <header className="text-center py-8 px-4">
                <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-teal-300">
                    Crypto & Stock AI Analyst
                </h1>
                <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
                    Leverage AI to get a detailed analysis, price predictions, and trading strategies for any financial asset.
                </p>
            </header>

            <main className="container mx-auto px-4 pb-16">
                <div className="sticky top-0 z-10 bg-gray-900/80 backdrop-blur-lg py-4 -mx-4 px-4 border-b border-gray-700">
                    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="md:col-span-2">
                            <label htmlFor="asset" className="block text-sm font-medium text-gray-300 mb-1">Asset (e.g., BTC, TSLA, EUR/USD)</label>
                            <input
                                id="asset"
                                type="text"
                                value={asset}
                                onChange={(e) => setAsset(e.target.value)}
                                placeholder="Enter asset name or symbol"
                                className="w-full bg-gray-800 border border-gray-600 rounded-md py-2 px-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                            />
                        </div>
                        <div>
                            <label htmlFor="risk" className="block text-sm font-medium text-gray-300 mb-1">Risk Appetite</label>
                            <select id="risk" value={risk} onChange={(e) => setRisk(e.target.value as RiskAppetite)} className="w-full bg-gray-800 border border-gray-600 rounded-md py-2 px-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition">
                                {Object.values(RiskAppetite).map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <button
                            onClick={handleAnalyze}
                            disabled={loading}
                            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md flex items-center justify-center transition-all duration-300 h-10"
                        >
                            {loading ? (
                                <>
                                  <Activity className="animate-spin mr-2 h-5 w-5" />
                                  Analyzing...
                                </>
                            ) : (
                                <>
                                  <Search className="mr-2 h-5 w-5" />
                                  Analyze
                                </>
                            )}
                        </button>
                    </div>
                </div>

                <div className="mt-8 max-w-5xl mx-auto">
                    {loading && (
                        <div className="text-center p-8">
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-400"></div>
                            <p className="mt-4 text-lg text-gray-300">{loadingMessage}</p>
                        </div>
                    )}
                    {error && (
                        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center">
                            <strong className="font-bold">Error:</strong>
                            <span className="block sm:inline ml-2">{error}</span>
                        </div>
                    )}
                    {analysis && (
                        <div className="space-y-8 animate-fade-in">
                            <Card icon={<FileText className="text-purple-300" />} title="Executive Summary">
                                <MarkdownRenderer content={analysis.summary} />
                            </Card>
                            
                            <Card icon={<TrendingUp className="text-purple-300" />} title="Price Prediction Analysis">
                                <PriceChart 
                                  predictions={analysis.predictions} 
                                  selectedTimeframe={timeframe}
                                  onTimeframeChange={setTimeframe}
                                />
                            </Card>

                            <Card icon={<Shield className="text-purple-300" />} title="Trading Strategy">
                                 <MarkdownRenderer content={analysis.strategy} />
                            </Card>

                            <Card icon={<Activity className="text-purple-300" />} title="News & Market Sentiment">
                                <MarkdownRenderer content={analysis.newsAndSentiment} />
                            </Card>

                             {analysis.sources.length > 0 && (
                                <Card icon={<LinkIcon className="text-purple-300" />} title="Data Sources">
                                    <ul className="space-y-2">
                                        {analysis.sources.map((source, index) => (
                                            <li key={index}>
                                                <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:text-teal-300 hover:underline break-all">
                                                    {source.title}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </Card>
                            )}

                            <div className="mt-8 p-4 bg-yellow-900/30 border border-yellow-700 rounded-lg flex items-start">
                                <AlertTriangle className="h-6 w-6 text-yellow-400 mr-3 flex-shrink-0 mt-1" />
                                <div>
                                    <h3 className="font-bold text-yellow-300">Disclaimer</h3>
                                    <p className="text-yellow-300/80 text-sm">
                                        This content is generated by an AI and is for informational and educational purposes only. It is not financial advice. Trading and investing in financial markets involve substantial risk of loss and is not suitable for every investor. Past performance is not indicative of future results. Always conduct your own research and consult with a qualified financial advisor before making any investment decisions.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default App;
