const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 允许所有跨域请求，并设置请求体大小限制（图片比较大）
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// 健康检查端点 - 用于测试连通性
app.get('/health', (req, res) => {
  console.log(`[HEALTH] Request from ${req.ip}`);
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/analyze', async (req, res) => {
  const { base64Image, systemPrompt } = req.body;

  if (!base64Image) {
    return res.status(400).json({ error: 'No image provided' });
  }

  const API_KEY = process.env.API_KEY;
  const API_BASE_URL = process.env.API_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
  const MODEL_NAME = process.env.MODEL_NAME || 'qwen-vl-max';

  if (!API_KEY) {
    return res.status(500).json({ error: 'Server API Key not configured' });
  }

  const imgSizeKB = Math.round(base64Image.length * 3 / 4 / 1024);
  console.log(`[INFO] Image size: ${imgSizeKB}KB | Model: ${MODEL_NAME}`);
  const t0 = Date.now();

  try {
    // 构建兼容 OpenAI / 阿里云百炼视觉模型的标准 JSON 格式
    const requestBody = {
      model: MODEL_NAME,
      messages: [
        { 
          role: 'system', 
          content: systemPrompt 
        },
        { 
          role: 'user', 
          content: [
            { 
              type: 'image_url', 
              image_url: { 
                url: `data:image/jpeg;base64,${base64Image}` 
              } 
            },
            { 
              type: 'text', 
              text: '请仔细分析这张舌头照片，并严格按照系统提示词要求的 JSON 格式输出结果。不要输出任何 Markdown 标记或多余的解释。' 
            }
          ]
        }
      ],
      temperature: 0.1 // 降低温度以保证 JSON 输出稳定性
      // 注：移除 response_format: { type: "json_object" }，因为并非所有视觉大模型都原生支持此参数，通过 prompt 约束更稳妥
    };

    const response = await fetch(`${API_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[ERROR] API responded with ${response.status}:`, errorText);
      return res.status(response.status).json({ error: `API Error: ${response.status}`, details: errorText });
    }

    const data = await response.json();
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    const tokens = data.usage ? `${data.usage.prompt_tokens}in/${data.usage.completion_tokens}out` : 'N/A';
    console.log(`[SUCCESS] ${elapsed}s | tokens: ${tokens}`);
    res.json(data);

  } catch (error) {
    console.error('[ERROR] Fetch failed:', error);
    res.status(500).json({ error: 'Failed to connect to AI Model', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 TongueScan Backend Server running at http://localhost:${PORT}`);
  console.log(`🔧 Model configured: ${process.env.MODEL_NAME}`);
});
