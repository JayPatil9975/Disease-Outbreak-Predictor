import { Brain, CloudRain, Thermometer, Microscope, Target, GitMerge } from 'lucide-react';

export function MethodologyCard() {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl p-6 border border-slate-200">
      <div className="flex items-center gap-2 mb-6">
        <Brain className="w-5 h-5 text-indigo-600" />
        <h3 className="text-lg font-semibold text-gray-800">How the Epidemic Warning Agent Works</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="flex flex-col items-start p-4 bg-white/80 rounded-lg">
          <div className="p-2 bg-blue-100 rounded-lg mb-3">
            <Microscope className="w-5 h-5 text-blue-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-1">Historical Analysis</h4>
          <p className="text-xs text-gray-600">
            Agent reads 10 years of outbreak data to learn that Dengue spikes follow 3 days of heavy rain with 80%+ humidity
          </p>
        </div>

        <div className="flex flex-col items-start p-4 bg-white/80 rounded-lg">
          <div className="p-2 bg-cyan-100 rounded-lg mb-3">
            <CloudRain className="w-5 h-5 text-cyan-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-1">Live Weather Check</h4>
          <p className="text-xs text-gray-600">
            Daily API calls to Open-Meteo fetch current humidity, rainfall, and temperature for the monitored area
          </p>
        </div>

        <div className="flex flex-col items-start p-4 bg-white/80 rounded-lg">
          <div className="p-2 bg-orange-100 rounded-lg mb-3">
            <Target className="w-5 h-5 text-orange-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-1">Pattern Matching</h4>
          <p className="text-xs text-gray-600">
            Correlates live weather against historical outbreak patterns to calculate outbreak probability
          </p>
        </div>

        <div className="flex flex-col items-start p-4 bg-white/80 rounded-lg">
          <div className="p-2 bg-red-100 rounded-lg mb-3">
            <Thermometer className="w-5 h-5 text-red-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-1">Early Warning</h4>
          <p className="text-xs text-gray-600">
            Generates alerts 48-72 hours before outbreak onset, giving clinics time to prepare
          </p>
        </div>

        <div className="flex flex-col items-start p-4 bg-white/80 rounded-lg">
          <div className="p-2 bg-emerald-100 rounded-lg mb-3">
            <GitMerge className="w-5 h-5 text-emerald-600" />
          </div>
          <h4 className="font-semibold text-gray-800 mb-1">ML Model</h4>
          <p className="text-xs text-gray-600">
            Logistic regression trained on 50 labeled records predicts outbreak probability via gradient descent
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-4 bg-indigo-100/50 rounded-lg">
          <p className="text-sm text-indigo-800">
            <span className="font-semibold">Rule-Based Thresholds:</span> High risk when humidity &gt; 80%, 72h rainfall &gt; 75mm, and temperature 28–33°C — conditions ideal for mosquito breeding.
          </p>
        </div>
        <div className="p-4 bg-emerald-100/50 rounded-lg">
          <p className="text-sm text-emerald-800">
            <span className="font-semibold">ML Model (Logistic Regression):</span> Trained on 50 labeled WHO/local records using gradient descent. Outputs outbreak probability 0–100% and risk band (Safe / Caution / High Risk / Critical).
          </p>
        </div>
      </div>
    </div>
  );
}
