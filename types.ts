
export interface FoodItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portionSize: string;
}

export interface NutritionAnalysis {
  totalCalories: number;
  foodItems: FoodItem[];
  overallMacros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  healthScore: number; // 1-100
  advice: string;
}

export interface SavedMeal {
  id: string;
  timestamp: number;
  image: string;
  analysis: NutritionAnalysis;
}

export interface DailyLog {
  id: string;
  date: string;
  calories: number;
}

export interface AnalysisState {
  loading: boolean;
  result: NutritionAnalysis | null;
  error: string | null;
  image: string | null;
  history: SavedMeal[];
  dailyLogs: DailyLog[];
}
