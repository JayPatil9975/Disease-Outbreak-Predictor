import { supabase, type HistoricalCase } from './supabase';

export interface RiskAssessment {
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  alertType: 'advisory' | 'watch' | 'warning';
  triggerConditions: Record<string, unknown>;
  recommendations: string[];
  expectedCasesMin: number;
  expectedCasesMax: number;
  patternMatch: number;
}

interface WeatherConditions {
  humidity: number;
  precipitation72h: number;
  temperature: number;
}

interface OutbreakPattern {
  avgRainfall: number;
  avgHumidity: number;
  avgTemperature: number;
  totalCases: number;
  patternCount: number;
}

export async function getHistoricalPatterns(locationId: string): Promise<OutbreakPattern | null> {
  const { data, error } = await supabase
    .from('historical_cases')
    .select('*')
    .eq('location_id', locationId)
    .gte('humidity_avg_percent', 80)
    .gte('rainfall_3day_mm', 75)
    .order('case_date', { ascending: false });

  if (error || !data || data.length === 0) {
    return null;
  }

  const outbreakDays = data as HistoricalCase[];

  const totalCases = outbreakDays.reduce((sum, day) => sum + day.cases_reported, 0);
  const avgRainfall = outbreakDays.reduce((sum, day) => sum + Number(day.rainfall_3day_mm), 0) / outbreakDays.length;
  const avgHumidity = outbreakDays.reduce((sum, day) => sum + Number(day.humidity_avg_percent), 0) / outbreakDays.length;
  const avgTemperature = outbreakDays.reduce((sum, day) => sum + Number(day.temperature_avg_c), 0) / outbreakDays.length;

  return {
    avgRainfall,
    avgHumidity,
    avgTemperature,
    totalCases,
    patternCount: outbreakDays.length,
  };
}

export async function calculateRiskAssessment(
  locationId: string,
  weather: WeatherConditions
): Promise<RiskAssessment> {
  const pattern = await getHistoricalPatterns(locationId);

  let riskScore = 0;
  let patternMatch = 0;
  const triggerConditions: Record<string, unknown> = {};
  const recommendations: string[] = [];

  if (!pattern) {
    return {
      riskScore: 20,
      riskLevel: 'low',
      alertType: 'advisory',
      triggerConditions: { humidity: weather.humidity, precipitation: weather.precipitation72h },
      recommendations: ['Continue monitoring weather conditions', 'Maintain standard vector control measures'],
      expectedCasesMin: 0,
      expectedCasesMax: 5,
      patternMatch: 0,
    };
  }

  const humidityWeight = pattern.avgHumidity;
  const rainfallWeight = pattern.avgRainfall;
  const tempWeight = pattern.avgTemperature;

  const humidityDiff = Math.abs(weather.humidity - humidityWeight);
  const rainfallDiff = Math.abs(weather.precipitation72h - rainfallWeight);
  const tempDiff = Math.abs(weather.temperature - tempWeight);

  const humiditySimilarity = Math.max(0, 100 - humidityDiff * 2);
  const rainfallSimilarity = Math.max(0, 100 - (rainfallDiff / rainfallWeight) * 100);
  const tempSimilarity = Math.max(0, 100 - tempDiff * 5);

  patternMatch = (humiditySimilarity * 0.4 + rainfallSimilarity * 0.4 + tempSimilarity * 0.2);

  if (weather.humidity >= 80) {
    riskScore += 35;
    triggerConditions['humidity_high'] = weather.humidity;
    recommendations.push('Current humidity levels optimal for mosquito breeding');
  }

  if (weather.precipitation72h >= 100) {
    riskScore += 35;
    triggerConditions['heavy_rainfall'] = weather.precipitation72h;
    recommendations.push('Heavy rainfall creating standing water breeding sites');
  } else if (weather.precipitation72h >= 75) {
    riskScore += 25;
    triggerConditions['moderate_rainfall'] = weather.precipitation72h;
  }

  if (weather.temperature >= 28 && weather.temperature <= 33) {
    riskScore += 20;
    triggerConditions['optimal_temperature'] = weather.temperature;
    recommendations.push('Temperature in optimal range for mosquito development');
  }

  if (weather.humidity >= 80 && weather.precipitation72h >= 75) {
    riskScore += 10;
    triggerConditions['combined_risk'] = true;
  }

  const baseCases = pattern.totalCases / pattern.patternCount;
  const multiplier = riskScore / 50;
  const expectedCasesMin = Math.round(baseCases * multiplier * 0.8);
  const expectedCasesMax = Math.round(baseCases * multiplier * 1.5);

  if (patternMatch >= 85) {
    recommendations.push('Alert: Weather pattern closely matches historical outbreak conditions');
  }

  let riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  let alertType: 'advisory' | 'watch' | 'warning';

  if (riskScore >= 85) {
    riskLevel = 'critical';
    alertType = 'warning';
    recommendations.push('CRITICAL: Increase mosquito net stock immediately');
    recommendations.push('CRITICAL: Prepare additional fever medication inventory');
    recommendations.push('CRITICAL: Alert all local clinics and hospitals');
    recommendations.push('CRITICAL: Deploy vector control teams for larvicide treatment');
  } else if (riskScore >= 60) {
    riskLevel = 'high';
    alertType = 'warning';
    recommendations.push('HIGH RISK: Stock mosquito repellents and nets');
    recommendations.push('HIGH RISK: Prepare fever treatment supplies');
    recommendations.push('HIGH RISK: Increase public awareness campaigns');
  } else if (riskScore >= 30) {
    riskLevel = 'moderate';
    alertType = 'watch';
    recommendations.push('MONITOR: Check inventory of treatment supplies');
    recommendations.push('MONITOR: Alert community health workers');
    recommendations.push('MONITOR: Review vector control schedules');
  } else {
    riskLevel = 'low';
    alertType = 'advisory';
    recommendations.push('Standard monitoring in effect');
    recommendations.push('Maintain normal vector control measures');
  }

  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel,
    alertType,
    triggerConditions,
    recommendations,
    expectedCasesMin,
    expectedCasesMax,
    patternMatch,
  };
}

