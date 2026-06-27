import { AlertTriangle, CheckCircle, Clock, Droplets, Thermometer, Wind } from 'lucide-react';
import type { RiskAlert } from '../lib/supabase';

interface AlertPanelProps {
  alert: RiskAlert;
  onAcknowledge?: () => void;
}

export function AlertPanel({ alert, onAcknowledge }: AlertPanelProps) {
  const getRiskColor = () => {
    switch (alert.risk_level) {
      case 'critical': return 'border-red-500 bg-red-50';
      case 'high': return 'border-orange-500 bg-orange-50';
      case 'moderate': return 'border-yellow-500 bg-yellow-50';
      default: return 'border-emerald-500 bg-emerald-50';
    }
  };

  const getRiskBadgeColor = () => {
    switch (alert.risk_level) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'moderate': return 'bg-yellow-500 text-white';
      default: return 'bg-emerald-500 text-white';
    }
  };

  const getAlertTypeLabel = () => {
    switch (alert.alert_type) {
      case 'warning': return 'WARNING';
      case 'watch': return 'WATCH';
      default: return 'ADVISORY';
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={`rounded-xl border-l-4 ${getRiskColor()} shadow-lg overflow-hidden`}>
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className={`w-6 h-6 ${
              alert.risk_level === 'critical' ? 'text-red-600' :
              alert.risk_level === 'high' ? 'text-orange-500' :
              'text-yellow-600'
            }`} />
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskBadgeColor()}`}>
                {getAlertTypeLabel()}
              </span>
              <h3 className="text-lg font-semibold text-gray-900 mt-2">{alert.disease_type} Risk Alert</h3>
            </div>
          </div>
          {alert.acknowledged_at ? (
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Acknowledged</span>
            </div>
          ) : (
            onAcknowledge && (
              <button
                onClick={onAcknowledge}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
              >
                Acknowledge
              </button>
            )
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-blue-500" />
            <div>
              <p className="text-xs text-gray-500">Humidity</p>
              <p className="font-semibold text-gray-700">
                {String(alert.trigger_conditions?.humidity_high ?? alert.trigger_conditions?.humidity ?? 'N/A')}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="w-5 h-5 text-cyan-500" />
            <div>
              <p className="text-xs text-gray-500">Precipitation</p>
              <p className="font-semibold text-gray-700">
                {String(alert.trigger_conditions?.heavy_rainfall ?? alert.trigger_conditions?.moderate_rainfall ?? 'N/A')}mm
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-red-500" />
            <div>
              <p className="text-xs text-gray-500">Temperature</p>
              <p className="font-semibold text-gray-700">
                {String(alert.trigger_conditions?.optimal_temperature ?? 'N/A')}°C
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Recommendations:</h4>
          <ul className="space-y-2">
            {alert.recommendations?.slice(0, 5).map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                <span className="text-gray-400 mt-0.5">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200 flex items-center gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>Issued: {formatTime(alert.created_at)}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Valid until: {formatTime(alert.valid_until)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
