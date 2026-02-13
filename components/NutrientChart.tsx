
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface NutrientChartProps {
  protein: number;
  carbs: number;
  fat: number;
}

const NutrientChart: React.FC<NutrientChartProps> = ({ protein, carbs, fat }) => {
  const data = [
    { name: 'Proteína', value: protein, color: '#3b82f6' }, // Azul
    { name: 'Carbohidratos', value: carbs, color: '#f59e0b' },   // Ámbar
    { name: 'Grasas', value: fat, color: '#ef4444' },     // Rojo
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Legend verticalAlign="bottom" height={36}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default NutrientChart;
