
import { GoogleGenAI, Type } from "@google/genai";
import { NutritionAnalysis } from "../types";

const API_KEY = process.env.API_KEY || '';

export const analyzeFoodImage = async (base64Image: string): Promise<NutritionAnalysis> => {
  if (!API_KEY) {
    throw new Error("No se encontró la clave de API. Por favor, asegúrese de que process.env.API_KEY esté configurada.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const prompt = `
    Analiza esta imagen de comida y proporciona una estimación de su contenido nutricional en ESPAÑOL.
    Identifica cada alimento, sus calorías, proteínas, carbohidratos y grasas.
    Estima el tamaño de las porciones basándote en el contexto visual.
    Proporciona una puntuación de salud (1-100) y un breve consejo nutricional.
    Sé lo más preciso posible para una IA, pero aclara que es una estimación.
    Toda la respuesta de texto debe estar en ESPAÑOL.
  `;

  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.split(',')[1] || base64Image,
    },
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [imagePart, { text: prompt }] },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          totalCalories: { type: Type.NUMBER },
          foodItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                fat: { type: Type.NUMBER },
                portionSize: { type: Type.STRING },
              },
              required: ["name", "calories", "protein", "carbs", "fat", "portionSize"]
            }
          },
          overallMacros: {
            type: Type.OBJECT,
            properties: {
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
            },
            required: ["protein", "carbs", "fat"]
          },
          healthScore: { type: Type.NUMBER },
          advice: { type: Type.STRING },
        },
        required: ["totalCalories", "foodItems", "overallMacros", "healthScore", "advice"]
      },
    },
  });

  const text = response.text;
  if (!text) throw new Error("No hubo respuesta de la IA");
  
  return JSON.parse(text) as NutritionAnalysis;
};
