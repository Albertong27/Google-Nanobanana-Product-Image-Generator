
import { GoogleGenAI, Modality } from "@google/genai";
import type { Part } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const imageModel = 'gemini-2.5-flash-image';

export const fileToGenerativePart = async (file: File): Promise<Part> => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type,
    },
  };
};

export const generateBackgroundFromPrompt = async (prompt: string): Promise<Part> => {
    const response = await ai.models.generateContent({
        model: imageModel,
        contents: { parts: [{ text: prompt }] },
        config: { responseModalities: [Modality.IMAGE] },
    });
    
    const firstPart = response.candidates?.[0]?.content?.parts?.[0];
    if (firstPart && firstPart.inlineData) {
        return firstPart;
    }
    throw new Error("Could not generate background image from prompt.");
};

export const editImageWithPrompt = async (
    productImagePart: Part,
    backgroundImagePart: Part | null,
    editPrompt: string
): Promise<string> => {
    const parts: Part[] = [];
    let fullPrompt = "";

    if (backgroundImagePart) {
        fullPrompt = `You are an expert photo editor. You will receive two images and a text prompt. The first image is the primary subject or product. The second image is the background. Your task is to seamlessly combine the subject with the background. After combining them, apply the following creative edit based on the user's request. User request: "${editPrompt}"`;
        parts.push(productImagePart);
        parts.push(backgroundImagePart);
    } else {
        fullPrompt = `You are an expert photo editor. You will receive an image and a text prompt. Apply the following creative edit based on the user's request. User request: "${editPrompt}"`;
        parts.push(productImagePart);
    }
    
    parts.unshift({ text: fullPrompt });

    const response = await ai.models.generateContent({
        model: imageModel,
        contents: { parts },
        config: { responseModalities: [Modality.IMAGE] },
    });
    
    const firstPart = response.candidates?.[0]?.content?.parts?.[0];
    if (firstPart && firstPart.inlineData) {
        return firstPart.inlineData.data;
    }
    throw new Error("Could not edit image. The model may not have returned an image.");
};
