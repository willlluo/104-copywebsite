import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';

const styleTemplates = [
  {
    name: '动漫风格',
    prompt: '动漫风格, 鲜艳的色彩, 精致的角色细节, 动态姿势, 清晰的线条'
  },
  {
    name: '赛博朋克',
    prompt: '赛博朋克, 霓虹灯, 未来都市, 雨夜, 高度详细, 电影级光照'
  },
  {
    name: '水墨画',
    prompt: '水墨画, 黑白, 简约线条, 留白, 传统意境, 写意风格'
  },
  {
    name: '写实摄影',
    prompt: '超写实照片, 8K, 高细节, 专业摄影, 自然光, 景深'
  },
  {
    name: '幻想艺术',
    prompt: '幻想艺术, 魔法, 神秘生物, 史诗场景, 详细的纹理, 戏剧性光照'
  }
];

function App() {
  const [prompt, setPrompt] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [siliconFlowApiKey, setSiliconFlowApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleTemplateClick = (templatePrompt: string) => {
    setPrompt(prev => prev ? `${prev}, ${templatePrompt}` : templatePrompt);
  };

  const handleGenerateClick = () => {
    setDebugInfo(null); // Reset debug info on new request
    setIsLoading(true);

    const payload: {
      prompt: string;
      model: string;
      gemini_api_key?: string;
      siliconflow_api_key?: string;
    } = {
      prompt,
      model: selectedModel,
    };

    if (selectedModel === 'gemini') {
      payload.gemini_api_key = geminiApiKey;
    } else if (selectedModel === 'siliconflow') {
      payload.siliconflow_api_key = siliconFlowApiKey;
    }

    fetch('http://localhost:8000/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    .then(response => {
      const responseClone = response.clone();
      response.json()
        .then(data => {
          console.log('Success:', data);
          setImageUrls(data.image_urls || []);
          setDebugInfo({ status: response.status, statusText: response.statusText, body: data });
        })
        .catch(() => {
          responseClone.text().then(text => {
            setDebugInfo({ status: responseClone.status, statusText: responseClone.statusText, body: text });
          });
        });
    })
    .catch((error) => {
      console.error('Error:', error);
      setDebugInfo(error.toString());
    })
    .finally(() => {
      setIsLoading(false);
    });
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-gray-800 p-4 shadow-md">
        <h1 className="text-2xl font-bold text-center">AI 图像生成器</h1>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col md:flex-row p-4 gap-4">
        {/* Control Panel */}
        <aside className="md:w-1/3 bg-gray-800 p-4 rounded-lg shadow-lg flex flex-col">
          <h2 className="text-xl font-semibold mb-4">创作设置</h2>
          
          {/* Model Selection */}
          <div className="mb-4">
            <label htmlFor="model" className="block mb-2 text-sm font-medium">选择模型</label>
            <select 
              id="model" 
              className="w-full p-2.5 bg-gray-700 border border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              <option value="gemini">Google Gemini 1.5 Flash</option>
              <option value="siliconflow">硅基流动</option>
            </select>
          </div>

          {/* API Key Inputs (Conditional) */}
          {selectedModel === 'gemini' && (
            <div className="mb-4">
              <label htmlFor="geminiApiKey" className="block mb-2 text-sm font-medium">Gemini API Key</label>
              <input 
                type="password"
                id="geminiApiKey" 
                className="w-full p-2.5 bg-gray-700 border border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500" 
                placeholder="在此输入您的 Gemini API Key"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
              />
            </div>
          )}

          {selectedModel === 'siliconflow' && (
            <div className="mb-4">
              <label htmlFor="siliconFlowApiKey" className="block mb-2 text-sm font-medium">硅基流动 API Key</label>
              <input 
                type="password"
                id="siliconFlowApiKey" 
                className="w-full p-2.5 bg-gray-700 border border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500" 
                placeholder="在此输入您的硅基流动 API Key"
                value={siliconFlowApiKey}
                onChange={(e) => setSiliconFlowApiKey(e.target.value)}
              />
            </div>
          )}

          {/* Prompt Input */}
          <div className="mb-4">
            <label htmlFor="prompt" className="block mb-2 text-sm font-medium">图像描述 (Prompt)</label>
            <textarea 
              id="prompt" 
              rows={6} 
              className="w-full p-2.5 bg-gray-700 border border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500" 
              placeholder="详细描述您想生成的图像内容、风格、情绪等..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            ></textarea>
          </div>

          {/* Style Templates */}
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2">风格模板</h3>
            <div className="flex flex-wrap gap-2">
              {styleTemplates.map(template => (
                <button 
                  key={template.name} 
                  onClick={() => handleTemplateClick(template.prompt)}
                  className="bg-gray-700 hover:bg-gray-600 text-white text-sm py-1.5 px-3 rounded-full"
                >
                  {template.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-grow"></div>

          {/* Generate Button */}
          <button 
            onClick={handleGenerateClick} 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg mt-4 disabled:bg-gray-500"
            disabled={isLoading}
          >
            {isLoading ? '正在生成...' : '生成图像'}
          </button>
        </aside>

        {/* Image Display Area */}
        <section className="flex-grow bg-gray-800 p-4 rounded-lg shadow-lg flex flex-col">
          <div className="flex-grow">
            {imageUrls.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <div className="text-gray-500">生成的图像将显示在这里</div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {imageUrls.map((url, index) => (
                  <div key={index} className="aspect-square rounded-lg bg-gray-700">
                    <img
                      src={url}
                      alt={`Generated Image ${index + 1}`}
                      className="h-full w-full rounded-lg object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Debug Info Area */}
          {debugInfo && (
            <div className="mt-4 p-4 bg-gray-900 rounded-lg max-h-48 overflow-y-auto">
              <h3 className="text-lg font-semibold mb-2 text-yellow-400">Debug Information</h3>
              <pre className="text-sm text-gray-300 whitespace-pre-wrap break-all">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
