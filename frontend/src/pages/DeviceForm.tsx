import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  DeviceDescription, 
  FormOptions, 
  getFormOptions, 
  generatePlan,
  PlanningResult 
} from '../services/api';
import Disclaimer from '../components/Disclaimer';
import './DeviceForm.css';

interface DeviceFormProps {
  onPlanGenerated: (result: PlanningResult) => void;
}

const initialFormState: DeviceDescription = {
  intendedPurpose: '',
  deviceType: 'hardware',
  invasiveness: 'non-invasive',
  durationOfUse: 'transient',
  hasAiMl: false,
  targetPopulation: 'general',
  riskFactors: [],
  additionalNotes: '',
};

export default function DeviceForm({ onPlanGenerated }: DeviceFormProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<DeviceDescription>(initialFormState);
  const [options, setOptions] = useState<FormOptions | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch form options on mount
  useEffect(() => {
    async function loadOptions() {
      try {
        const response = await getFormOptions();
        if (response.success && response.data) {
          setOptions(response.data);
        }
      } catch (err) {
        console.error('Failed to load form options:', err);
      } finally {
        setIsLoadingOptions(false);
      }
    }
    loadOptions();
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleRiskFactorToggle = (factor: string) => {
    setFormData(prev => ({
      ...prev,
      riskFactors: prev.riskFactors.includes(factor)
        ? prev.riskFactors.filter(f => f !== factor)
        : [...prev.riskFactors, factor],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await generatePlan(formData);
      
      if (response.success && response.data) {
        onPlanGenerated(response.data);
        navigate('/results');
      } else {
        setError(response.error || 'Failed to generate plan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingOptions) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading form options...</p>
      </div>
    );
  }

  return (
    <div className="device-form-page">
      <div className="container">
        <div className="page-header animate-slide-up">
          <h1>Device Description</h1>
          <p>Describe your medical device to generate a regulatory planning recommendation.</p>
        </div>

        <Disclaimer />

        <form onSubmit={handleSubmit} className="device-form animate-slide-up">
          {/* Intended Purpose */}
          <div className="form-section">
            <h2>Intended Purpose</h2>
            <div className="form-group">
              <label htmlFor="intendedPurpose">
                Describe the intended purpose of your device *
              </label>
              <textarea
                id="intendedPurpose"
                name="intendedPurpose"
                value={formData.intendedPurpose}
                onChange={handleInputChange}
                placeholder="e.g., The device is intended for non-invasive measurement of blood oxygen saturation in adult patients in clinical settings..."
                rows={4}
                required
                minLength={10}
              />
              <span className="form-hint">Minimum 10 characters. Be specific about the medical purpose.</span>
            </div>
          </div>

          {/* Device Characteristics */}
          <div className="form-section">
            <h2>Device Characteristics</h2>
            
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="deviceType">Device Type *</label>
                <select
                  id="deviceType"
                  name="deviceType"
                  value={formData.deviceType}
                  onChange={handleInputChange}
                  required
                >
                  {options?.deviceTypes.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="invasiveness">Invasiveness Level *</label>
                <select
                  id="invasiveness"
                  name="invasiveness"
                  value={formData.invasiveness}
                  onChange={handleInputChange}
                  required
                >
                  {options?.invasivenessLevels.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="durationOfUse">Duration of Use *</label>
                <select
                  id="durationOfUse"
                  name="durationOfUse"
                  value={formData.durationOfUse}
                  onChange={handleInputChange}
                  required
                >
                  {options?.durationsOfUse.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="targetPopulation">Target Population *</label>
                <select
                  id="targetPopulation"
                  name="targetPopulation"
                  value={formData.targetPopulation}
                  onChange={handleInputChange}
                  required
                >
                  {options?.targetPopulations.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* AI/ML Checkbox */}
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="hasAiMl"
                  checked={formData.hasAiMl}
                  onChange={handleInputChange}
                />
                <span className="checkbox-text">
                  <strong>Contains AI/ML Components</strong>
                  <span>Check if the device uses artificial intelligence or machine learning</span>
                </span>
              </label>
            </div>
          </div>

          {/* Risk Factors */}
          <div className="form-section">
            <h2>Risk Factors</h2>
            <p className="section-description">
              Select any applicable risk factors that may affect classification.
            </p>
            
            <div className="risk-factors-grid">
              {options?.commonRiskFactors.map(factor => (
                <button
                  key={factor}
                  type="button"
                  className={`risk-factor-btn ${formData.riskFactors.includes(factor) ? 'selected' : ''}`}
                  onClick={() => handleRiskFactorToggle(factor)}
                >
                  {factor}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Notes */}
          <div className="form-section">
            <h2>Additional Notes</h2>
            <div className="form-group">
              <label htmlFor="additionalNotes">
                Any other relevant information (optional)
              </label>
              <textarea
                id="additionalNotes"
                name="additionalNotes"
                value={formData.additionalNotes}
                onChange={handleInputChange}
                placeholder="Add any additional context about your device..."
                rows={3}
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="form-error">
              <span>⚠️</span> {error}
            </div>
          )}

          {/* Submit Button */}
          <div className="form-actions">
            <button 
              type="submit" 
              className="btn-primary btn-submit"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Generating Plan...
                </>
              ) : (
                <>
                  Generate Regulatory Plan
                  <span className="btn-arrow">→</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

