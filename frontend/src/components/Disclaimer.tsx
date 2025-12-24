import './Disclaimer.css';

interface DisclaimerProps {
  variant?: 'banner' | 'box' | 'inline';
  showIcon?: boolean;
}

export default function Disclaimer({ variant = 'box', showIcon = true }: DisclaimerProps) {
  return (
    <div className={`disclaimer disclaimer-${variant}`}>
      {showIcon && <span className="disclaimer-icon">⚠️</span>}
      <div className="disclaimer-content">
        <strong>Research Prototype Disclaimer</strong>
        <p>
          This tool is an AI-assisted research prototype for educational purposes only. 
          It does <strong>NOT</strong> constitute legal or regulatory advice. 
          Suggestions may be incomplete or outdated. 
          Always consult qualified regulatory professionals and official regulatory texts 
          (EU MDR 2017/745, IVDR 2017/746, AI Act) for definitive guidance.
        </p>
      </div>
    </div>
  );
}

