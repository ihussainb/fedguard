"use client";

import { ModelAnalysisDashboard } from './model-analysis-dashboard';
import { RealTimePredictions } from './real-time-predictions';

interface RealTimeMonitoringProps {
  userRole: 'admin' | 'node';
}

export function RealTimeMonitoring({ userRole }: RealTimeMonitoringProps) {
  if (userRole === 'admin') {
    return <ModelAnalysisDashboard />;
  }

  return <RealTimePredictions />;
}
