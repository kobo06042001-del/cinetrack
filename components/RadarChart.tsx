"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  ResponsiveContainer,
} from "recharts";

import type { UnifiedRatings } from "@/types/movie";

interface RatingsRadarChartProps {
  ratings: UnifiedRatings;
}

function toNumericScore(score: string | null): number | null {
  if (!score) {
    return null;
  }
  const parsed = Number.parseFloat(score.replace("%", ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export default function RatingsRadarChart({ ratings }: RatingsRadarChartProps) {
  const tmdb = toNumericScore(ratings.tmdb);
  const imdb = toNumericScore(ratings.imdb);
  const rotten = toNumericScore(ratings.rottenTomatoes);
  const meta = toNumericScore(ratings.metacritic);

  const data = [
    { subject: "TMDB(10)", score: tmdb ?? 0 },
    { subject: "IMDb(10)", score: imdb ?? 0 },
    { subject: "RT(%)", score: rotten !== null ? rotten / 10 : 0 },
    { subject: "MC(100)", score: meta !== null ? meta / 10 : 0 },
  ];

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart data={data}>
          <PolarGrid stroke="#2d2d3d" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: "#9ca3af", fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
          <Radar
            dataKey="score"
            stroke="#e50914"
            fill="#e50914"
            fillOpacity={0.45}
            animationDuration={600}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
