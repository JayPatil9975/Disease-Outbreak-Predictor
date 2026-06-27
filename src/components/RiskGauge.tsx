import { AlarmClock, AlertTriangle, ShieldCheck, AlertOctagon } from 'lucide-react';

interface RiskGaugeProps {
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  patternMatch: number;
}

export function RiskGauge({ riskScore, riskLevel, patternMatch }: RiskGaugeProps) {
  const getRiskColor = () => {
    switch (riskLevel) {
      case 'critical': return 'text-red-600';
      case 'high': return 'text-orange-500';
      case 'moderate': return 'text-yellow-600';
      default: return 'text-emerald-600';
    }
  };

  const getRiskBgColor = () => {
    switch (riskLevel) {
      case 'critical': return 'bg-red-50 border-red-200';
      case 'high': return 'bg-orange-50 border-orange-200';
      case 'moderate': return 'bg-yellow-50 border-yellow-200';
      default: return 'bg-emerald-50 border-emerald-200';
    }
  };

  const getRiskGradient = () => {
    switch (riskLevel) {
      case 'critical': return 'from-red-500 to-red-600';
      case 'high': return 'from-orange-400 to-orange-500';
      case 'moderate': return 'from-yellow-400 to-yellow-500';
      default: return 'from-emerald-400 to-emerald-500';
    }
  };

  const getRiskIcon = () => {
    switch (riskLevel) {
      case 'critical': return <AlertOctagon className="w-8 h-8" />;
      case 'high': return <AlertTriangle className="w-8 h-8" />;
      case 'moderate': return <AlarmClock className="w-8 h-8" />;
      default: return <ShieldCheck className="w-8 h-8" />;
    }
  };

  const circumference = 2 * Math.PI * 90;
  const strokeDashoffset = circumference - (riskScore / 100) * circumference;

  return (
    <div className={`rounded-2xl p-8 border-2 ${getRiskBgColor()} transition-all duration-500`}>
      <div className="flex flex-col items-center">
        <div className="relative w-56 h-56">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="12"
            />
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="url(#riskGradient)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" className={`${getRiskColor()}`} style={{ stopColor: 'currentColor' }} />
                <stop offset="100%" className={`${getRiskColor()}`} style={{ stopColor: 'currentColor' }} />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-6xl font-bold ${getRiskColor()}`}>{riskScore}%</span>
            <span className="text-sm text-gray-500 mt-1">Outbreak Risk</span>
          </div>
        </div>

        <div className={`flex items-center gap-3 mt-6 ${getRiskColor()}`}>
          {getRiskIcon()}
          <span className="text-2xl font-semibold capitalize">{riskLevel}</span>
        </div>

        <div className="mt-4 text-center">
          <p className="text-sm text-gray-600">Pattern Match Score</p>
          <div className="flex items-center justify-center gap-2 mt-1">
            <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${getRiskGradient()} transition-all duration-500`}
                style={{ width: `${patternMatch}%` }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">{Math.round(patternMatch)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
