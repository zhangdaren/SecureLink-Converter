import React, { useState, useEffect, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { 
  Settings, 
  Link as LinkIcon, 
  Copy, 
  History, 
  Trash2, 
  ChevronDown, 
  Check, 
  ExternalLink, 
  Save,
  QrCode,
  Info
} from 'lucide-react';
import { generateDynamicData } from './utils/crypto';
import { HistoryItem, STORAGE_KEYS, AppConfig } from './types';

// Default initial config
const DEFAULT_BASE_URL = "";
const DEFAULT_KEY = "";
const DEFAULT_IV = "";

// Simple toast notification helper
const Toast = ({ message, show }: { message: string; show: boolean }) => {
  if (!show) return null;
  return (
    <div className="fixed bottom-4 right-4 bg-gray-800 text-white px-4 py-2 rounded-lg shadow-lg text-sm flex items-center gap-2 animate-fade-in z-50">
      <Check size={16} className="text-green-400" />
      {message}
    </div>
  );
};

const App: React.FC = () => {
  // State
  const [url, setUrl] = useState('');
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);
  const [key, setKey] = useState(DEFAULT_KEY);
  const [iv, setIv] = useState(DEFAULT_IV);
  
  const [result, setResult] = useState<{
    fullUrl: string;
    debugPayload: string;
    encryptedBase64: string;
  } | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(true);
  
  // UI State
  const [toast, setToast] = useState<{ show: boolean; msg: string }>({ show: false, msg: '' });
  const resultRef = useRef<HTMLDivElement>(null);

  // Load data on mount
  useEffect(() => {
    // Load Config
    const savedConfigStr = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (savedConfigStr) {
      try {
        const config: AppConfig = JSON.parse(savedConfigStr);
        setKey(config.defaultKey || DEFAULT_KEY);
        setIv(config.defaultIv || DEFAULT_IV);
        setBaseUrl(config.defaultBaseUrl || DEFAULT_BASE_URL);
      } catch (e) {
        console.error("Failed to parse config", e);
      }
    }

    // Load History
    const savedHistoryStr = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (savedHistoryStr) {
      try {
        const parsedHistory = JSON.parse(savedHistoryStr);
        setHistory(parsedHistory);
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const showToast = (msg: string) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 2500);
  };

  const handleSaveConfig = () => {
    const config: AppConfig = { 
      defaultKey: key, 
      defaultIv: iv,
      defaultBaseUrl: baseUrl
    };
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    showToast('配置已保存为默认设置');
  };

  const handleGenerate = () => {
    if (!url.trim()) {
      showToast('请输入有效的跳转链接');
      return;
    }
    if (!key || !iv || !baseUrl) {
      showToast('请完善配置参数 (Key, IV, Base URL)');
      return;
    }

    try {
      const { encodedResult, debugPayload, encryptedBase64 } = generateDynamicData(url.trim(), key, iv);
      
      // Smart Join Logic
      // Automatically handle cases where the base URL might or might not end with dynamicData=
      let safeBaseUrl = baseUrl.trim();
      let finalUrl = "";

      if (safeBaseUrl.endsWith("dynamicData=")) {
        // Case 1: Base URL explicitly ends with the parameter name
        finalUrl = safeBaseUrl + encodedResult;
      } else {
        // Case 2: Base URL does not end with dynamicData=
        const hasQuery = safeBaseUrl.includes("?");
        const lastChar = safeBaseUrl.slice(-1);
        
        let separator = "";
        // If no '?', we need one.
        if (!hasQuery) {
           separator = "?";
        } 
        // If there is a '?', we need '&' unless the string already ends with '?' or '&'
        else if (lastChar !== "?" && lastChar !== "&") {
           separator = "&";
        }
        
        finalUrl = `${safeBaseUrl}${separator}dynamicData=${encodedResult}`;
      }
      
      setResult({
        fullUrl: finalUrl,
        debugPayload,
        encryptedBase64
      });

      // Add to history
      const newItem: HistoryItem = {
        id: crypto.randomUUID(),
        originalUrl: url.trim(),
        baseUrl: baseUrl, // Save the raw input
        generatedUrl: finalUrl,
        key,
        iv,
        timestamp: Date.now(),
      };

      const newHistory = [newItem, ...history];
      setHistory(newHistory);
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(newHistory));
      
      showToast('链接生成成功！');
      
      // Scroll to result
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      
    } catch (error) {
      console.error(error);
      showToast('加密失败，请检查输入内容');
    }
  };

  const handleClearHistory = () => {
    if (confirm('确定要清空所有历史记录吗？')) {
      setHistory([]);
      localStorage.removeItem(STORAGE_KEYS.HISTORY);
      showToast('历史记录已清空');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      showToast('已复制到剪贴板');
    });
  };

  const restoreFromHistory = (item: HistoryItem) => {
    setUrl(item.originalUrl);
    setKey(item.key);
    setIv(item.iv);
    setBaseUrl(item.baseUrl || DEFAULT_BASE_URL); // Fallback for old history
    setResult({
      fullUrl: item.generatedUrl,
      // We re-calculate debug info for display purposes since we don't store it in history
      ...generateDynamicData(item.originalUrl, item.key, item.iv)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <LinkIcon className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">网址安全转换工具</h1>
          </div>
          <a 
            href="#" 
            className="text-sm text-gray-500 hover:text-indigo-600 transition-colors"
            onClick={(e) => { e.preventDefault(); alert("此工具用于将跳转链接进行 DES 加密并生成二维码。"); }}
          >
            使用帮助
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Configuration Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
            <Settings className="w-4 h-4 text-gray-500" />
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">配置参数</h2>
          </div>
          <div className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">基础链接 (Base URL)</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm text-gray-600"
                placeholder="https://.../?id=123&dynamicData="
              />
              <p className="mt-1 text-xs text-gray-400">
                支持自动兼容：无论结尾是否包含 <code>dynamicData=</code>，工具都会自动正确拼接。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">加密密钥 (Key)</label>
                <input
                  type="text"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm"
                  placeholder="输入8位密钥"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">偏移向量 (IV)</label>
                <input
                  type="text"
                  value={iv}
                  onChange={(e) => setIv(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm"
                  placeholder="输入8位向量"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleSaveConfig}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                保存为默认配置
              </button>
            </div>
          </div>
        </div>

        {/* Input Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">需要加密的跳转链接 (Original URL)</label>
              <textarea
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-gray-800 placeholder-gray-400"
                placeholder="例如: https://www.baidu.cn/index?id=123"
              />
              <div className="mt-2 flex items-start gap-2 p-3 bg-blue-50 text-blue-700 text-xs rounded-lg">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p>工具会自动将上方链接进行 encodeURIComponent 处理，并拼接为 <code>redirectUrl=xxx</code> 格式，然后进行 DES 加密。</p>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <QrCode className="w-5 h-5" />
              生成加密链接 & 二维码
            </button>
          </div>
        </div>

        {/* Result Section */}
        {result && (
          <div ref={resultRef} className="bg-white rounded-2xl shadow-lg border border-indigo-100 overflow-hidden animate-fade-in-up">
            <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 text-indigo-200" />
                <h3 className="font-semibold">生成成功</h3>
              </div>
            </div>
            
            <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Text Result */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Debug Info */}
                <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                   <div className="px-3 py-2 bg-gray-100 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase flex justify-between">
                     <span>调试信息 (Debug Info)</span>
                   </div>
                   <div className="p-3 space-y-3">
                      <div>
                        <div className="text-xs text-gray-400 mb-1">加密前的明文 (Plaintext Payload):</div>
                        <code className="block text-xs text-gray-600 break-all bg-white p-2 border border-gray-100 rounded">
                          {result.debugPayload}
                        </code>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-1">加密后密文 (Ciphertext Base64):</div>
                         <code className="block text-xs text-gray-600 break-all bg-white p-2 border border-gray-100 rounded">
                          {result.encryptedBase64}
                        </code>
                      </div>
                   </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">最终生成的完整链接</label>
                  <div className="relative group">
                    <div className="w-full p-4 bg-indigo-50/50 rounded-lg border border-indigo-100 font-mono text-sm break-all text-indigo-900 max-h-40 overflow-y-auto">
                      {result.fullUrl}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => copyToClipboard(result.fullUrl)}
                    className="flex-1 py-2.5 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center gap-2"
                  >
                    <Copy className="w-4 h-4" /> 复制链接
                  </button>
                  <a
                    href={result.fullUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 border border-transparent bg-indigo-600 rounded-lg text-sm font-medium text-white hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" /> 访问链接
                  </a>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl border border-gray-200 border-dashed">
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <QRCodeCanvas 
                    value={result.fullUrl} 
                    size={160} 
                    level={"M"}
                    includeMargin={true}
                  />
                </div>
                <p className="mt-3 text-sm font-medium text-gray-500">手机扫码测试</p>
              </div>
            </div>
          </div>
        )}

        {/* History Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div 
              className="flex items-center gap-2 cursor-pointer group"
              onClick={() => setShowHistory(!showHistory)}
            >
              <History className="w-5 h-5 text-gray-400 group-hover:text-indigo-600 transition-colors" />
              <h2 className="text-lg font-bold text-gray-800 group-hover:text-indigo-600 transition-colors">历史记录</h2>
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showHistory ? 'rotate-180' : ''}`} />
            </div>
            
            {history.length > 0 && (
              <button 
                onClick={handleClearHistory}
                className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> 清空历史
              </button>
            )}
          </div>

          {showHistory && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              {history.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  暂无历史记录
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {history.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                            {new Date(item.timestamp).toLocaleString()}
                          </span>
                          <span className="text-xs text-gray-400">Key: {item.key}</span>
                        </div>
                        <p className="text-sm font-medium text-gray-900 truncate" title={item.originalUrl}>
                          {item.originalUrl}
                        </p>
                        <p className="text-xs text-gray-400 truncate mt-0.5">
                          {item.generatedUrl}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => restoreFromHistory(item)}
                          className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="恢复此配置"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => copyToClipboard(item.generatedUrl)}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="复制链接"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {history.length > 10 && (
                 <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 text-center text-xs text-gray-500">
                   仅显示最近 10 条记录，更多记录请向下滚动 (共 {history.length} 条)
                 </div>
              )}
            </div>
          )}
        </div>

      </main>

      <Toast message={toast.msg} show={toast.show} />
    </div>
  );
};

export default App;