export async function getRecentOutbreaks(locationId: string, days: number = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  const { data, error } = await supabase
    .from('historical_cases')
    .select('*')
    .eq('location_id', locationId)
    .gte('case_date', cutoffDate.toISOString().split('T')[0])
    .order('case_date', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data as HistoricalCase[];
}

export async function getMonthlyTrends(locationId: string, year: number) {
  const { data, error } = await supabase
    .from('historical_cases')
    .select('*')
    .eq('location_id', locationId)
    .gte('case_date', `${year}-01-01`)
    .lt('case_date', `${year + 1}-01-01`)
    .order('case_date', { ascending: true });

  if (error || !data) {
    return [];
  }

  const monthlyData: Record<number, { cases: number; hospitalizations: number; deaths: number; outbreaks: number }> = {};

  for (let i = 1; i <= 12; i++) {
    monthlyData[i] = { cases: 0, hospitalizations: 0, deaths: 0, outbreaks: 0 };
  }

  for (const record of data as HistoricalCase[]) {
    const month = new Date(record.case_date).getMonth() + 1;
    monthlyData[month].cases += record.cases_reported;
    monthlyData[month].hospitalizations += record.hospitalizations;
    monthlyData[month].deaths += record.deaths;
    if (record.cases_reported > 0) monthlyData[month].outbreaks += 1;
  }

  return Object.entries(monthlyData).map(([month, data]) => ({
    month: parseInt(month),
    monthName: new Date(year, parseInt(month) - 1).toLocaleString('en-US', { month: 'short' }),
    ...data,
  }));
}

export async function saveRiskAlert(
  locationId: string,
  assessment: RiskAssessment,
  validHours: number = 48
) {
  const now = new Date();
  const validUntil = new Date(now.getTime() + validHours * 60 * 60 * 1000);

  const { data, error } = await supabase
    .from('risk_alerts')
    .insert({
      location_id: locationId,
      alert_type: assessment.alertType,
      risk_level: assessment.riskLevel,
      risk_score: assessment.riskScore,
      disease_type: 'Dengue Fever',
      trigger_conditions: assessment.triggerConditions,
      recommendations: assessment.recommendations,
      valid_from: now.toISOString(),
      valid_until: validUntil.toISOString(),
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving risk alert:', error);
    return null;
  }

  return data;
}

export async function getActiveAlert(locationId: string) {
  const { data, error } = await supabase
    .from('risk_alerts')
    .select('*')
    .eq('location_id', locationId)
    .eq('is_active', true)
    .gte('valid_until', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching active alert:', error);
    return null;
  }

  return data;
}

export async function acknowledgeAlert(alertId: string) {
  const { error } = await supabase
    .from('risk_alerts')
    .update({ acknowledged_at: new Date().toISOString() })
    .eq('id', alertId);

  return !error;
}
