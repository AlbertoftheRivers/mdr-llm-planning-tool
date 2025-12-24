import { DocumentationGroup, DocumentationItem } from '../services/api';
import './Checklist.css';

interface ChecklistProps {
  groups: DocumentationGroup[];
  showSources?: boolean;
}

const stageIcons: Record<string, string> = {
  'design-development': '📐',
  'pre-market': '📋',
  'market-access': '🏛️',
  'post-market': '📊',
  'end-of-life': '📦',
};

const priorityLabels: Record<string, { label: string; className: string }> = {
  required: { label: 'Required', className: 'priority-required' },
  recommended: { label: 'Recommended', className: 'priority-recommended' },
  optional: { label: 'Optional', className: 'priority-optional' },
};

export default function Checklist({ groups, showSources = false }: ChecklistProps) {
  return (
    <div className="checklist">
      {groups.map((group) => (
        <div key={group.stage} className="checklist-group animate-slide-up">
          <div className="checklist-group-header">
            <span className="checklist-group-icon">{stageIcons[group.stage] || '📌'}</span>
            <div className="checklist-group-info">
              <h3 className="checklist-group-title">{group.stageLabel}</h3>
              <p className="checklist-group-rationale">{group.rationale}</p>
            </div>
            <span className="checklist-group-count">{group.items.length} items</span>
          </div>

          <div className="checklist-items">
            {group.items.map((item) => (
              <ChecklistItem key={item.id} item={item} showSource={showSources} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

interface ChecklistItemProps {
  item: DocumentationItem;
  showSource?: boolean;
}

function ChecklistItem({ item, showSource = false }: ChecklistItemProps) {
  const priority = priorityLabels[item.priority] || priorityLabels.optional;

  return (
    <div className="checklist-item">
      <div className="checklist-item-checkbox">
        <input type="checkbox" id={item.id} />
        <label htmlFor={item.id} className="sr-only">Mark as complete</label>
      </div>

      <div className="checklist-item-content">
        <div className="checklist-item-header">
          <h4 className="checklist-item-title">{item.title}</h4>
          <span className={`checklist-item-priority ${priority.className}`}>
            {priority.label}
          </span>
        </div>
        
        <p className="checklist-item-description">{item.description}</p>
        
        <div className="checklist-item-meta">
          <span className="checklist-item-category">{item.category}</span>
          
          {showSource && item.sourceReference && (
            <span className="checklist-item-source">
              📖 {item.sourceReference}
            </span>
          )}
          
          {showSource && item.notes && (
            <span className="checklist-item-notes">
              💡 {item.notes}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

