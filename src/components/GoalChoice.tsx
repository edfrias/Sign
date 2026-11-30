import { useTranslation } from 'react-i18next';
import { GOAL_OPTIONS, type GoalMinutes } from '../progress/activity';

/** Elegir la meta diaria: 5, 10 o 15 minutos. */
export function GoalChoice({ value, onChange, name }: { value: GoalMinutes; onChange: (g: GoalMinutes) => void; name: string }) {
  const { t } = useTranslation();
  return (
    <div className="goal-options">
      {GOAL_OPTIONS.map((g) => (
        <label key={g} className="choice goal-option">
          <input type="radio" name={name} value={g} checked={g === value} onChange={() => onChange(g)} />
          <span className="choice-text">
            <strong>{t('goal.perDay', { minutes: g })}</strong>
            <span className="muted">{t(`goal.levels.${g}`)}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
