import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TONGUE_DIAGNOSIS_PROMPT } from '../constants/tonguePrompt';

const DEFAULT_BACKEND_URL = 'http://192.168.31.110:3000';
const STORAGE_KEY_BACKEND_URL = 'tongue_scan_backend_url';
const REQUEST_TIMEOUT_MS = 60000; // 60秒超时
const MAX_IMAGE_WIDTH = 1024; // 压缩到最大1024px宽

export async function getBackendUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY_BACKEND_URL);
  return saved || DEFAULT_BACKEND_URL;
}

export async function setBackendUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY_BACKEND_URL, url.replace(/\/+$/, ''));
}

export interface TongueFeature {
  value: string;
  valueEn: string;
  description: string;
  descriptionEn: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface CoatingFeature extends TongueFeature {
  thickness: string;
  thicknessEn: string;
  moisture: string;
  moistureEn: string;
}

export interface ToothMarksFeature extends TongueFeature {
  present: boolean;
  severity: string;
  severityEn: string;
}

export interface AnalysisResult {
  imageQuality: {
    acceptable: boolean;
    issues: string[];
  };
  features: {
    tongueTip: TongueFeature;
    tongueEdge: TongueFeature;
    tongueCenter: TongueFeature;
    tongueRoot: TongueFeature;
    tongueColor: TongueFeature;
    coating: CoatingFeature;
    toothMarks: ToothMarksFeature;
  };
  overallAssessment: string;
  overallAssessmentEn: string;
  suggestions: string[];
  suggestionsEn: string[];
}


// 压缩图片，减小上传体积
async function compressImage(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    return uri; // web 端暂不压缩
  }
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_IMAGE_WIDTH } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );
  return result.uri;
}

// Convert image URI to Base64 (handles web correctly)
async function getBase64FromUri(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    return new Promise((resolve, reject) => {
      fetch(uri)
        .then(response => response.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
        .catch(reject);
    });
  } else {
    return await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  }
}

export async function analyzeTongue(imageUri: string): Promise<AnalysisResult> {
  // 1. 压缩图片
  const compressedUri = await compressImage(imageUri);
  // 2. 转 base64
  const base64 = await getBase64FromUri(compressedUri);
  // 3. 获取后端地址
  const backendUrl = await getBackendUrl();

  // 4. 带超时的请求
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${backendUrl}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        base64Image: base64,
        systemPrompt: TONGUE_DIAGNOSIS_PROMPT
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Server Error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from Server');
    }

    return parseAndMapResponse(content);
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('请求超时，请检查网络连接和服务器状态');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function parseAndMapResponse(content: string): AnalysisResult {
  let parsed: any;
  try {
    const jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error('Failed to parse API response as JSON');
  }
  return mapApiResponse(parsed);
}

function mapApiResponse(raw: any): AnalysisResult {
  const f = raw.features || {};
  const tip = f.tongue_tip || {};
  const edge = f.tongue_edge || {};
  const center = f.tongue_center || {};
  const root = f.tongue_root || {};
  const color = f.tongue_color || {};
  const coat = f.coating || {};
  const marks = f.tooth_marks || {};

  const mapFeature = (src: any): TongueFeature => ({
    value: src.value || '未检测',
    valueEn: src.value_en || 'Not detected',
    description: src.description || '',
    descriptionEn: src.description_en || '',
    confidence: src.confidence || 'low',
  });

  return {
    imageQuality: {
      acceptable: raw.image_quality?.acceptable ?? true,
      issues: raw.image_quality?.issues || [],
    },
    features: {
      tongueTip: mapFeature(tip),
      tongueEdge: mapFeature(edge),
      tongueCenter: mapFeature(center),
      tongueRoot: mapFeature(root),
      tongueColor: mapFeature(color),
      coating: {
        ...mapFeature(coat),
        thickness: coat.thickness || '',
        thicknessEn: coat.thickness_en || '',
        moisture: coat.moisture || '',
        moistureEn: coat.moisture_en || '',
      },
      toothMarks: {
        ...mapFeature(marks),
        present: marks.present ?? false,
        severity: marks.severity || '未检测',
        severityEn: marks.severity_en || 'Not detected',
      },
    },
    overallAssessment: raw.overall_assessment || '暂无评估',
    overallAssessmentEn: raw.overall_assessment_en || 'No assessment available',
    suggestions: raw.suggestions || [],
    suggestionsEn: raw.suggestions_en || [],
  };
}


